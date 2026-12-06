import { expect, test } from '@playwright/test';
import { expectNoAxeViolations, openApp } from '../../../e2e/smoke';

const URL = 'http://localhost:8095';

test.describe('Meridian', () => {
  test('takes the assistant’s offers and they land on the plan', async ({ page }) => {
    const errors = await openApp(page, URL, (p) =>
      p.getByRole('button', { name: 'Use this order' })
    );
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Use this order' }).click();
    await expect(page.getByText('Monday is updated')).toBeVisible();

    await page.getByRole('button', { name: 'Ask Meridian' }).click();
    await expect(page).toHaveURL(/\/assistant$/);
    await page.getByRole('button', { name: 'Suggestion: Find dinner near the hotel' }).click();
    await page
      .getByRole('button', { name: /^O Pátio/ })
      .first()
      .click();
    await page.getByRole('button', { name: 'Hold the table' }).click();
    await expect(page.getByText('Table for 2 at 20:00')).toBeVisible();
    await expect(page.getByText(/Table held · Sun 13, 20:00/).first()).toBeVisible();
    await expectNoAxeViolations(page);

    await page.getByRole('button', { name: 'Back' }).first().click();
    await expect(page).toHaveURL(`${URL}/`);
    await expect(page.getByText(/Sun 13 Dec · 20:00/).first()).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('fills a booking on screen, then leaves the hold to the person', async ({ page }) => {
    const errors = await openApp(page, URL, (p) => p.getByRole('button', { name: 'Ask Meridian' }));
    await page.getByRole('button', { name: 'Ask Meridian' }).click();
    await page.getByRole('button', { name: 'Suggestion: Hold O Pátio for three at 20:30' }).click();

    // Meridian presses O Pátio and sets the sheet through the bridge, as any agent would.
    await expect(page.getByText('Meridian filled this in')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('radio', { name: '3', exact: true })).toBeChecked({
      timeout: 10_000,
    });
    await expect(page.getByRole('radio', { name: '20:30' })).toBeChecked({ timeout: 10_000 });
    await expectNoAxeViolations(page);

    // Holding is marked agentConfirm, so the bridge refused it: the sheet waits for a tap.
    await page.getByRole('button', { name: 'Hold the table' }).click();
    await expect(page.getByText('Table for 3 at 20:30')).toBeVisible();
    await expect(page.getByText('Held by you.')).toBeVisible();

    expect(errors).toEqual([]);
  });
});
