#!/usr/bin/env node
// Agent-side client for `@thewhileloop/whileui/agent` (experimental). Reaches an app
// running on iOS or Android through the Expo dev server's plugin channel and prints
// compact JSON, because everything this prints is what an agent pays to read.
//
//   bun run agent snapshot
//   bun run agent audit             unnamed controls, shared names, and a screen with no way out
//   bun run agent watch             one line per change to the snapshot, for a minute
//   bun run agent query "Studio"
//   bun run agent read              the screen's text, by section; read "Billing" for one part
//   bun run agent act '[{"ref":"c2","action":"toggle","args":["stories"]}]'
//   bun run agent act '[{"label":"Menu","action":"select","args":["forms"]},
//                       {"label":"Work email","action":"set","args":["ana@example.com"]}]'
//
// A step names its control by ref, or by label when an earlier step mounts it; a label
// several controls share takes its section in front: "Sign in > Email". Ctrl-C cancels an
// act still running, or waiting for a person to approve a step.
// End with {"label":"Work email","action":"expect","args":[{"value":"ana@example.com"}]}
// to confirm the result in the same call.
//
// --server host:port   the dev server (default localhost:8082, the catalog)
// --platform ios       answer from one platform when several apps are connected
// --all                wait for every connected app instead of the first answer
// --timeout ms         how long to wait for an answer (default 5000; 30000 for act,
//                      whose steps each wait for a render and may wait for a mount;
//                      for watch, how long to watch, default 60000)
import { parseArgs } from 'node:util';
import { ask, auditSnapshot } from './agent-client.mjs';

const USAGE =
  'usage: agent.mjs snapshot | audit | watch | query <text> | read [section] | act <steps-json> [--server host:port] [--platform ios|android] [--all] [--timeout ms]';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    server: { type: 'string', default: 'localhost:8082' },
    platform: { type: 'string' },
    all: { type: 'boolean', default: false },
    timeout: { type: 'string' },
  },
});

const [op, arg] = positionals;
if (
  !['snapshot', 'audit', 'watch', 'read'].includes(op) &&
  !((op === 'query' || op === 'act') && arg)
) {
  console.error(USAGE);
  process.exit(2);
}

const id = `r${Date.now()}`;
const timeout = values.timeout === undefined ? undefined : Number(values.timeout);
const target = { server: values.server, platform: values.platform };

if (op === 'act') {
  // Ctrl-C cancels the act in the app too, rather than leaving it to run unwatched.
  process.once('SIGINT', () => {
    void ask({ ...target, op: 'cancel', target: id, timeout: 2000 }).finally(() =>
      process.exit(130)
    );
  });
}

try {
  if (op === 'watch') {
    const duration = timeout ?? 60000;
    const answers = await ask({
      ...target,
      op: 'subscribe',
      id,
      duration,
      timeout: duration,
      onEvent: (event) => console.log(JSON.stringify(event)),
    });
    if (answers.length === 0) {
      console.error(`No app answered on ${values.server}.`);
      process.exit(1);
    }
    process.exit(0);
  }
  const answers = await ask({
    ...target,
    all: values.all,
    timeout,
    id,
    op: op === 'audit' ? 'snapshot' : op,
    text: op === 'query' ? arg : undefined,
    section: op === 'read' ? arg : undefined,
    steps: op === 'act' ? JSON.parse(arg) : undefined,
  });
  if (answers.length === 0) {
    console.error(
      `No app answered on ${values.server}. Is it running in development with installAgentBridge()?`
    );
    process.exit(1);
  }
  if (op === 'audit') {
    const audits = answers.map((answer) => ({
      platform: answer.platform,
      ...auditSnapshot(answer.result),
    }));
    console.log(JSON.stringify(values.all ? audits : audits[0]));
    // Non-zero when a control is unnamed, a label is shared or the screen has no way out,
    // so a flow can gate on it.
    process.exit(
      audits.some((audit) => audit.unnamed.length || audit.shared.length || audit.trapped) ? 1 : 0
    );
  }
  console.log(JSON.stringify(values.all ? answers : answers[0]));
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
