import { expect, test, type Page } from '@playwright/test';
import { openCategory, openShowcase, waitForAnimations } from './showcase';

interface LifecycleSnapshot {
  mutationObservers: number;
  resizeObservers: number;
  globalListeners: number;
  intervals: number;
  dialogs: number;
  domNodes: number;
  computedStyleCalls: number;
}

interface LeakTracker {
  snapshot(): LifecycleSnapshot;
  resetComputedStyle(): void;
}

/**
 * Installs lightweight handle counters before the bundle boots so repeated open/close cycles
 * verify teardown deterministically without relying on GC timing or heap snapshots.
 */
async function installLeakTracker(page: Page) {
  await page.addInitScript(() => {
    const activeMutation = new Set<MutationObserver>();
    const origMoObserve = MutationObserver.prototype.observe;
    const origMoDisconnect = MutationObserver.prototype.disconnect;
    MutationObserver.prototype.observe = function (
      this: MutationObserver,
      ...args: Parameters<MutationObserver['observe']>
    ) {
      activeMutation.add(this);
      return origMoObserve.apply(this, args);
    };
    MutationObserver.prototype.disconnect = function (this: MutationObserver) {
      activeMutation.delete(this);
      return origMoDisconnect.call(this);
    };

    const activeResize = new Map<ResizeObserver, Set<Element>>();
    if (typeof ResizeObserver !== 'undefined') {
      const origRoObserve = ResizeObserver.prototype.observe;
      const origRoUnobserve = ResizeObserver.prototype.unobserve;
      const origRoDisconnect = ResizeObserver.prototype.disconnect;
      ResizeObserver.prototype.observe = function (
        this: ResizeObserver,
        target: Element,
        options?: ResizeObserverOptions
      ) {
        let targets = activeResize.get(this);
        if (!targets) {
          targets = new Set();
          activeResize.set(this, targets);
        }
        targets.add(target);
        return origRoObserve.call(this, target, options);
      };
      ResizeObserver.prototype.unobserve = function (this: ResizeObserver, target: Element) {
        const targets = activeResize.get(this);
        targets?.delete(target);
        if (targets && targets.size === 0) activeResize.delete(this);
        return origRoUnobserve.call(this, target);
      };
      ResizeObserver.prototype.disconnect = function (this: ResizeObserver) {
        activeResize.delete(this);
        return origRoDisconnect.call(this);
      };
    }

    interface ListenerEntry {
      actual: EventListenerOrEventListenerObject;
    }
    const listenerRegistry = new Map<
      EventTarget,
      Map<string, Map<EventListenerOrEventListenerObject, ListenerEntry>>
    >();
    let globalListeners = 0;

    const getBucket = (target: EventTarget, key: string) => {
      let byKey = listenerRegistry.get(target);
      if (!byKey) {
        byKey = new Map();
        listenerRegistry.set(target, byKey);
      }
      let byListener = byKey.get(key);
      if (!byListener) {
        byListener = new Map();
        byKey.set(key, byListener);
      }
      return byListener;
    };

    const patchTarget = (target: EventTarget) => {
      const origAdd = target.addEventListener.bind(target);
      const origRemove = target.removeEventListener.bind(target);

      target.addEventListener = function (
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | AddEventListenerOptions
      ) {
        if (!listener) return origAdd(type, listener, options);
        const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
        const once = typeof options === 'object' && options !== null && Boolean(options.once);
        const signal = typeof options === 'object' && options !== null ? options.signal : undefined;
        if (signal?.aborted) return origAdd(type, listener, options);

        const key = `${type}:${capture ? '1' : '0'}`;
        const bucket = getBucket(target, key);
        if (bucket.has(listener)) return origAdd(type, listener, options);

        const removeEntry = () => {
          if (bucket.delete(listener)) globalListeners -= 1;
        };

        const actual: EventListenerOrEventListenerObject = once
          ? (event: Event) => {
              removeEntry();
              if (typeof listener === 'function') listener.call(target, event);
              else listener.handleEvent(event);
            }
          : listener;

        bucket.set(listener, { actual });
        globalListeners += 1;
        if (signal) signal.addEventListener('abort', removeEntry, { once: true });

        return origAdd(type, actual, options);
      };

      target.removeEventListener = function (
        type: string,
        listener: EventListenerOrEventListenerObject | null,
        options?: boolean | EventListenerOptions
      ) {
        if (!listener) return origRemove(type, listener, options);
        const capture = typeof options === 'boolean' ? options : Boolean(options?.capture);
        const key = `${type}:${capture ? '1' : '0'}`;
        const bucket = listenerRegistry.get(target)?.get(key);
        const entry = bucket?.get(listener);
        if (entry) {
          bucket?.delete(listener);
          globalListeners -= 1;
          return origRemove(type, entry.actual, options);
        }
        return origRemove(type, listener, options);
      };
    };

    patchTarget(window);
    patchTarget(document);

    const activeIntervals = new Set<number>();
    const origSetInterval = window.setInterval.bind(window);
    const origClearInterval = window.clearInterval.bind(window);
    window.setInterval = ((...args: Parameters<typeof window.setInterval>) => {
      const id = origSetInterval(...args);
      activeIntervals.add(id);
      return id;
    }) as typeof window.setInterval;
    window.clearInterval = ((id?: number) => {
      if (id !== undefined) activeIntervals.delete(id);
      return origClearInterval(id);
    }) as typeof window.clearInterval;

    let computedStyleCalls = 0;
    const origGetComputedStyle = window.getComputedStyle.bind(window);
    window.getComputedStyle = ((...args: Parameters<typeof window.getComputedStyle>) => {
      computedStyleCalls += 1;
      return origGetComputedStyle(...args);
    }) as typeof window.getComputedStyle;

    (window as unknown as { __whileuiLeakTracker?: LeakTracker }).__whileuiLeakTracker = {
      snapshot: () => ({
        mutationObservers: activeMutation.size,
        resizeObservers: activeResize.size,
        globalListeners,
        intervals: activeIntervals.size,
        dialogs: document.querySelectorAll('[role="dialog"], [role="alertdialog"]').length,
        domNodes: document.querySelectorAll('*').length,
        computedStyleCalls,
      }),
      resetComputedStyle: () => {
        computedStyleCalls = 0;
      },
    };
  });
}

