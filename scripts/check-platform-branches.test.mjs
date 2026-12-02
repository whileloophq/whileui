import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { BUDGET, countBranches, findViolations, sourceFiles } from './check-platform-branches.mjs';

const branchy = (n) =>
  Array.from({ length: n }, (_, i) => `const a${i} = Platform.OS === 'web' ? 1 : 2;`).join('\n');

test('counts behaviour branches, not web: styling', () => {
  assert.equal(countBranches(branchy(2)), 2);
  assert.equal(countBranches("Platform.select({ web: 'x', native: 'y' })"), 1);
  assert.equal(countBranches("if (Platform.OS !== 'web') return;"), 1);
  assert.equal(countBranches("cn('web:min-h-6 web:min-w-6', focusRing)"), 0);
  assert.equal(countBranches("Platform.OS === 'ios' ? A : B"), 0);
});

test('a shared file past the budget is a violation; at the budget it is not', () => {
  const read = (f) => (f.endsWith('over.tsx') ? branchy(BUDGET + 1) : branchy(BUDGET));
  const problems = findViolations(['/src/over.tsx', '/src/at.tsx'], { read, exists: () => true });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /over\.tsx: 4 web branches/);
});

test('a pair needs a base file and a test that imports both halves', () => {
  const dir = mkdtempSync(join(tmpdir(), 'seams-'));
  writeFileSync(join(dir, 'thing.tsx'), 'export const a = 1;');
  writeFileSync(join(dir, 'thing.web.tsx'), 'export const a = 1;');
  writeFileSync(join(dir, 'orphan.web.tsx'), 'export const a = 1;');

  let problems = findViolations([join(dir, 'thing.web.tsx'), join(dir, 'orphan.web.tsx')]);
  assert.equal(problems.length, 2);
  assert.match(problems[0], /no test in its folder imports both/);
  assert.match(problems[1], /orphan\.web\.tsx: has no base file/);

  writeFileSync(
    join(dir, 'thing.platform.test.ts'),
    "import type * as A from './thing';\nimport type * as B from './thing.web';"
  );
  problems = findViolations([join(dir, 'thing.web.tsx')]);
  assert.deepEqual(problems, []);
});

test('walks sources and skips tests and the harness', () => {
  const dir = mkdtempSync(join(tmpdir(), 'seams-'));
  mkdirSync(join(dir, 'test'));
  mkdirSync(join(dir, 'components'));
  writeFileSync(join(dir, 'components', 'a.tsx'), '');
  writeFileSync(join(dir, 'components', 'a.test.tsx'), '');
  writeFileSync(join(dir, 'test', 'setup.ts'), '');
  assert.deepEqual(
    sourceFiles(dir).map((f) => f.slice(dir.length + 1)),
    ['components/a.tsx']
  );
});
