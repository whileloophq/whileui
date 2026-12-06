import { expect, test } from '@playwright/test';
import { audit, focusWalk, INTERACTIVE } from './audit';
import { CATEGORIES, openCategory, openShowcase, waitForAnimations } from './showcase';

/**
 * Every interactive element on every catalog screen, checked for what a person needs to
 * use it: a role (or Enter does nothing on web), a name, no interactive ancestor (a
 * control inside a control is two to a screen reader), a 24px target (WCAG 2.5.8 AA) and
 * a visible focus indicator (WCAG 2.4.7 AA). Every miss is listed at once.
 */

test.describe.configure({ mode: 'parallel' });

test('the focus walk finds a text field that looks the same focused as at rest', async ({
  page,
}) => {
  await page.setContent(`
    <style>
      input { outline: none; border: 1px solid rgb(200, 200, 200); }
      .own:focus { border-color: rgb(0, 0, 255); }
      .wrap { border: 1px solid rgb(200, 200, 200); }
      .wrap:focus-within { border-color: rgb(0, 0, 255); transition: border-color 120ms; }
    </style>
    <input aria-label="Own border" class="own">
    <div class="wrap"><input aria-label="Wrapper border"></div>
    <input aria-label="Nothing changes">
  `);
  await page.evaluate(() => document.body.focus());
  expect(await focusWalk(page)).toEqual(['"Nothing changes": no focus indicator']);
});

for (const category of CATEGORIES) {
  test(`${category}: every control has a role, a name, a target and a focus ring`, async ({
    page,
  }) => {
    await openShowcase(page);
    await openCategory(page, category);

    const findings = await page.evaluate(audit, { selector: INTERACTIVE });
    // Focus indicators need real keyboard focus: `:focus-visible` follows the keyboard.
    await page.evaluate(() => document.body.focus());
    const all = [...findings, ...(await focusWalk(page))];
    expect(all, `${category}:\n  ${all.join('\n  ')}`).toEqual([]);
  });
}

/** Every overlay in the catalog, opened and swept the same way as the screens. */
const OVERLAYS: {
  category: string;
  trigger: string;
  /** The trigger's role. @default 'button' */
  triggerRole?: 'combobox' | 'link';
  /** How it opens: a key on the focused trigger, a hover, or a click (the default). */
  open?: 'Enter' | 'hover';
  root?: string;
  /** False for a non-modal surface a screen reader does not enter as a dialog. */
  named?: false;
}[] = [
  { category: 'Overlays', trigger: 'Rename project' },
  { category: 'Overlays', trigger: 'Delete project' },
  { category: 'Overlays', trigger: 'Order details' },
  { category: 'Overlays', trigger: 'Manage regions' },
  { category: 'Navigation', trigger: 'Choose a look' },
  { category: 'Overlays', trigger: 'Workspace' },
  { category: 'Overlays', trigger: 'Are we still on for Friday?', open: 'Enter' },
  // On web a Select is a Radix listbox in a portal, not a modal window.
  {
    category: 'Controls',
    trigger: 'Language Choose a language',
    triggerRole: 'combobox',
    root: '[role="listbox"]',
  },
  { category: 'Controls', trigger: 'Choose digest topics' },
  { category: 'Navigation', trigger: 'Open menu' },
  // A full screen led by a picture: its glass close button and its booking button.
  { category: 'Layout', trigger: 'Open the studio weekend' },
  { category: 'Layout', trigger: 'Give up this booking' },
  { category: 'Layout', trigger: 'Open Sheet' },
  { category: 'Forms', trigger: 'Edit profile' },
  { category: 'Forms', trigger: 'Pick a date' },
  { category: 'Forms', trigger: 'Pick a time' },
  { category: 'Overlays', trigger: 'File' },
  // A popover is a non-modal dialog on web.
  { category: 'Overlays', trigger: 'Share', root: '[role="dialog"]' },
  { category: 'Forms', trigger: 'Pick date range' },
  // The iOS pageSheet keyboard probe, a bare Modal on purpose.
  { category: 'Layout', trigger: 'Open form sheet' },
  { category: 'Auth', trigger: 'Account menu, My Account' },
  { category: 'Profile', trigger: 'Privacy Everyone' },
  { category: 'Profile', trigger: 'Help' },
  { category: 'Profile', trigger: 'Sign out' },
  // Hover surfaces: a tooltip is named by its text; a hover card is not a dialog.
  {
    category: 'Overlays',
    trigger: 'Keyboard shortcuts',
    open: 'hover',
    root: '[role="tooltip"]',
  },
  {
    category: 'Overlays',
    trigger: '@maya.lin',
    triggerRole: 'link',
    open: 'hover',
    root: '[data-radix-popper-content-wrapper]',
    named: false,
  },
];

/**
 * Every overlay is named, or a screen reader announces it as just "dialog" or "listbox"
 * (`docs/guidelines/overlays.md`). A ratchet: a new unnamed overlay fails, and one that
 * gains a name fails until it leaves the list.
 */
const UNNAMED: string[] = [];

for (const overlay of OVERLAYS) {
  test(`${overlay.category} › ${overlay.trigger}: the open overlay passes the same sweep`, async ({
    page,
  }) => {
    await openShowcase(page);
    await openCategory(page, overlay.category);
    const trigger = page
      .getByRole(overlay.triggerRole ?? 'button', { name: overlay.trigger, exact: true })
      .first();
    if (overlay.open === 'hover') {
      await trigger.hover();
    } else if (overlay.open) {
      await trigger.focus();
      await page.keyboard.press(overlay.open);
    } else {
      await trigger.click();
    }
    const root = overlay.root ?? '[aria-modal="true"]';
    await expect(page.locator(root).last()).toBeVisible();
    await waitForAnimations(page);
    const opened = page.locator(root).last();
    if (overlay.named === false) {
      // Not entered as a dialog, so nothing announces it by name.
    } else if (UNNAMED.includes(overlay.trigger)) {
      await expect(opened, 'Named now: remove it from UNNAMED').not.toHaveAccessibleName(/\S/);
    } else {
      await expect(opened, 'announced by its role alone').toHaveAccessibleName(/\S/);
    }

    const findings = await page.evaluate(audit, { selector: INTERACTIVE, scope: root });
    const all = [...findings, ...(await focusWalk(page))];
    expect(all, `${overlay.trigger}:\n  ${all.join('\n  ')}`).toEqual([]);
  });
}
