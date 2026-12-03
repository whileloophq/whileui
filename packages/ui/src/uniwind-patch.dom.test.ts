import { dirname, join } from 'node:path';

/**
 * `patches/uniwind@1.14.0.patch` keeps each scope's CSS variable reads on the web until
 * something that can change a variable moves. A kept value that outlives its theme shows
 * the wrong colours with no error, so this loads the patched files the showcase apps run
 * and checks every way a kept read is let go. Delete it with the patch.
 */
const module = (path: string) =>
  join(dirname(require.resolve('uniwind/package.json')), 'dist/module', path);

/* eslint-disable @typescript-eslint/no-require-imports -- the patched files sit behind
   Uniwind's export map, so they load by path rather than through an import. */
const { getVariableValue } = require(module('hooks/useCSSVariable/getVariableValue.js'));
const { UniwindListener } = require(module('core/listener.js'));
const { CSSListener } = require(module('core/web/cssListener.js'));
const { StyleDependency } = require(module('common/consts.js'));
/* eslint-enable @typescript-eslint/no-require-imports */

const ROOT = { scopedTheme: null, rtl: null, variables: null };
const DARK = { scopedTheme: 'dark', rtl: null, variables: null };

// The package compiles without the DOM library, so that component code cannot reach for
// `document`; this test names the two DOM calls it makes.
type StyleElement = { textContent: string | null };
const { document } = globalThis as unknown as {
  document: {
    createElement(tag: 'style'): StyleElement;
    head: { appendChild(node: StyleElement): void };
  };
};

let sheet: StyleElement;
// jsdom passes no custom property down from the root, so the page theme is written on the
// element Uniwind reads from: its hidden probe, which carries no class outside a scope.
function setTones(page: string, dark: string) {
  sheet.textContent = `body > div:not([class]) { --tone: ${page}; } .dark { --tone: ${dark}; }`;
}

beforeAll(() => {
  sheet = document.createElement('style');
  document.head.appendChild(sheet);
  setTones('paper', 'ink');
});

describe('the uniwind patch', () => {
  it('is applied to the Uniwind the apps install', () => {
    expect(typeof CSSListener.mediaRevision).toBe('number');
    expect(getVariableValue('--tone', ROOT)).toBe('paper');
  });

  it('keeps a read until a revision moves, then reads again', () => {
    expect(getVariableValue('--tone', ROOT)).toBe('paper');
    setTones('cloth', 'ink');
    // Nothing told Uniwind, so the kept read stands.
    expect(getVariableValue('--tone', ROOT)).toBe('paper');

    UniwindListener.notify([StyleDependency.Theme]);
    expect(getVariableValue('--tone', ROOT)).toBe('cloth');
  });

  it('keeps each scope apart when their reads interleave', () => {
    UniwindListener.notify([StyleDependency.Variables]);
    expect(getVariableValue('--tone', DARK)).toBe('ink');
    expect(getVariableValue('--tone', ROOT)).toBe('cloth');
    expect(getVariableValue('--tone', DARK)).toBe('ink');
  });

  it('reads a scoped variable from its own scope, and again when the scope changes', () => {
    const sky = { scopedTheme: null, rtl: null, variables: { '--tone': 'sky' } };
    const ember = { scopedTheme: null, rtl: null, variables: { '--tone': 'ember' } };
    expect(getVariableValue('--tone', sky)).toBe('sky');
    expect(getVariableValue('--tone', ember)).toBe('ember');
    expect(getVariableValue('--tone', ROOT)).toBe('cloth');
    expect(getVariableValue('--tone', sky)).toBe('sky');
  });

  it('reads again after a colour scheme change or a media query switching', () => {
    setTones('dusk', 'ink');
    UniwindListener.notify([StyleDependency.ColorScheme]);
    expect(getVariableValue('--tone', ROOT)).toBe('dusk');

    setTones('night', 'ink');
    // The CSS listener counts each media query that switches a rule on or off.
    CSSListener.mediaRevision++;
    expect(getVariableValue('--tone', ROOT)).toBe('night');
  });
});
