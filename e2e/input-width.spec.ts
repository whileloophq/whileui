import { expect, test } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

// A browser's input keeps an intrinsic width from its character count, so a field set at a
// display size, such as an amount, grew past its row and scrolled the screen sideways in a
// consuming app. The field must shrink to the row whatever its text size.
test('a field at a display size stays inside its row', async ({ page }) => {
  await openShowcase(page);
  await openCategory(page, 'Forms');
  const field = page.getByRole('textbox', { name: 'Work email' });
  await field.scrollIntoViewIfNeeded();
  await field.evaluate((input) => {
    (input as HTMLInputElement).style.fontSize = '64px';
  });
  const row = field.locator('xpath=..');
  const [inner, outer] = await Promise.all([field.boundingBox(), row.boundingBox()]);
  expect(inner!.x + inner!.width).toBeLessThanOrEqual(outer!.x + outer!.width + 0.5);
});
