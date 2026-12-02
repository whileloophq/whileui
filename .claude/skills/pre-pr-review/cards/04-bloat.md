# Bloat

## Perspective

The repository rule is "do not bloat": remove what tangles the code or costs size or
speed, and do not add what nothing needs. Well-meaning additions are the usual source:
prose docblocks, comments that restate code, defensive fallbacks for impossible cases,
adapters kept "for compatibility", speculative props. Each is small; together they make a
library hard to read. This card asks what the diff adds that could go with no loss.

Code that has no importer yet is not bloat on its own (`AGENTS.md` > Rules). Judge it by
tangle and cost, not by its call count.

## Review process

1. **Read each comment:** does it say something the code cannot? If not, it goes.
2. **Read each new export, prop or branch:** which screen needs it? A new addition with
   nothing pulling it is speculative.
3. **Look for two ways of doing one thing** after the change.

## Key questions

- Is any docblock longer than three lines? Does it explain _why_, or narrate _what_?
- Is an `AGENTS.md` rule repeated as a comment at a call site?
- Is any `@deprecated` alias, adapter or re-export kept so callers need not change? The
  rule is delete and replace: pre-stable, a superseded API is removed, with a major bump
  and the call-site fix in the changeset.
- Is there a fallback (`?? default`, `if (!x) return`) for a case a typed caller cannot
  produce?
- Is a new component or prop added because it "might be useful", with no screen pulling
  it?
- Did many lines of comments arrive with a few lines of code?
- Is a configuration option added with no screen that sets it?
- Is a compatibility shim kept for a caller in this repository? Change the caller.

## Red flags

- Section-banner comments or prose paragraphs that only repeat the file structure.
- Comments explaining a value the token name already explains.
- An alias of an existing hook (`useResolvedThemeColors` for `useThemeColors`).
- A platform-file copy of a shared helper (`cn`, `tv`) instead of importing it.
- A prop that exists only so a caller need not be edited.
- Showcase copy longer than one sentence per section.
- A second implementation of a component for another renderer (`docs/architecture.md` >
  Scope, non-goals).

## Green flags

- Refactors with net-negative diffs.
- One-line rationale only where the code is surprising: the unitless `calc`, the
  `onSelect` collision.
- Every new prop exercised by the showcase.

## Codebase-specific patterns

- House style: let names and file structure explain sections; comments state only a
  constraint or non-obvious reason.
- A trim pass reads as mostly deletions.
