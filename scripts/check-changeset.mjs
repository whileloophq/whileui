/**
 * One release note per release. `.changeset/` holds at most one pending changeset, and a
 * change to a published package's source since `origin/main` edits it. A second file is
 * how the notes drift: each change adds its own, and the release reads as a log of
 * contradicting entries instead of one upgrade guide.
 */
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Pending changesets: every Markdown file in `.changeset/` but its README. */
export function pendingChangesets(files) {
  return files.filter((file) => file.endsWith('.md') && file !== 'README.md');
}

/** A published package's shipped source, not its tests. */
export function needsNote(path) {
  return (
    /^packages\/(ui|mcp)\/(src\/|package\.json$)/.test(path) &&
    !/\.test\.[cm]?[jt]sx?$|\/test\//.test(path)
  );
}

/** The failures for a set of pending changesets and the paths changed since main. */
export function changesetProblems({ pending, changed }) {
  if (pending.length > 1) {
    return [
      `${pending.length} pending changesets (${pending.join(', ')}). A release has one: ` +
        'merge them into one file and edit that file for every later change.',
    ];
  }
  const source = changed.filter(needsNote);
  const noteChanged = changed.some((path) => /^\.changeset\/(?!README\.md$).+\.md$/.test(path));
  if (source.length > 0 && !noteChanged) {
    const note = pending[0] ? `.changeset/${pending[0]}` : 'a new one (`bun run changeset`)';
    return [
      `Package source changed since origin/main (${source.slice(0, 3).join(', ')}` +
        `${source.length > 3 ? ', …' : ''}) but the release note did not. Edit ${note}.`,
    ];
  }
  return [];
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = join(fileURLToPath(import.meta.url), '..', '..');
  const pending = pendingChangesets(readdirSync(join(root, '.changeset')));
  let changed = [];
  try {
    const base = git('merge-base', 'origin/main', 'HEAD');
    changed = [
      ...git('diff', '--name-only', base).split('\n'),
      ...git('ls-files', '--others', '--exclude-standard').split('\n'),
    ].filter(Boolean);
  } catch {
    console.log('check:changeset: no origin/main to compare with; counting files only');
  }
  const problems = changesetProblems({ pending, changed });
  if (problems.length > 0) {
    for (const problem of problems) console.error(`check:changeset: ${problem}`);
    process.exit(1);
  }
  console.log(`check:changeset: ${pending.length} pending changeset, in step with the source`);
}
