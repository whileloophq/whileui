import { expect, test } from '@playwright/test';
import { openCategory, openShowcase } from './showcase';

interface Snapshot {
  ref: string;
  label?: string;
  actions: string[];
  state: { value: string[]; items: { id: string; label: string; selected?: boolean }[] };
}

declare global {
  interface Window {
    __agent: {
      snapshot: () => Snapshot[];
      query: (text: string) => Snapshot[];
      act: (
        steps: { ref?: string; label?: string; action: string; args?: unknown[] }[]
      ) => Promise<{
        ok: boolean;
        results: { ok: boolean; error?: string; state?: Record<string, unknown> }[];
      }>;
    };
  }
}

// The bridge acts on the behavior, not the pixels; the page must still show the result,
// because a state an agent changes and a reader cannot see is a bug.
test('an agent reads and operates the digest through window.__agent', async ({ page }) => {
  await openShowcase(page);
  await openCategory(page, 'Controls');

  const groups = await page.evaluate(() => window.__agent.query('Studio stories'));
  expect(groups).toHaveLength(1);
  const [topics] = groups;
  expect(topics).toMatchObject({ label: 'Digest topics', actions: ['toggle'] });
  expect(topics.state.value).toEqual(['events']);

  const refused = await page.evaluate(
    (ref) => window.__agent.act([{ ref, action: 'toggle', args: ['offers'] }]),
    topics.ref
  );
  expect(refused.results[0]).toMatchObject({ ok: false, error: '"Member offers" is disabled.' });

  // The cards sit in a closed sheet; the behavior answers anyway.
  const done = await page.evaluate(
    (ref) => window.__agent.act([{ ref, action: 'toggle', args: ['stories'] }]),
    topics.ref
  );
  expect(done.ok).toBe(true);
  await expect(page.getByText('2 topics selected')).toBeVisible();

  await page.getByRole('button', { name: 'Choose digest topics' }).click();
  const sheet = page.getByRole('dialog', { name: 'Digest topics' });
  await expect(sheet.getByRole('checkbox', { name: 'Studio stories' })).toBeChecked();
});

// No clicks: the agent opens the tab through the closed drawer and names each field by its
// visible label, in one call, because each step runs after the previous one has rendered.
test('an agent navigates and fills fields without touching the screen', async ({ page }) => {
  await openShowcase(page);

  const typed = await page.evaluate(() =>
    window.__agent.act([
      { label: 'Menu', action: 'select', args: ['forms'] },
      { label: 'Work email', action: 'set', args: ['ana'] },
      { label: 'What was it for?', action: 'set', args: ['Studio rent, split two ways'] },
    ])
  );
  expect(typed.ok).toBe(true);
  // The controlled field went through its owner, so the form validated it.
  await expect(page.getByText('Enter an address with an @ in it.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Work email' })).toHaveValue('ana');
  // The uncontrolled one shows the text and keeps taking keystrokes.
  const notes = page.getByRole('textbox', { name: 'What was it for?' });
  await expect(notes).toHaveValue('Studio rent, split two ways');
  await notes.press('End');
  await notes.pressSequentially('.');
  await expect(notes).toHaveValue('Studio rent, split two ways.');

  const fixed = await page.evaluate(() =>
    window.__agent.act([{ label: 'Work email', action: 'set', args: ['ana@example.com'] }])
  );
  expect(fixed.results[0]).toMatchObject({ ok: true, state: { value: 'ana@example.com' } });
  await expect(page.getByText('Invoices and account alerts go here.')).toBeVisible();
});

// A whole edit: open the sheet, change the name, save, through the bridge alone. The
// screen proves it: the card behind the sheet shows the new name, and the sheet is gone.
test('an agent opens a sheet, edits a field and saves', async ({ page }) => {
  await openShowcase(page);

  const saved = await page.evaluate(() =>
    window.__agent.act([
      { label: 'Menu', action: 'select', args: ['forms'] },
      { label: 'Edit profile', action: 'press' },
      { label: 'Display name', action: 'set', args: ['Ana Lima'] },
      { label: 'Save', action: 'press' },
    ])
  );
  expect(saved.ok).toBe(true);
  // Busy while saving, so a second press is refused rather than saving twice.
  const again = await page.evaluate(() => window.__agent.act([{ label: 'Save', action: 'press' }]));
  expect(again.results[0]).toMatchObject({ ok: false, error: '"Save" is busy.' });
  await expect(page.getByRole('dialog', { name: 'Edit profile' })).toBeHidden();
  await expect(page.getByText('Ana Lima', { exact: true })).toBeVisible();
});

test('an agent opens a PopoverTrigger asChild and activates its close action on web', async ({
  page,
}) => {
  await openShowcase(page);
  await openCategory(page, 'Overlays');

  const opened = await page.evaluate(() =>
    window.__agent.act([{ label: 'Share', action: 'press' }])
  );
  expect(opened.ok).toBe(true);
  await expect(page.getByText('Share this board')).toBeVisible();

  const copied = await page.evaluate(() =>
    window.__agent.act([{ label: 'Popovers and menus > Copy link', action: 'press' }])
  );
  expect(copied.ok).toBe(true);
  await expect(page.getByText('Link copied')).toBeVisible();
});

test('an agent setting an already-checked switch returns unchanged without hanging', async ({
  page,
}) => {
  await openShowcase(page);
  await openCategory(page, 'Forms');

  const first = await page.evaluate(() =>
    window.__agent.act([
      { label: 'I agree to the terms and privacy policy', action: 'set', args: [true] },
    ])
  );
  expect(first.ok).toBe(true);

  const second = await page.evaluate(() =>
    window.__agent.act([
      { label: 'I agree to the terms and privacy policy', action: 'set', args: [true] },
    ])
  );
  expect(second.ok).toBe(true);
  expect(second.results[0]).toMatchObject({ ok: true, unchanged: true });
});
