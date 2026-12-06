// Experimental agent bridge. An app installs it in development. The library's controls
// register only once it is installed, or once `enableAgentControls()` turns registration on
// for an app's own assistant; until then each registration returns at once.
//
// - Web: `window.__agent` exposes `snapshot`, `query`, `read`, `act` and `subscribe` to a
//   browser agent, and in development also joins the Expo dev server's plugin channel so
//   one CLI or MCP call can inspect and drive iOS, Android and web together.
// - iOS and Android: the app joins the Expo dev server's plugin channel
//   (`/expo-dev-plugins/broadcast`) and answers the same calls, so an agent on the
//   computer reaches a simulator, an emulator or a device through the server it already
//   runs. `npx @thewhileloop/whileui agent` and `@thewhileloop/whileui-mcp` speak this channel.
//
// The channel speaks Expo's devtools frame format, so Expo's own plugins ignore it.
import { Platform } from 'react-native';
import { bundleHost } from './lib/bundle-host';
import {
  agentAct,
  agentQuery,
  agentRead,
  agentSnapshot,
  agentSubscribe,
  enableAgentControls,
  setAgentGuard,
  type AgentGuard,
  type AgentStep,
} from './core/agent-registry';

export {
  agentAct,
  agentQuery,
  agentRead,
  agentSnapshot,
  agentSubscribe,
  enableAgentControls,
  isAgentActing,
  setAgentGuard,
  type AgentActOptions,
  type AgentActResult,
  type AgentChange,
  type AgentControlSnapshot,
  type AgentGuard,
  type AgentGuardRequest,
  type AgentReadOptions,
  type AgentReadResult,
  type AgentStatus,
  type AgentStep,
  type AgentStepResult,
  type AgentTextLine,
  type AgentTextSection,
} from './core/agent-registry';
export { agentTools, type AgentTool } from './core/agent-tools';

/** The plugin name on the dev server's channel. */
export const AGENT_PLUGIN_NAME = 'whileui-agent';

export interface AgentBridgeOptions {
  /**
   * The dev server's `host:port`. iOS, Android and web dev builds read it from the bundle
   * or page URL; pass it when the app loads from somewhere else.
   */
  devServer?: string;
  /**
   * Runs before every step. Return `true` to let it run, `false` or a message to refuse
   * it, or a promise, to ask the person first. Without one, every declared action runs.
   */
  guard?: AgentGuard;
}

interface AgentRequest {
  id: string;
  op: 'snapshot' | 'query' | 'read' | 'act' | 'cancel' | 'subscribe' | 'unsubscribe';
  platform?: string;
  text?: string;
  /** For `read`: only the text in this section. */
  section?: string;
  steps?: AgentStep[];
  /** For `cancel` and `unsubscribe`: the id of the `act` or `subscribe` request. */
  target?: string;
  /** For `subscribe`: how long to report changes, at most ten minutes. @default 60000 */
  duration?: number;
}

const agent = {
  snapshot: agentSnapshot,
  query: agentQuery,
  read: agentRead,
  act: agentAct,
  subscribe: agentSubscribe,
};

/** The longest a subscription lasts, so a client that vanished stops costing the app. */
const MAX_SUBSCRIPTION_MS = 10 * 60 * 1000;

