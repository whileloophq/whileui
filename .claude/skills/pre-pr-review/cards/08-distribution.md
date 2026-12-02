# Distribution

## Perspective

Apps install WhileUI from npm, so a packaging mistake is a bug in every app, and the
monorepo cannot see it. Workspace resolution hides missing `files`, broken export maps,
undeclared dependencies, duplicated peers and Uniwind classes that stop being detected
once the package sits in `node_modules`. This card reviews what a consumer receives,
not what the repo contains.

**Run this card when the diff touches** `package.json`, the export map, `tsconfig`,
dependencies, `src/index.ts`, `src/core/index.ts`, `src/vite.ts`, `fixtures/`, `global.css`
or `metro.config.js`. Skip it otherwise.

## Review process

1. **Ask what the tarball contains** after this change: `files`, `exports`, `dist`.
2. **Trace one public import** end to end, from both Metro with Expo and Vite with React
   Native Web.
3. **Check dependency placement:** peer, dependency or dev.

## Key questions

- Does a new public entry point appear in `exports`, in `files`, and in a fixture import
  test? Every subpath is verified from both consumer environments.
- Does anything rely on a deep import into internals? That is not a supported path.
- Is a new runtime import declared? A workspace symlink resolves hoisted packages the
  consumer will not have.
- Should this be a **peer**? React, React Native, React Native Web, Reanimated, Worklets,
  Gesture Handler and `@rn-primitives` break when duplicated: context and native
  registration are singletons. Optional capabilities are optional peers behind adapters.
- Do peer ranges match the pinned stack in `docs/architecture.md`, or are they wider than what the
  gates test?
- Does the change introduce class names that Uniwind must discover in the **published**
  artifact? A consumer may need `@source` pointing into `node_modules`, and detection
  can fail when only compiled JS ships. The monorepo's
  `@source '../../packages/ui/src'` is not evidence.
- Would `publint` or `@arethetypeswrong/cli` have something to say about this?
- If conditional exports are used, does `browser` precede the community `react-native`
  condition so React Native Web resolves correctly?

## Red flags

- A new export in `src/index.ts` with no `docs/components.md` row, `docs/reference.md`
  section or fixture import.
- A runtime import added to `dependencies` that should be a peer, or vice versa.
- A peer range wider than the stack the gates test (an `expo` range that admits an SDK
  older than the one `docs/architecture.md` pins).
- A new file type in `dist` that `files` does not ship.
- Test files, fixtures or harness code reaching `dist`. `tsconfig.build.json` excludes
  them; a new test location must be excluded there too.
- Evidence gathered against the workspace package rather than the packed tarball.
- A consumer-side config change documented only in a commit message.

## Green flags

- Export map stays small; one new subpath, one new fixture import.
- Peer range moves in the same diff as the stack it tracks.
- A packaging change comes with the fixture that would have caught it.

## Codebase-specific patterns

- `fixtures/type-smoke` compiles the public types as a consumer;
  `fixtures/vite-smoke` proves React Native Web consumption.
- `packages/ui/src/core/index.ts` is the renderer-free entry, `./core`; it must stay
  importable without React or React Native present. That means under Bun or once bundled,
  not plain Node, whose loader wants file extensions the build does not write.
- `prepack` copies the root `README.md` into the package, so the published README is the
  repository's.
- Distribution contract: `docs/architecture.md` > Distribution contract.
