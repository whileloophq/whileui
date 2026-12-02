---
name: pre-pr-review
description: >-
  Perspective-based self-review of the current branch using the review cards beside this
  skill. Reviews the branch diff against main from every applicable perspective in parallel and reports only improvements (CR/QUESTION), never what is
  satisfied. Optionally takes a GitHub issue number or URL for intent context. Use before
  opening or updating a PR.
---

# Perspective-based branch review

Review the current branch from the perspectives in `cards/` beside this file, reporting
only what could be improved. This is the author's self-review; it does not
replace a human one.

## 1. Guard

If `.claude/skills/pre-pr-review/cards/` does not exist, say so and stop.

## 2. Diff scope

- Base: `git merge-base HEAD origin/main` (fall back to local `main`).
- Scope: `git diff <merge-base>...HEAD` **plus** uncommitted working-tree changes.
- Collect `git diff --stat`. If empty, report nothing to review and stop.

## 3. Intent (optional)

- If invoked with an argument (`/pre-pr-review 12` or an issue URL), fetch it:
  `gh issue view <n> --json number,title,body`.
- Otherwise take the first standalone number in the branch name; if the fetched title
  is clearly unrelated to the diff, drop it and say the review ran without intent.

## 4. Fan out — one subagent per card

Launch **one Agent call per applicable card, all in a single message**. Always run
these six:

1. Token discipline — `01-tokens.md`
2. Renderer boundary — `02-renderer-boundary.md`
3. Docs and showcase — `03-docs-and-showcase.md`
4. Bloat — `04-bloat.md`
5. Accessibility and touch — `05-accessibility-touch.md`
6. Comments and docstrings — `06-comments-and-docstrings.md`

Add these two when the diff qualifies:

7. Verification — `07-verification.md`, when the diff changes behaviour, fixes a
   defect, or touches tests.
8. Distribution — `08-distribution.md`, when the diff touches `package.json`, the
   export map, `tsconfig`, dependencies, `src/index.ts`, `src/core/index.ts`, `src/vite.ts`,
   `fixtures/`, `global.css` or `metro.config.js`.

Add these focused cards when the diff qualifies:

9. Component contract — `09-component-contract.md`, when the diff changes a component,
   block, public prop, state model, context, ref, callback or export.
10. Interaction and performance — `10-interaction-performance.md`, when the diff
    changes press, motion, gesture, scrolling, lists, images, timers or animation
    policy.
11. Web production — `11-web-production.md`, when the diff changes public UI behaviour,
    layout, focus, overlays, platform files, responsive styles, browser packaging or
    browser tests.

Each prompt includes: the card's path (`.claude/skills/pre-pr-review/cards/<file>`), branch
name, merge-base SHA, changed-file list (the agent reads
the diff itself — do not paste it), the issue if found, and these instructions:

- Read exactly **one** card; use its Review process, Key questions, Red flags and
  Codebase-specific patterns as the checklist.
- Read changed files with surrounding context where a finding needs it.
- Report only what is visible from this perspective.
- Findings only — no praise, no "satisfied" items. Each: `file:line`, severity `CR`
  (change needed) or `QUESTION` (needs clarification), one short paragraph, optional
  one-line suggestion. Return exactly "no findings" if clean.

## 5. Merge

Combine. If two perspectives flag the same `file:line`, keep it under the more
relevant card and note the overlap once.
