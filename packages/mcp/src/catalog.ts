import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export interface AgentClientModule {
  ask(options: {
    server: string;
    platform?: string;
    all?: boolean;
    timeout?: number;
    op: 'snapshot' | 'query' | 'read' | 'act' | 'cancel' | 'subscribe' | 'unsubscribe';
    text?: string;
    steps?: unknown[];
    section?: string;
    id?: string;
  }): Promise<Array<{ platform: string; result: unknown }>>;
  auditSnapshot(controls: readonly unknown[]): {
    controls: number;
    unnamed: Array<{ ref: string; kind: string }>;
    shared: Array<{ label: string; refs: string[] }>;
    trapped: boolean;
  };
}

/** The shape of `dist/agent/catalog.json`, written by `packages/ui/scripts/build-agent-docs.mjs`. */
export interface Catalog {
  package: string;
  version: string;
  guides: Record<'quickReference' | 'compositionGrammar' | 'installation' | 'theming', string>;
  components: {
    name: string;
    category: string;
    kind: 'package' | 'template';
    summary: string;
    docs: string | null;
    /** The entry a package name imports from; absent in catalogs before 6.0. */
    import?: string;
    /** Where to copy a copy-paste template from. */
    source?: string;
  }[];
  themeTokens: {
    key: string;
    cssVar: string;
    appVar: string;
    group: string;
    light: string;
    dark: string;
  }[];
  visualTokens: {
    key: string;
    cssVar: string;
    kind: string;
    group: string;
    fallback: number | boolean;
  }[];
}

/**
 * Reads the catalog shipped inside the WhileUI installed in `projectDir`, so every answer
 * describes the version the agent's code will actually run against.
 */
export function loadCatalog(projectDir: string): Catalog {
  const require = createRequire(join(projectDir, 'package.json'));
  let path: string;
  try {
    path = require.resolve('@thewhileloop/whileui/agent/catalog.json');
  } catch {
    throw new Error(
      `No WhileUI agent catalog found from ${projectDir}. Start the server in a project ` +
        'that has @thewhileloop/whileui installed (a version that ships dist/agent).'
    );
  }
  return JSON.parse(readFileSync(path, 'utf8')) as Catalog;
}

/** Loads the shared dev-server bridge client from the project's installed WhileUI. */
export async function loadAgentClient(projectDir: string): Promise<AgentClientModule> {
  const require = createRequire(join(projectDir, 'package.json'));
  let path: string;
  try {
    path = require.resolve('@thewhileloop/whileui/agent/client');
  } catch {
    throw new Error(
      `Installed @thewhileloop/whileui in ${projectDir} does not ship @thewhileloop/whileui/agent/client.`
    );
  }
  return (await import(pathToFileURL(path).href)) as AgentClientModule;
}
