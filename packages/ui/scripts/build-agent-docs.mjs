/**
 * Builds the agent-facing docs that ship inside the package, so an agent always reads
 * the docs for the version that is installed:
 *
 *   dist/agent/llms.txt             index: rules, composition grammar, every component
 *   dist/agent/llms-components.txt  every component and block with its API section
 *   dist/agent/llms-full.txt        the README, docs/components.md and docs/reference.md
 *   dist/agent/catalog.json         the same data, structured; read by @thewhileloop/whileui-mcp
 *
 * README.md, docs/components.md and docs/reference.md are the only sources, read as one
 * document in that order. The build fails if the index lists a component the package does
 * not export, because an agent would copy it.
 *
 * Run with Bun (`bun scripts/build-agent-docs.mjs`): it imports the TypeScript token
 * contracts directly.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  THEME_TOKEN_SPECS,
  VISUAL_TOKEN_SPECS,
  WHILEUI_DARK_THEME_COLORS,
} from '../src/core/index.ts';
import {
  findPhantomComponents,
  findStaleSkillNames,
  findUndocumentedExports,
  findUnnamedIconButtons,
  importOf,
  prepareForAgents,
  rebaseLinks,
} from './agent-docs-guards.mjs';
import { DOC_FILES, syncApiTables } from './api-docs.mjs';
import { createApiReader } from './api-tables.mjs';
import { UNDOCUMENTED_EXPORTS } from './undocumented-exports.mjs';

const PKG = join(dirname(fileURLToPath(import.meta.url)), '..');
const ROOT = join(PKG, '../..');
const OUT = join(PKG, 'dist/agent');
const TEMPLATES = join(ROOT, 'templates');

const docFiles = DOC_FILES.map((file) => ({ file, text: readFileSync(file, 'utf8') }));
// The reference lives in docs/, so its links are rebased to the root before joining.
const readme = docFiles
  .map(({ file, text }) => rebaseLinks(text, posix.relative(ROOT, dirname(file)) || '.'))
  .join('\n');
// Guards check the README as written; everything shipped to agents reads this version.
const agentReadme = prepareForAgents(readme);
const { version } = JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8'));
const lines = agentReadme.split('\n');
const TEMPLATES_URL =
  'https://github.com/whileloophq/whileui/tree/main/templates';

// Headings outside code fences, with the line each starts on.
const headings = [];
let inFence = false;
lines.forEach((line, index) => {
  if (line.startsWith('```')) inFence = !inFence;
  const match = !inFence && /^(#{2,3}) (.+)$/.exec(line);
  if (match) headings.push({ level: match[1].length, title: match[2], index });
});

/** A heading's text through the next heading of the same or higher level. */
function section(heading) {
  const next = headings.find((h) => h.index > heading.index && h.level <= heading.level);
  return lines
    .slice(heading.index, next?.index ?? lines.length)
    .join('\n')
    .trim();
}

function guide(title) {
  const heading = headings.find((h) => h.title === title);
  if (!heading) throw new Error(`README has no "${title}" section`);
  return section(heading);
}

