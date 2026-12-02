const { withWhileUIMetro } = require('@thewhileloop/whileui/metro');
const { showcaseMetroConfig } = require('../metro.monorepo.cjs');

/** @type {import('expo/metro-config').MetroConfig} */
const config = showcaseMetroConfig(__dirname);

// Resolves from packages/ui/dist, so run `bun run build` at the root before the first start.
module.exports = withWhileUIMetro(config, {
  cssEntryFile: './global.css',
});
