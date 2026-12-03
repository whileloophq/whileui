import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * A canary for the workaround in `metro.cjs`.
 *
 * On iOS and Android, Uniwind rewrites every `from 'react-native'` to its own wrapper.
 * Before 1.13.0 that wrapper was a hand-written list of getters, and an export missing
 * from it arrived as `undefined` with no build error: `expo-asset` imports
 * `AssetRegistry`, which was on no list, and every icon glyph silently disappeared, so
 * `withWhileUIMetro` routes such packages to the real `react-native`. Since 1.13.0 the
 * wrapper forwards every export it does not wrap.
 *
 * This test records the gap between the two lists, so either change fails it:
 * Uniwind closing the gap means the workaround can shrink, and an upgrade opening a new
 * gap means some package may already be broken. Both happen only on a dependency bump,
 * which is exactly when this should be read.
 */
// The exemption in `metro.cjs` stays until an iOS run with `@expo/vector-icons` and
// `withUniwindConfig` alone draws the icons (TODO.md).
const KNOWN_GAP: string[] = [];

function getters(file: string): Set<string> {
  const source = readFileSync(file, 'utf8');
  return new Set([...source.matchAll(/^\s*get\s+([A-Za-z_$][\w$]*)\s*\(/gm)].map((m) => m[1]!));
}

const packageDir = (name: string) => dirname(require.resolve(`${name}/package.json`));

describe("Uniwind's react-native wrapper", () => {
  it('drops the same React Native exports as when the Metro workaround was last checked', () => {
    const reactNative = getters(join(packageDir('react-native'), 'index.js'));
    const wrapperFile = join(packageDir('uniwind'), 'src/components/index.ts');
    const wrapper = getters(wrapperFile);
    const forwardsTheRest = /Object\.keys\(ReactNative\)\.forEach/.test(
      readFileSync(wrapperFile, 'utf8')
    );
    // Guards the parsing itself: an empty read would report every export as fixed.
    expect(reactNative.size).toBeGreaterThan(50);
    expect(wrapper.size).toBeGreaterThan(forwardsTheRest ? 15 : 50);

    const gap = forwardsTheRest ? [] : [...reactNative].filter((name) => !wrapper.has(name));
    const closed = KNOWN_GAP.filter((name) => !gap.includes(name));
    const opened = gap.filter((name) => !KNOWN_GAP.includes(name));

    const problems = [
      closed.length > 0 &&
        `Uniwind now passes through ${closed.join(', ')}. Remove them from KNOWN_GAP. ` +
          'If AssetRegistry is among them, run an app on iOS with @expo/vector-icons and ' +
          'withUniwindConfig alone: if the icons draw, delete the exemption in metro.cjs ' +
          '(NEEDS_REAL_REACT_NATIVE and the resolver around it) in a patch release, and ' +
          'keep withWhileUIMetro as a plain pass-through to withUniwindConfig.',
      opened.length > 0 &&
        `React Native exports ${opened.join(', ')}, which Uniwind's wrapper does not. A ` +
          'package that imports one gets undefined on iOS and Android with no error. Search ' +
          "node_modules for runtime imports of each from 'react-native'; add any package an " +
          'app uses to NEEDS_REAL_REACT_NATIVE in metro.cjs, then add the names to KNOWN_GAP.',
    ].filter(Boolean);

    if (problems.length > 0) throw new Error(problems.join('\n\n'));
  });
});
