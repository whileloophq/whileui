import { defineConfig, devices } from '@playwright/test';

/**
 * The made-up apps on the web: each exported and served on its own port, then held by its
 * smoke spec to a first screen, no console error and no axe violation. Runs against the
 * export, as `e2e/playwright.config.ts` does for the catalog, in Chromium and WebKit.
 */
const APPS = [
  { dir: 'clayhouse', port: 8085 },
  { dir: 'offgrid', port: 8091 },
  { dir: 'ledgerline', port: 8093 },
  { dir: 'meridian', port: 8095 },
];

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  // A test that only passes on the second attempt is a finding, not a pass.
  retries: 0,
  outputDir: '../../../test-results/apps',
  reporter: 'list',
  use: { trace: 'retain-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  // Exported first and never reused, so a run cannot pass against a stale bundle.
  webServer: APPS.map(({ dir, port }) => ({
    command: 'bun run build:web && bun run serve:web',
    cwd: `../${dir}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 180_000,
    stdout: 'ignore' as const,
    stderr: 'pipe' as const,
  })),
});
