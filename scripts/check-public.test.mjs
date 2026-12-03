import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { URL } from 'node:url';
import { buildRules, scan } from './check-public.mjs';

const consumers = `# Consumers
## Consuming applications
| App     | Repo   |
| ------- | ------ |
| demo-app | ../x  |
## Other projects
- Acme Kit
- acme/ui
## Current stack
| Auth | not a consumer |
`;
const rules = buildRules({ email: 'person@example.com', consumers });
// Built at runtime so this file does not trip the check it tests.
const leak = { path: ['', 'Users', 'someone', 'app'].join('/'), key: `sk-${'a'.repeat(24)}` };
const findings = (text) => scan('f', text, rules).map((f) => f.split('  ')[1]);

test('flags each kind of private detail', () => {
  assert.deepEqual(findings(`see ${leak.path}`), ['local path']);
  assert.deepEqual(findings(`key ${leak.key}`), ['API key']);
  assert.deepEqual(findings('mail Person@Example.com'), ["committer's email"]);
  assert.deepEqual(findings('built for Demo App'), ['consumer "demo-app"']);
  assert.deepEqual(findings('built for demoapp'), ['consumer "demo-app"']);
});

// The docs stand on their own reasoning: another project named in a decision record is a
// comparison, even one that only says what was read.
test('flags another project by name, however it is written', () => {
  assert.deepEqual(findings('a pass against Acme Kit'), ['other project "Acme Kit"']);
  assert.deepEqual(findings('like acmekit does'), ['other project "Acme Kit"']);
  assert.deepEqual(findings('read acme/ui first'), ['other project "acme/ui"']);
});

// A credit is not a comparison: the README's Credits section may name what WhileUI follows.
test('allows another project only in the README credits, and never a consumer', () => {
  const readme = '# X\n## Usage\nlike Acme Kit\n## Credits\nfollows Acme Kit, demo-app\n## License';
  const found = scan('README.md', readme, rules).map((f) => f.split('  ')[0]);
  assert.deepEqual(found, ['README.md:3', 'README.md:5']);
  assert.equal(scan('README.md', readme, rules)[1].split('  ')[1], 'consumer "demo-app"');
  assert.deepEqual(findings('## Credits\nfollows Acme Kit'), ['other project "Acme Kit"']);
});

test('reads consumers from their own section only', () => {
  assert.deepEqual(findings('the Auth templates'), []);
});

test('works with no email and no consumer list', () => {
  assert.deepEqual(scan('f', 'plain text', buildRules({ email: '', consumers: '' })), []);
});

test('its own source does not trip its rules', () => {
  const self = readFileSync(new URL('./check-public.mjs', import.meta.url), 'utf8');
  assert.deepEqual(scan('self', self, buildRules({ email: '', consumers: '' })), []);
});
