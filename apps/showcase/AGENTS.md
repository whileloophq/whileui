# Showcase apps

Rules for `apps/showcase`. The root `AGENTS.md` applies, and so does the component
contract in `packages/ui/AGENTS.md`: these apps are consumers, and they are the first
thing a visitor judges the library by.

| App           | Port | What                                       |
| ------------- | ---- | ------------------------------------------ |
| `catalog/`    | 8082 | Every component and block, in seven looks  |
| `clayhouse/`  | 8084 | A made-up ceramics studio                  |
| `offgrid/`    | 8090 | A made-up streetwear shop                  |
| `ledgerline/` | 8092 | A made-up finance app on the chart set     |
| `meridian/`   | 8094 | A made-up travel planner with an assistant |

Each app's web export is served one port up (catalog 8083, the others 8085, 8091, 8093, 8095) for the browser suite: the catalog's specs in `e2e/`, each made-up app's smoke spec
in `e2e/apps/`.

- **Build only from WhileUI.** Words through `Text`, presses through `Pressable`, overlays
  on `OverlayHost` or `Sheet`, pictures through `SmartImage`. Never React Native's `Text`,
  `Pressable`, `Modal` or `Image`. Every screen in a `Container`; a scroll view's column on
  its content container.
- **Name the theme's values.** No hex, no one-off sizes, no radii off the preset; type
  from the theme's scale. `bun run check:design` holds all five apps to it, and lint holds
  them to the primitive rule above. Known exceptions sit in the check's `ALLOWANCES`,
  which may only fall: lower the number in the change that fixes one.
- **Each app stands alone**, as a consumer's app would: its own `package.json`,
  `app.json`, `metro.config.js`, `global.css` and assets. The apps are not linked through
  a launcher, and the catalog's own UI is not touched to reach them. The one shared
  folder is `modules/`: local Expo modules the apps link through
  `expo.autolinking.nativeModulesDir`. `touch-overlay` draws each touch for README
  recordings, only when the app is launched with `-ShowTouches YES`
  (`scripts/demo/record-ios.mjs`); the apps carry no code for it.
- **Demos are product scenes.** A card with real copy and a job, not a specimen grid. The
  catalog talks about a product, never about itself.
- **The four made-up apps route with expo-router**, so Android back, browser history and
  deep links work; each tab keeps its state. expo-router's root already holds a
  `SafeAreaProvider`, so a layout adds none.
- **expo-router's `Stack` stops a page that scrolls as a document from scrolling on the
  web.** Each web screen sits in an absolutely positioned box one window tall, so the
  document is never taller than the window. An app that lets the browser scroll its page
  (OFFGRID) renders a `Slot` on the web and lets browser history be the stack; iOS and
  Android keep the native `Stack`.
- **A single-page web export answers a deep link with "Not Found" unless the host
  rewrites.** `expo export --platform web` writes one `index.html`; `expo serve` and most
  static hosts do not send `/place/lume` to it. Configure the host to rewrite unknown paths
  to `index.html`. Static output (`web.output: "static"`) writes a page per route but
  serves buttons before React hydrates, so a first tap can do nothing.
- **Generated, not tracked:** `ios/` and `android/` come from `expo prebuild`. Never
  hand-edit them. The catalog's seven looks are generated with `bun run theme` from
  `themes/palette.ts`; `catalog/LOOKS.md` describes each look and how to add one.
- **Public.** No real product, person or email. Placeholder addresses use reserved
  domains. Generated imagery ships as WebP, except app icons and splash art, which Expo
  takes as PNG.
- **Check a screen before calling it done** with `bun run snap` against the app's port
  (`AGENTS.md` > Evidence).
