import { expect, test, type Locator, type Page } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

const valueOf = async (thumb: Locator) => Number(await thumb.getAttribute('aria-valuenow'));

async function openFilters(page: Page) {
  await openShowcase(page);
  await openCategory(page, 'Controls');
  const distance = page.getByRole('slider', { name: 'Distance' });
  await distance.scrollIntoViewIfNeeded();
  return distance;
}

// Keys as the WAI-ARIA slider pattern asks, and the caption beside it follows: the value a
// screen reader hears and the one a person reads are the same.
test('a slider steps with the keyboard and stops at its ends', async ({ page }) => {
  const distance = await openFilters(page);
  await expect(distance).toHaveAttribute('aria-valuenow', '5');
  await expect(distance).toHaveAttribute('aria-valuetext', '5 kilometres');

  await distance.focus();
  await page.keyboard.press('ArrowRight');
  await expect(distance).toHaveAttribute('aria-valuenow', '6');
  await page.keyboard.press('PageUp');
  await expect(distance).toHaveAttribute('aria-valuenow', '8');
  await page.keyboard.press('End');
  await expect(distance).toHaveAttribute('aria-valuenow', '25');
  await page.keyboard.press('ArrowRight');
  await expect(distance).toHaveAttribute('aria-valuenow', '25');
  await page.keyboard.press('Home');
  await expect(page.getByText('Within 1 km')).toBeVisible();
});

test('a click on the track moves the thumb there, and a drag carries it', async ({ page }) => {
  const distance = await openFilters(page);
  const track = distance.locator('..');
  const box = (await track.boundingBox())!;
  const middle = box.y + box.height / 2;

  await page.mouse.click(box.x + box.width * 0.9, middle);
  await expect.poll(() => valueOf(distance)).toBeGreaterThan(20);

  const at = (await distance.boundingBox())!;
  await page.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.25, middle, { steps: 12 });
  await page.mouse.up();
  await expect.poll(() => valueOf(distance)).toBeLessThan(10);
  await expect(page.getByText(`Within ${await valueOf(distance)} km`)).toBeVisible();
});

test('a range keeps its thumbs in order', async ({ page }) => {
  await openFilters(page);
  const low = page.getByRole('slider', { name: 'Price per class, lowest' });
  const high = page.getByRole('slider', { name: 'Price per class, highest' });
  await low.focus();
  await page.keyboard.press('End');
  await expect(low).toHaveAttribute('aria-valuenow', '60');
  await expect(high).toHaveAttribute('aria-valuenow', '60');
  await expect(page.getByText('$60 – $60')).toBeVisible();
});

test('an agent sets a slider and a range by label', async ({ page }) => {
  await openFilters(page);
  const result = await page.evaluate(() =>
    (
      window as unknown as {
        __agent: { act: (steps: unknown[]) => Promise<{ ok: boolean }> };
      }
    ).__agent.act([
      { label: 'Distance', action: 'set', args: [12] },
      { label: 'Price per class', action: 'set', args: [10, 45] },
    ])
  );
  expect(result.ok).toBe(true);
  await expect(page.getByText('Within 12 km')).toBeVisible();
  await expect(page.getByText('$10 – $45')).toBeVisible();
});

/**
 * Sets Distance through the agent bridge while recording the thumb's left edge every
 * frame for half a second, and returns where it started, ended and passed through.
 */
async function agentMoves(page: Page, to: number) {
  return page.evaluate(async (value) => {
    const thumb = document.querySelector('[role="slider"][aria-label="Distance"]')!;
    const left = () => Math.round(thumb.getBoundingClientRect().left);
    const seen: number[] = [left()];
    const until = performance.now() + 500;
    const recording = new Promise<void>((resolve) => {
      const sample = () => {
        seen.push(left());
        if (performance.now() < until) requestAnimationFrame(sample);
        else resolve();
      };
      requestAnimationFrame(sample);
    });
    const agent = (
      window as unknown as { __agent: { act: (steps: unknown[]) => Promise<{ ok: boolean }> } }
    ).__agent;
    const { ok } = await agent.act([{ label: 'Distance', action: 'set', args: [value] }]);
    await recording;
    return {
      ok,
      start: seen[0]!,
      end: seen.at(-1)!,
      between: seen.filter((x) => x !== seen[0] && x !== seen.at(-1)).length,
    };
  }, to);
}

// An agent's change glides, as a hand moves the thumb, so a person sees what changed; the
// value is the new one at once, so the agent's next step reads it.
test('a thumb an agent sets glides there, and jumps under Reduce Motion', async ({ page }) => {
  const distance = await openFilters(page);
  const glide = await agentMoves(page, 25);
  expect(glide.ok).toBe(true);
  await expect(distance).toHaveAttribute('aria-valuenow', '25');
  expect(glide.end).toBeGreaterThan(glide.start);
  expect(glide.between).toBeGreaterThan(2);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await openFilters(page);
  const jump = await agentMoves(page, 25);
  expect(jump.ok).toBe(true);
  expect(jump.end).toBeGreaterThan(jump.start);
  expect(jump.between).toBe(0);
});