function socketUrl(devServer: string): string {
  if (/^wss?:\/\//.test(devServer))
    return `${devServer.replace(/\/$/, '')}/expo-dev-plugins/broadcast`;
  const loc = (globalThis as { location?: { protocol?: string } }).location;
  const scheme = Platform.OS === 'web' && loc?.protocol === 'https:' ? 'wss' : 'ws';
  return `${scheme}://${devServer}/expo-dev-plugins/broadcast`;
}

function connect(devServer: string) {
  let socket: WebSocket | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let closed = false;
  let everOpened = false;
  // By request id: the `act` calls a `cancel` can stop, the subscriptions an
  // `unsubscribe` can end.
  const running = new Map<string, AbortController>();
  const subscriptions = new Map<string, () => void>();

  // A socket that dropped while an answer was pending, a guard waiting on a person say,
  // throws on send while it reconnects. The client has gone with it: drop the answer.
  const send = (method: 'response' | 'event', payload: Record<string, unknown>) => {
    if (socket?.readyState !== WebSocket.OPEN) return;
    try {
      socket.send(
        JSON.stringify({
          messageKey: { pluginName: AGENT_PLUGIN_NAME, method },
          payload: { ...payload, platform: Platform.OS },
        })
      );
    } catch {
      // Closed between the check and the send.
    }
  };

  const end = (id: string) => {
    subscriptions.get(id)?.();
    subscriptions.delete(id);
  };

  async function answer(request: AgentRequest) {
    switch (request.op) {
      case 'snapshot':
        return agentSnapshot();
      case 'query':
        return agentQuery(request.text ?? '');
      case 'read':
        return agentRead({ section: request.section });
      case 'act': {
        const controller = new AbortController();
        running.set(request.id, controller);
        try {
          return await agentAct(request.steps ?? [], { signal: controller.signal });
        } finally {
          running.delete(request.id);
        }
      }
      case 'cancel': {
        const controller = running.get(request.target ?? '');
        controller?.abort();
        return { cancelled: controller !== undefined };
      }
      case 'subscribe': {
        const { id } = request;
        // An id used again replaces its subscription; the first would otherwise run on unseen
        // and its lease would end the second.
        end(id);
        const unsubscribe = agentSubscribe((change) => send('event', { id, change }));
        const lease = setTimeout(
          () => end(id),
          Math.min(request.duration ?? 60000, MAX_SUBSCRIPTION_MS)
        );
        subscriptions.set(id, () => {
          clearTimeout(lease);
          unsubscribe();
        });
        return { subscribed: true };
      }
      case 'unsubscribe': {
        const had = subscriptions.has(request.target ?? '');
        end(request.target ?? '');
        return { unsubscribed: had };
      }
    }
  }

  const open = () => {
    socket = new WebSocket(socketUrl(devServer));
    socket.onopen = () => {
      everOpened = true;
    };
    socket.onmessage = (event: WebSocketMessageEvent) => {
      if (typeof event.data !== 'string') return;
      let frame: { messageKey?: { pluginName?: string; method?: string }; payload?: AgentRequest };
      try {
        frame = JSON.parse(event.data);
      } catch {
        return;
      }
      const request = frame.payload;
      if (frame.messageKey?.pluginName !== AGENT_PLUGIN_NAME) return;
      if (frame.messageKey.method !== 'request' || !request?.id) return;
      if (request.platform && request.platform !== Platform.OS) return;
      // Every request gets an answer, a failure included: an agent left waiting cannot tell
      // a slow app from a broken one.
      void answer(request)
        .catch((error: unknown) => ({
          ok: false,
          error: error instanceof Error ? error.message : String(error),
        }))
        .then((result) => send('response', { id: request.id, result }));
    };
    socket.onclose = () => {
      // On web served by a non-Expo dev server without the plugin channel, stop after the
      // first failed handshake instead of retrying forever.
      if (closed || (Platform.OS === 'web' && !everOpened)) return;
      retry = setTimeout(open, 2000);
    };
  };

  open();
  return () => {
    closed = true;
    clearTimeout(retry);
    [...subscriptions.keys()].forEach(end);
    running.forEach((controller) => controller.abort());
    socket?.close();
  };
}

/**
 * Lets an agent read and operate every WhileUI control on screen. Install it in
 * development only, for example behind `__DEV__`; it returns the function that removes it.
 */
export function installAgentBridge(options: AgentBridgeOptions = {}): () => void {
  const global = globalThis as { __agent?: typeof agent };
  global.__agent = agent;
  enableAgentControls();
  setAgentGuard(options.guard);

  const devServer = options.devServer ?? bundleHost();
  const disconnect = devServer ? connect(devServer) : undefined;

  return () => {
    disconnect?.();
    setAgentGuard(undefined);
    if (global.__agent === agent) delete global.__agent;
  };
}
