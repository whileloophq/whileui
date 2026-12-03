import { expect, test, type Page } from '@playwright/test';
import { CATEGORIES, openCategory, openShowcase } from './showcase';

// What an agent reaches on the exported catalog through `window.__agent`, and what the
// page shows for it. `agent-bridge.spec.ts` covers fields, sheets and saving; this covers
// names, sections, overlays as controls, subscriptions and the order of calls.

interface Control {
  ref: string;
  kind: string;
  label?: string;
  section?: string;
  actions: string[];
  state: Record<string, unknown>;
}

interface Change {
  added: Control[];
  changed: Control[];
  removed: string[];
}

type Step = { ref?: string; label?: string; action: string; args?: unknown[] };
interface ActResult {
  ok: boolean;
  results: { ok: boolean; error?: string; state?: Record<string, unknown>; opened?: string[] }[];
}

interface ReadResult {
  sections: { section?: string; lines: { text: string; heading?: true }[] }[];
  more?: number;
}

const textsOf = (read: ReadResult) =>
  read.sections.flatMap((part) => part.lines.map((line) => line.text));

interface Bridge {
  snapshot: () => Control[];
  query: (text: string) => Control[];
  act: (steps: Step[], options?: { signal?: AbortSignal }) => Promise<ActResult>;
  subscribe: (listener: (change: Change) => void) => () => void;
  read: (options?: { section?: string }) => ReadResult;
}

const bridge = (page: Page) =>
  ({
    snapshot: () =>
      page.evaluate(() => (window as unknown as { __agent: Bridge }).__agent.snapshot()),
    query: (text: string) =>
      page.evaluate((t) => (window as unknown as { __agent: Bridge }).__agent.query(t), text),
    act: (steps: Step[]) =>
      page.evaluate((s) => (window as unknown as { __agent: Bridge }).__agent.act(s), steps),
    read: (section?: string) =>
      page.evaluate(
        (name) => (window as unknown as { __agent: Bridge }).__agent.read({ section: name }),
        section
      ),
  }) as const;

/** A control's name as a step gives it: its section, then its label. */
const nameOf = (control: Control) =>
  [control.section, control.label].filter(Boolean).join(' > ').toLowerCase();

// The claim the rest rests on: on every screen, a step can name every control, and no name
// is ambiguous. A screen reader needs the same names.
test('every control on every catalog screen has a name of its own', async ({ page }) => {
  await openShowcase(page);
  const problems: string[] = [];
  for (const category of CATEGORIES) {
    await openCategory(page, category);
    const controls = await bridge(page).snapshot();
    expect(controls.length, `${category} lists no controls`).toBeGreaterThan(0);
    const byName = new Map<string, Control[]>();
    for (const control of controls) {
      if (!control.label?.trim()) {
        problems.push(`${category}: an unnamed ${control.kind} (${control.ref})`);
        continue;
      }
      byName.set(nameOf(control), [...(byName.get(nameOf(control)) ?? []), control]);
    }
    for (const [name, named] of byName) {
      if (named.length > 1) problems.push(`${category}: "${name}" names ${named.length} controls`);
    }
  }
  expect(problems).toEqual([]);
});

test('a step names a field by its section where two forms share a label', async ({ page }) => {
  await openShowcase(page);
  await openCategory(page, 'Auth');
  const agent = bridge(page);

  const unclear = await agent.act([
    { label: 'Email', action: 'set', args: ['ana@studio.example'] },
  ]);
  expect(unclear.results[0]!.error).toMatch(
    /^"Email" names 3 controls: "Sign in > Email" \(c\d+\), "Create an account > Email" \(c\d+\), "Forgot password > Email" \(c\d+\)\. Name one as written here, or use its ref\.$/
  );

  const done = await agent.act([
    { label: 'Sign in > Email', action: 'set', args: ['ana@studio.example'] },
    { label: 'Create an account > Email', action: 'set', args: ['kenji@studio.example'] },
    { label: 'Sign in > Email', action: 'expect', args: [{ value: 'ana@studio.example' }] },
  ]);
  expect(done.ok).toBe(true);
  // The page shows each value in its own form, named by its label for a screen reader too.
  const emails = page.getByRole('textbox', { name: 'Email', exact: true });
  await expect(emails.nth(0)).toHaveValue('ana@studio.example');
  await expect(emails.nth(1)).toHaveValue('kenji@studio.example');
  await expect(emails.nth(2)).toHaveValue('');
});

test('an open sheet is a control: its title, its description, and dismiss', async ({ page }) => {
  await openShowcase(page);
  const agent = bridge(page);
  expect((await agent.act([{ label: 'Menu', action: 'select', args: ['forms'] }])).ok).toBe(true);
  expect((await agent.act([{ label: 'Edit profile', action: 'press' }])).ok).toBe(true);

  const [sheet] = await agent.snapshot();
  expect(sheet).toMatchObject({
    kind: 'dialog',
    label: 'Edit profile',
    actions: ['dismiss'],
    state: { description: 'What people see next to your name' },
  });
  await expect(page.getByRole('dialog', { name: 'Edit profile' })).toBeVisible();

  expect((await agent.act([{ label: 'Edit profile', action: 'dismiss' }])).ok).toBe(true);
  await expect(page.getByRole('dialog', { name: 'Edit profile' })).toBeHidden();
  expect(await agent.query('edit profile')).toMatchObject([{ kind: 'button' }]);
});

