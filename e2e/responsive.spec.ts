import { expect, test } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

/**
 * `docs/architecture.md` > Platform contract promises working layout across the whole
 * width range, and a sideways scrollbar on a phone is a layout bug. The category strip
 * scrolls horizontally by design, so the check ignores anything inside a clipping ancestor
 * and looks only at content that escapes the page.
 */
const WIDTHS = [320, 390];
const CATEGORIES_UNDER_TEST = ['All Components', 'Controls', 'Layout', 'Chat', 'Lists'];

for (const width of WIDTHS) {
  test.describe(`${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    for (const category of CATEGORIES_UNDER_TEST) {
      test(`${category} does not scroll sideways`, async ({ page }) => {
        await openShowcase(page);
        await openCategory(page, category);

        const result = await page.evaluate(() => {
          const escaped: string[] = [];
          for (const el of document.querySelectorAll('*')) {
            const box = el.getBoundingClientRect();
            if (box.width === 0 || box.right <= innerWidth + 1) continue;

            // Anything inside a clipping or scrolling ancestor is contained by design —
            // the category strip is exactly that.
            let parent = el.parentElement;
            let contained = false;
            while (parent) {
              const overflowX = getComputedStyle(parent).overflowX;
              if (overflowX === 'auto' || overflowX === 'scroll' || overflowX === 'hidden') {
                contained = true;
                break;
              }
              parent = parent.parentElement;
            }
            if (!contained) {
              escaped.push(
                `${el.tagName} to ${Math.round(box.right)}px: ${el.textContent?.trim().slice(0, 30)}`
              );
            }
          }
          return {
            documentWidth: document.documentElement.scrollWidth,
            viewport: innerWidth,
            escaped,
          };
        });

        expect(
          result.escaped,
          `content escaping the viewport:\n  ${result.escaped.join('\n  ')}`
        ).toEqual([]);
        expect(result.documentWidth).toBeLessThanOrEqual(result.viewport);
      });
    }
  });
}

/**
 * The other end of the same promise: on a monitor, a phone-first layout must not stretch
 * edge to edge. `Container` caps it, so this asserts the cap engages.
 */
test.describe('desktop width', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  test('Container caps its content instead of stretching', async ({ page }) => {
    await openShowcase(page);
    await openCategory(page, 'Layout');

    for (const [label, ceiling] of [
      ['size="sm"', 640],
      ['size="lg"', 1100],
    ] as const) {
      const demo = page.getByText(label, { exact: true }).first();
      await expect(demo).toBeVisible();

      // Measure the container itself, not the text node inside it.
      const width = await demo.evaluate((el) => {
        const box = (el.closest('[class]')?.parentElement ?? el).getBoundingClientRect();
        return Math.round(box.width);
      });

      expect(width, `${label} measured ${width}px at a 1512px viewport`).toBeLessThanOrEqual(
        ceiling
      );
    }
  });
});
