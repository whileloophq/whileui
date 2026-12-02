# Changesets

A release has one changeset. The first change a consumer could notice creates it; every
later change edits that file, and raises its bump when a change needs a bigger one.
`check:changeset` in `verify` fails on a second file, and on package source changed
without the changeset.

```bash
bun run changeset          # only when there is none yet: describe it, pick a bump
bun run release:version    # apply pending changesets: bump version, write CHANGELOG
bun run release            # verify, build, publish
```

Write the entry for someone upgrading, not for the commit log: what changed, what they
have to do about it, and why. A `major` entry that does not say what to change at the
call site is not finished.

Changesets become the published CHANGELOG, so they are public release notes: describe the
library, never a consuming product.
