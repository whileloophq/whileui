import { expect, test, type Page } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

const PIECES = ['Platters', 'Nesting bowls', 'Mugs', 'Test tiles'];

async function openKiln(page: Page) {
  await openShowcase(page);
  await openCategory(page, 'Lists');
  const grip = page.getByRole('button', { name: 'Reorder Platters' });
  await grip.scrollIntoViewIfNeeded();
  return grip;
}

/** The pieces in the order the page draws them, top to bottom. */
async function order(page: Page) {
  const tops = await Promise.all(
    PIECES.map(async (name) => ({
      name,
      top: (await page.getByText(name, { exact: true }).boundingBox())!.y,
    }))
  );
  return tops.sort((a, b) => a.top - b.top).map(({ name }) => name);
}

test('a drag on a grip carries the piece down the order', async ({ page }) => {
  const grip = await openKiln(page);
  const from = (await grip.boundingBox())!;
  const target = (await page.getByRole('button', { name: 'Reorder Mugs' }).boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2, target.y + target.height * 0.8, { steps: 20 });
  await page.mouse.up();
  await expect.poll(() => order(page)).toEqual(['Nesting bowls', 'Mugs', 'Platters', 'Test tiles']);
});

// The arrows on a focused grip move its piece; focus goes with it, and the move is
// announced, so a keyboard and a screen reader both know where it landed.
test('the arrow keys move a piece, and focus and the announcement follow', async ({ page }) => {
  const grip = await openKiln(page);
  await grip.focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => order(page)).toEqual(['Nesting bowls', 'Platters', 'Mugs', 'Test tiles']);
  await expect(page.getByRole('button', { name: 'Reorder Platters' })).toBeFocused();
  await expect(page.getByText('Platters, position 2 of 4')).toBeAttached();
  await page.keyboard.press('ArrowUp');
  await expect.poll(() => order(page)).toEqual(PIECES);
});

test('an agent moves a piece by index', async ({ page }) => {
  await openKiln(page);
  const outcome = await page.evaluate(() =>
    (
      window as unknown as {
        __agent: { act: (steps: unknown[]) => Promise<{ ok: boolean }> };
      }
    ).__agent.act([{ label: 'Kiln loading order', action: 'move', args: ['tiles', 0] }])
  );
  expect(outcome.ok).toBe(true);
  await expect.poll(() => order(page)).toEqual(['Test tiles', 'Platters', 'Nesting bowls', 'Mugs']);
});