/** "DatePickerModal / DatePickerInline" and "SettingsSection / SettingsItem" name several. */
const namesIn = (title) =>
  title.split(/\s*(?:\/|,| and )\s*/).map((part) => part.replace(/[`()]/g, '').trim());

// The first heading that documents each name.
const headingByName = new Map();
for (const heading of headings) {
  for (const name of namesIn(heading.title)) {
    if (!headingByName.has(name)) headingByName.set(name, heading);
  }
}

// Names documented inside a section about their family rather than under their own
// heading: a behaviour hook with its control, the charts together, the bridge's parts.
const SECTION_OF = {
  RangeSlider: 'Slider',
  useSlider: 'Slider',
  useCombobox: 'Autocomplete',
  useAmountInput: 'AmountInput',
  useSwipeActions: 'SwipeRow',
  useReorder: 'ReorderableList',
  useCarousel: 'Carousel',
  useRating: 'Rating',
  useNavLayout: 'SideNav',
  AgentHidden: 'Agent bridge',
  AgentSection: 'Agent bridge',
  AgentText: 'Agent bridge',
  useAgentControl: 'Agent bridge',
  installAgentBridge: 'Agent bridge',
  agentTools: 'Agent bridge',
  tabsFromRouter: 'Expo Router',
  focusedScreenLayout: 'Expo Router',
  useTabBarPosition: 'Expo Router',
  FormModalRoute: 'Expo Router',
  LineChart: 'Charts',
  BarChart: 'Charts',
  DonutChart: 'Charts',
  Sparkline: 'Charts',
  ProgressRing: 'Charts',
  CodeBlock: 'Optional Markdown and code',
};
// The API sections start where the component index ends; the index's own category
// headings ("Charts") are not sections.
const apiStart = headings.find((h) => h.title === 'Layout primitives (Stack, Row)').index;
for (const [name, title] of Object.entries(SECTION_OF)) {
  const heading = headings.find((h) => h.index >= apiStart && h.title === title);
  if (!heading) throw new Error(`${name} is documented under "${title}", which no longer exists`);
  if (!headingByName.has(name)) headingByName.set(name, heading);
}

// Every `| **Name** | … |` row between "Components" and the end of the block tables.
const first = headings.findIndex((h) => h.title === 'Components');
const last = headings.findIndex((h) => h.title === 'Layout primitives (Stack, Row)');
const components = [];
for (let h = first; h < last; h++) {
  const category = headings[h];
  if (category.level !== 3) continue;
  for (let i = category.index + 1; i < headings[h + 1].index; i++) {
    const row = /^\|\s*\*\*([A-Za-z]+)\*\*\s*\|(.*)\|\s*$/.exec(lines[i]);
    if (!row) continue;
    const cells = row[2].split('|').map((cell) => cell.trim());
    const docs = headingByName.get(row[1]);
    components.push({
      name: row[1],
      category: category.title.replace(/\s*\(.*\)$/, ''),
      kind: category.title.includes('templates') ? 'template' : 'package',
      summary: cells[cells.length - 1],
      docs: docs ? section(docs) : null,
      ...(category.title.includes('templates') ? { source: TEMPLATES_URL } : {}),
    });
  }
}

/** An entry file's source plus every module it re-exports with `export * from`. */
function exportedSource(file) {
  const source = readFileSync(file, 'utf8');
  const reexports = [...source.matchAll(/export \* from '(\.[^']+)'/g)].map(([, spec]) => {
    const base = join(dirname(file), spec);
    const candidates = [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')];
    const found = candidates.find((path) => existsSync(path));
    if (!found) throw new Error(`Cannot resolve "${spec}" re-exported from ${file}`);
    return exportedSource(found);
  });
  return [source, ...reexports].join('\n');
}

// An agent reproduces whatever the docs name, so a name the package cannot import is a bug.
// The root entry and the optional subpaths the README lists components from, root first.
const entries = [
  ['', 'src/index.ts'],
  ['/charts', 'src/charts.ts'],
  ['/datepicker', 'src/datepicker.ts'],
  ['/markdown', 'src/markdown.ts'],
  ['/code', 'src/code.ts'],
  ['/expo-router', 'src/expo-router.tsx'],
  ['/agent', 'src/agent.ts'],
].map(([subpath, file]) => ({
  specifier: `@thewhileloop/whileui${subpath}`,
  source: exportedSource(join(PKG, file)),
}));
const packageExports = entries.map((e) => e.source).join('\n');
const templateExports = ['auth', 'profile']
  .map((dir) => exportedSource(join(TEMPLATES, dir, 'index.ts')))
  .join('\n');
// An entry without docs leaves an agent guessing at its props, so each one has a section.
const undocumented = components.filter((c) => !c.docs).map((c) => c.name);
if (undocumented.length > 0) {
  throw new Error(
    `docs/components.md lists names with no API section in docs/reference.md: ${undocumented.join(', ')}. ` +
      'Add a section, or map the name to its family section in SECTION_OF.'
  );
}

const phantom = findPhantomComponents(components, { packageExports, templateExports });
if (phantom.length > 0) {
  throw new Error(`README lists components that are not exported: ${phantom.join(', ')}`);
}
// Where each name imports from: an optional subpath's names are not in the root entry,
// and an agent that imports a chart from the root gets a build error.
for (const c of components) {
  if (c.kind === 'package') c.import = importOf(c.name, entries);
}

// API tables are generated from the props types; a table that differs is stale.
const reader = createApiReader();
const synced = await Promise.all(
  docFiles.map(({ file, text }) => syncApiTables(text, reader, file))
);
const staleTables = docFiles.find(({ text }, index) => synced[index] !== text);
if (staleTables) {
  throw new Error(
    `${staleTables.file} API tables differ from the props types. Run: bun run docs:api`
  );
}

// Each export is named somewhere an agent and a person read, or it is invisible to both.
const exportsCheck = findUndocumentedExports(reader.valueExports(), readme, UNDOCUMENTED_EXPORTS);
if (exportsCheck.undocumented.length > 0) {
  throw new Error(
    `No doc names these exports; name each in docs/reference.md: ${exportsCheck.undocumented.join(', ')}`
  );
}
if (exportsCheck.settled.length > 0) {
  throw new Error(
    `Documented or no longer exported; remove from scripts/undocumented-exports.mjs: ${exportsCheck.settled.join(', ')}`
  );
}

// Agents copy the examples exactly, so an example must not teach an unnamed control.
const unnamed = findUnnamedIconButtons(readme);
if (unnamed.length > 0) {
  throw new Error(`README shows icon buttons with no name:\n  ${unnamed.join('\n  ')}`);
}

// The skill (skills/whileui/SKILL.md) is hand-written and installed into consumers'
// agents; every API, MCP tool, subpath and agent file it names must still exist.
const stale = findStaleSkillNames(readFileSync(join(ROOT, 'skills/whileui/SKILL.md'), 'utf8'), {
  publicApi: [
    packageExports,
    exportedSource(join(PKG, 'src/core/index.ts')),
    readFileSync(join(PKG, 'src/metro.cjs'), 'utf8'),
  ].join('\n'),
  propTables: readme,
  mcpServer: readFileSync(join(ROOT, 'packages/mcp/src/server.ts'), 'utf8'),
  subpaths: Object.keys(JSON.parse(readFileSync(join(PKG, 'package.json'), 'utf8')).exports),
  agentFiles: ['llms.txt', 'llms-components.txt', 'llms-full.txt', 'catalog.json'],
});
if (stale.length > 0) {
  throw new Error(`skills/whileui/SKILL.md names things that no longer exist: ${stale.join(', ')}`);
}

const catalog = {
  package: '@thewhileloop/whileui',
  version,
  guides: {
    quickReference: guide('Quick reference'),
    compositionGrammar: guide('Composition grammar'),
    installation: guide('Installation'),
    theming: guide('Theming'),
  },
  components,
  themeTokens: THEME_TOKEN_SPECS.map(({ key, cssVar, appVar, group, fallback }) => ({
    key,
    cssVar,
    appVar,
    group,
    light: fallback,
    dark: WHILEUI_DARK_THEME_COLORS[key],
  })),
  visualTokens: VISUAL_TOKEN_SPECS.map(({ key, cssVar, kind, group, fallback }) => ({
    key,
    cssVar,
    kind,
    group,
    fallback,
  })),
};

const ROOT_IMPORT = entries[0].specifier;
const describe = (c) =>
  `- **${c.name}** (${c.category}${c.kind === 'template' ? ', copy-paste template' : ''}` +
  `${c.import && c.import !== ROOT_IMPORT ? `, from \`${c.import}\`` : ''}) — ${c.summary}`;

const header = `# WhileUI ${version}

> React Native components and blocks for iOS, Android and web, styled with Uniwind and
> themed through a typed token contract. Package: \`@thewhileloop/whileui\`.`;

const index = `${header}

Files in this folder:
- llms-components.txt — every component and block with its API section
- llms-full.txt — the complete README and reference, including setup and theming
- catalog.json — the same data, structured (served by \`@thewhileloop/whileui-mcp\`)

Components import from \`@thewhileloop/whileui\` unless their entry names a subpath, as
charts do from \`@thewhileloop/whileui/charts\`. Copy-paste templates are not in the
package; copy them from ${TEMPLATES_URL}.

${catalog.guides.quickReference}

## Components and blocks

${components.map(describe).join('\n')}
`;

// Several components share one section ("SettingsSection / SettingsItem"); print it once.
const printedUnder = new Map();
const entry = (c) => {
  if (printedUnder.has(c.docs)) return `Documented under ${printedUnder.get(c.docs)}.`;
  printedUnder.set(c.docs, c.name);
  return c.docs;
};
const componentDocs = `${header}

${components.map((c) => `${describe(c)}\n\n${entry(c)}`).join('\n\n---\n\n')}
`;

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'llms.txt'), index);
writeFileSync(join(OUT, 'llms-components.txt'), componentDocs);
writeFileSync(join(OUT, 'llms-full.txt'), agentReadme);
writeFileSync(join(OUT, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`);

// stderr: `npm pack --json` runs this build and parses stdout as JSON.
console.error(
  `agent docs: ${components.length} components, ` +
    `${catalog.themeTokens.length} theme tokens, ${catalog.visualTokens.length} visual tokens`
);
