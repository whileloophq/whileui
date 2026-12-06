import { expect, test } from '@playwright/test';
import { expectNoAxeViolations, openApp } from '../../../e2e/smoke';

const URL = 'http://localhost:8093';

test.describe('Ledgerline', () => {
  test('edits a budget, refuses a bad one, and follows an insight back', async ({ page }) => {
    const errors = await openApp(page, URL, (p) => p.getByRole('tab', { name: 'Budgets' }));
    await expectNoAxeViolations(page);

    await page.getByRole('tab', { name: 'Budgets' }).click();
    await expect(page).toHaveURL(/\/budgets$/);
    await page
      .getByRole('button', { name: /^Dining/ })
      .first()
      .click();
    const sheet = page.getByRole('dialog', { name: 'Dining budget' });
    await expect(sheet).toBeVisible();
    await expectNoAxeViolations(page);

    const limit = sheet.getByRole('textbox', { name: 'Monthly limit' });
    await limit.fill('0');
    await sheet.getByRole('button', { name: 'Save budget' }).click();
    await expect(sheet.getByText('Enter a monthly limit above $0.')).toBeVisible();
    await limit.fill('450');
    await sheet.getByRole('button', { name: 'Save budget' }).click();
    await expect(page.getByText('Dining budget is now $450')).toBeVisible();
    await expect(page.getByText(/\$293 of \$450/).first()).toBeVisible();

    await page.getByRole('tab', { name: 'Insights' }).click();
    await page
      .getByRole('button', { name: /Dining is down/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/category\/dining$/);
    await expect(page.getByText(/spent of \$450/).first()).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/\/insights$/);

    expect(errors).toEqual([]);
  });
});
