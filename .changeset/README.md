# Changesets

Changesets are written **at release time only**—one short file per changed package
(`@thewhileloop/whileui` and `@thewhileloop/whileui-mcp` separately) so each `CHANGELOG.md`
stays clean and regular commits carry no changelog churn.

**Bump levels** (derived from `git diff <last-tag>..HEAD` on public exports and peers):
`patch` for fixes/refactors/docs, `minor` for new components/subpaths or additive optional
props, `major` for breaking changes or raised peer ranges. Do not bump to `major` without
explicit approval; use prereleases (`bunx changeset pre enter next` / `pre exit`) when
iterating on a major across multiple publishes.

```bash
bun run changeset          # at release time: one concise note per changed package
bun run release:version    # bump versions and write CHANGELOG.md
bun run release            # verify, build, publish and tag
```

Write for someone upgrading, not as a commit diary: for a `major`, lead with a
`## Breaking changes` `Before → After` table so both humans and consumer coding agents can
apply the migration mechanically, followed by brief `## Highlights`. Describe the library,
never a consuming product.
