# Showcase apps

Rules for `apps/showcase`: four made-up apps that show WhileUI in a product. The rules in
`apps/catalog/AGENTS.md` apply to them, beside the root `AGENTS.md` and the component
contract in `packages/ui/AGENTS.md`: these apps are consumers.

| App           | Port | What                                       |
| ------------- | ---- | ------------------------------------------ |
| `clayhouse/`  | 8084 | A made-up ceramics studio                  |
| `offgrid/`    | 8090 | A made-up streetwear shop                  |
| `ledgerline/` | 8092 | A made-up finance app on the chart set     |
| `meridian/`   | 8094 | A made-up travel planner with an assistant |

Everything that belongs to the showcase alone sits here: the apps' smoke specs in `e2e/`,
which serve each web export one port up (`bun run test:web:apps`), and their theme and
Uniwind pin checks in `checks/`. Nothing outside this folder depends on it.

- **Each app stands alone**, with no launcher linking them and no link to them in the
  catalog's UI.
- **The apps route with expo-router**, so Android back, browser history and deep links
  work; each tab keeps its state. expo-router's root already holds a `SafeAreaProvider`,
  so a layout adds none.
- **expo-router's `Stack` stops a page that scrolls as a document from scrolling on the
  web**: each web screen sits in a box one window tall. An app that lets the browser
  scroll its page (OFFGRID) renders a `Slot` on the web, with browser history as the
  stack; iOS and Android keep the native `Stack`.
- **A single-page web export answers a deep link with "Not Found" unless the host
  rewrites** unknown paths to its one `index.html`; `expo serve` and most static hosts do
  not. Static output (`web.output: "static"`) writes a page per route but serves buttons
  before React hydrates, so a first tap can do nothing.
