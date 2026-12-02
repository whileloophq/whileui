import { expect, test, type Locator, type Page } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

const valueOf = async (thumb: Locator) => Number(await thumb.getAttribute('aria-valuenow'));

async function openFilters(page: Page) {
  await openShowcase(page);
  await openCategory(page, 'Controls');
  const distance = page.getByRole('slider', { name: 'Distance' });
  await distance.scrollIntoViewIfNeeded();
  return distance;
}

// Keys as the WAI-ARIA slider pattern asks, and the caption beside it follows: the value a
// screen reader hears and the one a person reads are the same.
test('a slider steps with the keyboard and stops at its ends', async ({ page }) => {
  const distance = await openFilters(page);
  await expect(distance).toHaveAttribute('aria-valuenow', '5');
  await expect(distance).toHaveAttribute('aria-valuetext', '5 kilometres');

  await distance.focus();
  await page.keyboard.press('ArrowRight');
  await expect(distance).toHaveAttribute('aria-valuenow', '6');
  await page.keyboard.press('PageUp');
  await expect(distance).toHaveAttribute('aria-valuenow', '8');
  await page.keyboard.press('End');
  await expect(distance).toHaveAttribute('aria-valuenow', '25');
  await page.keyboard.press('ArrowRight');
  await expect(distance).toHaveAttribute('aria-valuenow', '25');
  await page.keyboard.press('Home');
  await expect(page.getByText('Within 1 km')).toBeVisible();
});

test('a click on the track moves the thumb there, and a drag carries it', async ({ page }) => {
  const distance = await openFilters(page);
  const track = distance.locator('..');
  const box = (await track.boundingBox())!;
  const middle = box.y + box.height / 2;

  await page.mouse.click(box.x + box.width * 0.9, middle);
  await expect.poll(() => valueOf(distance)).toBeGreaterThan(20);

  const at = (await distance.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.25, middle, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => valueOf(distance)).toBeLessThan(10);
  await expect(page.getByText(`Within ${await valueOf(distance)} km`)).toBeVisible();
});

test('a range keeps its thumbs in order', async ({ page }) => {
  await openFilters(page);
  const low = page.getByRole('slider', { name: 'Price per class, lowest' });
  const high = page.getByRole('slider', { name: 'Price per class, highest' });
  await low.focus();
  await page.keyboard.press('End');
  await expect(low).toHaveAttribute('aria-valuenow', '60');
  await expect(high).toHaveAttribute('aria-valuenow', '60');
  await expect(page.getByText('$60 – $60')).toBeVisible();
});

test('an agent sets a slider and a range by label', async ({ page }) => {
  await openFilters(page);
  const result = await page.evaluate(() =>
    (
      window as unknown as {
        __agent: { act: (steps: unknown[]) => Promise<{ ok: boolean }> };
      }
    ).__agent.act([
      { label: 'Distance', action: 'set', args: [12] },
      { label: 'Price per class', action: 'set', args: [10, 45] },
    ])
  );
  expect(result.ok).toBe(true);
  await expect(page.getByText('Within 12 km')).toBeVisible();
  await expect(page.getByText('$10 – $45')).toBeVisible();
});
