import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './apps/smoke';
import { openCategory, openShowcase } from './showcase';

async function openCityField(page: Page) {
  await openShowcase(page);
  await openCategory(page, 'Forms');
  const field = page.getByRole('combobox', { name: 'Home studio city' });
  await field.scrollIntoViewIfNeeded();
  return field;
}

// The combobox pattern: the field keeps focus, points at its list and at the option the
// arrows are on, and Enter chooses that option. A screen reader follows all of it.
test('the arrow keys move through suggestions and Enter chooses one', async ({ page }) => {
  const field = await openCityField(page);
  await field.click();
  await field.pressSequentially('l');

  const list = page.getByRole('listbox', { name: 'Home studio city suggestions' });
  await expect(list).toBeVisible();
  await expect(field).toHaveAttribute('aria-expanded', 'true');
  await expect(field).toHaveAttribute('aria-controls', (await list.getAttribute('id'))!);

  await page.keyboard.press('ArrowDown');
  const first = list.getByRole('option').first();
  await expect(field).toHaveAttribute('aria-activedescendant', (await first.getAttribute('id'))!);
  await expect(field).toBeFocused();

  await page.keyboard.press('Enter');
  await expect(field).toHaveValue('Lisbon');
  await expect(list).toBeHidden();
  await expect(page.getByText('Showing classes near Lisbon.')).toBeVisible();
});

test('a click on a suggestion lands before the blur closes the list', async ({ page }) => {
  const field = await openCityField(page);
  await field.click();
  await field.pressSequentially('mala');
  await page.getByRole('option', { name: 'Málaga' }).click();
  await expect(field).toHaveValue('Málaga');
  await expect(page.getByText('Showing classes near Málaga.')).toBeVisible();
});

// The list once closed 150 ms after the field blurred, so a press held longer lost its
// suggestion. Focus now stays in the field, however long the press.
test('a slow press on a suggestion still chooses it', async ({ page }) => {
  const field = await openCityField(page);
  await field.click();
  await field.pressSequentially('mala');
  const option = page.getByRole('option', { name: 'Málaga' });
  const box = (await option.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(600);
  await expect(field).toBeFocused();
  await page.mouse.up();
  await expect(field).toHaveValue('Málaga');
});

// Leaving the field closes its list at once.
test('a click elsewhere closes the suggestions', async ({ page }) => {
  const field = await openCityField(page);
  await field.click();
  await field.pressSequentially('mala');
  const list = page.getByRole('listbox', { name: 'Home studio city suggestions' });
  await expect(list).toBeVisible();
  await page.getByRole('heading').first().click();
  await expect(list).toBeHidden();
  await expect(field).toHaveAttribute('aria-expanded', 'false');
});

test('Escape closes, the count is announced, and no match says so', async ({ page }) => {
  const field = await openCityField(page);
  await field.click();
  await field.pressSequentially('lo');
  await expect(page.getByText('1 suggestion', { exact: true })).toBeAttached();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('listbox')).toBeHidden();

  await field.pressSequentially('x');
  await expect(page.getByText('No studios there yet').first()).toBeVisible();
});

test('the open list passes axe', async ({ page }) => {
  const field = await openCityField(page);
  await field.click();
  await field.pressSequentially('l');
  await page.keyboard.press('ArrowDown');
  await expectNoAxeViolations(page);
});

test('an agent types and chooses', async ({ page }) => {
  await openCityField(page);
  const outcome = await page.evaluate(() =>
    (
      window as unknown as {
        __agent: {
          act: (steps: unknown[]) => Promise<{ ok: boolean; results: { state?: unknown }[] }>;
        };
      }
    ).__agent.act([
      { label: 'Home studio city', action: 'set', args: ['por'] },
      { label: 'Home studio city', action: 'select', args: ['porto'] },
    ])
  );
  expect(outcome.ok).toBe(true);
  expect(outcome.results[0]!.state).toMatchObject({ suggestions: [{ id: 'porto' }] });
  await expect(page.getByText('Showing classes near Porto.')).toBeVisible();
});
