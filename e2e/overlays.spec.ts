import { expect, test } from '@playwright/test';
import { openCategory, openShowcase, waitForAnimations } from './showcase';

/**
 * Overlay behaviour the unit layer cannot reach: real focus, a real `Escape` key, and the
 * accessibility tree a browser actually builds. `07-verification.md` lists these as the
 * browser layer's job precisely because Jest renders a React tree, not a document.
 */
test.describe('AlertDialog', () => {
  test.beforeEach(async ({ page }) => {
    await openShowcase(page);
    await openCategory(page, 'Overlays');
  });

  test('opens from its trigger and exposes its contents to the accessibility tree', async ({
    page,
  }) => {
    await page.getByRole('button', { name: 'Delete project', exact: true }).first().click();

    // The title is a heading, and both controls are buttons. Neither was true before
    // 2026-09-12: the title was plain text and the controls carried no role at all.
    // Scoped to the dialog: card titles on the tab behind it are headings too.
    const dialog = page.locator('[role="alert"]', { hasText: 'Delete Spring launch?' });
    await expect(dialog.getByRole('heading')).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
    // The panel itself is the alert region. `Alert` components elsewhere on the tab
    // carry the same role, so scope to the dialog's own text.
    await expect(page.locator('[role="alert"]', { hasText: 'Delete Spring launch?' })).toHaveCount(
      1
    );
  });

  test('closes on Escape and returns focus to its trigger', async ({ page }) => {
    const trigger = page.getByRole('button', { name: 'Delete project', exact: true }).first();
    await trigger.click();
    await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
    // Not padding: React Native Web ignores Escape until the entry animation ends.
    await waitForAnimations(page);

    await page.keyboard.press('Escape');

    await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(0);
    await expect(trigger).toBeFocused();
  });

  test('leaves nothing hidden from assistive technology behind it', async ({ page }) => {
    await page.getByRole('button', { name: 'Delete project', exact: true }).first().click();

    // The backdrop carries `importantForAccessibility="no"`, and in several overlays the
    // backdrop *wraps* the panel. If React Native Web ever maps that to `aria-hidden`,
    // the whole dialog disappears from the accessibility tree and this catches it.
    // Decorative icons are aria-hidden on purpose, so assert on the dialog's ancestry.
    const panel = page.locator('[role="alert"]', { hasText: 'Delete Spring launch?' });
    await expect(panel).toHaveCount(1);
    await expect(page.locator('[aria-hidden="true"]', { has: panel })).toHaveCount(0);
    // Role queries skip hidden subtrees, so this also fails if the panel is hidden.
    await expect(page.getByRole('button', { name: 'Cancel', exact: true })).toBeVisible();
  });
});

/**
 * Overlays nested inside a Sheet. A Select or Popover that portals to the app root lands
 * outside the sheet's `aria-modal` dialog and its focus trap, and one Escape press closed
 * both layers: Radix dismisses on `keydown`, React Native Web's Modal on `keyup`. The host
 * gives nested content a portal target inside the dialog and routes a dismiss request to
 * the topmost nested overlay first. Both tests fail with the host logic disabled.
 */
