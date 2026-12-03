/**
 * Keeps the docs' API tables equal to the TypeScript types. Each table sits between
 * `<!-- api:Name -->` and `<!-- /api:Name -->` and is generated from `NameProps`. Most live
 * in docs/reference.md; the README can carry one too.
 *
 *   node scripts/api-docs.mjs --write   regenerate every table in DOC_FILES
 *   node scripts/api-docs.mjs --check   fail if a table differs from the types
 *
 * Describe a prop with a doc comment on it; give a default the code cannot show with an
 * `@default` tag.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import prettier from 'prettier';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createApiReader, renderTable } from './api-tables.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../../..');
/** Every file that can hold a generated table, in the order the agent docs join them. */
// Read in this order as one document: the README, the component index, then the reference.
export const DOC_FILES = ['README.md', 'docs/components.md', 'docs/reference.md'].map((file) =>
  join(ROOT, file)
);
const BLOCK = /<!-- api:(\w+) -->\n[\s\S]*?<!-- \/api:\1 -->/g;

/**
 * A doc file with every marked table regenerated and formatted the way the repo's
 * Prettier formats it, so this and `format` never undo each other. Throws on a marked
 * name with no props type.
 */
export async function syncApiTables(markdown, reader = createApiReader(), filepath = DOC_FILES[0]) {
  const generated = markdown.replace(BLOCK, (_, name) => {
    const props = reader.propsOf(name);
    if (!props)
      throw new Error(`${filepath} marks api:${name}, but no ${name}Props type is exported`);
    return `<!-- api:${name} -->\n${renderTable(props)}\n<!-- /api:${name} -->`;
  });
  const options = await prettier.resolveConfig(filepath);
  return prettier.format(generated, { ...options, filepath });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const reader = createApiReader();
  let stale = 0;
  const write = process.argv.includes('--write');
  const texts = DOC_FILES.map((file) => readFileSync(file, 'utf8'));
  const results = await Promise.all(
    DOC_FILES.map((file, index) => syncApiTables(texts[index], reader, file))
  );
  for (const [index, file] of DOC_FILES.entries()) {
    const text = texts[index];
    const synced = results[index];
    const name = relative(ROOT, file);
    if (write) {
      writeFileSync(file, synced);
      console.log(`${name}: API tables regenerated`);
    } else if (synced !== text) {
      console.error(`${name}: API tables differ from the props types. Run: bun run docs:api`);
      stale += 1;
    } else {
      console.log(
        `${name}: API tables match the types (${[...text.matchAll(BLOCK)].length} tables)`
      );
    }
  }
  if (stale > 0) process.exit(1);
}
