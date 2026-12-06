import { Platform } from 'react-native';
import { AGENT_PLUGIN_NAME, installAgentBridge } from './agent';
import * as registry from './core/agent-registry';

// A stand-in for React Native's WebSocket, which throws on a send while not open.
class FakeSocket {
  static OPEN = 1;
  static last: FakeSocket | undefined;
  readyState = FakeSocket.OPEN;
  sent: string[] = [];
  onopen?: () => void;
  onmessage?: (event: { data: string }) => void;
  onclose?: () => void;
  constructor(readonly url: string) {
    FakeSocket.last = this;
  }
  send(data: string) {
    if (this.readyState !== FakeSocket.OPEN) throw new Error('INVALID_STATE_ERR');
    this.sent.push(data);
  }
  close() {
    this.readyState = 3;
  }
}

const request = (payload: Record<string, unknown>) => ({
  data: JSON.stringify({
    messageKey: { pluginName: AGENT_PLUGIN_NAME, method: 'request' },
    payload,
  }),
});

describe('the dev-server agent channel', () => {
  const realSocket = globalThis.WebSocket;
  beforeEach(() => {
    globalThis.WebSocket = FakeSocket as unknown as typeof WebSocket;
  });
  afterEach(() => {
    globalThis.WebSocket = realSocket;
  });

  it('answers on an open socket, and drops an answer the dropped socket cannot carry', async () => {
    const unhandled = jest.fn();
    process.on('unhandledRejection', unhandled);
    const remove = installAgentBridge({ devServer: 'localhost:8081' });
    const socket = FakeSocket.last!;

    socket.onmessage!(request({ id: 'r1', op: 'snapshot' }));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(JSON.parse(socket.sent[0]!).payload).toMatchObject({ id: 'r1', result: [] });

    // The socket drops while the answer is on its way.
    socket.onmessage!(request({ id: 'r2', op: 'act', steps: [] }));
    socket.readyState = 0;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(socket.sent).toHaveLength(1);
    expect(unhandled).not.toHaveBeenCalled();

    remove();
    process.off('unhandledRejection', unhandled);
  });

  it('ends a subscription whose id is used again, so only the newer one runs', async () => {
    const ended: jest.Mock[] = [];
    const subscribe = jest.spyOn(registry, 'agentSubscribe').mockImplementation(() => {
      const unsubscribe = jest.fn();
      ended.push(unsubscribe);
      return unsubscribe;
    });
    const remove = installAgentBridge({ devServer: 'localhost:8081' });
    const socket = FakeSocket.last!;

    socket.onmessage!(request({ id: 's1', op: 'subscribe' }));
    socket.onmessage!(request({ id: 's1', op: 'subscribe' }));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(ended).toHaveLength(2);
    expect(ended[0]).toHaveBeenCalledTimes(1);
    expect(ended[1]).not.toHaveBeenCalled();
    remove();
    subscribe.mockRestore();
  });

  it('connects on web when devServer is available, and stops retrying if the first handshake fails', () => {
    jest.useFakeTimers();
    const prevOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    const created: FakeSocket[] = [];
    class TrackingSocket extends FakeSocket {
      constructor(url: string) {
        super(url);
        created.push(this);
      }
    }
    globalThis.WebSocket = TrackingSocket as unknown as typeof WebSocket;

    try {
      const remove = installAgentBridge({ devServer: 'localhost:8081' });
      expect(created).toHaveLength(1);
      expect(created[0]!.url).toBe('ws://localhost:8081/expo-dev-plugins/broadcast');

      // Handshake fails before opening (e.g. a non-Expo dev server): do not retry forever.
      created[0]!.onclose?.();
      jest.advanceTimersByTime(5000);
      expect(created).toHaveLength(1);
      remove();
    } finally {
      Object.defineProperty(Platform, 'OS', { value: prevOS, configurable: true });
      jest.useRealTimers();
    }
  });
});
