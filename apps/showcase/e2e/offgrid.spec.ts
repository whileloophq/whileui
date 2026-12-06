import { expect, test } from '@playwright/test';
import { expectNoAxeViolations, openApp } from '../../../e2e/smoke';

const URL = 'http://localhost:8091';

test.describe('OFFGRID', () => {
  test('opens a product, bags it and walks back through browser history', async ({ page }) => {
    const errors = await openApp(page, URL, (p) =>
      p.getByRole('button', { name: /SHELL\/07 PARKA/ })
    );
    await expectNoAxeViolations(page);

    await page
      .getByRole('button', { name: /SHELL\/07 PARKA/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/product\/001$/);
    await expectNoAxeViolations(page);
    await page.getByRole('button', { name: 'Add to bag' }).click();
    await expect(page.getByText('ADDED TO BAG')).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(`${URL}/`);
    await page
      .getByRole('button', { name: /^Bag, \d+ items?$/ })
      .first()
      .click();
    await expect(page).toHaveURL(/\/bag$/);
    await expect(page.getByRole('heading', { name: 'YOUR BAG' })).toBeVisible();
    await expectNoAxeViolations(page);

    expect(errors).toEqual([]);
  });
});
