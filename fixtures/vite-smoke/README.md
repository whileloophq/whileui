# Vite smoke fixture

Builds WhileUI's portal-driven components with plain Vite, outside Expo.

## Coverage

- `PortalHost`
- `Select`
- `Popover`
- `Tooltip`
- `HoverCard`
- Styling from the theme, through Tailwind's and Uniwind's Vite plugins
- Reanimated motion, through the worklet plugin the helper runs, in a build and in the
  dev server

## Run

```bash
cd fixtures/vite-smoke
bun install
bun run dev     # the dev server, which `e2e/vite-smoke.spec.ts` also tests
bun run build   # a production build, as `verify` runs it
```

If Vite fails to parse `@rn-primitives`' `dist/*.mjs`, check that `vite.config.ts` still
wraps its config in `withWhileUIViteCompat`.
