/**
 * Generates the headline table of docs/stability.md from the source, so it cannot go
 * stale the way the hand count did twice. The table sits between
 * `<!-- stability:headline -->` and `<!-- /stability:headline -->`.
 *
 *   node scripts/stability-survey.mjs --write   regenerate the table
 *   node scripts/stability-survey.mjs           fail if the table differs from the source
 *
 * What counts as a family:
 * - a component is a directory under packages/ui/src/components/;
 * - a block is a non-test `.tsx` under packages/ui/src/blocks/ exporting a PascalCase value
 *   that packages/ui/src/index.ts or datepicker.ts re-exports (followed through `export *` and
 *   `export { … } from`), so internal helpers and type-only files are left out;
 * - a chart is `*-chart.tsx`, `sparkline.tsx` or `progress-ring.tsx` in packages/ui/src/charts/.
 *
 * What counts as a contract suite: any `*.test.ts(x)` in a component's directory; a test
 * with a block's basename; a test with a chart's basename, or a test in charts/ that
 * imports the chart by name (the five share one suite).
 *
 * The Tier 1 table stays hand-maintained, because production call sites are in private
 * consumers. A `candidate` is a Tier 1 family with a suite.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
export const STABILITY_DOC = 'docs/stability.md';
const MARKED = /<!-- stability:headline -->\n[\s\S]*?<!-- \/stability:headline -->/;

const TEST_FILE = /\.test\.tsx?$/;
const PLATFORM_FILE = /\.(web|native|ios|android)\.tsx?$/;
const CHART_FILE = /^(.+-chart|sparkline|progress-ring)\.tsx$/;
const PASCAL = /^[A-Z][A-Za-z0-9]*$/;
const LOCAL_EXPORT =
  /export\s+(?:default\s+)?(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/g;
const NAMED_REEXPORT = /export\s+(type\s+)?\{([^}]*)\}\s*from\s*['"]([^'"]+)['"]/g;
const STAR_REEXPORT = /export\s+\*\s+from\s*['"]([^'"]+)['"]/g;
const LOCAL_LIST = /export\s+(type\s+)?\{([^}]*)\}(?!\s*from)/g;

const read = (file) => readFileSync(file, 'utf8');
const key = (name) => name.toLowerCase().replace(/-/g, '');

/** Value names a file declares and exports itself, by its exported name. */
export function localExports(source) {
  const listed = [...source.matchAll(LOCAL_LIST)]
    .filter((m) => !m[1])
    .flatMap((m) => m[2].split(','))
    .map((part) => part.trim())
    .filter((part) => part && !part.startsWith('type '))
    .map((part) => part.split(/\s+as\s+/).pop());
  return [...[...source.matchAll(LOCAL_EXPORT)].map((m) => m[1]), ...listed];
}

function resolveModule(fromFile, spec) {
  if (!spec.startsWith('.')) return null;
  const base = join(dirname(fromFile), spec);
  for (const candidate of [
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ])
    if (existsSync(candidate)) return candidate;
  return null;
}

/**
 * Every value name reachable from `entry`, as a map of file → names it declares. `names`
 * is the set wanted from `entry`, or `'*'` for everything it exports.
 */
export function reachableExports(entry) {
  const reached = new Map();
  const seen = new Set();
  const visit = (file, names) => {
    const tag = `${file}\0${names === '*' ? '*' : [...names].sort().join(',')}`;
    if (seen.has(tag)) return;
    seen.add(tag);
    const source = read(file);
    const wanted = (name) => names === '*' || names.has(name);
    for (const name of localExports(source)) {
      if (!wanted(name)) continue;
      if (!reached.has(file)) reached.set(file, new Set());
      reached.get(file).add(name);
    }
    for (const [, typeOnly, list, spec] of source.matchAll(NAMED_REEXPORT)) {
      if (typeOnly) continue;
      const target = resolveModule(file, spec);
      if (!target) continue;
      const pulled = new Set();
      for (const raw of list.split(',')) {
        const part = raw.trim();
        if (!part || part.startsWith('type ')) continue;
        const [source_, alias = source_] = part.split(/\s+as\s+/);
        if (wanted(alias)) pulled.add(source_);
      }
      if (pulled.size > 0) visit(target, pulled);
    }
    for (const [, spec] of source.matchAll(STAR_REEXPORT)) {
      const target = resolveModule(file, spec);
      if (target) visit(target, names);
    }
  };
  visit(entry, '*');
  return reached;
}

function filesUnder(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...filesUnder(full));
    else out.push(full);
  }
  return out;
}

const testsBeside = (file) => readdirSync(dirname(file)).filter((name) => TEST_FILE.test(name));
const hasNamesakeTest = (file) => {
  const stem = basename(file, '.tsx');
  return testsBeside(file).some((name) => name.replace(TEST_FILE, '') === stem);
};

