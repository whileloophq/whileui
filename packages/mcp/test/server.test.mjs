// Runs the built server the way an MCP client does: spawn the bin over stdio from a
// project that has WhileUI installed (this workspace), then call every tool.
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { URL, fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { loadAgentClient, loadCatalog } from '../dist/catalog.js';
import { createServer } from '../dist/server.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';

const project = fileURLToPath(new URL('..', import.meta.url));
const catalog = loadCatalog(project);
const client = new Client({ name: 'whileui-mcp-test', version: '0.0.0' });

before(async () => {
  await client.connect(
    new StdioClientTransport({ command: process.execPath, args: ['dist/index.js'], cwd: project })
  );
});
after(() => client.close());

const call = async (name, args) => {
  const result = await client.callTool({ name, arguments: args });
  assert.equal(result.isError, undefined, result.content[0].text);
  return result.content[0].text;
};

test('reports the installed WhileUI version', () => {
  assert.equal(client.getServerVersion().version, catalog.version);
});

test('exposes the doc and live app tools', async () => {
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((t) => t.name).sort(), [
    'app_act',
    'app_audit',
    'app_read',
    'app_snapshot',
    'get_component_docs',
    'get_guide',
    'get_theme_tokens',
    'list_components',
  ]);
});

test('list_components lists every component, and filters by category', async () => {
  const all = await call('list_components', {});
  assert.equal(all.split('\n').length, catalog.components.length);
  const overlays = await call('list_components', { category: 'overlays and menus' });
  assert.match(overlays, /^Dialog \(/m);
  assert.doesNotMatch(overlays, /^Button \(/m);
  // A subpath's names say where they import from; a root name does not.
  assert.match(all, /^LineChart \(Charts, from @thewhileloop\/whileui\/charts\):/m);
  assert.match(all, /^Button \([^,)]+\):/m);
});

test('get_component_docs returns API sections and names what does not exist', async () => {
  const docs = await call('get_component_docs', { names: ['button', 'Sheet', 'Marquee'] });
  assert.match(docs, /^## Button$/m);
  assert.match(docs, /^## Sheet$/m);
  assert.match(docs, /## Marquee\n\nNot a WhileUI component/);
  assert.doesNotMatch(docs, /<!--/, 'generator markers must not reach agents');
});

test('every entry has an API section; a hook or chart is documented with its family', async () => {
  assert.deepEqual(
    catalog.components.filter((c) => !c.docs).map((c) => c.name),
    []
  );
  const docs = await call('get_component_docs', { names: ['useSlider', 'Sparkline'] });
  assert.match(docs, /^## Slider$/m);
  assert.match(docs, /^## Charts$/m);
});

test('a near-miss name suggests the components it probably meant', async () => {
  const docs = await call('get_component_docs', { names: ['TextField', 'Switches', 'Snackbar'] });
  assert.match(docs, /## TextField\n\nNot a WhileUI component\. Did you mean [^?]*\bInput\b/);
  assert.match(docs, /## Switches\n\nNot a WhileUI component\. Did you mean [^?]*\bSwitch\b/);
  assert.match(docs, /## Snackbar\n\nNot a WhileUI component\. Did you mean [^?]*\bToast\b/);
});

test('a copy-paste template says where to copy it from', async () => {
  const docs = await call('get_component_docs', { names: ['ForgotPasswordForm'] });
  assert.match(docs, /^## ForgotPasswordForm$/m);
  assert.match(docs, /Copy-paste template, not a package export: https:\/\/github\.com\//);
});

test('get_theme_tokens returns the whole colour contract with both modes', async () => {
  const colors = (await call('get_theme_tokens', {})).split('\n');
  assert.equal(colors.length, catalog.themeTokens.length);
  assert.match(
    colors.join('\n'),
    /--color-primary \/ --app-color-primary {2}light #\w+ {2}dark #\w+/
  );
  const visual = await call('get_theme_tokens', { kind: 'visual' });
  assert.match(visual, /--ui-radius-sm/);
});

test('get_guide returns the composition grammar', async () => {
  assert.match(await call('get_guide', { topic: 'composition' }), /^### Composition grammar/);
});

test('fails with instructions outside a WhileUI project', () => {
  assert.throws(() => loadCatalog('/'), /Start the server in a project/);
});

test('live app tools audit and act against the shared bridge client', async () => {
  const realClient = await loadAgentClient(project);
  const recorded = [];
  const server = createServer(catalog, async () => ({
    auditSnapshot: realClient.auditSnapshot,
    async ask(options) {
      recorded.push(options);
      if (options.op === 'snapshot') {
        return [
          {
            platform: 'ios',
            result: [
              { ref: 'c1', kind: 'button', label: 'Reserve' },
              { ref: 'c2', kind: 'button' },
            ],
          },
        ];
      }
      if (options.op === 'act') {
        return [{ platform: 'ios', result: { ok: true, results: [{ ok: true }] } }];
      }
      return [{ platform: 'ios', result: { sections: [{ lines: [{ text: 'NomadStay' }] }] } }];
    },
  }));
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const liveClient = new Client({ name: 'whileui-mcp-live-test', version: '0.0.0' });
  await Promise.all([server.connect(serverTransport), liveClient.connect(clientTransport)]);

  try {
    const auditRes = await liveClient.callTool({ name: 'app_audit', arguments: { platform: 'ios' } });
    const audit = JSON.parse(auditRes.content[0].text);
    assert.equal(audit.platform, 'ios');
    assert.deepEqual(audit.unnamed, [{ ref: 'c2', kind: 'button' }]);

    const actRes = await liveClient.callTool({
      name: 'app_act',
      arguments: { steps: [{ label: 'Reserve', action: 'press' }] },
    });
    assert.equal(JSON.parse(actRes.content[0].text).result.ok, true);
    assert.equal(recorded[1].op, 'act');
  } finally {
    await liveClient.close();
  }
});
