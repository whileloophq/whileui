import {
  agentAct,
  isAgentRunning,
  registerAgentControl,
  reportAgentStatus,
  setAgentGuard,
  subscribeAgentRunning,
} from './agent-registry';

/** A control whose state an agent sets; `ignore` makes its owner drop every change. */
function volume(ignore = false) {
  let level = 3;
  const unregister = registerAgentControl({
    kind: 'slider',
    label: 'Volume',
    read: () => ({ value: level, muted: level === 0 }),
    actions: {
      set: (next) => {
        if (!ignore) level = Number(next);
      },
    },
  });
  return { unregister, later: (next: number) => setTimeout(() => (level = next), 200) };
}

describe('agentAct', () => {
  it('checks state with expect, matching only the keys given', async () => {
    const control = volume();
    try {
      const passed = await agentAct([
        { label: 'Volume', action: 'set', args: [5] },
        { label: 'Volume', action: 'expect', args: [{ value: 5 }] },
      ]);
      expect(passed.ok).toBe(true);
      expect(passed.results[1]).toMatchObject({ ok: true, state: { value: 5, muted: false } });

      const missed = await agentAct([{ label: 'Volume', action: 'expect', args: [{ value: 9 }] }]);
      expect(missed.results[0]).toMatchObject({
        ok: false,
        error: 'Expected Volume to hold {"value":9}; it holds {"value":5,"muted":false}.',
      });

      const unclear = await agentAct([{ label: 'Volume', action: 'expect', args: [5] }]);
      expect(unclear.results[0]).toMatchObject({ ok: false });
    } finally {
      control.unregister();
    }
  });

  it('waits a moment for what expect checks, as a save lands after the press', async () => {
    const control = volume();
    try {
      control.later(0);
      const result = await agentAct([
        { label: 'Volume', action: 'expect', args: [{ muted: true }] },
      ]);
      expect(result.ok).toBe(true);
    } finally {
      control.unregister();
    }
  });

  it('fails a step that sets nothing: already so, or ignored by its owner', async () => {
    const same = volume();
    try {
      const result = await agentAct([{ label: 'Volume', action: 'set', args: [3] }]);
      expect(result.results[0]).toMatchObject({
        ok: false,
        error:
          '"set" left Volume as it was ({"value":3,"muted":false}): it was already so, or the app did not take the change.',
      });
    } finally {
      same.unregister();
    }
    const ignored = volume(true);
    try {
      expect((await agentAct([{ label: 'Volume', action: 'set', args: [7] }])).ok).toBe(false);
    } finally {
      ignored.unregister();
    }
  });

  it('lets a press change nothing of its own', async () => {
    const onPress = jest.fn();
    const unregister = registerAgentControl({
      kind: 'button',
      label: 'Send',
      read: () => ({}),
      actions: { press: onPress },
    });
    try {
      expect((await agentAct([{ label: 'Send', action: 'press' }])).ok).toBe(true);
      expect(onPress).toHaveBeenCalledTimes(1);
    } finally {
      unregister();
    }
  });

  // `docs/renderer-boundary.md`: the core runs where nothing draws, such as Bun, which has
  // no frame clock; a step that waited on one there would never settle.
  it('runs its steps on a host with no frame clock', async () => {
    const frameClock = globalThis.requestAnimationFrame;
    // @ts-expect-error -- a host that draws nothing has no frame clock at all
    delete globalThis.requestAnimationFrame;
    const control = volume();
    try {
      const result = await agentAct([
        { label: 'Volume', action: 'set', args: [7] },
        { label: 'Volume', action: 'expect', args: [{ value: 7 }] },
      ]);
      expect(result.ok).toBe(true);
    } finally {
      control.unregister();
      globalThis.requestAnimationFrame = frameClock;
    }
  });

  // A guard whose own check failed made `agentAct` reject, and the agent never got an answer.
  it('fails the step, without running it, when the guard throws', async () => {
    const control = volume();
    setAgentGuard(async () => {
      throw new Error('The approval service is down.');
    });
    try {
      const result = await agentAct([{ label: 'Volume', action: 'set', args: [5] }]);
      expect(result.ok).toBe(false);
      expect(result.results[0]).toMatchObject({
        ok: false,
        error: 'The approval service is down.',
      });
      expect(
        (await agentAct([{ label: 'Volume', action: 'expect', args: [{ value: 3 }] }])).ok
      ).toBe(true);
    } finally {
      setAgentGuard(undefined);
      control.unregister();
    }
  });

  it('registers nothing until an app turns agents on', () => {
    jest.isolateModules(() => {
      // A fresh registry, as an app that never installs the bridge has.
      // eslint-disable-next-line @typescript-eslint/no-require-imports -- isolateModules loads synchronously; Jest here has no dynamic import
      const registry = require('./agent-registry') as typeof import('./agent-registry');
      const control = { kind: 'button', label: 'Send', read: () => ({}), actions: {} };
      registry.registerAgentControl(control)();
      expect(registry.agentSnapshot()).toEqual([]);
      registry.enableAgentControls();
      const unregister = registry.registerAgentControl(control);
      expect(registry.agentSnapshot()).toHaveLength(1);
      unregister();
    });
  });

  // A save's toast is the only sign it worked; an agent that has to snapshot again to find
  // it, before it times out, often missed it.
  it("lists the statuses a step raised in that step's result", async () => {
    const unregister = registerAgentControl({
      kind: 'button',
      label: 'Save',
      read: () => ({}),
      actions: {
        press: () =>
          reportAgentStatus({ kind: 'status', label: 'Saved', state: { action: 'Undo' } }),
      },
    });
    try {
      reportAgentStatus({ kind: 'status', label: 'Before any step', state: {} });
      const result = await agentAct([
        { label: 'Save', action: 'press' },
        { label: 'Save', action: 'expect', args: [{}] },
      ]);
      expect(result.results[0]).toMatchObject({
        ok: true,
        statuses: [{ kind: 'status', label: 'Saved', state: { action: 'Undo' } }],
      });
      // A step that raised nothing carries no list at all.
      expect(result.results[1]).not.toHaveProperty('statuses');
    } finally {
      unregister();
    }
  });

  it('says while an act call runs, and tells a subscriber when it starts and ends', async () => {
    const seen: boolean[] = [];
    const unsubscribe = subscribeAgentRunning(() => seen.push(isAgentRunning()));
    const control = volume();
    try {
      expect(isAgentRunning()).toBe(false);
      const running = agentAct([{ label: 'Volume', action: 'set', args: [4] }]);
      expect(isAgentRunning()).toBe(true);
      await running;
      expect(isAgentRunning()).toBe(false);
      expect(seen).toEqual([true, false]);
    } finally {
      unsubscribe();
      control.unregister();
    }
  });
});
