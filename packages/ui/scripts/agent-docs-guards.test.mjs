import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  findPhantomComponents,
  findStaleSkillNames,
  findUnnamedIconButtons,
  prepareForAgents,
  rebaseLinks,
} from './agent-docs-guards.mjs';

test('a README component the package does not export is caught', () => {
  const components = [
    { name: 'Button', kind: 'package' },
    { name: 'Carousel', kind: 'package' },
    { name: 'SignInForm', kind: 'template' },
  ];
  const sources = { packageExports: 'export { Button }', templateExports: 'export { SignInForm }' };
  assert.deepEqual(findPhantomComponents(components, sources), ['Carousel']);
});

test('a skill naming a prop is checked against the generated API tables', () => {
  const skill = 'Pass `onValueChange`, not `onSelect`.';
  const propTables = '| Prop | Type |\n| onValueChange (required) | `(key: string) => void` |';
  const stale = findStaleSkillNames(skill, {
    publicApi: '',
    propTables,
    mcpServer: '',
    subpaths: [],
    agentFiles: [],
  });
  assert.deepEqual(stale, ['onSelect']);
});

test('a skill naming a removed API, tool, subpath or file is caught', () => {
  const skill =
    'Use `themeFromSeeds`, `gone_tool`, `get_guide`, `@thewhileloop/whileui/core`, ' +
    '`@thewhileloop/whileui/nope`, `dist/agent/llms.txt` and `dist/agent/old.txt`.';
  const stale = findStaleSkillNames(skill, {
    publicApi: 'export function themeFromSeeds() {}',
    mcpServer: "server.registerTool('get_guide', …)",
    subpaths: ['./core'],
    agentFiles: ['llms.txt'],
  });
  assert.deepEqual(stale, ['gone_tool', '@thewhileloop/whileui/nope', 'dist/agent/old.txt']);
});

test('an icon button example with no name is caught; named ones pass', () => {
  const docs = `
<Button size="icon"><Icon name="send" /></Button>
<Button size="icon" accessibilityLabel="Send"><Icon name="send" /></Button>
<Button size="icon" onPress={send}>
  <ButtonText>Send</ButtonText>
</Button>
<Button variant="ghost"><Icon name="x" /></Button>`;
  assert.deepEqual(findUnnamedIconButtons(docs), [
    '<Button size="icon"><Icon name="send" /></Button>',
  ]);
});

test('agent text drops table markers and makes repo links absolute', () => {
  const readme = [
    '<!-- api:Button -->',
    '| Prop | Type |',
    '<!-- /api:Button -->',
    'See [the plan](./PLAN.md), [the skill](skills/whileui/SKILL.md), [Uniwind](https://uniwind.dev) and [below](#theming).',
    '<img src="./docs/assets/demo.gif" />',
  ].join('\n');
  assert.equal(
    prepareForAgents(readme),
    [
      '| Prop | Type |',
      'See [the plan](https://github.com/whileloophq/whileui/blob/main/PLAN.md), ' +
        '[the skill](https://github.com/whileloophq/whileui/blob/main/skills/whileui/SKILL.md), ' +
        '[Uniwind](https://uniwind.dev) and [below](#theming).',
      '<img src="https://github.com/whileloophq/whileui/raw/main/docs/assets/demo.gif" />',
    ].join('\n')
  );
});

test('the reference in docs/ joins the README with links that resolve from the root', () => {
  const reference = [
    'Back to the [README](../README.md) or [Theming](#theming).',
    'Templates are in [templates](../apps/showcase/catalog/templates).',
    'See [the looks](catalog-looks.md) and [Uniwind](https://uniwind.dev).',
    '<img src="assets/demo.webp" />',
  ].join('\n');
  assert.equal(
    rebaseLinks(reference, 'docs'),
    [
      'Back to the [README](README.md) or [Theming](#theming).',
      'Templates are in [templates](apps/showcase/catalog/templates).',
      'See [the looks](docs/catalog-looks.md) and [Uniwind](https://uniwind.dev).',
      '<img src="./docs/assets/demo.webp" />',
    ].join('\n')
  );
  // The README itself sits at the root and passes through unchanged.
  assert.equal(
    rebaseLinks('[ref](docs/reference.md#theming)', '.'),
    '[ref](docs/reference.md#theming)'
  );
});
