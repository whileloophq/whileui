import { THEME_TOKEN_SPECS } from '../core/theme-contract';
import { VISUAL_TOKEN_SPECS } from '../core/visual-token-contract';
import {
  collectCss,
  cssEntryOf,
  hasPackage,
  importsFile,
  metroConfigOf,
  packageRange,
  sourceFiles,
  type AppSnapshot,
} from './project';
import { BASE_IMPORTS, IMPORT_WHILEUI, metroConfig, PACKAGE_NAME } from './templates';

export type CheckId =
  | 'package-json'
  | 'packages'
  | 'versions'
  | 'expo'
  | 'metro'
  | 'css-entry'
  | 'css-base'
  | 'css-classes'
  | 'theme'
  | 'visual-tokens'
  | 'css-imported'
  | 'portal-host'
  | 'motion-provider';

export interface Check {
  id: CheckId;
  label: string;
  status: 'pass' | 'fail' | 'warn';
  /** What is wrong and how to fix it; empty when the check passes. */
  detail?: string;
}

const MIN_EXPO_SDK = 58;

function check(id: CheckId, label: string, ok: boolean, detail: string, optional = false): Check {
  if (ok) return { id, label, status: 'pass' };
  return { id, label, status: optional ? 'warn' : 'fail', detail };
}

