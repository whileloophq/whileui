import { AGENT_PLUGIN_NAME, installAgentBridge } from './agent';

// A stand-in for React Native's WebSocket, which throws on a send while not open.
class FakeSocket {
  static OPEN = 1;
  static last: FakeSocket | undefined;
  readyState = FakeSocket.OPEN;
  sent: string[] = [];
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

describe('the native channel', () => {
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
});
