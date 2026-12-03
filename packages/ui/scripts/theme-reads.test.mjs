// A component reads its theme once. `useThemeColors` and `useVisualTokens` each go through
// Uniwind's `useCSSVariable`, which on the web reads every variable from the computed
// style on every render. A component whose hooks each read the theme for themselves pays
// that two or three times, so the recipes and the frosted glass take the theme as an
// argument instead. This follows every hook in the source to what it reads.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const READERS = { useThemeColors: 'colours', useVisualTokens: 'visual tokens' };

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.tsx?$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
  });
}

function nameOf(fn) {
  if (fn.name) return fn.name.text;
  let node = fn.parent;
  while (node && !ts.isVariableDeclaration(node) && !ts.isSourceFile(node)) node = node.parent;
  return node && ts.isVariableDeclaration(node) ? node.name.getText() : '<anonymous>';
}

/** Every function in the source, with the hooks its own body calls. */
function functions() {
  const found = [];
  for (const file of sourceFiles(SRC)) {
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true
    );
    const visit = (node, owner) => {
      let current = owner;
      if (
        ts.isFunctionDeclaration(node) ||
        ts.isArrowFunction(node) ||
        ts.isFunctionExpression(node)
      ) {
        const { line } = source.getLineAndCharacterOfPosition(node.getStart());
        current = { at: `${relative(SRC, file)}:${line + 1}`, name: nameOf(node), hooks: [] };
        found.push(current);
      }
      if (current && ts.isCallExpression(node) && /^use[A-Z]\w*$/.test(node.expression.getText())) {
        current.hooks.push(node.expression.getText());
      }
      ts.forEachChild(node, (child) => visit(child, current));
    };
    visit(source, undefined);
  }
  return found;
}

/** How many times each hook reads each part of the theme, through the hooks it calls. */
function readsPerHook(all) {
  const reads = Object.fromEntries(Object.keys(READERS).map((hook) => [hook, { [hook]: 1 }]));
  const count = (hooks) => {
    const total = {};
    for (const hook of hooks)
      for (const [reader, n] of Object.entries(reads[hook] ?? {}))
        total[reader] = (total[reader] ?? 0) + n;
    return total;
  };
  for (let changed = true; changed;) {
    changed = false;
    for (const fn of all) {
      if (!/^use[A-Z]/.test(fn.name) || fn.name in READERS) continue;
      const next = count(fn.hooks);
      if (JSON.stringify(next) !== JSON.stringify(reads[fn.name] ?? {})) {
        reads[fn.name] = next;
        changed = true;
      }
    }
  }
  return count;
}

test('every component and hook reads the theme once', () => {
  const all = functions();
  assert.ok(all.length > 200, 'found too few functions: the source walk is broken');
  const count = readsPerHook(all);

  const twice = all.flatMap((fn) =>
    Object.entries(count(fn.hooks))
      .filter(([, n]) => n > 1)
      .map(([reader, n]) => `${fn.at} ${fn.name} reads its ${READERS[reader]} ${n} times`)
  );
  assert.deepEqual(
    twice,
    [],
    'Read the theme once at the top of the component and pass it to the recipes and to ' +
      'getFrostedSurface, rather than calling hooks that each read it again.'
  );
});
