import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { init } from './init';
import { IMPORT_WHILEUI } from './templates';

const REQUIRED = ['expo', 'uniwind'];
let root: string;

function app(files: Record<string, string>) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), text);
  }
}

function run(options: { brand?: string } = {}) {
  const lines: string[] = [];
  const run = jest.fn(() => true);
  const code = init(root, REQUIRED, {
    ...options,
    install: true,
    log: (line) => lines.push(line),
    run,
  });
  return { code, output: lines.join('\n'), run };
}

const read = (path: string) => readFileSync(join(root, path), 'utf8');

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'whileui-init-'));
});
afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('init', () => {
  it("adopts the stylesheet Expo's template already imports, keeping what is in it", () => {
    // The SDK 58 template: routes in src/app, a src/global.css imported through `@/`.
    const ownStyles = ':root {\n  --font-display: Inter;\n}\n';
    app({
      'package.json': JSON.stringify({
        dependencies: { expo: '~58.0.26', uniwind: '^1.12.2', '@thewhileloop/whileui': '^5.1.0' },
      }),
      'tsconfig.json': '{ "compilerOptions": { "paths": { "@/*": ["./src/*"] } } }',
      'src/global.css': ownStyles,
      'src/app/_layout.tsx':
        "import '@/global.css';\nexport default function Root() { return null; }",
    });

    const { code, output, run: install } = run({ brand: '#0f766e' });

    expect(code).toBe(0);
    expect(install).not.toHaveBeenCalled();
    expect(read('metro.config.js')).toContain("cssEntryFile: './src/global.css'");
    const css = read('src/global.css');
    expect(css).toContain(IMPORT_WHILEUI);
    expect(css).toContain("@import './theme.css';");
    expect(css.endsWith(ownStyles)).toBe(true);
    expect(read('src/theme.css')).toContain('--color-primary:');
    expect(read('css.d.ts')).toContain("declare module '*.css'");
    // The stylesheet is found and imported; only the root wiring is left, and named.
    expect(output).toContain("✓ src/global.css includes WhileUI's classes");
    expect(output).toContain('✓ The app imports src/global.css');
    expect(output).toContain('Last step, in src/app/_layout.tsx:');
  });

  it('installs what is missing, writes a new app its files, and is a no-op the second time', () => {
    app({
      'package.json': JSON.stringify({ dependencies: { expo: '~58.0.26' } }),
      'App.tsx':
        "import './global.css';\nimport { MotionProvider, PortalHost } from '@thewhileloop/whileui';\nexport default () => <MotionProvider><PortalHost /></MotionProvider>;",
    });

    const first = run();
    expect(first.run).toHaveBeenCalledWith('npx', [
      'expo',
      'install',
      '@thewhileloop/whileui',
      'uniwind',
    ]);
    expect(read('global.css').split('\n')[0]).toBe("@import 'tailwindcss';");

    // As if the install had landed.
    app({
      'package.json': JSON.stringify({
        dependencies: { expo: '~58.0.26', uniwind: '^1.12.2', '@thewhileloop/whileui': '^5.1.0' },
      }),
    });
    const files = {
      css: read('global.css'),
      theme: read('theme.css'),
      metro: read('metro.config.js'),
    };
    const second = run();
    expect(second.code).toBe(0);
    expect(second.run).not.toHaveBeenCalled();
    expect({
      css: read('global.css'),
      theme: read('theme.css'),
      metro: read('metro.config.js'),
    }).toEqual(files);
  });

  it('says so when --brand meets a theme the app already has', () => {
    app({
      'package.json': JSON.stringify({ dependencies: { expo: '~58.0.26' } }),
      'global.css': "@import 'tailwindcss';\n@import './theme.css';\n",
      'theme.css': '/* hand-written */\n',
    });
    const { output } = run({ brand: '#0f766e' });
    expect(read('theme.css')).toBe('/* hand-written */\n');
    expect(output).toContain("theme --brand '#0f766e' --out theme.css");
  });

  it('leaves a Metro config it did not write alone', () => {
    const custom = "module.exports = require('./my-metro');\n";
    app({
      'package.json': JSON.stringify({ dependencies: { expo: '~58.0.26' } }),
      'metro.config.js': custom,
    });
    const { code, output } = run();
    expect(code).toBe(1);
    expect(read('metro.config.js')).toBe(custom);
    expect(output).toContain('✗ Metro uses withWhileUIMetro');
  });

  it('refuses an app that is not an Expo app', () => {
    app({ 'package.json': JSON.stringify({ dependencies: { react: '19.3.0' } }) });
    expect(run().code).toBe(1);
  });
});
