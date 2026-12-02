# Vite smoke fixture

Builds WhileUI's portal-driven components with plain Vite, outside Expo.

## Coverage

- `PortalHost`
- `Select`
- `Popover`
- `Tooltip`
- `HoverCard`

## Run

```bash
cd fixtures/vite-smoke
bun install
bun run dev     # a dev server, to look at it
bun run build   # a production build, as `verify` runs it
```

If Vite fails to parse `@rn-primitives`' `dist/*.mjs`, check that `vite.config.ts` still
wraps its config in `withWhileUIViteCompat`.
