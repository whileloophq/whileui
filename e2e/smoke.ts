import AxeBuilder from '@axe-core/playwright';
import { expect, type Locator, type Page } from '@playwright/test';
import { waitForAnimations, waitForStillStyles } from './showcase';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * What a web export owes: a first screen inside five seconds, no uncaught or console error
 * on the way, and no axe violation. The made-up apps use it, and so do the catalog's specs
 * and the Vite fixture's; the apps hold to zero, not to an allowance.
 */
export async function openApp(page: Page, url: string, firstScreen: (page: Page) => Locator) {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  const start = Date.now();
  await page.goto(url);
  await expect(firstScreen(page).first()).toBeVisible({ timeout: 5_000 });
  expect(Date.now() - start).toBeLessThan(5_000);
  return errors;
}

export async function expectNoAxeViolations(page: Page) {
  // An entrance still fading in reads as low contrast; measure the settled screen.
  await waitForAnimations(page);
  await waitForStillStyles(page);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  const summary = violations.map((v) => `${v.id}(${v.nodes.length}) ${v.help}`).join('\n  ');
  expect(violations, `axe violations:\n  ${summary}`).toEqual([]);
}
