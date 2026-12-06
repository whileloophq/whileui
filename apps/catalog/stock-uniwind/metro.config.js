// The catalog's Metro config with Uniwind's own code in place of the copy that
// packages/ui/patches changed. `bun run test:web:stock` exports with it, through
// EXPO_OVERRIDE_METRO_CONFIG; the catalog's own config stays what a consumer writes.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const config = require('../metro.config.js');

const root = path.resolve(__dirname, '../../..');
const patched = path.join(root, 'node_modules', 'uniwind');
const { version } = require(path.join(patched, 'package.json'));
const patch = path.join(root, 'packages', 'ui', 'patches', `uniwind@${version}.patch`);
const stock = path.join(root, 'node_modules', '.cache', 'whileui-stock-uniwind');
fs.rmSync(stock, { recursive: true, force: true });
fs.cpSync(patched, stock, { recursive: true });
execFileSync('patch', [
  '--reverse',
  '--strip=1',
  '--silent',
  '--directory',
  stock,
  '--input',
  patch,
]);

// Resolves as if from the installed copy, which Uniwind's resolver knows as its own (it
// sends `react-native` there from everywhere else), then serves the stock file instead.
// Outermost, because WhileUI's resolver calls Metro's default and skips any set before it.
const inside = (file, dir) => file.startsWith(dir + path.sep);
const upstream = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, name, platform) => {
  const origin = context.originModulePath;
  const from = inside(origin, stock)
    ? { ...context, originModulePath: patched + origin.slice(stock.length) }
    : context;
  const found = (upstream ?? context.resolveRequest)(from, name, platform);
  if (found.type !== 'sourceFile' || !inside(found.filePath, patched)) return found;
  return { ...found, filePath: stock + found.filePath.slice(patched.length) };
};

module.exports = config;
