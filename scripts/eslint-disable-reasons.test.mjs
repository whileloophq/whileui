/**
 * `AGENTS.md` > Rules: a lint rule that fires on something legitimate is silenced with an
 * `eslint-disable-next-line` that names the rule and gives a reason after `--`. Never a
 * bare disable, and never a file-wide one. ESLint itself accepts both, so this holds it.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function directives() {
  const out = execFileSync(
    'git',
    ['grep', '-n', '-I', '-E', 'eslint-disable', '--', '*.ts', '*.tsx', '*.js', '*.mjs', '*.cjs'],
    { cwd: ROOT, encoding: 'utf8' }
  );
  return out
    .split('\n')
    .filter(Boolean)
    .filter((line) => !line.startsWith('scripts/eslint-disable-reasons.test.mjs:'));
}

test('every eslint-disable names its rule and a reason, and covers one line', () => {
  const broken = directives().filter((line) => {
    const directive = line.slice(line.indexOf('eslint-disable'));
    if (!directive.startsWith('eslint-disable-next-line ')) return true;
    const [rules, reason] = directive.slice('eslint-disable-next-line '.length).split(' -- ');
    return !rules?.trim() || !reason?.trim();
  });
  assert.deepEqual(broken, []);
});
