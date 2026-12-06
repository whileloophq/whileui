import { expect, test } from '@playwright/test';
import { openApp } from './smoke';

/**
 * `fixtures/vite-smoke` built and served, and in Vite's dev server: a build that passes can
 * still render a blank page, and the dev server prebundles and loads differently from a
 * build. It imports the root entry, `./code`, `./markdown`, `./charts`, `./datepicker`,
 * `./core` and `./agent`. The ports are `e2e/playwright.config.ts`'s.
 */
const SERVERS = [
  { name: 'build', url: 'http://localhost:8097' },
  { name: 'dev server', url: 'http://localhost:8098' },
];

for (const { name, url } of SERVERS) {
  test.describe(name, () => {
    test('renders every entry it imports, with no error on the way', async ({ page }) => {
      const errors = await openApp(page, url, (p) => p.getByText('Pick one'));
      await expect(page.getByText('Rendered through the')).toBeVisible();
      await expect(page.locator('svg').first()).toBeVisible();
      expect(await page.evaluate(() => typeof (window as { __agent?: unknown }).__agent)).toBe(
        'object'
      );
      expect(errors).toEqual([]);
    });

    test('styles the components from the theme, as on Expo', async ({ page }) => {
      await openApp(page, url, (p) => p.getByText('Pick one'));
      // A default Button's fill is the theme's primary, set only by its `bg-primary` class:
      // without Tailwind and Uniwind the page still draws, transparent, and passes above.
      const button = page.getByRole('button', { name: 'Tooltip' });
      await expect(button).toHaveCSS('background-color', 'rgb(47, 91, 211)');
      await expect(button.getByText('Tooltip')).not.toHaveCSS('color', 'rgb(0, 0, 0)');
    });

    test('draws the line chart in', async ({ page }) => {
      // The chart's reveal is an animated style. Without Reanimated's worklet plugin it
      // stays at zero width in a build and throws in the dev server.
      await openApp(page, url, (p) => p.getByText('Pick one'));
      const reveal = page.locator('svg clipPath rect').first();
      await expect(reveal).not.toHaveAttribute('width', '0', { timeout: 3_000 });
    });
  });
}
