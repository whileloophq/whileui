import { expect, test, type Page } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

const NAME = 'Rate Saturday’s wheel workshop';

async function openReview(page: Page) {
  await openShowcase(page);
  await openCategory(page, 'Commerce');
  const rating = page.getByRole('slider', { name: NAME });
  await rating.scrollIntoViewIfNeeded();
  return rating;
}

// One control to a keyboard and a screen reader: the arrows, Home and End set it, and it
// says how many stars in words.
test('the keys set a rating, and it says how many stars', async ({ page }) => {
  const rating = await openReview(page);
  await expect(rating).toHaveAttribute('aria-valuetext', 'Not rated');
  await rating.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(rating).toHaveAttribute('aria-valuetext', '2 of 5 stars');
  await page.keyboard.press('End');
  await expect(page.getByText('Wonderful!')).toBeVisible();
  await page.keyboard.press('Home');
  await expect(page.getByText('Tap a star to rate it.')).toBeVisible();
});

test('a click on a star gives that many', async ({ page }) => {
  const rating = await openReview(page);
  const box = (await rating.boundingBox())!;
  // The fourth of five equal cells.
  await page.mouse.click(box.x + box.width * 0.7, box.y + box.height / 2);
  await expect(rating).toHaveAttribute('aria-valuenow', '4');
  await expect(page.getByText('Lovely to hear.')).toBeVisible();
});

test('the average reads as an image named by its value', async ({ page }) => {
  await openReview(page);
  await expect(page.getByRole('img', { name: 'Average rating: 4.5 of 5 stars' })).toBeVisible();
});

test('an agent gives a rating', async ({ page }) => {
  await openReview(page);
  const outcome = await page.evaluate(
    (name) =>
      (
        window as unknown as {
          __agent: { act: (steps: unknown[]) => Promise<{ ok: boolean }> };
        }
      ).__agent.act([{ label: name, action: 'set', args: [3] }]),
    NAME
  );
  expect(outcome.ok).toBe(true);
  await expect(page.getByText('Glad it was useful.')).toBeVisible();
});
