// Fails when a committed theme is not what its generator writes today: a token the library
// added since, or a palette edited without regenerating. Covers the Vite fixture, whose
// theme the built CLI prints, and the catalog, whose `scripts/theme.ts` writes its looks.
// Runs after `bun run build`. The showcase's check reuses `staleAppThemes` for its apps.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The apps among `dirs` whose committed theme.generated.css differs from what their
 * `scripts/theme.ts` writes. The committed file is put back whatever the script wrote.
 */
export function staleAppThemes(dirs) {
  const stale = [];
  for (const dir of dirs) {
    const script = join(dir, 'scripts/theme.ts');
    const css = join(dir, 'theme.generated.css');
    if (!existsSync(script) || !existsSync(css)) continue;
    const committed = readFileSync(css, 'utf8');
    try {
      execFileSync('bun', [script], { cwd: dir, stdio: 'pipe' });
      if (readFileSync(css, 'utf8') !== committed) stale.push(dir);
    } finally {
      writeFileSync(css, committed);
    }
  }
  return stale;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const errors = [];
  const cli = join(root, 'packages/ui/dist/cli.js');
  const printed = execFileSync('node', [cli, 'theme', '--brand', '#2f5bd3'], { encoding: 'utf8' });
  const fixture = 'fixtures/vite-smoke/src/theme.generated.css';
  if (readFileSync(join(root, fixture), 'utf8') !== printed) {
    errors.push(
      `${fixture} is stale. In that folder run: node ../../packages/ui/dist/cli.js theme --brand '#2f5bd3' --out src/theme.generated.css`
    );
  }
  if (staleAppThemes([join(root, 'apps/catalog')]).length > 0) {
    errors.push('apps/catalog/theme.generated.css is stale. Run `bun run theme` there and commit it.');
  }
  if (errors.length > 0) {
    console.error(errors.join('\n'));
    process.exit(1);
  }
  console.log('check:themes: the Vite fixture and the catalog match their generators');
}
