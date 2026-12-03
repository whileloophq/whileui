import { expect, test, type Locator } from '@playwright/test';
import { CATEGORIES, openCategory, openShowcase } from './showcase';

/**
 * A component can throw during render and leave the rest of the page looking fine. The
 * `Select` did exactly that for an unknown length of time: every style array it passed
 * was spread into `{ 0: …, 1: … }` by the web primitive's Slot, the numeric keys hit the
 * DOM as indexed style properties, and it threw. The component rendered nothing at all.
 *
 * Thirty-two browser tests passed throughout, because none of them touched a Select and
 * the axe ratchet only asserts an upper bound — a component that vanishes reports fewer
 * violations, not more.
 *
 * So: no uncaught error on any screen, and the one component that was broken has to
 * actually be there.
 */
/**
 * The first paint, timed. With expo-font 58.0.8 a web font load never settled in WebKit, so
 * an app that waits for its fonts, as the catalog does, stayed blank for the loader's 12 s
 * timeout, or for good if it waits for success only. Every other spec waits 30 s for its
 * first control and would have passed the slow case.
 */
test('paints its first screen within five seconds', async ({ page }) => {
  const start = Date.now();
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Publish', exact: true }).first()).toBeVisible({
    timeout: 5_000,
  });
  expect(Date.now() - start).toBeLessThan(5_000);
});

test.describe('runtime integrity', () => {
  for (const category of CATEGORIES) {
    test(`${category} renders without an uncaught error`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));

      await openShowcase(page);
      await openCategory(page, category);

      expect(errors, `uncaught errors on ${category}:\n  ${errors.join('\n  ')}`).toEqual([]);
    });
  }

  test('Select renders as a real control, not a collapsed box', async ({ page }) => {
    await openShowcase(page);
    await openCategory(page, 'Controls');

    const trigger = page.getByRole('combobox', { name: /Choose a language/ }).first();
    await expect(trigger).toBeVisible();

    // It collapsed to 24px with no padding when its styles were being dropped. The
    // platform minimum for a touch control is 44.
    const box = await trigger.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});

/**
 * The Select had no interaction coverage at all, which is how it stayed broken on web
 * while 32 browser tests passed. Opening it and choosing something is the cheapest
 * assertion that would have caught both the render failure and a see-through panel.
 */
/**
 * A locator's box once the layout has stopped moving. A viewport change re-lays the page
 * (two columns to one), so a box read straight after it can catch the trigger mid-change.
 */
async function settledBox(locator: Locator) {
  let previous: Awaited<ReturnType<Locator['boundingBox']>> = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    const box = await locator.boundingBox();
    if (
      box &&
      previous &&
      box.x === previous.x &&
      box.width === previous.width &&
      box.height === previous.height
    ) {
      return box;
    }
    previous = box;
    await locator.page().waitForTimeout(100);
  }
  return previous;
}

