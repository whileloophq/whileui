import { THEME_TOKEN_SPECS } from '../core/theme-contract';
import { diagnose, meetsMinimum, type CheckId } from './doctor';
import type { AppSnapshot } from './project';
import { BASE_IMPORTS, importTheme, metroConfig } from './templates';
import { themeCss } from './theme';

const REQUIRED = ['expo', 'react-native-reanimated', 'uniwind'];
const METRO_CONFIG = metroConfig('global.css');
const globalCss = (theme: string) => [...BASE_IMPORTS, importTheme(theme)].join('\n');

/** An app set up the way `init` leaves it, with its root component wired. */
function readyApp(): AppSnapshot {
  return {
    packageJson: {
      dependencies: {
        '@thewhileloop/whileui': '^5.1.0',
        expo: '~58.0.26',
        'react-native-reanimated': '~4.7.1',
        uniwind: '^1.12.2',
      },
    },
    files: {
      'metro.config.js': METRO_CONFIG,
      'global.css': globalCss('theme.css'),
      'theme.css': themeCss().css,
      'app/_layout.tsx': `import '../global.css';
import { MotionProvider, PortalHost } from '@thewhileloop/whileui';
export default function Root() {
  return <MotionProvider><Stack /><PortalHost /></MotionProvider>;
}`,
    },
  };
}

function statusOf(app: AppSnapshot, id: CheckId) {
  return diagnose(app, REQUIRED).find((check) => check.id === id);
}

