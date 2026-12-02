import assert from 'node:assert/strict';
import { test } from 'node:test';
import { changesetProblems, needsNote, pendingChangesets } from './check-changeset.mjs';

test('counts every changeset but the README', () => {
  assert.deepEqual(pendingChangesets(['README.md', 'config.json', 'whileui-6.md']), [
    'whileui-6.md',
  ]);
});

test('asks for a note on shipped source, not on tests', () => {
  assert.equal(needsNote('packages/ui/src/components/button/button.tsx'), true);
  assert.equal(needsNote('packages/ui/package.json'), true);
  assert.equal(needsNote('packages/mcp/src/server.ts'), true);
  assert.equal(needsNote('packages/ui/src/components/button/button.test.tsx'), false);
  assert.equal(needsNote('packages/mcp/test/server.test.mjs'), false);
  assert.equal(needsNote('apps/showcase/catalog/App.tsx'), false);
  assert.equal(needsNote('docs/reference.md'), false);
});

test('fails on a second pending changeset', () => {
  const [problem] = changesetProblems({ pending: ['a.md', 'b.md'], changed: [] });
  assert.match(problem, /2 pending changesets/);
});

test('fails when the source changed and the note did not', () => {
  const changed = ['packages/ui/src/lib/cn.ts'];
  assert.match(
    changesetProblems({ pending: ['whileui-6.md'], changed })[0],
    /Edit \.changeset\/whileui-6\.md/
  );
  assert.match(changesetProblems({ pending: [], changed })[0], /bun run changeset/);
});

test('passes when the note changed with the source, or nothing shipped changed', () => {
  assert.deepEqual(
    changesetProblems({
      pending: ['whileui-6.md'],
      changed: ['packages/ui/src/lib/cn.ts', '.changeset/whileui-6.md'],
    }),
    []
  );
  assert.deepEqual(changesetProblems({ pending: [], changed: ['docs/plan.md'] }), []);
});
