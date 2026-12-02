import { THEME_TOKEN_SPECS } from '../core/theme-contract';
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
  | 'expo'
  | 'metro'
  | 'css-entry'
  | 'css-base'
  | 'css-classes'
  | 'theme'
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
  };
}

/**
 * Every setup step that fails without an error, in the order the README gives them.
 * `required` is the packages WhileUI needs beside itself: its required peers.
 */
export function diagnose(app: AppSnapshot, required: readonly string[]): Check[] {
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
      "Optional. Without it, motion outside Reanimated ignores the system's reduce-motion setting.",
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
