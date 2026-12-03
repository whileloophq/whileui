# Agent rules

Coding agents and contributors that change this repository follow this file. The closer
file wins: `packages/ui/AGENTS.md` holds the component contract and
`apps/showcase/AGENTS.md` the rules for the showcase apps. Human contributors follow
[CONTRIBUTING.md](./CONTRIBUTING.md), which states the same gate.

## Read first

1. `docs/architecture.md`: scope, the supported stack, the platform and accessibility
   contracts, and the evidence a change owes. Where this file and it disagree, it wins and
   this file is stale; fix it.
2. The `AGENTS.md` nearest the files you will edit, then the code and tests around them.

## Map

| Path                                       | What                                                       |
| ------------------------------------------ | ---------------------------------------------------------- |
| `packages/ui/src/components/`, `blocks/`   | React Native components and application-shaped blocks      |
| `packages/ui/src/behavior/`                | Behaviour hooks the root entry exports                     |
| `packages/ui/src/parts/`                   | Drawn pieces the components share: glyphs, overlay host    |
| `packages/ui/src/lib/`                     | Recipes, theme hooks, React Native glue                    |
| `packages/ui/src/core/`                    | Renderer-free core, `@thewhileloop/whileui/core`           |
| `packages/ui/scripts/build-agent-docs.mjs` | Builds `dist/agent` from the README and the docs           |
| `packages/mcp/`                            | `@thewhileloop/whileui-mcp`, serves that catalog to agents |
| `skills/whileui/`                          | Agent skill for consumers; the build checks every name     |
| `apps/showcase/*`                          | The catalog and four made-up apps; see their `AGENTS.md`   |
| `fixtures/`                                | Consumer smoke fixtures: type-smoke, vite-smoke            |
| `e2e/`, `e2e/maestro/`                     | Browser evidence; native flows                             |
| `scripts/`                                 | The gates `verify` chains                                  |
| `docs/guidelines/`                         | Platform traps by topic, each with the gate that holds it  |
| `.claude/skills/pre-pr-review/`            | Review cards; `/pre-pr-review` runs them                   |
| `docs/stability.md`                        | Maturity of every family and the evidence behind it        |

Bun workspace (`bun@1.3.9`). Never run `yarn` here.

```bash
bun install
bun run format && bun run lint && bun run typecheck   # after every change
bun run test                  # jest-expo + RNTL contract suites
bun run test:web              # Playwright + axe on the exported catalog (Chromium, WebKit)
bun run verify                # every gate, in order; before pushing
bun run check:public          # fails on local paths, secrets, an email or a consumer's name
bun run check:design          # the apps name their theme's values: no hex, one-off sizes, radii, shadows
bun run check:themes          # each app's theme.generated.css is what its script writes now
bun run verify:package        # pack a tarball and check what a consumer would install
bun run test:native           # Maestro flows against a built app (see e2e/maestro)
bun run test:agent-native -- --platform ios   # the agent bridge on a debug build, confirmed by Maestro
bun run docs:api              # regenerate the props tables from the types
bun run snap -- --url http://localhost:8082 --click Controls --theme dark   # PNG + accessibility tree
cd apps/showcase/catalog && bun run dev                       # port 8082; the apps list their own
```

A consumer on a local link resolves `packages/ui/dist/`; rebuild after edits.

## Rules

- **Match the pinned stack** (`docs/architecture.md` > Supported stack). For anything the Expo SDK
  bundles, use the SDK's pin, never npm `latest`. For everything else, latest stable.
- **`bun run verify` before pushing.** Every gate runs locally; there is no CI to catch
  what was skipped.
- **`--max-warnings 0` is deliberate.** A rule that fires on something legitimate gets a
  config option that describes the legitimate case, or an `eslint-disable-next-line` with
  a `--` reason. Never a bare disable, a file-wide one, or a rule switched off globally.
- **Docs ship with the change.** `README.md` is the front door; `docs/components.md`
  indexes every export; `docs/reference.md` holds every API section and the props tables,
  generated from the types. A component or block change without its docs is not finished. The steps are in `packages/ui/AGENTS.md`.
- **No deprecated APIs.** When a package marks one deprecated, use the replacement.
- **The showcase apps are consumers.** Every rule here applies under `apps/showcase`,
  because readers copy what the showcase does.