function readSnapshot(page: Page): Promise<LifecycleSnapshot> {
  return page.evaluate(() => {
    const tracker = (window as unknown as { __whileuiLeakTracker?: LeakTracker })
      .__whileuiLeakTracker;
    if (!tracker) throw new Error('Leak tracker was not installed');
    return tracker.snapshot();
  });
}

async function runOverlayCycle(page: Page) {
  // Dialog
  await page.getByRole('button', { name: 'Rename project', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Rename project' })).toBeVisible();
  await waitForAnimations(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Rename project' })).toHaveCount(0);
  await waitForAnimations(page);

  // AlertDialog
  await page.getByRole('button', { name: 'Delete project', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  await waitForAnimations(page);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(0);
  await waitForAnimations(page);

  // Sheet
  await page.getByRole('button', { name: 'Order details', exact: true }).click();
  await expect(page.getByText('Two items · arriving Thursday')).toBeVisible();
  await waitForAnimations(page);
  await page.keyboard.press('Escape');
  await expect(page.getByText('Two items · arriving Thursday')).toHaveCount(0);
  await waitForAnimations(page);

  // Nested Sheet -> Select + Dialog
  await page.getByRole('button', { name: 'Manage regions', exact: true }).click();
  await expect(page.getByText('Choose where to deploy, or remove one.')).toBeVisible();
  await waitForAnimations(page);
  await page.getByRole('combobox', { name: 'Choose a region' }).click();
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toHaveCount(0);
  await page.getByRole('button', { name: 'Remove region', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Remove region?' })).toBeVisible();
  await waitForAnimations(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Remove region?' })).toHaveCount(0);
  await waitForAnimations(page);
  await page.keyboard.press('Escape');
  await expect(page.getByText('Choose where to deploy, or remove one.')).toHaveCount(0);
  await waitForAnimations(page);

  // DrawerMenu
  await page.getByRole('button', { name: /Open menu/ }).click();
  const drawerFooter = page.getByText('Every screen here is built only from the library.');
  await expect(drawerFooter).toBeVisible();
  await waitForAnimations(page);
  await page.keyboard.press('Escape');
  await expect(drawerFooter).toHaveCount(0);
  await waitForAnimations(page);

  // Popover
  await page.getByRole('button', { name: 'Share', exact: true }).click();
  await expect(page.getByText('Share this board')).toBeVisible();
  await waitForAnimations(page);
  await page.keyboard.press('Escape');
  await expect(page.getByText('Share this board')).toHaveCount(0);
  await waitForAnimations(page);

  // DropdownMenu
  await page.getByRole('button', { name: 'Workspace', exact: true }).click();
  await expect(page.getByRole('menu')).toBeVisible();
  await waitForAnimations(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await waitForAnimations(page);
}

/**
 * Overlays create DOM observers, global listeners and portal containers on the web.
 * Opening and closing them repeatedly must return every live handle count to its baseline
 * — catching regressions such as React 19 ref cleanups dropped by react-native-web's mergeRefs.
 */
test('repeated overlay open/close cycles leak no observers, global listeners, intervals or DOM nodes', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await installLeakTracker(page);
  await openShowcase(page);
  await openCategory(page, 'Overlays');

  // Warm up once so lazy portal roots and one-time global subscriptions settle.
  await runOverlayCycle(page);
  const baseline = await readSnapshot(page);

  for (let i = 0; i < 3; i += 1) {
    await runOverlayCycle(page);
  }
  const after = await readSnapshot(page);

  expect(after.mutationObservers, 'active MutationObservers leaked').toBe(
    baseline.mutationObservers
  );
  expect(after.resizeObservers, 'active ResizeObservers leaked').toBe(baseline.resizeObservers);
  expect(after.globalListeners, 'active window/document listeners leaked').toBe(
    baseline.globalListeners
  );
  expect(after.intervals, 'active setInterval handles leaked').toBe(baseline.intervals);
  expect(after.dialogs, 'stale dialog nodes left in the DOM').toBe(0);
  expect(after.domNodes, 'live DOM node count grew across overlay cycles').toBe(baseline.domNodes);
});

/**
 * With `WhileUIProvider`'s default `shareThemeTokens = true`, typing into a controlled input
 * on a dense screen must not trigger per-component `getComputedStyle` theme reads on stock
 * Uniwind. Without shared theme tokens, 11 keystrokes trigger hundreds of style reads.
 */
test('typing into a controlled form input does not trigger a getComputedStyle storm', async ({
  page,
}) => {
  await installLeakTracker(page);
  await openShowcase(page);
  await openCategory(page, 'Forms');

  const input = page.getByRole('textbox', { name: 'Full name' });
  await input.click();

  await page.evaluate(() => {
    const tracker = (window as unknown as { __whileuiLeakTracker?: LeakTracker })
      .__whileuiLeakTracker;
    tracker?.resetComputedStyle();
  });

  await input.pressSequentially('Noor Haddad');
  await expect(input).toHaveValue('Noor Haddad');

  const after = await readSnapshot(page);
  expect(
    after.computedStyleCalls,
    `expected shared theme tokens to avoid getComputedStyle reads while typing, saw ${after.computedStyleCalls}`
  ).toBeLessThan(50);
});
