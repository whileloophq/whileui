#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runAgentCli } from './agent';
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
             --brand <colour>  build the theme around this colour
             --out <file>      write it to a file instead
  agent    Inspect and drive a live dev app on iOS, Android, or web
             snapshot | audit | read [section] | query <text> | act <steps-json> | watch
`;

interface Manifest {
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

/** The peers an app must install and each one's range, read from this package's own manifest. */
function requiredPeerRanges(): Record<string, string> {
  // The bundle sits in dist/, beside nothing else of ours; the manifest is one level up.
  const here = dirname(fileURLToPath(import.meta.url));
  const manifest = JSON.parse(readFileSync(join(here, '../package.json'), 'utf8')) as Manifest;
  return Object.fromEntries(
    Object.entries(manifest.peerDependencies ?? {}).filter(
      ([name]) => !manifest.peerDependenciesMeta?.[name]?.optional
    )
  );
}

const requiredPeers = () => Object.keys(requiredPeerRanges());

function option(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index === -1) return undefined;
  const value = args[index + 1];
  if (value === undefined || value.startsWith('--')) throw new Error(`${name} needs a value.`);
  return value;
}

async function main(args: string[]): Promise<number> {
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
      const checks = diagnose(readApp(root), requiredPeers(), requiredPeerRanges());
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
    case 'agent':
      return runAgentCli(rest);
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

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  }
);
