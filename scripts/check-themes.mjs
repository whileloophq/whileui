// Fails when an app's committed theme.generated.css is not what its theme script writes
// today: a token the library added since, or a palette edited without `bun run theme`.
// Each script runs against the built core, so this runs after `bun run build`. The
// committed file is put back whatever the script wrote.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../apps/showcase');
const stale = [];

for (const app of readdirSync(root)) {
  const dir = join(root, app);
  const script = join(dir, 'scripts/theme.ts');
  const css = join(dir, 'theme.generated.css');
  if (!existsSync(script) || !existsSync(css)) continue;
  const committed = readFileSync(css, 'utf8');
  try {
    execFileSync('bun', [script], { cwd: dir, stdio: 'pipe' });
    if (readFileSync(css, 'utf8') !== committed) stale.push(app);
  } finally {
    writeFileSync(css, committed);
  }
}

if (stale.length > 0) {
  console.error(
    `theme.generated.css is stale in ${stale.join(', ')}. Run \`bun run theme\` in each and commit the result.`
  );
  process.exit(1);
}
console.log('check:themes: every app theme matches its script');
