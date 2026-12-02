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

/** The Vite fixture's preview port; `e2e/vite-smoke.spec.ts` uses the same one. */
const VITE_SMOKE_PORT = 8097;

/** Each made-up app's export port; its smoke spec in `e2e/apps` uses the same one. */
const APPS = [
  { dir: 'clayhouse', port: 8085 },
  { dir: 'offgrid', port: 8091 },
  { dir: 'ledgerline', port: 8093 },
  { dir: 'meridian', port: 8095 },
];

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
      cwd: '../apps/showcase/catalog',
      // The catalog installs the agent bridge in development and when this is set, so
      // `e2e/agent-bridge.spec.ts` can drive the export through `window.__agent`.
      env: { EXPO_PUBLIC_AGENT_BRIDGE: '1' },
      url: `http://localhost:${PORT}`,
      // Never reuse. The command above exports first precisely so a run cannot pass
      // against a stale bundle — reusing a server someone left running defeats that, and
      // it already produced one false failure against an old `dist`.
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
    // The made-up apps, each exported and served on its own port for `e2e/apps`.
    ...APPS.map(({ dir, port }) => ({
      command: 'bun run build:web && bun run serve:web',
      cwd: `../apps/showcase/${dir}`,
      url: `http://localhost:${port}`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore' as const,
      stderr: 'pipe' as const,
    })),
    {
      command: `bun install && bun run build && bunx vite preview --port ${VITE_SMOKE_PORT} --strictPort`,
      cwd: '../fixtures/vite-smoke',
      url: `http://localhost:${VITE_SMOKE_PORT}`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
    },
  ],
});
