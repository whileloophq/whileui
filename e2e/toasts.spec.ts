import { expect, test, type Page } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

/**
 * A stack of toasts in a desktop corner, which only a browser lays out. Jest renders no
 * layout and mocks Reanimated's layout animations, so it cannot see a toast that stops
 * following its stack; that happened on the web when a custom entering keyframe ended and
 * Reanimated pinned the toast where it stood.
 */

const GAP = 8;

type Box = { top: number; bottom: number };

/**
 * The stack's toasts, oldest first. A toast behind another is drawn without its words, so
 * they are found by role; the page's own inline toast comes earlier in the document, so
 * the stack is the last `count` of them.
 */
type Stack = { page: Page; count: number };

async function boxesOf({ page, count }: Stack): Promise<Box[]> {
  return page.locator('[role="status"]').evaluateAll(
    (elements, count) =>
      elements.slice(-count).map((element) => {
        const rect = element.getBoundingClientRect();
        return { top: Math.round(rect.top), bottom: Math.round(rect.bottom) };
      }),
    count
  );
}

/** The stack moves on Reanimated's clock, which `getAnimations` does not report. */
async function settledBoxes(toasts: Stack): Promise<Box[]> {
  let last = '';
  for (let tries = 0; tries < 40; tries++) {
    const boxes = await boxesOf(toasts);
    const now = JSON.stringify(boxes);
    if (now === last) return boxes;
    last = now;
    await toasts.page.waitForTimeout(100);
  }
  throw new Error(`The toasts never came to rest: ${last}`);
}

async function raiseThree(page: Page): Promise<Stack> {
  const statuses = page.locator('[role="status"]');
  const before = await statuses.count();
  const trigger = page.getByRole('button', { name: 'Copy link', exact: true });
  // At a person's pace: each toast has arrived before the next, as in use. Raised all at
  // once, they would arrive together and hide a toast left where it arrived.
  for (let count = 1; count <= 3; count++) {
    await trigger.click();
    await expect(statuses).toHaveCount(before + count);
    await settledBoxes({ page, count });
  }
  return { page, count: 3 };
}

async function openStack(page: Page, toasts: Stack) {
  const front = (await settledBoxes(toasts)).at(-1)!;
  await page.mouse.move(page.viewportSize()!.width - 120, (front.top + front.bottom) / 2);
  return settledBoxes(toasts);
}

test.describe('Toast stack', () => {
  test.beforeEach(async ({ page }) => {
    await openShowcase(page);
    await openCategory(page, 'Overlays');
    // The corner stack opens on hover; start with the pointer away from it.
    await page.mouse.move(10, 10);
  });

  test('opens into a list with a gap between each toast, and closes back into its corner', async ({
    page,
  }) => {
    const toasts = await raiseThree(page);
    const closed = await settledBoxes(toasts);
    const height = page.viewportSize()!.height;

    const open = await openStack(page, toasts);
    // The front toast keeps its corner; only the ones behind it move.
    expect(open.at(-1)).toEqual(closed.at(-1));
    for (let index = 1; index < open.length; index++) {
      // Each older toast sits wholly above the one in front of it, a gap apart.
      expect(open[index].top - open[index - 1].bottom).toBeGreaterThanOrEqual(GAP - 2);
      expect(open[index].top - open[index - 1].bottom).toBeLessThanOrEqual(GAP + 2);
    }

    await page.mouse.move(10, 10);
    const reclosed = await settledBoxes(toasts);
    // Back where it started, and on the screen: a pinned toast stayed where the open stack
    // had put it, below the window once the stack shrank.
    expect(reclosed).toEqual(closed);
    for (const box of reclosed) expect(box.bottom).toBeLessThanOrEqual(height);
  });

  test('stays open while the pointer rests between two toasts', async ({ page }) => {
    const toasts = await raiseThree(page);
    const open = await openStack(page, toasts);
    const between = (open.at(-2)!.bottom + open.at(-1)!.top) / 2;

    await page.mouse.move(page.viewportSize()!.width - 120, between, { steps: 4 });
    await page.waitForTimeout(600);

    expect(await settledBoxes(toasts)).toEqual(open);
  });

  test('keeps a toast past the visible three out of reach when the list opens', async ({
    page,
  }) => {
    const views = page.getByRole('button', { name: 'View', exact: true });
    const before = await views.count();
    const statuses = page.locator('[role="status"]');
    const statusesBefore = await statuses.count();
    const trigger = page.getByRole('button', { name: 'Send invoice', exact: true });
    for (let count = 1; count <= 4; count++) {
      await trigger.click();
      await expect(statuses).toHaveCount(statusesBefore + count);
      await settledBoxes({ page, count: Math.min(count, 3) });
    }
    await openStack(page, { page, count: 3 });

    // The oldest has faded out: its words and its action are gone, not merely invisible.
    await expect(views).toHaveCount(before + 3);
    const oldest = statuses.nth(statusesBefore);
    await expect(oldest).toHaveText('');
  });

  test('lets the stack leave after the focused toast is dismissed', async ({ page }) => {
    const statuses = page.locator('[role="status"]');
    const before = await statuses.count();
    const trigger = page.getByRole('button', { name: 'Send invoice', exact: true });
    await trigger.click();
    await trigger.click();
    await expect(statuses).toHaveCount(before + 2);

    // Escape removes the toast holding focus, and a browser fires no blur for it.
    await statuses.last().getByRole('button', { name: 'Dismiss' }).focus();
    await page.keyboard.press('Escape');
    await expect(statuses).toHaveCount(before + 1);
    // The one left keeps its own time, six seconds with an action, then goes.
    await expect(statuses).toHaveCount(before, { timeout: 9_000 });
  });
});
