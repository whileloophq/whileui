const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Metro for an app under `apps/`: the catalog or a showcase app. It watches the repository root, so an
 * edit to packages/ui reaches the app, and resolves from the app's and the root's
 * node_modules.
 *
 * It also keeps Metro away from folders no app imports from: the gitignored `.experiments`
 * worktrees, each with its own install, and the generated native and web build folders,
 * about 300,000 files that Metro would otherwise crawl and watch itself whenever watchman
 * is unavailable.
 *
 * Note for scripted runs: `CI=1 expo start` turns file watching off, so the app keeps
 * receiving the bundle it first built. Leave CI unset when you want edits to reach a
 * running app.
 */
function appMetroConfig(appDir) {
  const config = getDefaultConfig(appDir);
  const root = path.resolve(__dirname, '..');
  config.watchFolders = [root];
  config.resolver.nodeModulesPaths = [
    path.resolve(appDir, 'node_modules'),
    path.resolve(root, 'node_modules'),
  ];
  const apps = escape(path.join(root, 'apps'));
  config.resolver.blockList = [].concat(config.resolver.blockList ?? [], [
    new RegExp(`^${escape(path.join(root, '.experiments'))}/.*`),
    // Native projects and web exports: generated, never imported.
    new RegExp(`^${apps}/(catalog|showcase/[^/]+)/(ios|android|dist)/.*`),
  ]);
  return config;
}

module.exports = { appMetroConfig };
