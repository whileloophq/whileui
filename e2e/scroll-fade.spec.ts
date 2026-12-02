import { expect, test, type Page } from '@playwright/test';
import { openShowcase } from './showcase';

/**
 * `ScrollFade` on the web, through the catalog's category strip: it fades the side with
 * more past it, follows the row as it scrolls, and maps start and end to screen sides by
 * the page's direction. `data-edge-fade` lists the sides the mask fades.
 */
test.use({ viewport: { width: 390, height: 844 } });

/** The strip's scroller: the fading row around a category chip. */
const strip = (page: Page) =>
  page
    .getByText('Controls', { exact: true })
    .first()
    .locator('xpath=ancestor::*[@data-edge-fade][1]');

/** Scrolls the strip all the way toward its end: right in a left-to-right page, left in RTL. */
const scrollToEnd = (page: Page, rtl: boolean) =>
  strip(page).evaluate((node, back) => {
    node.scrollLeft = back ? -node.scrollWidth : node.scrollWidth;
  }, rtl);

test('fades the right while more is to the right, then the left at the end', async ({ page }) => {
  await openShowcase(page);
  await expect(strip(page)).toHaveAttribute('data-edge-fade', 'right');
  expect(await strip(page).evaluate((node) => node.style.getPropertyValue('mask-image'))).toMatch(
    /^linear-gradient/
  );
  await scrollToEnd(page, false);
  await expect(strip(page)).toHaveAttribute('data-edge-fade', 'left');
});

test('fades the left for the end in a right-to-left page', async ({ page }) => {
  // A right-to-left page says so in its HTML, before any script runs.
  await page.route('/', async (route) => {
    const response = await route.fetch();
    const html = (await response.text()).replace(/<html\b/, '<html dir="rtl"');
    await route.fulfill({ response, body: html });
  });
  await openShowcase(page);
  await expect(strip(page)).toHaveAttribute('data-edge-fade', 'left');
  await scrollToEnd(page, true);
  await expect(strip(page)).toHaveAttribute('data-edge-fade', 'right');
});
