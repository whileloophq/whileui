// Fails unless the catalog's web export runs Uniwind's own code, so the gate cannot pass
// against the patched build unseen: EXPO_OVERRIDE_METRO_CONFIG is internal to Expo, and an
// SDK that ignores it exports with the patch. `mediaRevision` is a name only the patch adds.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'dist/_expo/static/js/web');
const bundles = readdirSync(dir).filter((file) => file.endsWith('.js'));
if (bundles.length === 0) {
  console.error(`No web bundle in ${dir}.`);
  process.exit(1);
}
const patched = bundles.filter((file) =>
  readFileSync(join(dir, file), 'utf8').includes('mediaRevision')
);
if (patched.length > 0) {
  console.error(`The export carries the patched Uniwind: ${patched.join(', ')}.`);
  process.exit(1);
}
console.log(`Stock Uniwind: ${bundles.length} bundle(s) carry none of the patch.`);
