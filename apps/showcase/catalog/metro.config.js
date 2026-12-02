const { withWhileUIMetro } = require('@thewhileloop/whileui/metro');
const { showcaseMetroConfig } = require('../metro.monorepo.cjs');

/** @type {import('expo/metro-config').MetroConfig} */
const config = showcaseMetroConfig(__dirname);

// Seven looks, each in a light and a dark variant (themes/palette.ts). Uniwind compiles only
// the variants it is told about; `light` and `dark` are always there.
const THEMES = ['paper', 'atelier', 'dusk', 'tungsten', 'grain', 'mono', 'bloom'];

// The helper wraps Uniwind and keeps expo-asset, expo-font and @expo/vector-icons on
// the real react-native so icon fonts load on device. It resolves from packages/ui/dist,
// so run `bun run build` before the first `expo start` after a clean checkout.
module.exports = withWhileUIMetro(config, {
  cssEntryFile: './global.css',
  extraThemes: THEMES.flatMap((theme) => [`${theme}-light`, `${theme}-dark`]),
});
