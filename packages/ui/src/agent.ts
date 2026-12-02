// Experimental agent bridge. An app installs it in development; the library's behaviors
// register themselves whether or not it is installed, and nothing reads them until it is.
//
// - Web: `window.__agent` exposes `snapshot`, `query` and `act` to a browser agent.
// - iOS and Android: the app joins the Expo dev server's plugin channel
//   (`/expo-dev-plugins/broadcast`) and answers the same three calls, so an agent on the
//   computer reaches a simulator, an emulator or a device through the server it already
//   runs. `scripts/agent.mjs` in the repository is that agent-side client.
//
// The channel speaks Expo's devtools frame format, so Expo's own plugins ignore it.
import { Platform } from 'react-native';
import { bundleHost } from './lib/bundle-host';
import {
  agentAct,
  agentQuery,
  agentSnapshot,
  enableAgentControls,
  setAgentGuard,
  type AgentGuard,
  type AgentStep,
} from './core/agent-registry';

export {
  agentAct,
  agentQuery,
  agentSnapshot,
  enableAgentControls,
  isAgentActing,
  setAgentGuard,
  type AgentActResult,
  type AgentControlSnapshot,
  type AgentGuard,
  type AgentGuardRequest,
  type AgentStatus,
  type AgentStep,
  type AgentStepResult,
} from './core/agent-registry';
export { agentTools, type AgentTool } from './core/agent-tools';

/** The plugin name on the dev server's channel. */
export const AGENT_PLUGIN_NAME = 'whileui-agent';

export interface AgentBridgeOptions {
  /**
   * The dev server's `host:port`. iOS and Android read it from the bundle URL; pass it
   * when the app loads its bundle from somewhere else. Ignored on the web.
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
  op: 'snapshot' | 'query' | 'act';
  platform?: string;
  text?: string;
  steps?: AgentStep[];
}

const agent = {
  snapshot: agentSnapshot,
  query: agentQuery,
  act: agentAct,
};

async function answer(request: AgentRequest) {
  switch (request.op) {
    case 'snapshot':
      return agentSnapshot();
    case 'query':
      return agentQuery(request.text ?? '');
    case 'act':
      return agentAct(request.steps ?? []);
  }
}

function connect(devServer: string) {
  let socket: WebSocket | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let closed = false;

  const open = () => {
    socket = new WebSocket(`ws://${devServer}/expo-dev-plugins/broadcast`);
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
        .then((result) =>
          socket?.send(
            JSON.stringify({
              messageKey: { pluginName: AGENT_PLUGIN_NAME, method: 'response' },
              payload: { id: request.id, platform: Platform.OS, result },
            })
          )
        );
    };
    socket.onclose = () => {
      if (!closed) retry = setTimeout(open, 2000);
    };
  };

  open();
  return () => {
    closed = true;
    clearTimeout(retry);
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

  const devServer = Platform.OS === 'web' ? undefined : (options.devServer ?? bundleHost());
  const disconnect = devServer ? connect(devServer) : undefined;

  return () => {
    disconnect?.();
    setAgentGuard(undefined);
    if (global.__agent === agent) delete global.__agent;
  };
}
