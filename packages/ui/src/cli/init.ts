import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { cssHas, diagnose, formatChecks, type CheckId } from './doctor';
import { collectCss, cssEntryOf, hasPackage, metroConfigOf, readApp } from './project';
import { themeCss } from './theme';
import {
  CSS_DECLARATION,
  IMPORT_TAILWIND,
  IMPORT_UNIWIND,
  IMPORT_WHILEUI,
  importTheme,
  metroConfig,
  PACKAGE_NAME,
  ROOT_WIRING,
} from './templates';

export interface InitOptions {
  brand?: string;
  /** False to only write files, as in tests or when the packages are already there. */
  install: boolean;
  log: (line: string) => void;
  /** Runs a command in the app folder with its output shown; true when it succeeds. */
  run: (command: string, args: string[]) => boolean;
}

const THEME_FILE = 'theme.css';
const CSS_TYPES_FILE = 'css.d.ts';
const ROOT_COMPONENTS = [
  'src/app/_layout.tsx',
  'app/_layout.tsx',
  'App.tsx',
  'App.js',
  'src/App.tsx',
];
const WIRING_CHECKS: readonly CheckId[] = ['css-imported', 'portal-host', 'motion-provider'];

/** Puts new `@import` lines after the stylesheet's own, where CSS requires them. */
function withImports(css: string, lines: string[]): string {
  const existing = css.split('\n');
  const lastImport = existing.reduce(
    (last, line, index) => (/^@import\s/.test(line) ? index : last),
    -1
  );
  existing.splice(lastImport + 1, 0, ...lines);
  return existing.join('\n');
}

/**
 * Sets up an Expo app: installs what is missing at versions that match its SDK, writes
 * the Metro config and a theme where there are none, and adds the lines its stylesheet
 * lacks. Nothing already in a file is changed or removed; `doctor` at the end says what
 * is still needed. Returns the exit code.
 */
export function init(root: string, required: readonly string[], options: InitOptions): number {
  const { log } = options;
  const before = readApp(root);
  if (!before.packageJson) {
    log("No package.json here. Run this in your app's folder.");
    return 1;
  }
  if (!hasPackage(before, 'expo')) {
    log('This is not an Expo app. Follow the manual setup in the README instead.');
    return 1;
  }

  const missing = [PACKAGE_NAME, ...required].filter((name) => !hasPackage(before, name));
  if (missing.length > 0 && options.install) {
    log(`Installing ${missing.join(', ')}`);
    // `expo install` picks the versions that match the app's SDK and uses its package manager.
    if (!options.run('npx', ['expo', 'install', ...missing])) {
      log('Install failed; nothing else was changed.');
      return 1;
    }
  }

  const write = (file: string, text: string, message: string) => {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), text);
    log(message);
  };

  const app = readApp(root);
  const entry = cssEntryOf(app);

  const metro = metroConfigOf(app);
  if (!metro) {
    write('metro.config.js', metroConfig(entry), 'Wrote metro.config.js');
  } else if (!metro.text.includes('withWhileUIMetro')) {
    log(`Left ${metro.file} as it is: it needs withWhileUIMetro, as below.`);
  }

  const has = cssHas(collectCss(app, entry));
  const lines = [
    ...(has.tailwind ? [] : [IMPORT_TAILWIND]),
    ...(has.uniwind ? [] : [IMPORT_UNIWIND]),
    ...(has.whileui ? [] : [IMPORT_WHILEUI]),
  ];
  const themePath = posix.join(posix.dirname(entry), THEME_FILE);
  if (has.missingTokens.length > 0 && !existsSync(join(root, themePath))) {
    const theme = themeCss(options.brand);
    write(themePath, theme.css, `Wrote ${themePath}`);
    theme.warnings.forEach((warning) => log(`  contrast ${warning}`));
    lines.push(importTheme(THEME_FILE));
  } else if (options.brand !== undefined) {
    log(`Kept the existing theme, so --brand was not used. To replace it:`);
    log(`  npx ${PACKAGE_NAME} theme --brand '${options.brand}' --out ${themePath}`);
  }
  const css = app.files[entry];
  if (css === undefined) {
    write(entry, `${lines.join('\n')}\n`, `Wrote ${entry}`);
  } else if (lines.length > 0) {
    write(entry, withImports(css, lines), `Added ${lines.length} imports to ${entry}`);
  }

  const hasCssDeclaration = Object.entries(app.files).some(
    ([path, text]) => path.endsWith('.d.ts') && /declare\s+module\s+['"]\*\.css['"]/.test(text)
  );
  if (
    app.files['tsconfig.json'] !== undefined &&
    !hasCssDeclaration &&
    !existsSync(join(root, CSS_TYPES_FILE))
  ) {
    write(CSS_TYPES_FILE, CSS_DECLARATION, `Wrote ${CSS_TYPES_FILE}`);
  }

  const after = readApp(root);
  const checks = diagnose(after, required);
  log('');
  log(formatChecks(checks));

  if (checks.some((item) => item.status !== 'pass' && WIRING_CHECKS.includes(item.id))) {
    const rootFile = ROOT_COMPONENTS.find((path) => after.files[path] !== undefined);
    const fromRoot = rootFile ? posix.relative(posix.dirname(rootFile), entry) : entry;
    const cssImport =
      checks.find((item) => item.id === 'css-imported')?.status === 'pass'
        ? ''
        : `import '${fromRoot.startsWith('.') ? fromRoot : `./${fromRoot}`}';\n`;
    log('');
    log(`Last step, in ${rootFile ?? 'your root component'}:`);
    log('');
    log(`${cssImport}${ROOT_WIRING}`);
  }
  return checks.some((item) => item.status === 'fail' && !WIRING_CHECKS.includes(item.id)) ? 1 : 0;
}
