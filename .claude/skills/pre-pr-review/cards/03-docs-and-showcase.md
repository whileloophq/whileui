# Docs and showcase

## Perspective

The docs describe the library and the showcases prove it. `docs/components.md` indexes
every export, `docs/reference.md` holds every API section and props table, and
`apps/showcase/catalog` demonstrates each one. A change that touches a component, block or
export without touching them is incomplete (`packages/ui/AGENTS.md` > Adding, changing or
removing an export).

## Review process

1. **List what the diff adds, removes or renames:** exports, props, blocks, files,
   scripts.
2. **Find each one's `docs/components.md` row, its `docs/reference.md` section, its
   showcase demo, and any other doc that names it.**
3. **Check the docs still describe reality:** commands run, paths exist, links resolve.

## Key questions

- New or changed component or block: a row in `docs/components.md`, a section in
  `docs/reference.md` with its generated props table, and a demo in
  `apps/showcase/catalog`?
- Changed prop: is its doc comment and `@default` updated, and was `bun run docs:api` run?
- Removed or renamed: gone from `docs/components.md`, `docs/reference.md`, the README, the
  showcase and `index.ts`, with no orphan reference?
- New export path: in `package.json` `exports` and documented?
- Does any doc still name a file, command or directory this diff deletes?
- Extracted from an app: does the app import it in this same change?
- New export: is its maturity declared in `docs/stability.md`, and is the claim honest? A
  new export starts `experimental`; a demo alone never makes it `stable` (`docs/architecture.md` >
  Maturity and lifecycle).
- Does the diff contradict `docs/architecture.md`: a dependency off the pinned stack, or a rule it
  drops without saying so? Either the plan changes in this diff or the code does.
- Does any tracked file or the commit message name a consuming app, its screens, its
  business model or a path inside its repository (`AGENTS.md` > Public repository)?
- Does it make a claim about another project? The claim must be verified against that
  project's source, neutral in tone, and needed for a decision being documented.
  Otherwise cut it (`AGENTS.md` > Public repository).

## Red flags

- `docs/components.md` or `docs/reference.md` unchanged in a diff that adds or removes an
  export.
- A hand-written props table between `<!-- api:Name -->` markers.
- `AGENTS.md` checklist steps referencing paths the diff removes.
- Claims that contradict `docs/architecture.md` > Scope.
- A tracked file linking to a gitignored file (`TODO.md`, `CONSUMERS.md`).
- A `stable` claim with no product call site behind it.
- A consuming app named, or one of its paths quoted, in a tracked file.

## Green flags

- The docs, the showcase and `docs/stability.md` change in the same commit as the code
  when the public API or maturity evidence changes.
- `git grep` for an old name returns nothing after a rename.

## Codebase-specific patterns

- `README.md` is the front door: install, setup and the first screen.
  `docs/components.md` holds the component and block tables, which the agent docs build
  reads. `docs/reference.md` holds the API sections.
- `apps/showcase/catalog/App.tsx` is the executable component catalog for native and
  React Native Web.
- `docs/architecture.md` is scope and contracts,
  `AGENTS.md` is day-to-day rules. A diff that outdates one of them must change it.
