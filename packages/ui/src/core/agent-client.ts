// Speaks to apps running `installAgentBridge()` through the Expo dev server's plugin
// channel. Zero relative imports so `dist/core/agent-client.js` loads directly in Node,
// Bun, Metro and Vite.

/** Node 22 and later ship the browser's WebSocket; earlier ones need telling, not a timeout. */
export const NO_WEBSOCKET = 'This runtime has no WebSocket: run on Node 22 or later.';

const PLUGIN = 'whileui-agent';

export type AgentClientOp =
  'snapshot' | 'query' | 'read' | 'act' | 'cancel' | 'subscribe' | 'unsubscribe';

export interface AgentClientControl {
  ref: string;
  kind: string;
  label?: string;
  section?: string;
  actions?: string[];
  state?: Record<string, unknown>;
}

export interface AgentAuditResult {
  controls: number;
  unnamed: Array<{ ref: string; kind: string }>;
  shared: Array<{ label: string; refs: string[] }>;
  trapped: boolean;
}

export interface AgentAnswer<T = unknown> {
  platform: string;
  result: T;
}

export interface AgentAskOptions {
  server: string;
  platform?: string;
  all?: boolean;
  timeout?: number;
  op: AgentClientOp;
  text?: string;
  steps?: unknown[];
  section?: string;
  id?: string;
  target?: string;
  duration?: number;
  onEvent?: (event: { platform: string; change: unknown }) => void;
}

/**
 * What makes a screen hard to operate by name: controls with no label, which a screen
 * reader also announces without one, and names several controls share, which a step can
 * only reach by ref. A label two controls share is fine when their sections tell them
 * apart, as `Sign in > Email` does. Takes the controls a snapshot lists.
 */
export function auditSnapshot(controls: readonly AgentClientControl[]): AgentAuditResult {
  const unnamed = controls
    .filter((control) => !control.label?.trim())
    .map(({ ref, kind }) => ({ ref, kind }));
  const byLabel = new Map<string, Array<{ ref: string; label: string }>>();
  for (const { ref, label, section } of controls) {
    const name = label?.trim();
    const key = name && [section, name].filter(Boolean).join(' > ').toLowerCase();
    if (key && label) byLabel.set(key, [...(byLabel.get(key) ?? []), { ref, label }]);
  }
  const shared = [...byLabel.values()]
    .filter((named) => named.length > 1)
    .map((named) => ({ label: named[0]!.label, refs: named.map(({ ref }) => ref) }));
  // Trapped: there are controls and a person can use none of them, not even a way back.
  // Busy is waiting, not stuck; a status such as a toast, or anything that takes no
  // action, such as a dialog a person cannot dismiss, is not a way out.
  const actionable = controls.filter(
    (control) => control.kind !== 'status' && control.actions?.length !== 0
  );
  const trapped =
    actionable.length > 0 &&
    actionable.every((control) => Boolean(control.state?.disabled) && !control.state?.busy);
  return { controls: controls.length, unnamed, shared, trapped };
}

interface BroadcastSocket {
  addEventListener(type: string, listener: (event: { data?: unknown }) => void): void;
  send(data: string): void;
  close(): void;
}

type SocketConstructor = new (url: string) => BroadcastSocket;

function channelUrl(server: string): string {
  const base = /^wss?:\/\//.test(server) ? server.replace(/\/$/, '') : `ws://${server}`;
  return `${base}/expo-dev-plugins/broadcast`;
}

/**
 * Sends one request and resolves with the answers: the first one, or with `all`, every
 * app's that answered within 750 ms of the last. Rejects when the server cannot be
 * reached; resolves with none when no app answered within `timeout`. `onEvent` hears the
 * changes a `subscribe` request reports, until `timeout`; then the subscription ends.
 */
export function ask({
  server,
  platform,
  all = false,
  timeout,
  op,
  text,
  steps,
  section,
  id = `r${Date.now()}`,
  target,
  duration,
  onEvent,
}: AgentAskOptions): Promise<AgentAnswer[]> {
  const request = { id, op, platform, text, steps, section, target, duration };
  const wait = timeout ?? (op === 'act' ? 30000 : 5000);
  // Read at each call, not at load: a test swaps it, and a missing one is a setup problem
  // to report at once, not an app that never answered.
  const Socket = (globalThis as { WebSocket?: SocketConstructor }).WebSocket;
  if (typeof Socket !== 'function') return Promise.reject(new Error(NO_WEBSOCKET));
  return new Promise((resolve, reject) => {
    const socket = new Socket(channelUrl(server));
    const answers: AgentAnswer[] = [];
    let settle: ReturnType<typeof setTimeout> | undefined;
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
      let frame: {
        messageKey?: { pluginName?: string; method?: string };
        payload?: { id?: string; platform?: string; result?: unknown; change?: unknown };
      };
      try {
        frame = JSON.parse(event.data);
      } catch {
        return;
      }
      if (frame.messageKey?.pluginName !== PLUGIN || frame.payload?.id !== request.id) return;
      if (frame.messageKey.method === 'event') {
        onEvent?.({ platform: frame.payload.platform ?? 'unknown', change: frame.payload.change });
        return;
      }
      if (frame.messageKey.method !== 'response') return;
      answers.push({
        platform: frame.payload.platform ?? 'unknown',
        result: frame.payload.result,
      });
      // A subscription listens on until its time is up.
      if (onEvent) return;
      if (!all) finish();
      else {
        clearTimeout(settle);
        settle = setTimeout(finish, 750);
      }
    });
    socket.addEventListener('error', () => {
      clearTimeout(deadline);
      clearTimeout(settle);
      reject(new Error(`Cannot reach the dev server at ${server}.`));
    });
  });
}
