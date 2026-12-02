import { expect, test } from '@playwright/test';
import { clippedText } from '../scripts/control-audit.mjs';
import { CATEGORIES, openCategory, openShowcase, waitForAnimations } from './showcase';

/**
 * No word is cut by the edge of the box it sits in, in any look, at phone or tablet
 * width. A scrolling row may cut at a side only while it fades there. A category strip
 * that cut "Overlays" to "Over" at a pill's rounded edge, in every look, is why.
 */
test('the check finds a cut word, and excuses a cut only at a side the row fades', async ({
  page,
}) => {
  const row = (id: string, fades: string) =>
    `<div data-testid="${id}" data-edge-fade="${fades}" style="width:80px;overflow-x:auto;white-space:nowrap">Categories everywhere</div>`;
  await page.setContent(
    `<div style="width:80px;overflow:hidden;white-space:nowrap">Overlays and more</div>${row('fades-right', 'right')}${row('fades-left', 'left')}`
  );
  const cuts = await page.evaluate(clippedText, {});
  expect(cuts).toEqual([
    expect.stringMatching(/^"Overlays and more" cut at the right by \d+px by div$/),
    expect.stringMatching(
      /^"Categories everywhere" cut at the right by \d+px by \[data-testid=fades-left\]$/
    ),
  ]);
});

const LOOKS = ['Paper', 'Atelier', 'Dusk', 'Tungsten', 'Grain', 'Mono', 'Bloom'] as const;
const WIDTHS = [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
] as const;

for (const viewport of WIDTHS) {
  test.describe(`clipped text at ${viewport.width} points`, () => {
    test.use({ viewport });
    for (const look of LOOKS) {
      test(look, async ({ page }) => {
        test.setTimeout(120_000);
        await openShowcase(page);
        await page.getByRole('button', { name: 'Choose a look' }).click();
        await page.getByRole('button', { name: new RegExp(`^${look}\\b`) }).click();
        await page.getByText('Choose a look', { exact: true }).waitFor({ state: 'hidden' });
        await waitForAnimations(page);
        const cuts: string[] = [];
        for (const category of CATEGORIES) {
          await openCategory(page, category);
          for (const cut of await page.evaluate(clippedText, {})) cuts.push(`${category}: ${cut}`);
        }
        expect(cuts).toEqual([]);
      });
    }
  });
}
