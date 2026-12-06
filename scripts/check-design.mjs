/**
 * Holds the code readers copy, the catalog, the showcase apps and the templates, to the design system,
 * by counting rather than by taste.
 * React Native's own `Text`, `Pressable`, `Modal` and `Image` are ESLint's to catch
 * (`no-restricted-imports` in eslint.config.mjs), which reads imports rather than lines.
 *
 * Each app's colours, type scale and radii live in its theme (`scripts/theme.ts`,
 * `themes/` or `global.css`) and, for values a class cannot reach, one palette or data
 * file. Screens name those values; they never write them. Each rule below catches what
 * creeps in screen by screen while every screenshot still looks right: a theme colour
 * copied as hex, a one-off `text-[19px]`, a radius outside the preset, a hand-rolled
 * shadow, an emoji used as an icon.
 *
 * Breaks that predate a rule are a ratchet, the same shape as the axe allowance in
 * `e2e/accessibility.spec.ts`: each app may hold exactly the number in `ALLOWANCES`. More
 * fails, and so does fewer, so the number is lowered in the change that fixes one and can
 * only go down. A rule an app has no allowance for must stay at zero.
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Every app under `apps/showcase`, read from disk so a new one is checked from its first file.
 * None when the showcase is gone.
 */
export function showcaseApps(root) {
  const dir = join(root, 'apps', 'showcase');
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(join(dir, entry.name, 'package.json')))
    .map((entry) => entry.name)
    .sort();
}

/** Files whose job is to hold raw values: palettes, data, fonts, theme scripts. */
const VALUE_FILE = /(^|\/)(palette|data|fonts|theme)\.tsx?$/;

export const RULES = [
  {
    id: 'hex',
    why: 'a colour written in a screen; name it from the theme or the palette file',
    test: (line, file) =>
      !VALUE_FILE.test(file) &&
      (/['"`]#(?:[0-9A-Fa-f]{3,4}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{8})['"`]/.test(line) ||
        /\b(?:rgba?|hsla?|oklch|oklab)\(\s*[\d.]/.test(line)),
  },
  {
    id: 'text-size',
    why: 'a one-off text size; use a step of the type scale (Text `size` or `variant`)',
    test: (line, file) =>
      /\btext-\[[0-9.]+(?:px|rem)?\]/.test(line) ||
      (!VALUE_FILE.test(file) && /\bfontSize\s*:\s*\d/.test(line)),
  },
  {
    id: 'radius',
    why: 'a radius off the preset; use rounded-sm, -md, -lg, -xl or -full',
    test: (line, file) =>
      /\brounded(?:-[tblr]{1,2})?-(?:2xl|3xl|\[[^\]]+\])/.test(line) ||
      (!VALUE_FILE.test(file) && /\bborder(?:\w*)Radius\s*:\s*\d/.test(line)),
  },
  {
    id: 'shadow',
    why: "a hand-rolled shadow; use the library's shadow recipe (useShadowStyle)",
    test: (line) =>
      /\bshadow(?:Color|Opacity|Radius|Offset)\s*:|\belevation\s*:|\bboxShadow\s*:/.test(line),
  },
  {
    id: 'emoji',
    why: 'an emoji in the interface; use the app’s icon set',
    // Pictographs, flags, and the symbols and dingbats (★, ✓, ✱, ⭐) that stand in for icons.
    test: (line) => /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}]/u.test(line),
  },
];

/**
 * Breaks an app may hold when a new rule lands, as `{ app: { rule: count } }`. Lower a
 * number in the change that fixes one; never raise it. Every app is at zero.
 */
export const ALLOWANCES = {};

/** Every `.ts`/`.tsx` source under `dir`, generated, native and test files left out. */
export function sourceFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', 'dist', 'ios', 'android', '.expo', 'scripts'].includes(entry.name))
      continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(full));
    else if (/\.tsx?$/.test(entry.name) && !/\.(d|test)\.tsx?$/.test(entry.name)) out.push(full);
  }
  return out;
}

/** The rule breaks in one file's source, as `{ line, rule }`. */
export function findings(source, file) {
  const found = [];
  source.split('\n').forEach((text, i) => {
    for (const rule of RULES) {
      if (rule.test(text, file)) found.push({ line: i + 1, rule });
    }
  });
  return found;
}

/**
 * Compares counted breaks with the allowance. Returns the messages that fail the check:
 * an app over its allowance lists every break of that rule; an app under it says to lower
 * the number, which is how the ratchet only turns one way.
 */
export function compare(app, counted, allowance = {}) {
  const errors = [];
  const ids = new Set([...Object.keys(counted), ...Object.keys(allowance)]);
  for (const id of ids) {
    const list = counted[id] ?? [];
    const allowed = allowance[id] ?? 0;
    if (list.length > allowed) {
      errors.push(
        `${app}: ${list.length} ${id} (allowed ${allowed}) — ${list[0].rule.why}\n` +
          list.map((f) => `  ${f.where}`).join('\n')
      );
    } else if (list.length < allowed) {
      errors.push(
        `${app}: ${id} is down to ${list.length} from ${allowed}. Lower ALLOWANCES.${app}['${id}'] in scripts/check-design.mjs.`
      );
    }
  }
  return errors;
}

function count(root, dir) {
  const counted = {};
  for (const file of sourceFiles(join(root, dir))) {
    const rel = relative(root, file);
    for (const { line, rule } of findings(readFileSync(file, 'utf8'), rel)) {
      (counted[rule.id] ??= []).push({ rule, where: `${rel}:${line}` });
    }
  }
  return counted;
}

const isMain = process.argv[1] === fileURLToPath(import.meta.url);
if (isMain) {
  const root = join(fileURLToPath(import.meta.url), '..', '..');
  const errors = [];
  let held = 0;
  const apps = showcaseApps(root);
  const targets = [
    ['catalog', join('apps', 'catalog')],
    ...apps.map((app) => [app, join('apps', 'showcase', app)]),
    ['templates', 'templates'],
  ];
  for (const [name, dir] of targets) {
    errors.push(...compare(name, count(root, dir), ALLOWANCES[name]));
    held += Object.values(ALLOWANCES[name] ?? {}).reduce((a, b) => a + b, 0);
  }

  if (errors.length > 0) {
    console.error(errors.join('\n\n'));
    process.exit(1);
  }
  console.log(
    `check:design: the catalog, ${apps.length} showcase apps and the templates checked` +
      (held > 0 ? `; ${held} older breaks allowed, to clear` : '')
  );
}
