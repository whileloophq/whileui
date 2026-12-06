import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { uniwind } from 'uniwind/vite';
import { withWhileUIViteCompat } from '@thewhileloop/whileui/vite';

export default defineConfig(
  withWhileUIViteCompat({
    plugins: [react(), tailwindcss(), uniwind({ cssEntryFile: './src/global.css' })],
    // The package is linked from `packages/ui`. Resolving from the link, not its target,
    // finds its peers in this app's node_modules, as an installed copy does.
    resolve: { preserveSymlinks: true },
  })
);
