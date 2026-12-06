# Catalog

Rules for `apps/catalog`, the library's test app: every component and block, in seven
looks, on port 8082. The root `AGENTS.md` and the component contract in
`packages/ui/AGENTS.md` apply: the catalog is a consumer. The showcase apps follow these
rules too.

The browser suite in the root `e2e/` serves the catalog's web export on 8083, and the
Maestro flows in `e2e/maestro/` drive its native builds. `stock-uniwind/` exports it
against an unpatched Uniwind and reruns its accessibility trees (`bun run test:web:stock`).

- **Build only from WhileUI.** Words through `Text`, presses through `Pressable`, overlays
  on `OverlayHost` or `Sheet`, pictures through `SmartImage`. Never React Native's `Text`,
  `Pressable`, `Modal` or `Image`. Every screen in a `Container`; a scroll view's column on
  its content container.
- **Name the theme's values.** No hex, no one-off sizes, no radii off the preset; type
  from the theme's scale. `bun run check:design` holds the catalog, the showcase apps and
  the templates to it, and lint holds them to the primitive rule above. Known exceptions
  sit in the check's `ALLOWANCES`, which may only fall: lower the number in the change
  that fixes one.
- **Stand alone**, as a consumer's app would: its own `package.json`, `app.json`,
  `metro.config.js`, `global.css` and assets. It shares two things with the showcase apps,
  both beside it in `apps/`: `metro.monorepo.cjs`, and `modules/`, local Expo modules
  linked through `expo.autolinking.nativeModulesDir`. `touch-overlay` draws each touch for
  README recordings, only when the app is launched with `-ShowTouches YES`
  (`scripts/demo/record-ios.mjs`); the apps carry no code for it.
- **Demos are product scenes**: a card with real copy and a job, not a specimen grid. The
  catalog talks about a product, never about itself.
- **Generated, not tracked:** `ios/` and `android/` come from `expo prebuild`. Never
  hand-edit them. The seven looks are generated with `bun run theme` from
  `themes/palette.ts`; `LOOKS.md` describes each look and how to add one.
- **Public.** No real product, person or email. Placeholder addresses use reserved
  domains. Generated imagery ships as WebP, except app icons and splash art, which Expo
  takes as PNG.
