import { expect, test } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

test('custom digest chips and cards expose independent checked states', async ({ page }) => {
  await openShowcase(page);
  await openCategory(page, 'Controls');

  const tuesday = page.getByRole('checkbox', { name: 'Tuesday' });
  const thursday = page.getByRole('checkbox', { name: 'Thursday' });
  await expect(tuesday).toBeChecked();
  await thursday.focus();
  await page.keyboard.press('Space');
  await expect(thursday).toBeChecked();
  await expect(tuesday).toBeChecked();

  const trigger = page.getByRole('button', { name: 'Choose digest topics' });
  await trigger.click();
  const sheet = page.getByRole('dialog', { name: 'Digest topics' });
  await expect(sheet.getByRole('checkbox', { name: 'Member offers' })).toBeDisabled();
  await sheet.getByRole('checkbox', { name: 'Studio stories' }).click();
  await expect(sheet.getByRole('checkbox', { name: 'Studio stories' })).toBeChecked();
  await sheet.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByText('2 topics selected')).toBeVisible();
  await trigger.click();
  await expect(sheet.getByRole('checkbox', { name: 'Studio stories' })).toBeChecked();
});
