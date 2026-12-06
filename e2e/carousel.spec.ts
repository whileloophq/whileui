import { expect, test, type Page } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

async function openCarousel(page: Page) {
  await openShowcase(page);
  await openCategory(page, 'Commerce');
  const region = page.getByRole('region', { name: 'Featured classes' });
  await region.scrollIntoViewIfNeeded();
  return region;
}

const dot = (page: Page, n: number) => page.getByRole('tab', { name: new RegExp(`^Slide ${n},`) });

/** Whether a slide's title sits inside the carousel's frame, not scrolled off to a side. */
async function showing(page: Page, title: string) {
  const frame = (await page.getByRole('region', { name: 'Featured classes' }).boundingBox())!;
  const box = (await page.getByText(title, { exact: true }).boundingBox())!;
  return box.x >= frame.x - 1 && box.x + box.width <= frame.x + frame.width + 1;
}

test('a dot brings its slide into view and becomes the current tab', async ({ page }) => {
  await openCarousel(page);
  await expect(dot(page, 1)).toHaveAttribute('aria-selected', 'true');
  await dot(page, 3).click();
  await expect(dot(page, 3)).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => showing(page, 'Raku firing day')).toBe(true);
});

test('the carousel viewport scrolls from the keyboard', async ({ page }) => {
  const region = await openCarousel(page);
  const viewport = region.locator('[tabindex="0"]').filter({
    has: page.getByText('Glaze chemistry evening', { exact: true }),
  });
  await viewport.focus();
  await expect(viewport).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => viewport.evaluate((node) => node.scrollLeft)).toBeGreaterThan(0);
});

test('the arrow keys move between dots and Enter chooses one', async ({ page }) => {
  await openCarousel(page);
  await dot(page, 1).focus();
  await page.keyboard.press('ArrowRight');
  await expect(dot(page, 2)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dot(page, 2)).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => showing(page, 'Glaze chemistry evening')).toBe(true);
});

// A trackpad's sideways swipe scrolls the carousel; it snaps to a slide and the dots follow.
test('a sideways swipe snaps to the next slide and the dots follow', async ({ page }) => {
  const region = await openCarousel(page);
  const box = (await region.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 3);
  await page.mouse.wheel(box.width * 0.7, 0);
  await expect(dot(page, 2)).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => showing(page, 'Glaze chemistry evening')).toBe(true);
});

test('an agent moves the carousel by index', async ({ page }) => {
  await openCarousel(page);
  const outcome = await page.evaluate(() =>
    (
      window as unknown as {
        __agent: { act: (steps: unknown[]) => Promise<{ ok: boolean }> };
      }
    ).__agent.act([{ label: 'Featured classes', action: 'go', args: [2] }])
  );
  expect(outcome.ok).toBe(true);
  await expect(dot(page, 3)).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => showing(page, 'Raku firing day')).toBe(true);
});