test.describe('Nested overlays', () => {
  const sheetDescription = 'Choose where to deploy, or remove one.';

  test.beforeEach(async ({ page }) => {
    await openShowcase(page);
    await openCategory(page, 'Overlays');
    await page.getByRole('button', { name: 'Manage regions', exact: true }).click();
    await expect(page.getByText(sheetDescription)).toBeVisible();
    await waitForAnimations(page);
  });

  test('a Select inside a Sheet renders inside the sheet dialog and takes the click', async ({
    page,
  }) => {
    await page.getByRole('combobox', { name: 'Choose a region' }).click();
    // React Native Web marks the Modal `aria-modal`, which tells assistive technology to
    // ignore everything outside that dialog. A listbox portaled to the document root is
    // outside it, so the option must be a descendant of the sheet's own dialog.
    const sheet = page.getByRole('dialog').filter({ hasText: sheetDescription });
    await sheet.getByRole('option', { name: 'Europe' }).click();
    await expect(page.getByRole('combobox', { name: 'Europe' })).toBeVisible();
  });

  test('Escape closes one layer per press and leaves the page operable without the trigger', async ({
    page,
  }) => {
    await page.getByRole('combobox', { name: 'Choose a region' }).click();
    await expect(page.getByRole('listbox')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('listbox')).toHaveCount(0);
    // A closing sheet is still visible during its exit animation. Only after animations
    // settle does "still visible" mean "still open".
    await waitForAnimations(page);
    await expect(page.getByRole('dialog').filter({ hasText: sheetDescription })).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(page.getByText(sheetDescription)).toHaveCount(0);

    // The trigger unmounted while the sheet was open, so there is no element to return
    // focus to. The next Tab must still land on something visible.
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toBeVisible();
  });

  test('a confirmation dialog inside the sheet closes before the sheet', async ({ page }) => {
    await page.getByRole('button', { name: 'Remove region', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Remove region?' })).toBeVisible();
    await waitForAnimations(page);

    await page.keyboard.press('Escape');
    await expect(page.getByRole('heading', { name: 'Remove region?' })).toHaveCount(0);
    await waitForAnimations(page);
    await expect(page.getByRole('dialog').filter({ hasText: sheetDescription })).toHaveCount(1);

    await page.keyboard.press('Escape');
    await expect(page.getByText(sheetDescription)).toHaveCount(0);
  });
});

test.describe('DrawerMenu', () => {
  test('closes on Escape', async ({ page }) => {
    await openShowcase(page);
    await page.getByRole('button', { name: /Open menu/ }).click();
    const footer = page.getByText('Every screen here is built only from the library.');
    await expect(footer).toBeVisible();
    await waitForAnimations(page);

    await page.keyboard.press('Escape');
    await expect(footer).toHaveCount(0);
  });

  // The row of the screen showing was only tinted; nothing told a screen reader which it was.
  test('names the row of the screen showing as the current page', async ({ page }) => {
    await openShowcase(page);
    await page.getByRole('button', { name: /Open menu/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Menu' });
    await expect(
      drawer.getByRole('button', { name: 'All Components', exact: true })
    ).toHaveAttribute('aria-current', 'page');
    await expect(drawer.locator('[aria-current="page"]')).toHaveCount(1);
  });
});

/**
 * The date, range and time pickers' sheets. The trigger used to remount with the sheet's
 * per-opening session, so the focused field left the page as the sheet opened and React
 * Native Web's focus trap handed focus back to the body on close. And React Native Web's
 * scroll view sends no end-of-drag or momentum event, so a scrolled wheel never selected.
 */
test.describe('Picker sheets', () => {
  test.beforeEach(async ({ page }) => {
    await openShowcase(page);
    await openCategory(page, 'Forms');
  });

  for (const [name, title] of [
    ['Pick a date', 'Choose a date'],
    ['Pick a time', 'Choose a time'],
    ['Pick date range', 'Choose your dates'],
  ] as const) {
    test(`${name}: focus returns to the trigger when the sheet closes`, async ({ page }) => {
      const trigger = page.getByRole('button', { name, exact: true });
      await trigger.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('heading', { name: title })).toBeVisible();
      await waitForAnimations(page);

      await page.keyboard.press('Escape');

      await expect(page.getByRole('heading', { name: title })).toHaveCount(0);
      await expect(trigger).toBeFocused();
    });
  }

  test('a scrolled wheel selects the row under the band', async ({ page }) => {
    await page.getByRole('button', { name: 'Pick a time', exact: true }).click();
    const minute = page.getByRole('slider', { name: 'Minute' });
    await expect(minute).toBeVisible();
    await waitForAnimations(page);

    const before = Number(await minute.getAttribute('aria-valuetext'));
    // Three rows, toward whichever end has room for them.
    const rows = before < 30 ? 3 : -3;
    await minute.hover();
    await page.mouse.wheel(0, rows * 44);

    // How far one turn carries the wheel is the browser's: WebKit's snap takes it a row past
    // where the turn stopped. What has to hold is that the value is the row the band rests on.
    const wheel = minute.locator('[aria-hidden="true"]').first();
    const rest = await wheel.evaluate(
      (node) =>
        new Promise<number>((resolve) => {
          let quiet = setTimeout(done, 300);
          const moved = () => {
            clearTimeout(quiet);
            quiet = setTimeout(done, 300);
          };
          node.addEventListener('scroll', moved);
          function done() {
            node.removeEventListener('scroll', moved);
            resolve(node.scrollTop / 44);
          }
        })
    );
    // CSS snapping left a row centred under the band, not between two rows.
    expect(Math.abs(rest - Math.round(rest))).toBeLessThan(1 / 44);
    const row = Math.round(rest);
    expect((row - before) * Math.sign(rows)).toBeGreaterThanOrEqual(Math.abs(rows));

    const expected = String(row).padStart(2, '0');
    await expect(minute).toHaveAttribute('aria-valuetext', expected);

    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByText(new RegExp(`^\\d{2}:${expected}$`))).toBeVisible();
  });
});
