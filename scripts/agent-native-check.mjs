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
  // `set` to the value the field already holds would pass at once, proving nothing.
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

  // An open overlay is a control: an agent reads what it says, and dismisses it as Android
  // back or a swipe down does.
  const opened = await call('act', {
    timeout: 60000,
    steps: [{ label: 'Edit profile', action: 'press' }],
  });
  check(opened.ok, 'opens the profile sheet');
  const [sheet] = await call('snapshot');
  check(
    sheet?.kind === 'dialog' &&
      sheet.label === 'Edit profile' &&
      sheet.state?.description === 'What people see next to your name' &&
      sheet.actions.includes('dismiss'),
    `reads the open sheet's title and description ${JSON.stringify(sheet)}`
  );
  check(
    (await call('act', { steps: [{ label: 'Edit profile', action: 'dismiss' }] })).ok,
    'dismisses the sheet'
  );
  await until(
    async () => (await call('query', { text: 'Work email' })).length > 0,
    'the screen behind is in reach again'
  );

  // A step names a control by its section, and a subscriber on the computer hears it.
  const [email] = await call('query', { text: 'Work email' });
  check(Boolean(email?.section), `the field carries its section: ${email?.section}`);
  const heard = [];
  const watching = ask({
    server,
    platform,
    op: 'subscribe',
    id: `w${Date.now()}`,
    duration: 6000,
    timeout: 6000,
    onEvent: (event) => heard.push(event.change),
  });
  await sleep(1000);
  const named = await call('act', {
    steps: [
      { label: `${email.section} > Work email`, action: 'set', args: ['kenji@studio.example'] },
    ],
  });
  check(named.ok, 'sets the field by Section > Label');
  await watching;
  check(
    heard.some((change) =>
      change.changed.some(
        (control) =>
          control.label === 'Work email' && control.state.value === 'kenji@studio.example'
      )
    ),
    'a subscriber on the computer hears the change'
  );

  // A cancel from the computer stops an act still waiting for its control to mount.
  const waitingId = `a${Date.now()}`;
  const waiting = ask({
    server,
    platform,
    op: 'act',
    id: waitingId,
    steps: [{ label: 'Nothing has this name', action: 'press' }],
  });
  await sleep(300);
  await ask({ server, platform, op: 'cancel', target: waitingId });
  const [stopped] = await waiting;
  check(
    stopped?.result.results[0]?.error === 'Cancelled before it ran.',
    'a cancel stops an act still waiting'
  );

  // A field behind a closed tab: the step opens the one tab that holds it and says so, and
  // the agent reads the screen's text by section. Maestro then sees the tab and the email.
  const toCode = await call('act', {
    timeout: 60000,
    steps: [
      { label: 'Menu', action: 'select', args: ['overlays'] },
      { label: 'Preview or code', action: 'select', args: ['code'] },
    ],
  });
  check(toCode.ok, 'opens the Code tab on the Overlays screen');
  const reached = await call('act', {
    timeout: 60000,
    steps: [{ label: 'you@example.com', action: 'set', args: ['ana@studio.example'] }],
  });
  check(
    reached.ok && reached.results[0].opened?.join() === 'Disclosure > Preview or code > Preview',
    `reaches the field behind the closed tab ${JSON.stringify(reached.results[0])}`
  );
  const read = await call('read', { section: 'Disclosure' });
  check(
    read.sections.some((part) => part.lines.some((line) => line.text === 'Book a class')),
    'reads the tab it opened, by section'
  );
  execFileSync('maestro', [...device, 'test', 'e2e/maestro/agent/overlays-revealed.yaml'], {
    stdio: 'inherit',
  });
  check(true, 'Maestro sees the Preview tab and the email on screen');

  const chat = await call('act', {
    timeout: 60000,
    steps: [
      { label: 'Menu', action: 'select', args: ['chat'] },
      { label: 'Ask about dinner', action: 'set', args: ['Make it vegetarian'] },
      { label: 'Send message', action: 'press' },
    ],
  });
  check(chat.ok, `writes and sends a Chat draft ${JSON.stringify(chat.results.at(-1))}`);
  await until(async () => {
    const { sections } = await call('read');
    return sections.some((section) =>
      section.lines.some(({ text }) =>
        text.startsWith('Which recipe? Pick one from your saved list')
      )
    );
  }, 'reads the reply through the bridge');
  execFileSync('maestro', [...device, 'test', 'e2e/maestro/agent/chat-replied.yaml'], {
    stdio: 'inherit',
  });
  check(true, 'Maestro sees the reply produced by the agent');

  await call('act', { steps: [{ label: 'Menu', action: 'select', args: ['primitives'] }] });
} catch (error) {
  console.error(`FAIL ${error.message}`);
  process.exit(1);
}
