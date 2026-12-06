// Fails when a showcase app's committed theme.generated.css is not what its theme script
// writes today: a token the library added since, or a palette edited without
// `bun run theme`. Runs after `bun run build`; the catalog's theme is checked by
// `scripts/check-themes.mjs`, whose helper this reuses.
import { readdirSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { staleAppThemes } from '../../../scripts/check-themes.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const stale = staleAppThemes(readdirSync(root).map((app) => join(root, app))).map((dir) =>
  basename(dir)
);

if (stale.length > 0) {
  console.error(
    `theme.generated.css is stale in ${stale.join(', ')}. Run \`bun run theme\` in each and commit the result.`
  );
  process.exit(1);
}
console.log('check:themes: every showcase app theme matches its script');
