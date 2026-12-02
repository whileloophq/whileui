import { expect, test, type Page } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

async function openInbox(page: Page) {
  await openShowcase(page);
  await openCategory(page, 'Lists');
  const first = page.getByText('Your bisque load is out and cooling.');
  await first.scrollIntoViewIfNeeded();
  return first;
}

// A mouse drag is the web's swipe: the row slides, its buttons show, and a short drag
// springs back. Delete then Undo brings the message back.
test('a swipe reveals the trailing action, and Undo restores the deleted row', async ({ page }) => {
  const message = await openInbox(page);
  const box = (await message.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width * 0.8, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.1, y, { steps: 15 });
  await page.mouse.up();

  const remove = page.getByRole('button', { name: 'Delete' }).first();
  await expect(remove).toBeInViewport();
  await remove.click();
  await expect(message).toBeHidden();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('Your bisque load is out and cooling.')).toBeVisible();
});

// No swipe on a keyboard: Tab reaches the buttons, and the row slides open as one takes
// focus, so focus is never on a hidden button.
test('tabbing onto an action opens its side, and Enter runs it', async ({ page }) => {
  await openInbox(page);
  const archive = page.getByRole('button', { name: 'Archive' }).first();
  await archive.focus();
  await expect(archive).toBeInViewport();
  await page.keyboard.press('Enter');
  await expect(page.getByText('1 archived')).toBeVisible();
  await expect(page.getByText('Your bisque load is out and cooling.')).toBeHidden();
});

test('an agent runs a row’s action by label', async ({ page }) => {
  await openInbox(page);
  const outcome = await page.evaluate(() =>
    (
      window as unknown as {
        __agent: { act: (steps: unknown[]) => Promise<{ ok: boolean }> };
      }
    ).__agent.act([
      {
        label: 'Inês: Can I take your Thursday wheel slot?',
        action: 'delete',
      },
    ])
  );
  expect(outcome.ok).toBe(true);
  await expect(page.getByText('Can I take your Thursday wheel slot?')).toBeHidden();
  await expect(page.getByText('Message deleted')).toBeVisible();
});