/** Names in the `## Tier 1` table of the stability doc. */
export function tierOneFamilies(markdown) {
  const section = markdown.split(/^## Tier 1\b.*$/m)[1]?.split(/^## /m)[0] ?? '';
  return [...section.matchAll(/^\|\s*`(\w+)`\s*\|/gm)].map((m) => m[1]);
}

/** Counts every family group in a repository rooted at `root`. */
export function survey(root = REPO) {
  const src = join(root, 'packages/ui/src');

  const componentsDir = join(src, 'components');
  const components = readdirSync(componentsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const dir = join(componentsDir, entry.name);
      return {
        name: entry.name,
        names: [],
        suite: readdirSync(dir).some((name) => TEST_FILE.test(name)),
      };
    });

  // The date pickers have their own entry, for their optional peer; they are blocks all the same.
  const reached = new Map();
  for (const entry of ['index.ts', 'datepicker.ts'].filter((name) => existsSync(join(src, name)))) {
    for (const [file, names] of reachableExports(join(src, entry))) {
      reached.set(file, new Set([...(reached.get(file) ?? []), ...names]));
    }
  }
  const blocks = filesUnder(join(src, 'blocks'))
    .filter((file) => file.endsWith('.tsx') && !TEST_FILE.test(file) && !PLATFORM_FILE.test(file))
    .map((file) => ({ file, names: [...(reached.get(file) ?? [])].filter((n) => PASCAL.test(n)) }))
    .filter(({ names }) => names.length > 0)
    .map(({ file, names }) => ({
      name: basename(file, '.tsx'),
      names,
      suite: hasNamesakeTest(file),
    }));

  const chartsDir = join(src, 'charts');
  const chartTestImports = new Set(
    readdirSync(chartsDir)
      .filter((name) => TEST_FILE.test(name))
      .flatMap((name) =>
        [...read(join(chartsDir, name)).matchAll(/import\s*\{([^}]*)\}\s*from/g)].flatMap((m) =>
          m[1].split(',').map((part) => part.trim().split(/\s+as\s+/)[0])
        )
      )
  );
  const charts = readdirSync(chartsDir)
    .filter((name) => CHART_FILE.test(name))
    .map((name) => {
      const file = join(chartsDir, name);
      const names = localExports(read(file)).filter((n) => PASCAL.test(n));
      return {
        name: basename(name, '.tsx'),
        names,
        suite: hasNamesakeTest(file) || names.some((n) => chartTestImports.has(n)),
      };
    });

  const tierOne = tierOneFamilies(read(join(root, STABILITY_DOC)));
  const families = [...components, ...blocks, ...charts];
  const matchOf = (tierName) =>
    families.find((f) => key(f.name) === key(tierName) || f.names.includes(tierName));
  const unmatched = tierOne.filter((name) => !matchOf(name));
  const candidates = tierOne.filter((name) => matchOf(name)?.suite);

  return { components, blocks, charts, tierOne, unmatched, candidates };
}

const withSuite = (group) => `${group.filter((f) => f.suite).length}/${group.length}`;

/** The headline table, padded the way Prettier pads a Markdown table. */
export function renderHeadline(counts) {
  const total = counts.components.length + counts.blocks.length + counts.charts.length;
  const rows = [
    ['Measure', 'Count'],
    ['Families (component directories, exported block files, charts)', String(total)],
    ['Shipped in a production application (Tier 1)', String(counts.tierOne.length)],
    ['Not in Tier 1', String(total - counts.tierOne.length)],
    ['Component families with a contract suite', withSuite(counts.components)],
    ['Block families with a contract suite', withSuite(counts.blocks)],
    ['Chart families with a contract suite', withSuite(counts.charts)],
    ['Qualifying as `candidate` (Tier 1 with a suite)', String(counts.candidates.length)],
  ];
  const widths = [0, 1].map((col) => Math.max(...rows.map((row) => row[col].length)));
  const line = (cells) => `| ${cells.map((cell, i) => cell.padEnd(widths[i])).join(' | ')} |`;
  return [line(rows[0]), line(widths.map((w) => '-'.repeat(w))), ...rows.slice(1).map(line)].join(
    '\n'
  );
}

/** The stability doc with its headline regenerated. Throws when the markers are missing. */
export function syncHeadline(markdown, counts) {
  if (!MARKED.test(markdown)) throw new Error(`${STABILITY_DOC} has no stability:headline markers`);
  return markdown.replace(
    MARKED,
    `<!-- stability:headline -->\n\n${renderHeadline(counts)}\n\n<!-- /stability:headline -->`
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const counts = survey();
  if (counts.unmatched.length > 0) {
    console.error(
      `${STABILITY_DOC}: Tier 1 names no component, block or chart: ${counts.unmatched.join(', ')}`
    );
    process.exit(1);
  }
  const file = join(REPO, STABILITY_DOC);
  const text = read(file);
  const synced = syncHeadline(text, counts);
  if (process.argv.includes('--write')) {
    writeFileSync(file, synced);
    console.log(`${STABILITY_DOC}: headline regenerated`);
  } else if (synced !== text) {
    console.error(
      `${STABILITY_DOC}: headline differs from the source. Run: bun run docs:stability`
    );
    process.exit(1);
  } else {
    console.log(`${STABILITY_DOC}: headline matches the source`);
  }
}
