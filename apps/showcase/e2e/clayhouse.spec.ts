import { expect, test } from '@playwright/test';
import { expectNoAxeViolations, openApp } from '../../../e2e/smoke';

const URL = 'http://localhost:8085';

test.describe('Clayhouse', () => {
  test('books studio time and keeps a tab’s state through browser history', async ({ page }) => {
    const errors = await openApp(page, URL, (p) => p.getByText('Clayhouse'));
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Book', exact: true }).first().click();
    const sheet = page.getByRole('dialog', { name: 'Book studio time' });
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: /27/ }).first().click();
    await sheet.getByRole('button', { name: 'Book', exact: true }).click();
    await expect(page.getByText('Booked')).toBeVisible();

    await page.getByRole('tab', { name: 'Glazes' }).click();
    await expect(page).toHaveURL(/\/glazes$/);
    await page.getByPlaceholder(/Search glazes/i).fill('shino');
    await page.getByRole('tab', { name: 'Me' }).click();
    await expect(page).toHaveURL(/\/me$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/glazes$/);
    await expect(page.getByPlaceholder(/Search glazes/i)).toHaveValue('shino');

    expect(errors).toEqual([]);
  });
});
