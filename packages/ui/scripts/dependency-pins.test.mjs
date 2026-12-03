import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

const REPO = join(dirname(fileURLToPath(import.meta.url)), '../../..');

/** Each showcase app's `uniwind` spec, by app name. */
function showcaseUniwindSpecs() {
  const root = join(REPO, 'apps/showcase');
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(root, entry.name, 'package.json')))
    .map((app) => {
      const pkg = JSON.parse(readFileSync(join(root, app.name, 'package.json'), 'utf8'));
      return [app.name, pkg.dependencies?.uniwind ?? pkg.devDependencies?.uniwind];
    })
    .filter(([, spec]) => spec);
}

// The showcase apps pin Uniwind exactly, so a release reaches them only as a deliberate
// change that runs the gates and the device flows: 1.13.0 changed which class wins on native.
// The library's peer stays a range, or it would refuse every app on another release.
test('every showcase app pins uniwind to an exact version', () => {
  const specs = showcaseUniwindSpecs();
  assert.ok(specs.length > 0, 'no showcase apps found');
  const ranged = specs
    .filter(([, spec]) => !/^\d+\.\d+\.\d+$/.test(spec))
    .map(([app, spec]) => `${app}: uniwind@${spec}`);
  assert.deepEqual(ranged, [], `pin these exactly: ${ranged.join(', ')}`);
});

// The optional web patch fits one Uniwind release. Bun applies it only to the version its
// key names, so after a bump it would quietly stop applying: the patch must name the
// version the apps pin, and the file it points at must exist.
test('the uniwind patch names the version the showcase apps pin', () => {
  const rootManifest = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
  const pinned = [...new Set(showcaseUniwindSpecs().map(([, spec]) => spec))];
  for (const [key, file] of Object.entries(rootManifest.patchedDependencies ?? {})) {
    if (!key.startsWith('uniwind@')) continue;
    assert.deepEqual(pinned, [key.slice('uniwind@'.length)], `${key} against pins ${pinned}`);
    assert.ok(existsSync(join(REPO, file)), `${file} is missing`);
  }
});
