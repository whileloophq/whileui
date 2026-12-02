import { expect, test } from '@playwright/test';
import { openApp } from './apps/smoke';

/**
 * `fixtures/vite-smoke` built and running: a build that passes can still render a blank
 * page. It imports the root entry, `./code`, `./markdown`, `./charts`, `./datepicker`,
 * `./core` and `./agent`.
 */
test('renders every entry it imports, with no error on the way', async ({ page }) => {
  const errors = await openApp(page, 'http://localhost:8097', (p) => p.getByText('Pick one'));
  await expect(page.getByText('Rendered through the')).toBeVisible();
  await expect(page.locator('svg').first()).toBeVisible();
  expect(await page.evaluate(() => typeof (window as { __agent?: unknown }).__agent)).toBe(
    'object'
  );
  expect(errors).toEqual([]);
});