/** The stylesheet has Tailwind, Uniwind and the WhileUI import (or an older `@source`). */
export function cssHas(css: string) {
  return {
    tailwind: /@import\s+['"]tailwindcss['"]/.test(css),
    uniwind: /@import\s+['"]uniwind['"]/.test(css),
    whileui:
      css.includes(`${PACKAGE_NAME}/whileui.css`) ||
      /@source\s+['"][^'"]*whileui[^'"]*['"]/.test(css),
    missingTokens: THEME_TOKEN_SPECS.filter((spec) => !css.includes(`${spec.cssVar}:`)).map(
      (spec) => spec.cssVar
    ),
    missingVisualTokens: VISUAL_TOKEN_SPECS.filter((spec) => !css.includes(`${spec.cssVar}:`)).map(
      (spec) => spec.cssVar
    ),
  };
}

/** Whether `version` meets a `>=1.14.0` range, the form WhileUI's peers use; any other form passes. */
export function meetsMinimum(version: string, range: string): boolean {
  const minimum = /^>=\s*(\d+(?:\.\d+)*)$/.exec(range.trim())?.[1];
  const actual = /^\d+(?:\.\d+)*/.exec(version)?.[0];
  if (!minimum || !actual) return true;
  const want = minimum.split('.').map(Number);
  const have = actual.split('.').map(Number);
  for (let index = 0; index < Math.max(want.length, have.length); index += 1) {
    const difference = (have[index] ?? 0) - (want[index] ?? 0);
    if (difference !== 0) return difference > 0;
  }
  return true;
}

/**
 * Every setup step that fails without an error, in the order the README gives them.
 * `required` is the packages WhileUI needs beside itself: its required peers.
 * `minimums` is each peer's range, such as `>=1.14.0`, which a package manager may not
 * enforce: Bun installs an older peer without a word.
 */
export function diagnose(
  app: AppSnapshot,
  required: readonly string[],
  minimums: Readonly<Record<string, string>> = {}
): Check[] {
  if (!app.packageJson) {
    return [
      check('package-json', 'package.json', false, "None here. Run this in your app's folder."),
    ];
  }
  const checks: Check[] = [];

  const missing = [PACKAGE_NAME, ...required].filter((name) => !hasPackage(app, name));
  checks.push(
    check(
      'packages',
      'WhileUI and its peers are installed',
      missing.length === 0,
      `Missing. Run: npx expo install ${missing.join(' ')}`
    )
  );

  // Only what node_modules shows: a manifest's range says what may be installed, not what is.
  const known = required.filter((name) => app.installed?.[name] !== undefined);
  const stale = known.filter((name) => !meetsMinimum(app.installed![name]!, minimums[name] ?? ''));
  if (known.length > 0) {
    checks.push(
      check(
        'versions',
        "WhileUI's peers are new enough",
        stale.length === 0,
        `Older than WhileUI needs: ${stale
          .map((name) => `${name} ${app.installed![name]} (needs ${minimums[name]})`)
          .join(', ')}. Upgrade each to at least that version.`
      )
    );
  }

  const expo = packageRange(app, 'expo');
  const sdk = expo ? Number(/\d+/.exec(expo)?.[0]) : undefined;
  if (sdk !== undefined && sdk < MIN_EXPO_SDK) {
    checks.push(
      check('expo', `Expo SDK ${MIN_EXPO_SDK} or later`, false, `This app is on expo ${expo}.`)
    );
  }

  const entry = cssEntryOf(app);
  const metro = metroConfigOf(app);
  checks.push(
    check(
      'metro',
      'Metro uses withWhileUIMetro',
      Boolean(metro?.text.includes('withWhileUIMetro')),
      !metro
        ? `No metro.config.js. Create one:\n\n${metroConfig(entry)}`
        : metro.text.includes('withUniwindConfig')
          ? `${metro.file} calls withUniwindConfig directly, which leaves every @expo/vector-icons glyph blank on iOS and Android. Use withWhileUIMetro from '${PACKAGE_NAME}/metro'; it takes the same options.`
          : `${metro.file} does not call withWhileUIMetro, so no className is styled. Wrap the config:\n\n${metroConfig(entry)}`
    )
  );

  if (app.files[entry] === undefined) {
    checks.push(
      check(
        'css-entry',
        'The CSS entry exists',
        false,
        `${entry} is missing. Create it with:\n\n${BASE_IMPORTS.join('\n')}`
      )
    );
    return checks;
  }

  const css = cssHas(collectCss(app, entry));
  checks.push(
    check(
      'css-base',
      `${entry} imports Tailwind and Uniwind`,
      css.tailwind && css.uniwind,
      `Start ${entry} with:\n\n${BASE_IMPORTS.slice(0, 2).join('\n')}`
    ),
    check(
      'css-classes',
      `${entry} includes WhileUI's classes`,
      css.whileui,
      `Tailwind does not look in node_modules, so every component renders unstyled. Add after the Uniwind import:\n\n${IMPORT_WHILEUI}`
    ),
    check(
      'theme',
      'The theme defines every colour token',
      css.missingTokens.length === 0,
      `${css.missingTokens.length} missing, such as ${css.missingTokens.slice(0, 3).join(', ')}. A missing token leaves its colour unset. Generate a full theme and import it from ${entry}:\n\nnpx ${PACKAGE_NAME} theme --brand '#4f46e5' --out theme.css`
    ),
    check(
      'visual-tokens',
      'The theme defines every visual token',
      css.missingVisualTokens.length === 0,
      `${css.missingVisualTokens.length} missing, such as ${css.missingVisualTokens.slice(0, 3).join(', ')}. Each keeps WhileUI's default, and Uniwind warns about it at start. A theme file written before an upgrade lacks the tokens added since: write it again with themePresetToCss, or with npx ${PACKAGE_NAME} theme.`,
      true
    )
  );

  const sources = sourceFiles(app);
  checks.push(
    check(
      'css-imported',
      `The app imports ${entry}`,
      importsFile(app, entry),
      `Nothing imports it, so no styles load. Import it at the top of your root component.`
    ),
    check(
      'portal-host',
      'PortalHost is rendered',
      // WhileUIProvider renders it.
      sources.some(([, text]) => /<(PortalHost|WhileUIProvider)\b/.test(text)),
      'Select, Popover, Tooltip and HoverCard open into it, and show nothing without it. Wrap your root in <WhileUIProvider>, or render <PortalHost /> as its last child.'
    ),
    check(
      'motion-provider',
      'MotionProvider wraps the app',
      sources.some(([, text]) => /<(MotionProvider|WhileUIProvider)\b/.test(text)),
      'Optional. Without it, WhileUI follows the system reduce-motion setting; add it only to override motion mode or in tests.',
      true
    )
  );

  return checks;
}

export function formatChecks(checks: readonly Check[]): string {
  const mark = { pass: '✓', fail: '✗', warn: '!' } as const;
  return checks
    .map((item) => {
      const line = `${mark[item.status]} ${item.label}`;
      if (!item.detail) return line;
      const indented = item.detail
        .split('\n')
        .map((text) => (text ? `    ${text}` : ''))
        .join('\n');
      return `${line}\n${indented}`;
    })
    .join('\n');
}
