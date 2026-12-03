import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ask, auditSnapshot } from './agent-client.mjs';

test('an audit names unnamed controls and labels several controls share', () => {
  const audit = auditSnapshot([
    { ref: 'c1', kind: 'button', label: 'Save' },
    { ref: 'c2', kind: 'button' },
    { ref: 'c3', kind: 'segmented-control', label: ' ' },
    { ref: 'c4', kind: 'button', label: 'Log an expense' },
    { ref: 'c5', kind: 'button', label: 'log an expense' },
  ]);
  assert.deepEqual(audit, {
    controls: 5,
    unnamed: [
      { ref: 'c2', kind: 'button' },
      { ref: 'c3', kind: 'segmented-control' },
    ],
    shared: [{ label: 'Log an expense', refs: ['c4', 'c5'] }],
    trapped: false,
  });
});

test('a screen every control of which has its own name passes', () => {
  const audit = auditSnapshot([{ ref: 'c1', kind: 'tabs', label: 'Sections' }]);
  assert.deepEqual([audit.unnamed, audit.shared], [[], []]);
});

test('a label two controls share passes when their sections tell them apart', () => {
  const audit = auditSnapshot([
    { ref: 'c1', kind: 'text-field', label: 'Email', section: 'Sign in' },
    { ref: 'c2', kind: 'text-field', label: 'Email', section: 'Create an account' },
    { ref: 'c3', kind: 'button', label: 'Mute', section: 'Ama Mensah' },
    { ref: 'c4', kind: 'button', label: 'Mute', section: 'Ama Mensah' },
  ]);
  assert.deepEqual(audit.shared, [{ label: 'Mute', refs: ['c3', 'c4'] }]);
});

test('a screen where nothing can be used is trapped', () => {
  // A failed screen whose only way on was disabled, with no back, link or tab bar: a
  // person and an agent are both stuck on it.
  const stuck = auditSnapshot([
    { ref: 'c1', kind: 'button', label: 'Retry', state: { disabled: true } },
    { ref: 'c2', kind: 'status', label: 'Could not load', state: {} },
  ]);
  assert.equal(stuck.trapped, true);
  // A dialog a person cannot dismiss takes no action, so it is no way out.
  const asked = auditSnapshot([
    { ref: 'c1', kind: 'dialog', label: 'Saving', actions: [], state: {} },
    { ref: 'c2', kind: 'button', label: 'Save', actions: ['press'], state: { disabled: true } },
  ]);
  assert.equal(asked.trapped, true);

  // Waiting is not stuck, and one usable control is a way out.
  const saving = auditSnapshot([
    { ref: 'c1', kind: 'button', label: 'Save', state: { disabled: true, busy: true } },
  ]);
  const backable = auditSnapshot([
    { ref: 'c1', kind: 'button', label: 'Retry', state: { disabled: true } },
    { ref: 'c2', kind: 'link', label: 'Back', state: {} },
  ]);
  assert.deepEqual([saving.trapped, backable.trapped, auditSnapshot([]).trapped], [false, false, false]);
});

test('says what is missing on a Node without WebSocket, instead of waiting for no answer', async () => {
  // Node 20 has no WebSocket. Without this message every request throws, and the native
  // check waits 90 seconds to report that the app did not answer.
  const { WebSocket } = globalThis;
  delete globalThis.WebSocket;
  try {
    await assert.rejects(ask({ server: 'localhost:1', op: 'snapshot' }), /Node 22 or later/);
  } finally {
    globalThis.WebSocket = WebSocket;
  }
});