test('a closed list lists no options; an open one does', async ({ page }) => {
  await openShowcase(page);
  await openCategory(page, 'Controls');
  const agent = bridge(page);
  expect(await agent.query('Singapore')).toEqual([]);

  expect((await agent.act([{ label: 'Country', action: 'press' }])).ok).toBe(true);
  const options = await agent.query('Singapore');
  expect(options).toMatchObject([{ kind: 'option', label: 'Singapore' }]);
  expect((await agent.act([{ ref: options[0]!.ref, action: 'press' }])).ok).toBe(true);
  await expect(page.getByRole('combobox', { name: /^Country/ })).toContainText('Singapore');
  // Chosen and closed: the select holds the value, and the options are gone again.
  const country = (await agent.snapshot()).find((control) => control.label === 'Country');
  expect(country).toMatchObject({ kind: 'select', state: { value: 'Singapore', expanded: false } });
  expect(await agent.query('Singapore')).toEqual([]);
});

test('a subscriber hears what a step changed, once', async ({ page }) => {
  await openShowcase(page);
  await openCategory(page, 'Forms');
  const changes = await page.evaluate(async () => {
    const agent = (window as unknown as { __agent: Bridge }).__agent;
    const heard: Change[] = [];
    const stop = agent.subscribe((change) => heard.push(change));
    await agent.act([{ label: 'Work email', action: 'set', args: ['ana@studio.example'] }]);
    await new Promise((resolve) => setTimeout(resolve, 300));
    stop();
    return heard;
  });
  const field = changes.flatMap((change) => change.changed).filter((c) => c.label === 'Work email');
  expect(field.at(-1)).toMatchObject({ state: { value: 'ana@studio.example' } });
  // Nothing mounted or left: one field changed, and its form's hint with it.
  expect(changes.flatMap((change) => [...change.added, ...change.removed])).toEqual([]);
});

test('calls run one at a time, in order, and a cancelled one never runs', async ({ page }) => {
  await openShowcase(page);
  await openCategory(page, 'Forms');
  const outcome = await page.evaluate(async () => {
    const agent = (window as unknown as { __agent: Bridge }).__agent;
    const set = (value: string, signal?: AbortSignal) =>
      agent.act([{ label: 'Work email', action: 'set', args: [value] }], { signal });
    const cancel = new AbortController();
    const calls = [
      set('first@studio.example'),
      set('cancelled@studio.example', cancel.signal),
      set('last@studio.example'),
    ];
    cancel.abort();
    return Promise.all(calls);
  });
  expect(outcome.map((result) => result.ok)).toEqual([true, false, true]);
  expect(outcome[1]!.results[0]).toMatchObject({ error: 'Cancelled before it ran.' });
  await expect(page.getByRole('textbox', { name: 'Work email' })).toHaveValue(
    'last@studio.example'
  );
});

test('a step opens the closed tab that holds its field, and the page shows it', async ({
  page,
}) => {
  await openShowcase(page);
  await openCategory(page, 'Overlays');
  const agent = bridge(page);
  expect(
    (await agent.act([{ label: 'Preview or code', action: 'select', args: ['code'] }])).ok
  ).toBe(true);
  const [field] = await agent.query('you@example.com');
  expect(field).toBeUndefined();

  const outcome = await agent.act([
    { label: 'you@example.com', action: 'set', args: ['ana@studio.example'] },
  ]);
  expect(outcome.results[0]).toMatchObject({
    ok: true,
    opened: ['Disclosure > Preview or code > Preview'],
  });
  await expect(page.getByRole('tab', { name: 'Preview' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByPlaceholder('you@example.com')).toHaveValue('ana@studio.example');
});

test('read gives the text on screen, by section, and only what shows', async ({ page }) => {
  await openShowcase(page);
  await openCategory(page, 'Overlays');
  const agent = bridge(page);
  const disclosure = await agent.read('Disclosure');
  const texts = textsOf(disclosure);
  expect(texts).toContain('Book a class');
  expect(texts.some((text) => text.startsWith('Paste this where'))).toBe(false);
  expect(disclosure.sections.every((part) => part.section?.startsWith('Disclosure'))).toBe(true);
  // What the page shows, the agent reads: the same words, the same tab.
  await expect(page.getByText('Book a class')).toBeVisible();

  await agent.act([{ label: 'Preview or code', action: 'select', args: ['code'] }]);
  await expect
    .poll(async () => textsOf(await agent.read('Disclosure')))
    .toEqual(expect.arrayContaining([expect.stringMatching(/^Paste this where/)]));
  expect(textsOf(await agent.read('Disclosure'))).not.toContain('Book a class');
});
