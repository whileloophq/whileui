#!/usr/bin/env node
// The agent bridge on a phone, end to end: drives the catalog through the bridge, then has
// Maestro read the screen on its own, because a state an agent changes and a person
// cannot see is a bug. Needs the catalog's debug build running from the dev server.
//
//   bun run test:agent-native -- --platform ios
//   bun run test:agent-native -- --platform android --server localhost:8081 --device emulator-5554
import { execFileSync } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import { ask, NO_WEBSOCKET } from './agent-client.mjs';

const { values } = parseArgs({
  options: {
    platform: { type: 'string' },
    server: { type: 'string', default: 'localhost:8082' },
    device: { type: 'string' },
  },
});
const { platform, server } = values;
if (platform !== 'ios' && platform !== 'android') {
  console.error(
    'usage: agent-native-check.mjs --platform ios|android [--server host:port] [--device id]'
  );
  process.exit(2);
}

// Before waiting on an app: every request below would fail the same way, and the wait
// would report it as an app that never answered.
if (typeof globalThis.WebSocket !== 'function') {
  console.error(NO_WEBSOCKET);
  process.exit(2);
}

const call = async (op, extra = {}) => {
  const [answer] = await ask({ server, platform, op, ...extra });
  if (!answer) throw new Error(`No ${platform} app answered on ${server}.`);
  return answer.result;
};

function check(condition, message) {
  if (!condition) throw new Error(message);
  console.log(`ok  ${message}`);
}

async function until(read, message, seconds = 20) {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    if (await read().catch(() => false)) return check(true, message);
    await sleep(1000);
  }
  check(false, message);
}

try {
  // A cold start bundles from the dev server first, which takes a while on an emulator.
  await until(
    async () => (await call('query', { text: 'menu' })).length > 0,
    'the app answers',
    90
  );

  // An emulator renders in software, so five screen changes can take a minute or more.
  const edit = await call('act', {
    timeout: 120000,
    steps: [
      { label: 'Menu', action: 'select', args: ['forms'] },
      { label: 'Work email', action: 'set', args: ['ana@studio.example'] },
      { label: 'Edit profile', action: 'press' },
      { label: 'Display name', action: 'set', args: ['Ana Lima'] },
      { label: 'Save', action: 'press' },
    ],
  });
  check(
    edit.ok,
    `navigates, fills and saves in one call ${edit.ok ? '' : JSON.stringify(edit.results.at(-1))}`
  );

  const behind = await call('act', {
    steps: [{ label: 'Work email', action: 'set', args: ['x'] }],
  });
  check(
    !behind.ok && /behind an open overlay/.test(behind.results[0].error),
    'the screen behind the saving sheet is out of reach'
  );

  // No toast: the saved name on the card is the confirmation, which Maestro reads below.
  // The bridge sees the save finish as the screen behind coming back within reach. An
  // `expect` is refused while the sheet covers the field, and reads it once it closes; a
  // `set` to the value the field already holds would fail as a step that changed nothing.
  await until(
    async () =>
      (
        await call('act', {
          steps: [
            { label: 'Work email', action: 'expect', args: [{ value: 'ana@studio.example' }] },
          ],
        })
      ).ok,
    'the sheet closes once the profile is saved'
  );

  const device = values.device ? ['--device', values.device] : [];
  execFileSync('maestro', [...device, 'test', 'e2e/maestro/agent/forms-saved.yaml'], {
    stdio: 'inherit',
  });
  check(true, 'Maestro sees the saved profile and the email on screen');

  await call('act', { steps: [{ label: 'Menu', action: 'select', args: ['primitives'] }] });
} catch (error) {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
}