test.describe('Select', () => {
  test.beforeEach(async ({ page }) => {
    await openShowcase(page);
    await openCategory(page, 'Controls');
  });

  test('opens, offers options and takes a choice', async ({ page }) => {
    const trigger = page.getByRole('combobox', { name: /Choose a language/ }).first();
    await trigger.click();

    await expect(page.getByRole('option').first()).toBeVisible();

    await page
      .getByRole('option', { name: /Español/ })
      .first()
      .click();

    await expect(page.getByRole('option')).toHaveCount(0);
    await expect(page.getByRole('combobox', { name: /Español/ }).first()).toBeVisible();
  });

  // The primitive forced `role="button"` on a trigger Radix gives combobox attributes,
  // and axe failed every Select on `aria-allowed-attr`. As a combobox it names itself
  // from its FormLabel and its text, and the listbox takes the trigger's name.
  test('is a named combobox, and its listbox works from the keyboard', async ({ page }) => {
    // Radix hides everything outside an open list from assistive technology, the trigger
    // included, so the locator has to reach hidden elements to read its state.
    const trigger = page.getByRole('combobox', {
      name: 'Language Choose a language',
      exact: true,
      includeHidden: true,
    });
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');

    await trigger.focus();
    await page.keyboard.press('Enter');
    const listbox = page.getByRole('listbox', { name: 'Language Choose a language' });
    await expect(listbox).toBeVisible();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(page.getByRole('option', { name: 'English' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('option', { name: 'Español' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(trigger).toBeFocused();

    // Typeahead inside the open list, then Enter takes the focused option.
    await page.keyboard.press('ArrowDown');
    await expect(listbox).toBeVisible();
    await page.keyboard.type('Fr');
    await expect(page.getByRole('option', { name: 'Français' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('listbox')).toHaveCount(0);
    await expect(
      page.getByRole('combobox', { name: 'Language Français', exact: true })
    ).toBeFocused();
  });

  // The web primitive reports a choice as `{ value, label: value }`; the owner stored
  // `fr` as the label, and an agent reading the trigger was told `fr`, not `Français`.
  test('reports a choice by its label, to its owner and to an agent', async ({ page }) => {
    await page
      .getByRole('combobox', { name: /Choose a language/ })
      .first()
      .click();
    await page.getByRole('option', { name: 'Français' }).click();
    await expect(page.getByRole('listbox')).toHaveCount(0);

    const trigger = await page.evaluate(() =>
      (
        window as unknown as {
          __agent: {
            snapshot: () => { kind: string; label?: string; state: Record<string, unknown> }[];
          };
        }
      ).__agent
        .snapshot()
        .find((control) => control.kind === 'select' && control.label === 'Language')
    );
    expect(trigger?.state).toMatchObject({ value: 'Français' });
  });

  test('its panel is opaque, not see-through', async ({ page }) => {
    await page
      .getByRole('combobox', { name: /Choose a language/ })
      .first()
      .click();
    await expect(page.getByRole('option').first()).toBeVisible();

    // `--color-popover` once carried alpha, so page content read straight through an
    // open dropdown. A floating surface has to be opaque; glass belongs to the
    // explicitly frosted variants, which supply a blur behind themselves.
    const alpha = await page
      .getByRole('listbox')
      .first()
      .evaluate((el) => {
        let node: Element | null = el;
        while (node) {
          const bg = getComputedStyle(node).backgroundColor;
          if (bg !== 'rgba(0, 0, 0, 0)') {
            // `rgb(r, g, b)` is opaque; `rgba(r, g, b, a)` carries its alpha last. The
            // previous pattern read the blue channel of an opaque colour as its alpha.
            const channels = /^rgba?\(([^)]+)\)$/
              .exec(bg)?.[1]
              .split(/[\s,/]+/)
              .map(Number);
            return channels?.length === 4 ? channels[3] : 1;
          }
          node = node.parentElement;
        }
        return 1;
      });

    expect(alpha).toBe(1);
  });

  test('focused options use the subtle interaction state', async ({ page }) => {
    await page
      .getByRole('combobox', { name: /Choose a language/ })
      .first()
      .click();

    const option = page.getByRole('option').first();
    await expect(option).toBeFocused();

    const colors = await option.evaluate((element) => {
      const probe = document.createElement('div');
      probe.style.backgroundColor = 'var(--color-state-hover)';
      probe.style.color = 'var(--color-foreground)';
      document.body.appendChild(probe);

      const actual = getComputedStyle(element);
      const expected = getComputedStyle(probe);
      const result = {
        background: actual.backgroundColor,
        expectedBackground: expected.backgroundColor,
        foreground: actual.color,
        expectedForeground: expected.color,
      };
      probe.remove();
      return result;
    });

    expect(colors.background).toBe(colors.expectedBackground);
    expect(colors.foreground).toBe(colors.expectedForeground);
  });

  test('long values truncate without displacing the chevron', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });

    const trigger = page.getByRole('combobox', { name: /Choose a country/ }).first();
    const initialHeight = (await settledBox(trigger))?.height ?? 0;
    await trigger.click();
    await page.getByRole('option', { name: 'Saint Vincent and the Grenadines' }).click();

    const selectedTrigger = page
      .getByRole('combobox', { name: /Saint Vincent and the Grenadines/ })
      .first();
    const value = selectedTrigger.getByTestId('select-value');
    const chevron = selectedTrigger.getByTestId('select-chevron');
    const [triggerBox, valueBox, chevronBox] = await Promise.all([
      selectedTrigger.boundingBox(),
      value.boundingBox(),
      chevron.boundingBox(),
    ]);

    expect(triggerBox?.height ?? 0).toBeLessThanOrEqual(initialHeight + 1);
    expect(valueBox?.x ?? 0).toBeGreaterThanOrEqual(triggerBox?.x ?? 0);
    expect((valueBox?.x ?? 0) + (valueBox?.width ?? 0)).toBeLessThanOrEqual(
      (chevronBox?.x ?? 0) - 1
    );
    expect((chevronBox?.x ?? 0) + (chevronBox?.width ?? 0)).toBeLessThanOrEqual(
      (triggerBox?.x ?? 0) + (triggerBox?.width ?? 0)
    );

    await expect(value).toHaveCSS('overflow', 'hidden');
  });

  test('its panel and long options stay inside a mobile viewport', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });

    const trigger = page.getByRole('combobox', { name: /Choose a country/ }).first();
    const triggerBox = await settledBox(trigger);
    await trigger.click();

    const panel = page.getByRole('listbox').first();
    const longOption = page.getByRole('option', {
      name: 'Saint Vincent and the Grenadines',
    });
    await expect(longOption).toBeVisible();

    const [panelBox, optionBox] = await Promise.all([
      panel.boundingBox(),
      longOption.boundingBox(),
    ]);

    expect(panelBox?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((panelBox?.x ?? 0) + (panelBox?.width ?? 0)).toBeLessThanOrEqual(320);
    expect(optionBox?.x ?? -1).toBeGreaterThanOrEqual(panelBox?.x ?? 0);
    expect((optionBox?.x ?? 0) + (optionBox?.width ?? 0)).toBeLessThanOrEqual(
      (panelBox?.x ?? 0) + (panelBox?.width ?? 0)
    );
    expect(panelBox?.width ?? 0).toBeCloseTo(triggerBox?.width ?? 0, 0);
  });
});

/**
 * axe cannot check contrast on this app — it reports "background color could not be
 * determined due to a background image" for most of the page, because the showcase
 * paints a backdrop. So the one case that actually failed gets a direct assertion.
 *
 * The Select placeholder rendered in the user-agent default black on a dark surface:
 * measured at 1.2:1, unreadable. Neither `className` nor `style` reached it, because the
 * web build of the primitive's `Value` wraps a Radix span in a `Slot.Text` that drops
 * React Native props. We render the text ourselves now.
 */
test('Select placeholder meets AA contrast', async ({ page }) => {
  await openShowcase(page);
  await openCategory(page, 'Controls');

  const ratio = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    const resolve = (css: string): number[] => {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = css;
      ctx.fillRect(0, 0, 1, 1);
      const d = ctx.getImageData(0, 0, 1, 1).data;
      return [d[0], d[1], d[2], d[3] / 255];
    };
    const over = (fg: number[], bg: number[]) =>
      [0, 1, 2].map((i) => Math.round(fg[i] * fg[3] + bg[i] * (1 - fg[3]))).concat(1);
    const luminance = (c: number[]) => {
      const ch = (v: number) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * ch(c[0]) + 0.7152 * ch(c[1]) + 0.0722 * ch(c[2]);
    };

    const el = [...document.querySelectorAll('*')].find(
      (e) => e.textContent?.trim() === 'Choose a language' && e.children.length === 0
    );
    if (!el) return 0;

    // Composite the translucent surface stack down to an opaque colour.
    const stack: number[][] = [];
    let node: Element | null = el.parentElement;
    while (node) {
      const c = resolve(getComputedStyle(node).backgroundColor);
      if (c[3] > 0) stack.push(c);
      node = node.parentElement;
    }
    let bg = stack.length ? stack[stack.length - 1] : [0, 0, 0, 1];
    for (let i = stack.length - 2; i >= 0; i--) bg = over(stack[i], bg);

    const fg = over(resolve(getComputedStyle(el).color), bg);
    const [hi, lo] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
    return (hi + 0.05) / (lo + 0.05);
  });

  expect(ratio).toBeGreaterThanOrEqual(4.5);
});
