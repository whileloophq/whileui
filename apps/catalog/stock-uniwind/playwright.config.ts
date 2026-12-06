import { defineConfig, devices } from '@playwright/test';

/**
 * The catalog on stock Uniwind. The patch in packages/ui/patches is optional, so a consumer
 * may run without it; this exports the catalog with Uniwind's own code and holds every
 * screen's accessibility tree to the baselines the patched run uses. The patch only caches
 * theme reads, so a difference is a defect the patch hides.
 */
const PORT = 8099;

export default defineConfig({
  testDir: '../../../e2e',
  testMatch: ['accessibility-tree.spec.ts', 'lifecycle-leaks.spec.ts'],
  fullyParallel: true,
  retries: 0,
  outputDir: '../../../test-results/stock-uniwind',
  reporter: 'list',
  // The patched run owns the baselines; this one never writes them.
  updateSnapshots: 'none',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `bun run build:web --clear && node stock-uniwind/check-export.mjs && bunx expo serve --port ${PORT}`,
    cwd: '..',
    env: { EXPO_OVERRIDE_METRO_CONFIG: 'stock-uniwind/metro.config.js' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore',
    stderr: 'pipe',
  },
});