describe('doctor', () => {
  it('passes an app set up the way init leaves it', () => {
    const checks = diagnose(readyApp(), REQUIRED);
    expect(checks.filter((check) => check.status !== 'pass')).toEqual([]);
  });

  it('names the missing packages and the command that installs them', () => {
    const app = readyApp();
    delete app.packageJson!.dependencies!.uniwind;
    expect(statusOf(app, 'packages')).toMatchObject({
      status: 'fail',
      detail: 'Missing. Run: npx expo install uniwind',
    });
  });

  it('flags an Expo SDK below 58', () => {
    const app = readyApp();
    app.packageJson!.dependencies!.expo = '~57.0.0';
    expect(statusOf(app, 'expo')?.status).toBe('fail');
  });

  it("explains the icon trap when Metro calls Uniwind's wrapper directly", () => {
    const app = readyApp();
    app.files['metro.config.js'] = METRO_CONFIG.replace(/withWhileUIMetro/g, 'withUniwindConfig');
    expect(statusOf(app, 'metro')?.detail).toMatch(/vector-icons glyph blank/);
  });

  it('follows cssEntryFile to a stylesheet outside the root', () => {
    const app = readyApp();
    app.files['metro.config.js'] = METRO_CONFIG.replace('./global.css', './src/styles.css');
    app.files['src/styles.css'] = globalCss('../theme.css').replace('./../', '../');
    delete app.files['global.css'];
    app.files['app/_layout.tsx'] = app.files['app/_layout.tsx']!.replace(
      'global.css',
      'src/styles.css'
    );
    expect(diagnose(app, REQUIRED).filter((check) => check.status !== 'pass')).toEqual([]);
  });

  it('follows a tsconfig alias to the stylesheet, and not to one with the same name', () => {
    const app = readyApp();
    app.files['tsconfig.json'] = '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }';
    app.files['app/_layout.tsx'] = app.files['app/_layout.tsx']!.replace(
      "'../global.css'",
      "'@/global.css'"
    );
    // The alias points at src/global.css, which is not the stylesheet Metro compiles.
    expect(statusOf(app, 'css-imported')?.status).toBe('fail');
    app.files['metro.config.js'] = metroConfig('src/global.css');
    app.files['src/global.css'] = app.files['global.css']!.replace('./theme.css', '../theme.css');
    expect(statusOf(app, 'css-imported')?.status).toBe('pass');
  });

  it("catches the stylesheet that never tells Tailwind where WhileUI's classes are", () => {
    const app = readyApp();
    app.files['global.css'] =
      `@import 'tailwindcss';\n@import 'uniwind';\n@import './theme.css';\n`;
    expect(statusOf(app, 'css-classes')?.status).toBe('fail');
  });

  it('still accepts the older @source line', () => {
    const app = readyApp();
    app.files['global.css'] =
      `@import 'tailwindcss';\n@import 'uniwind';\n@source './node_modules/@thewhileloop/whileui/dist';\n@import './theme.css';\n`;
    expect(statusOf(app, 'css-classes')?.status).toBe('pass');
  });

  it('counts the colour tokens a hand-written theme leaves out', () => {
    const app = readyApp();
    const [first, second] = THEME_TOKEN_SPECS;
    app.files['theme.css'] = themeCss()
      .css.split('\n')
      .filter((line) => !line.includes(`${first!.cssVar}:`) && !line.includes(`${second!.cssVar}:`))
      .join('\n');
    expect(statusOf(app, 'theme')?.detail).toMatch(/^2 missing, such as/);
  });

  // A theme file written before an upgrade lacks the tokens added since: the app runs, and
  // Uniwind warns about each at start.
  it('warns about the visual tokens a theme written before an upgrade leaves out', () => {
    const app = readyApp();
    app.files['theme.css'] = themeCss()
      .css.split('\n')
      .filter((line) => !/--ui-(track-radius|light-angle):/.test(line))
      .join('\n');
    expect(statusOf(app, 'visual-tokens')).toMatchObject({
      status: 'warn',
      detail: expect.stringMatching(/^2 missing, such as --ui-\S+, --ui-\S+\. Each keeps/),
    });
    expect(statusOf(app, 'theme')?.status).toBe('pass');
  });

  // Bun installs a peer below its range without a word.
  it('names a peer installed below the version WhileUI needs', () => {
    const app = { ...readyApp(), installed: { uniwind: '1.12.2', expo: '58.0.26' } };
    const checks = diagnose(app, REQUIRED, { uniwind: '>=1.14.0', expo: '>=58.0.0' });
    expect(checks.find((check) => check.id === 'versions')).toMatchObject({
      status: 'fail',
      detail:
        'Older than WhileUI needs: uniwind 1.12.2 (needs >=1.14.0). Upgrade each to at least that version.',
    });
    app.installed.uniwind = '1.14.0';
    expect(
      diagnose(app, REQUIRED, { uniwind: '>=1.14.0' }).find((check) => check.id === 'versions')
        ?.status
    ).toBe('pass');
  });

  it('leaves versions alone when nothing is installed to read', () => {
    expect(statusOf(readyApp(), 'versions')).toBeUndefined();
  });

  it('compares a version with a minimum by number, not as text', () => {
    expect(meetsMinimum('1.9.0', '>=1.14.0')).toBe(false);
    expect(meetsMinimum('1.14.0', '>=1.14.0')).toBe(true);
    expect(meetsMinimum('1.14.1-beta.2', '>=1.14.0')).toBe(true);
    expect(meetsMinimum('2.0', '>=1.14.0')).toBe(true);
    expect(meetsMinimum('0.13.0', '>=0.13.0')).toBe(true);
    // A range in another form is not judged.
    expect(meetsMinimum('1.0.0', '^2.0.0')).toBe(true);
  });

  it('notices an app that never imports its stylesheet or renders PortalHost', () => {
    const app = readyApp();
    app.files['app/_layout.tsx'] = 'export default function Root() { return <Stack />; }';
    expect(statusOf(app, 'css-imported')?.status).toBe('fail');
    expect(statusOf(app, 'portal-host')?.status).toBe('fail');
    // Optional, so a warning rather than a failure.
    expect(statusOf(app, 'motion-provider')?.status).toBe('warn');
  });

  it('passes an app whose root is WhileUIProvider, which renders both', () => {
    const app = readyApp();
    app.files['app/_layout.tsx'] = `import '../global.css';
import { WhileUIProvider } from '@thewhileloop/whileui';
export default function Root() {
  return <WhileUIProvider><Stack /></WhileUIProvider>;
}`;
    expect(statusOf(app, 'portal-host')?.status).toBe('pass');
    expect(statusOf(app, 'motion-provider')?.status).toBe('pass');
  });

  it('stops at a folder with no package.json', () => {
    expect(diagnose({ packageJson: null, files: {} }, REQUIRED)).toEqual([
      expect.objectContaining({ id: 'package-json', status: 'fail' }),
    ]);
  });
});

describe('theme', () => {
  it('writes every colour token for a brand colour', () => {
    const { css } = themeCss('#e11d48');
    for (const spec of THEME_TOKEN_SPECS) expect(css).toContain(`${spec.cssVar}:`);
  });

  it('refuses something that is not a colour', () => {
    expect(() => themeCss('nope')).toThrow('"nope" is not a colour');
  });
});
