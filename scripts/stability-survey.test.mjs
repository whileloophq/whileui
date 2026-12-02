import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { STABILITY_DOC, survey, syncHeadline } from './stability-survey.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');

function tree(files) {
  const root = mkdtempSync(join(tmpdir(), 'stability-'));
  for (const [path, content] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

const fixture = () =>
  tree({
    'packages/ui/src/index.ts': [
      "export { Button } from './components/button';",
      "export { Badge } from './components/badge';",
      "export * from './blocks/layout';",
    ].join('\n'),
    'packages/ui/src/components/button/index.ts': "export { Button } from './button';",
    'packages/ui/src/components/button/button.tsx': 'export function Button() {}',
    'packages/ui/src/components/button/button.test.tsx': '',
    'packages/ui/src/components/badge/badge.tsx': 'export const Badge = 1;',
    'packages/ui/src/blocks/layout/index.ts': [
      "export { EmptyState } from './empty-state';",
      "export { Sheet as Drawer, type SheetProps } from './sheet';",
      "export type { NavIcon } from './nav-icon';",
    ].join('\n'),
    'packages/ui/src/blocks/layout/empty-state.tsx': 'export function EmptyState() {}',
    'packages/ui/src/blocks/layout/sheet.tsx': 'function Sheet() {}\nexport { Sheet };',
    'packages/ui/src/blocks/layout/sheet.test.tsx': '',
    'packages/ui/src/blocks/layout/nav-icon.tsx': 'export type NavIcon = 1;',
    'packages/ui/src/blocks/layout/calendar-header.tsx': 'export function CalendarHeader() {}',
    'packages/ui/src/charts/line-chart.tsx': 'export function LineChart() {}',
    'packages/ui/src/charts/sparkline.tsx': 'export function Sparkline() {}',
    'packages/ui/src/charts/scale.ts': 'export const scale = 1;',
    'packages/ui/src/charts/charts.test.tsx': "import { LineChart } from '../charts';",
    'docs/stability.md': [
      '## Tier 1 — shipped (3)',
      '',
      '| Family   | Area      |',
      '| -------- | --------- |',
      '| `Button` | component |',
      '| `Badge`  | component |',
      '| `Sheet`  | layout    |',
      '',
      '## Tier 2',
    ].join('\n'),
  });

test('counts families and suites from the source tree', () => {
  const counts = survey(fixture());
  const names = (group) => group.map((f) => `${f.name}${f.suite ? '*' : ''}`).sort();
  assert.deepEqual(names(counts.components), ['badge', 'button*']);
  // calendar-header is not exported from the entry, nav-icon only exports a type
  assert.deepEqual(names(counts.blocks), ['empty-state', 'sheet*']);
  // a chart named by a shared suite in charts/ has one; one no test imports does not
  assert.deepEqual(names(counts.charts), ['line-chart*', 'sparkline']);
  assert.deepEqual(counts.tierOne, ['Button', 'Badge', 'Sheet']);
  assert.deepEqual(counts.unmatched, []);
  assert.deepEqual(counts.candidates, ['Button', 'Sheet']);
});

test('the headline in docs/stability.md matches the source', () => {
  const text = readFileSync(join(REPO, STABILITY_DOC), 'utf8');
  const counts = survey(REPO);
  assert.deepEqual(counts.unmatched, [], 'every Tier 1 family names a component or block');
  assert.ok(
    syncHeadline(text, counts) === text,
    `${STABILITY_DOC}: headline differs from the source. Run: bun run docs:stability`
  );
});
