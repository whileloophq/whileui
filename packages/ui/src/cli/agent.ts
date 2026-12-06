import { parseArgs } from 'node:util';
import {
  ask,
  auditSnapshot,
  type AgentAnswer,
  type AgentAskOptions,
  type AgentClientControl,
} from '../core/agent-client';

export const AGENT_USAGE = `Usage: npx @thewhileloop/whileui agent <op> [arg] [options]

  snapshot              List every live control on screen
  audit                 Fail on unnamed controls, shared names, or trapped screens
  read [section]        Read visible text by section
  query <text>          Find controls matching text
  act <steps-json>      Run actions (press, set, select, toggle, expect, ...)
  watch                 Stream live snapshot changes

Options:
  --server <host:port>  Expo dev server (default: $WHILEUI_AGENT_SERVER or localhost:8081)
  --platform <name>     Target one platform: ios, android, or web
  --all                 Collect answers from every connected platform
  --timeout <ms>        Wait limit in ms (default: 5000; 30000 for act; 60000 for watch)`;

export interface AgentCliEnv {
  defaultServer?: string;
  ask?: (options: AgentAskOptions) => Promise<AgentAnswer[]>;
  stdout?: (line: string) => void;
  stderr?: (line: string) => void;
}

export async function runAgentCli(args: string[], env: AgentCliEnv = {}): Promise<number> {
  const stdout = env.stdout ?? ((line: string) => console.log(line));
  const stderr = env.stderr ?? ((line: string) => console.error(line));
  const call = env.ask ?? ask;

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h' || args[0] === 'help') {
    stdout(AGENT_USAGE);
    return 0;
  }

  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      server: {
        type: 'string',
        default: env.defaultServer ?? process.env.WHILEUI_AGENT_SERVER ?? 'localhost:8081',
      },
      platform: { type: 'string' },
      all: { type: 'boolean', default: false },
      timeout: { type: 'string' },
    },
  });

  const [op, arg] = positionals;
  if (
    !op ||
    (!['snapshot', 'audit', 'watch', 'read'].includes(op) &&
      !((op === 'query' || op === 'act') && arg))
  ) {
    stderr(AGENT_USAGE);
    return 2;
  }

  const id = `r${Date.now()}`;
  const timeout = values.timeout === undefined ? undefined : Number(values.timeout);
  if (timeout !== undefined && (!Number.isFinite(timeout) || timeout <= 0)) {
    stderr('--timeout must be a positive number of milliseconds.');
    return 2;
  }

  let steps: unknown[] | undefined;
  if (op === 'act') {
    try {
      const parsed: unknown = JSON.parse(arg!);
      if (!Array.isArray(parsed)) throw new Error('Expected a JSON array of steps.');
      steps = parsed;
    } catch (error) {
      stderr(`Invalid steps JSON: ${error instanceof Error ? error.message : String(error)}`);
      return 2;
    }
  }

  const target = { server: values.server, platform: values.platform };
  const onSigint = () => {
    void call({ ...target, op: 'cancel', target: id, timeout: 2000 }).finally(() =>
      process.exit(130)
    );
  };
  if (op === 'act') process.once('SIGINT', onSigint);

  try {
    if (op === 'watch') {
      const duration = timeout ?? 60000;
      const answers = await call({
        ...target,
        op: 'subscribe',
        id,
        duration,
        timeout: duration,
        onEvent: (event) => stdout(JSON.stringify(event)),
      });
      if (answers.length === 0) {
        stderr(`No app answered on ${values.server}.`);
        return 1;
      }
      return 0;
    }

    const answers = await call({
      ...target,
      all: values.all,
      timeout,
      id,
      op: (op === 'audit' ? 'snapshot' : op) as AgentAskOptions['op'],
      text: op === 'query' ? arg : undefined,
      section: op === 'read' ? arg : undefined,
      steps,
    });

    if (answers.length === 0) {
      stderr(
        `No app answered on ${values.server}. Is it running in development with installAgentBridge()?`
      );
      return 1;
    }

    if (op === 'audit') {
      const audits = answers.map((answer) => ({
        platform: answer.platform,
        ...auditSnapshot(answer.result as readonly AgentClientControl[]),
      }));
      stdout(JSON.stringify(values.all ? audits : audits[0]));
      return audits.some((a) => a.unnamed.length || a.shared.length || a.trapped) ? 1 : 0;
    }

    stdout(JSON.stringify(values.all ? answers : answers[0]));
    return 0;
  } finally {
    if (op === 'act') process.off('SIGINT', onSigint);
  }
}
