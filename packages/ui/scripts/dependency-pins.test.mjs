import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const manifest = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../package.json'), 'utf8')
);

// docs/architecture.md > Supported stack: the behaviour primitives are pinned exactly. A range lets
// a consumer's install pick up a release whose web build rewrites DOM attributes or focus
// handling under components we have only tested against the pinned one.
test('every @rn-primitives dependency is pinned to an exact version', () => {
  const primitives = Object.entries(manifest.dependencies ?? {}).filter(([name]) =>
    name.startsWith('@rn-primitives/')
  );
  assert.ok(primitives.length > 0, 'no @rn-primitives dependencies found');
  const ranged = primitives
    .filter(([, spec]) => !/^\d+\.\d+\.\d+$/.test(spec))
    .map(([name, spec]) => `${name}@${spec}`);
  assert.deepEqual(ranged, [], `pin these exactly: ${ranged.join(', ')}`);
});

// The catalog pins Uniwind exactly, so a release reaches the library's evidence only as a
// deliberate change that runs the gates and the device flows: 1.13.0 changed which class
// wins on native. The library's peer stays a range, or it would refuse every app on
// another release. The optional web patch fits one Uniwind release, and Bun applies it only
// to the version its key names, so after a bump it would quietly stop applying.
test('the catalog pins uniwind exactly, and the uniwind patch names that version', () => {
  const repo = join(dirname(fileURLToPath(import.meta.url)), '../../..');
  const read = (path) => JSON.parse(readFileSync(join(repo, path), 'utf8'));
  const catalog = read('apps/catalog/package.json');
  const pinned = catalog.dependencies?.uniwind ?? catalog.devDependencies?.uniwind;
  assert.match(pinned ?? '', /^\d+\.\d+\.\d+$/, `pin uniwind exactly in the catalog, not ${pinned}`);
  const patches = Object.entries(read('package.json').patchedDependencies ?? {}).filter(([key]) =>
    key.startsWith('uniwind@')
  );
  assert.ok(patches.length > 0, 'no uniwind patch in the root manifest');
  for (const [key, file] of patches) {
    assert.equal(key, `uniwind@${pinned}`, `${key} against the catalog's pin`);
    assert.ok(existsSync(join(repo, file)), `${file} is missing`);
  }
});