- **Recurring mistakes get a gate.** Before adding a rule, ask which check in `verify`
  fails when it is broken; if none, add the check in the same change or accept that the
  rule is advisory.
- **Delete, do not deprecate.** Pre-stable: a superseded API is removed, with a major bump
  and the call-site fix in the changeset.
- **Do not bloat.** Remove what tangles the code or costs size or speed. Having no
  importer yet is not, on its own, a reason to delete.

## Evidence

Each layer proves something the one below cannot (`docs/architecture.md` > Evidence model).
Jest and RNTL cannot prove OS keyboards, Android back, portal layering, gesture
arbitration or real focus, so a change touching any of those owes Maestro, Playwright or
a named showcase step. Every fixed defect owes a regression test at the layer that found
it.

- **Each catalog screen's announcements are baselined** in `e2e/accessibility-tree.spec.ts`.
  A deliberate change reruns it with `--update-snapshots=all` (plain `--update-snapshots`
  skips an addition, because the file assertion matches partially), restores any regex line it
  rewrote as a literal, and deletes `test-results/rebaselines.patch`. The `.aria.yml` diff
  is the accessibility review. Never update a baseline to make a failure go away.
- **Check a screen before calling it done:** `bun run snap` renders it headlessly and
  prints its accessibility tree and console errors. `--screen` and `--size` cover several
  in one call; `--audit` adds the control checks and axe. One call per pass.

## Public repository

Tracked files describe the library, never a product built on it. Do not name a consuming
application, its screens or its paths; write "a consuming app". The same applies to commit
messages and pull requests. `bun run check:public` fails on local paths, secrets and
emails, and on product names when a local, gitignored `CONSUMERS.md` lists them; without
one it skips that list.

Reading another project to understand it is encouraged; copying its code is a licensing
act. Reimplementing from understanding needs no attribution. Adapting MIT code keeps the
notice in a file header. Anything not MIT, Apache or BSD is not adapted. Never publish a
claim about another project's code that you have not verified against its source, and
keep comparisons out of the docs: a decision record stands on its own reasoning.

## Releasing

Versions move through Changesets only. A release has one changeset: the first change
creates it and every later change edits it, raising its bump if needed, so it reads as
one upgrade guide. Write it for someone upgrading: what changed, what to fix at the call
site, why. `check:changeset` fails on a second file, or on package source changed without
it. `bun run release:version` applies it; `bun run release` re-verifies and publishes. Never
edit a `CHANGELOG.md`: the release writes it from the changeset.

## Device runs

A change to a control or an overlay runs `maestro --platform ios test e2e/maestro` against
an iOS release build: whether each control is its own accessibility element shows only
there. A change to the agent bridge or to how a control registers runs
`bun run test:agent-native` on iOS and Android against a debug build. Other files point
here rather than restating this.

## Guidelines

Known traps by topic, each with the gate that holds it. Read the one for the area you are
changing.

| File                                | Covers                                                              |
| ----------------------------------- | ------------------------------------------------------------------- |
| `docs/guidelines/controls.md`       | The control base, focus, touch targets, class overrides, composites |
| `docs/guidelines/overlays.md`       | Backdrops, overlay names, nested portals, Escape, drawer rows       |
| `docs/guidelines/keyboard.md`       | Keyboard avoidance in sheets, docks, the simulator's keyboard       |
| `docs/guidelines/text-and-fonts.md` | `FontProvider`, Android bold, line heights, third-party components  |
| `docs/guidelines/uniwind-metro.md`  | The Metro rewrite, missing icons, `@source`, linked consumers       |
| `docs/guidelines/tooling.md`        | TypeScript, Jest, ESLint, Reanimated and SDK bump traps             |
| `docs/guidelines/devices.md`        | Emulator storage, stale Android bundles, Maestro swipes             |

Add an entry when you hit something non-obvious and specific enough to act on. Each entry
leads with the rule in bold, then gives the symptom, the cause and the fix, and ends with
`Gate:` when a check holds that entry alone. Write the trap, not a map of the code or the story of finding it. State the rule and
how to check it rather than a dated measurement. Keep entries short, consolidate, and
delete what is outdated.
