#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { diagnose, formatChecks } from './doctor';
import { init } from './init';
import { readApp } from './project';
import { themeCss } from './theme';
import { PACKAGE_NAME } from './templates';

const HELP = `Usage: npx ${PACKAGE_NAME} <command>

  init     Set up WhileUI in this Expo app: install what is missing, then write
           metro.config.js, global.css and theme.css where they do not exist yet
             --brand <colour>  build the theme around this colour
             --no-install      only write files
  doctor   Check this app for each setup step that fails without an error
  theme    Print a full light and dark theme
             --brand <colour>  build it around this colour
             --out <file>      write it to a file instead
`;

interface Manifest {
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

/** The peers an app must install, read from this package's own manifest. */
function requiredPeers(): string[] {
  // The bundle sits in dist/, beside nothing else of ours; the manifest is one level up.
  const here = dirname(fileURLToPath(import.meta.url));
  const manifest = JSON.parse(readFileSync(join(here, '../package.json'), 'utf8')) as Manifest;
  return Object.keys(manifest.peerDependencies ?? {}).filter(
    (name) => !manifest.peerDependenciesMeta?.[name]?.optional
  );
}

function option(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index === -1) return undefined;
  const value = args[index + 1];
  if (value === undefined || value.startsWith('--')) throw new Error(`${name} needs a value.`);
  return value;
}

function main(args: string[]): number {
  const [command, ...rest] = args;
  const root = process.cwd();
  const log = (line: string) => console.log(line);

  switch (command) {
    case 'init':
      return init(root, requiredPeers(), {
        brand: option(rest, '--brand'),
        install: !rest.includes('--no-install'),
        log,
        run: (bin, binArgs) =>
          spawnSync(bin, binArgs, {
            cwd: root,
            stdio: 'inherit',
            // npx is a .cmd script on Windows, which only runs through a shell.
            shell: process.platform === 'win32',
          }).status === 0,
      });
    case 'doctor': {
      const checks = diagnose(readApp(root), requiredPeers());
      log(formatChecks(checks));
      return checks.some((check) => check.status === 'fail') ? 1 : 0;
    }
    case 'theme': {
      const { css, warnings } = themeCss(option(rest, '--brand'));
      warnings.forEach((warning) => console.error(`contrast ${warning}`));
      const out = option(rest, '--out');
      if (out) {
        writeFileSync(out, css);
        log(`Wrote ${out}`);
      } else {
        process.stdout.write(css);
      }
      return 0;
    }
    case undefined:
    case 'help':
    case '--help':
    case '-h':
      log(HELP);
      return 0;
    default:
      console.error(`Unknown command "${command}".\n\n${HELP}`);
      return 1;
  }
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
