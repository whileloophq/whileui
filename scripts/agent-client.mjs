// Speaks to apps running `installAgentBridge()` through the Expo dev server's plugin
// channel. `agent.mjs` is the command line around it; `agent-native-check.mjs` the gate.
import { clearTimeout, setTimeout } from 'node:timers';

/** Node 22 and later ship the browser's WebSocket; earlier ones need telling, not a timeout. */
export const NO_WEBSOCKET =
  'This Node has no WebSocket: run it on Node 22 or later (`nvm use`, as .nvmrc says).';

const PLUGIN = 'whileui-agent';

/**
 * Sends one request and resolves with the answers: the first one, or with `all`, every
 * app's that answered within 750 ms of the last. Rejects when the server cannot be
 * reached; resolves with none when no app answered within `timeout`.
 */
/**
 * What makes a screen hard to operate by name: controls with no label, which a screen
 * reader also announces without one, and labels several controls share, which a step can
 * only reach by ref. Takes the controls a snapshot lists.
 */
export function auditSnapshot(controls) {
  const unnamed = controls
    .filter((control) => !control.label?.trim())
    .map(({ ref, kind }) => ({ ref, kind }));
  const byLabel = new Map();
  for (const { ref, label } of controls) {
    const key = label?.trim().toLowerCase();
    if (key) byLabel.set(key, [...(byLabel.get(key) ?? []), { ref, label }]);
  }
  const shared = [...byLabel.values()]
    .filter((named) => named.length > 1)
    .map((named) => ({ label: named[0].label, refs: named.map(({ ref }) => ref) }));
  // Trapped: there are controls and a person can use none of them, not even a way back.
  // Busy is waiting, not stuck; a status such as a toast is not a way out.
  const actionable = controls.filter((control) => control.kind !== 'status');
  const trapped =
    actionable.length > 0 &&
    actionable.every((control) => control.state?.disabled && !control.state?.busy);
  return { controls: controls.length, unnamed, shared, trapped };
}

export function ask({ server, platform, all = false, timeout, op, text, steps }) {
  const request = { id: `r${Date.now()}`, op, platform, text, steps };
  const wait = timeout ?? (op === 'act' ? 30000 : 5000);
  // Read at each call, not at load: a test swaps it, and a missing one is a setup problem
  // to report at once, not an app that never answered.
  const { WebSocket } = globalThis;
  if (typeof WebSocket !== 'function') return Promise.reject(new Error(NO_WEBSOCKET));
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(`ws://${server}/expo-dev-plugins/broadcast`);
    const answers = [];
    let settle;
    const finish = () => {
      clearTimeout(deadline);
      clearTimeout(settle);
      socket.close();
      resolve(answers);
    };
    const deadline = setTimeout(finish, wait);

    socket.addEventListener('open', () => {
      socket.send(
        JSON.stringify({ messageKey: { pluginName: PLUGIN, method: 'request' }, payload: request })
      );
    });
    socket.addEventListener('message', (event) => {
      if (typeof event.data !== 'string') return;
      let frame;
      try {
        frame = JSON.parse(event.data);
      } catch {
        return;
      }
      if (frame.messageKey?.pluginName !== PLUGIN || frame.messageKey.method !== 'response') return;
      if (frame.payload?.id !== request.id) return;
      answers.push({ platform: frame.payload.platform, result: frame.payload.result });
      if (!all) finish();
      else {
        clearTimeout(settle);
        settle = setTimeout(finish, 750);
      }
    });
    socket.addEventListener('error', () => {
      clearTimeout(deadline);
      reject(new Error(`Cannot reach the dev server at ${server}.`));
    });
  });
}
