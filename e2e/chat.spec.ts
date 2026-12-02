import { expect, test, type Page } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

/**
 * `Chat` in the catalog's assistant: where focus goes when the control that had it goes
 * away, and the composer keeping to the conversation's column on a monitor.
 */
const composer = (page: Page) => page.getByRole('textbox').last();
const chip = (page: Page, text: string) =>
  page.getByRole('button', { name: `Suggestion: ${text}` });

test.describe('focus', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('moves to the composer when a chip chosen from the keyboard goes with its row', async ({
    page,
  }) => {
    await openShowcase(page);
    await openCategory(page, 'Chat');
    await composer(page).click();
    await page.keyboard.press('Shift+Tab');
    await expect(chip(page, 'Scale a recipe for six')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(chip(page, 'Scale a recipe for six')).toHaveCount(0);
    await expect(composer(page)).toBeFocused();
  });

  test('stays put after a click on a chip, and moves to the composer on New chat', async ({
    page,
  }) => {
    await openShowcase(page);
    await openCategory(page, 'Chat');
    await chip(page, 'Make it vegetarian').click();
    await expect(chip(page, 'Make it vegetarian')).toHaveCount(0);
    await expect(composer(page)).not.toBeFocused();
    await page.getByRole('button', { name: 'New chat' }).click();
    await expect(composer(page)).toBeFocused();
    await expect(chip(page, 'Make it vegetarian')).toBeVisible();
  });
});

test.describe('desktop width', () => {
  test.use({ viewport: { width: 1512, height: 900 } });

  test('keeps the composer and the suggestions to the conversation column', async ({ page }) => {
    await openShowcase(page);
    await openCategory(page, 'Chat');
    // The column is `max-w-3xl`, 768 pixels.
    const row = chip(page, 'Dinner from leeks and eggs').locator(
      'xpath=ancestor::*[@data-edge-fade][1]'
    );
    for (const part of [row, composer(page)]) {
      const box = await part.boundingBox();
      expect(box?.width).toBeLessThanOrEqual(768);
    }
  });
});
