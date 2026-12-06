import { defineConfig, devices } from '@playwright/test';

/**
 * Browser evidence for the React Native Web target. Runs against the *exported* bundle,
 * not the dev server: web is a production target, and the dev server does not exercise
 * the same Metro output a user would load.
 *
 * WebKit is not optional here. It is the engine on every iOS browser, and it is where
 * focus management and `:focus-visible` behaviour diverge from Chromium.
 */
const PORT = 8083;

/** The Vite fixture's preview and dev server ports; `e2e/vite-smoke.spec.ts` uses the same. */
const VITE_SMOKE_PORT = 8097;
const VITE_DEV_PORT = 8098;

export default defineConfig({
  testDir: '.',
  fullyParallel: true,
  // No retries. These run on a developer's machine before a push, and a test that only
  // passes on the second attempt is a finding, not a pass.
  retries: 0,
  // Relative to this file otherwise; pinned at the repo root where `.gitignore` is.
  outputDir: '../test-results',
  reporter: 'list',

  use: {
    baseURL: `http://localhost:${PORT}`,
    // Nothing retries, so capture the first failure properly.
    trace: 'retain-on-failure',
  },

  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],

  webServer: [
    {
      // Export first so the run cannot silently pass against a stale `dist/`.
      command: 'bun run build:web && bun run serve:web',
      cwd: '../apps/catalog',
      // The catalog installs the agent bridge in development and when this is set, so
      // `e2e/agent-bridge.spec.ts` can drive the export through `window.__agent`.
      env: { EXPO_PUBLIC_AGENT_BRIDGE: '1' },
      url: `http://localhost:${PORT}`,
      // Never reuse: a server left running serves a stale bundle, which exporting first
      // exists to prevent.
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    {
      command: `bun install && bun run build && bunx vite preview --port ${VITE_SMOKE_PORT} --strictPort`,
      cwd: '../fixtures/vite-smoke',
      url: `http://localhost:${VITE_SMOKE_PORT}`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    // After the one above, which installs. `--force` prebundles afresh: the fixture's copy of
    // WhileUI changes with each build, and its lockfile, which Vite's cache keys on, does not.
    {
      command: `bunx vite --port ${VITE_DEV_PORT} --strictPort --force`,
      cwd: '../fixtures/vite-smoke',
      url: `http://localhost:${VITE_DEV_PORT}`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
  ],
});
