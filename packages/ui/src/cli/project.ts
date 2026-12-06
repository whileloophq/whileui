import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix, relative } from 'node:path';

interface PackageJson {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

/**
 * What the checks read from an app: its manifest, plus its tsconfig, config, CSS and
 * source files keyed by path relative to the app root, with forward slashes. A plain
 * object, so the checks are pure and a test can describe an app without the disk.
 */
export interface AppSnapshot {
  packageJson: PackageJson | null;
  files: Record<string, string>;
  /** The version of each dependency installed in the app's own node_modules. */
  installed?: Record<string, string>;
}

const METRO_FILES = ['metro.config.js', 'metro.config.cjs', 'metro.config.mjs', 'metro.config.ts'];

/** Where an app keeps a stylesheet already, when Metro does not name one. */
const CSS_ENTRY_CANDIDATES = ['global.css', 'src/global.css', 'app/global.css'];

const SKIP_DIRS = new Set([
  'node_modules',
  'ios',
  'android',
  'dist',
  'build',
  'web-build',
  'coverage',
]);
const READ_EXTENSIONS = /\.(css|js|jsx|ts|tsx|cjs|mjs)$/;
const SOURCE_EXTENSIONS = /\.(js|jsx|ts|tsx|cjs|mjs)$/;
// Source past this size is generated or vendored; the checks look for imports and JSX.
const MAX_FILE_BYTES = 512 * 1024;
const MAX_FILES = 4000;

export function readApp(root: string): AppSnapshot {
  const read = (file: string) => {
    const path = join(root, file);
    return existsSync(path) ? readFileSync(path, 'utf8') : undefined;
  };
  const manifest = read('package.json');
  const files: Record<string, string> = {};
  const tsconfig = read('tsconfig.json');
  if (tsconfig !== undefined) files['tsconfig.json'] = tsconfig;
  let count = 0;

  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      if (count >= MAX_FILES) return;
      if (name.startsWith('.') || SKIP_DIRS.has(name)) continue;
      const path = join(dir, name);
      const stats = statSync(path);
      if (stats.isDirectory()) {
        walk(path);
      } else if (READ_EXTENSIONS.test(name) && stats.size <= MAX_FILE_BYTES) {
        files[relative(root, path).split('\\').join('/')] = readFileSync(path, 'utf8');
        count += 1;
      }
    }
  };
  walk(root);

  const packageJson = manifest ? (JSON.parse(manifest) as PackageJson) : null;
  const installed: Record<string, string> = {};
  const names = Object.keys({ ...packageJson?.dependencies, ...packageJson?.devDependencies });
  for (const name of names) {
    const text = read(join('node_modules', name, 'package.json'));
    const version = text && (JSON.parse(text) as { version?: string }).version;
    if (version) installed[name] = version;
  }
  return { packageJson, files, installed };
}

export function packageRange(app: AppSnapshot, name: string): string | undefined {
  return app.packageJson?.dependencies?.[name] ?? app.packageJson?.devDependencies?.[name];
}

export function hasPackage(app: AppSnapshot, name: string): boolean {
  return packageRange(app, name) !== undefined;
}

export function metroConfigOf(app: AppSnapshot): { file: string; text: string } | undefined {
  const file = METRO_FILES.find((path) => app.files[path] !== undefined);
  return file ? { file, text: app.files[file]! } : undefined;
}

/** The stylesheet Metro compiles: the one it names, else one the app already has. */
export function cssEntryOf(app: AppSnapshot): string {
  const metro = metroConfigOf(app)?.text;
  const named = metro ? /cssEntryFile\s*:\s*['"`]([^'"`]+)['"`]/.exec(metro)?.[1] : undefined;
  if (named) return posix.normalize(named);
  return CSS_ENTRY_CANDIDATES.find((path) => app.files[path] !== undefined) ?? 'global.css';
}

/** The entry stylesheet and every local stylesheet it imports, concatenated. */
export function collectCss(app: AppSnapshot, entry: string, seen = new Set<string>()): string {
  const css = app.files[entry];
  if (css === undefined || seen.has(entry)) return '';
  seen.add(entry);
  const imports = [...css.matchAll(/@import\s+['"](\.{1,2}\/[^'"]+)['"]/g)].map((match) =>
    posix.normalize(posix.join(posix.dirname(entry), match[1]!))
  );
  return [css, ...imports.map((path) => collectCss(app, path, seen))].join('\n');
}

export function sourceFiles(app: AppSnapshot): [string, string][] {
  return Object.entries(app.files).filter(
    ([path]) => SOURCE_EXTENSIONS.test(path) && !METRO_FILES.includes(path)
  );
}

/** `tsconfig` path aliases such as `"@/*": ["./src/*"]`, longest prefix first. */
function aliasesOf(app: AppSnapshot): [prefix: string, target: string][] {
  const tsconfig = app.files['tsconfig.json'] ?? '';
  return [...tsconfig.matchAll(/"([^"]*)\/\*"\s*:\s*\[\s*"([^"]+)\/\*"/g)]
    .map((match): [string, string] => [`${match[1]}/`, `${match[2]}/`])
    .sort(([a], [b]) => b.length - a.length);
}

/**
 * Whether any source file imports `target`, following relative paths and tsconfig
 * aliases. Bare package specifiers never match: they are not the app's own files.
 */
export function importsFile(app: AppSnapshot, target: string): boolean {
  const aliases = aliasesOf(app);
  const resolve = (from: string, specifier: string): string | undefined => {
    if (specifier.startsWith('.')) return posix.join(posix.dirname(from), specifier);
    const alias = aliases.find(([prefix]) => specifier.startsWith(prefix));
    return alias ? posix.join(alias[1], specifier.slice(alias[0].length)) : undefined;
  };
  return sourceFiles(app).some(([path, text]) =>
    [...text.matchAll(/(?:import\s+|require\(\s*)['"]([^'"]+\.css)['"]/g)].some(
      (match) => resolve(path, match[1]!) === target
    )
  );
}
