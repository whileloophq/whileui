import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { CATEGORIES, openCategory, openShowcase } from './showcase';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

/**
 * A ratchet, not a pass/fail line: each screen's known violations, by axe rule and the
 * number of elements it flags, held exactly. Fixing one fails the test until its line
 * comes out here; a new rule, or one more element, fails it too. Lower or remove an entry
 * when you fix something; never raise or add one. A screen with no entry has none.
 */
const ALLOWED: Record<string, Record<string, number>> = {
  // The visible "Inbox 12" is named "Inbox, 12", and a tab bar's badge reads beside it.
  Navigation: { 'label-content-name-mismatch': 2 },
  // A rating's stars, each a control, inside the group named for the class it rates.
  Commerce: { 'nested-interactive': 1 },
};

test.describe('accessibility scan', () => {
  for (const category of CATEGORIES) {
    test(category, async ({ page }) => {
      await openShowcase(page);
      await openCategory(page, category);

      const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();

      const found = Object.fromEntries(violations.map((v) => [v.id, v.nodes.length]));
      // Name them in the failure message; a bare count says nothing.
      const summary = violations
        .map(
          (v) =>
            `${v.id}(${v.nodes.length}) ${v.help}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`
        )
        .join('\n  ');
      expect(found, `axe violations:\n  ${summary}`).toEqual(ALLOWED[category] ?? {});
    });
  }
});
