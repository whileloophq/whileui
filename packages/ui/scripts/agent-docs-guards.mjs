// What the agent-docs build refuses to ship. Pure functions over text, so each one is
// tested directly (agent-docs-guards.test.mjs) instead of trusted.
import { posix } from 'node:path';

const word = (name) => new RegExp(`\\b${name}\\b`);

/** Indexed components (docs/components.md) the package or the templates do not export. */
export function findPhantomComponents(components, { packageExports, templateExports }) {
  return components
    .filter(
      ({ name, kind }) => !word(name).test(kind === 'package' ? packageExports : templateExports)
    )
    .map(({ name }) => name);
}

/**
 * Value exports the docs never name. A name missing from the docs and not on `known` is
 * `undocumented`; a name on `known` that the docs name, or the package does not export, is
 * `settled`, so the list only shrinks.
 */
export function findUndocumentedExports(exported, docs, known) {
  const missing = [...new Set(exported)].filter((name) => !word(name).test(docs));
  return {
    undocumented: missing.filter((name) => !known.includes(name)),
    settled: known.filter((name) => !missing.includes(name)),
  };
}

/**
 * The entry a name imports from: the first whose exported source names it, so a name the
 * root exports is never sent to a subpath that merely mentions it.
 */
export function importOf(name, entries) {
  const entry = entries.find(({ source }) => word(name).test(source));
  if (!entry) throw new Error(`${name} is exported by no entry`);
  return entry.specifier;
}

/**
 * Names in the skill that no longer exist: an API the package does not export, a prop no
 * README API table lists (the tables are generated from the types, so a renamed prop is
 * caught too), an MCP tool, a subpath or an agent file.
 */
export function findStaleSkillNames(
  skill,
  { publicApi, propTables = '', mcpServer, subpaths, agentFiles }
) {
  const props = new Set(
    [...propTables.matchAll(/^\| (\w+)(?: \(required\))? +\|/gm)].map((m) => m[1])
  );
  const subpathSet = new Set(subpaths);
  const agentFileSet = new Set(agentFiles);
  return [...skill.matchAll(/`([^`\n]+)`/g)]
    .map(([, token]) => token)
    .filter((token) => {
      if (/^[a-z]+(?:_[a-z]+)+$/.test(token)) return !mcpServer.includes(`'${token}'`);
      if (/^[A-Za-z]+$/.test(token) && /[A-Z]/.test(token)) {
        return !word(token).test(publicApi) && !props.has(token);
      }
      if (token.startsWith('@thewhileloop/whileui/')) {
        return !subpathSet.has(`./${token.slice('@thewhileloop/whileui/'.length)}`);
      }
      const file = /dist\/agent\/([\w.-]+)$/.exec(token)?.[1];
      return file !== undefined && !agentFileSet.has(file);
    });
}

/**
 * Icon-size buttons in the docs with no name: no accessibilityLabel or aria-label on the
 * tag and no ButtonText inside. The docs ship to agents, who copy them exactly.
 */
export function findUnnamedIconButtons(markdown) {
  return [...markdown.matchAll(/<Button\b[^>]*\bsize="icon"[^>]*>([\s\S]*?)<\/Button>/g)]
    .filter(([whole, body]) => {
      const tag = whole.slice(0, whole.length - body.length - '</Button>'.length);
      return !/accessibilityLabel=|aria-label=/.test(tag) && !/<ButtonText\b/.test(body);
    })
    .map(([whole]) => whole.split('\n')[0].trim());
}

const REPO = 'https://github.com/whileloophq/whileui';
/**
 * A doc kept in a subfolder, with its relative links and image sources rewritten to be
 * relative to the repo root, as the README's are. It can then be joined to the README and
 * go through `prepareForAgents` like the rest.
 */
export function rebaseLinks(markdown, dir) {
  const rebase = (href) => posix.normalize(posix.join(dir, href));
  return markdown
    .replace(/\]\((?!https?:|#|mailto:)([^)\s]+)\)/g, (_, href) => `](${rebase(href)})`)
    .replace(/src="(?!https?:)([^"]+)"/g, (_, href) => `src="./${rebase(href)}"`);
}

/**
 * The README as an agent outside this repo should read it: the generator's table markers
 * removed, and repo-relative links made absolute, since they are dead in node_modules.
 */
export function prepareForAgents(markdown) {
  return markdown
    .replace(/^<!-- \/?api:\w+ -->\n/gm, '')
    .replace(/\]\((?:\.\/)?(?!https?:|#|mailto:)([^)\s]+)\)/g, `](${REPO}/blob/main/$1)`)
    .replace(/src="\.\/([^"]+)"/g, `src="${REPO}/raw/main/$1"`);
}
