import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
