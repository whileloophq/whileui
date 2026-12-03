import { expect, test, type Page } from '@playwright/test';
import { expectNoAxeViolations } from './apps/smoke';
import { openCategory, openShowcase } from './showcase';

async function openGlazes(page: Page) {
  await openShowcase(page);
  await openCategory(page, 'Forms');
  const field = page.getByRole('combobox', { name: 'Glazes on this bowl' });
  await field.scrollIntoViewIfNeeded();
  return field;
}

const removeButton = (page: Page, glaze: string) =>
  page.getByRole('button', { name: `Remove ${glaze}` });

test('Enter and a comma add, Backspace takes the last one back', async ({ page }) => {
  const field = await openGlazes(page);
  await field.click();
  await field.pressSequentially('Kaki');
  await page.keyboard.press('Enter');
  await expect(removeButton(page, 'Kaki')).toBeVisible();
  await expect(field).toHaveValue('');
  await expect(field).toBeFocused();
  await expect(page.getByText('Added Kaki', { exact: true })).toBeAttached();

  // At four the field takes no more, and says why.
  await field.pressSequentially('Ash,');
  await expect(removeButton(page, 'Ash')).toBeVisible();
  await expect(page.getByText('Four layers is the kiln’s limit for one piece.')).toBeVisible();
  await expect(
    page.getByText('Added Ash. The limit of 4 is reached', { exact: true })
  ).toBeAttached();
  // Typing at the limit leaves the field empty, rather than text Return would drop.
  await field.pressSequentially('Oribe');
  await expect(field).toHaveValue('');
  await expect(page.getByRole('listbox', { name: 'Glazes on this bowl suggestions' })).toHaveCount(
    0
  );

  await page.keyboard.press('Backspace');
  await expect(removeButton(page, 'Ash')).toBeHidden();
  await expect(removeButton(page, 'Kaki')).toBeVisible();
});

test('the arrows choose a suggestion, and one already added is not offered', async ({ page }) => {
  const field = await openGlazes(page);
  await field.click();
  await field.pressSequentially('o');
  const list = page.getByRole('listbox', { name: 'Glazes on this bowl suggestions' });
  await expect(list.getByRole('option', { name: 'Oribe' })).toBeVisible();
  await expect(list.getByRole('option', { name: 'Shino' })).toHaveCount(0);

  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(removeButton(page, 'Tenmoku')).toBeVisible();
});

test('a token’s button removes it, by click or by keyboard', async ({ page }) => {
  await openGlazes(page);
  await removeButton(page, 'Celadon').click();
  await expect(removeButton(page, 'Celadon')).toBeHidden();
  await removeButton(page, 'Shino').focus();
  await page.keyboard.press('Enter');
  await expect(removeButton(page, 'Shino')).toBeHidden();
});

test('the field with suggestions open passes axe', async ({ page }) => {
  const field = await openGlazes(page);
  await field.click();
  await field.pressSequentially('t');
  await expectNoAxeViolations(page);
});

test('an agent sets the list and confirms it in one call', async ({ page }) => {
  await openGlazes(page);
  const outcome = await page.evaluate(() =>
    (
      window as unknown as {
        __agent: { act: (steps: unknown[]) => Promise<{ ok: boolean; results: unknown[] }> };
      }
    ).__agent.act([
      { label: 'Glazes on this bowl', action: 'set', args: ['tenmoku', 'Ash'] },
      { label: 'Glazes on this bowl', action: 'expect', args: [{ tokens: ['Tenmoku', 'Ash'] }] },
    ])
  );
  expect(outcome.ok).toBe(true);
  await expect(removeButton(page, 'Tenmoku')).toBeVisible();
  await expect(removeButton(page, 'Celadon')).toBeHidden();
});
