import {
  agentAct,
  agentQuery,
  agentSnapshot,
  agentSubscribe,
  isAgentRunning,
  noteAgentChange,
  openAgentLayer,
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

/** A text field in a named part of the screen, as two sign-in forms on one page are. */
function field(label: string, section?: string) {
  let value = '';
  return registerAgentControl({
    kind: 'text-field',
    label,
    section,
    read: () => ({ value }),
    actions: {
      set: (next) => {
        value = String(next);
      },
    },
  });
}

describe('sections', () => {
  it('names a control by its section where its label alone names two', async () => {
    const off = [
      field('Email', 'Auth > Sign in'),
      field('Email', 'Auth > Create an account'),
      field('Phone'),
    ];
    try {
      expect(agentSnapshot().map(({ label, section }) => [section, label])).toEqual([
        ['Auth > Sign in', 'Email'],
        ['Auth > Create an account', 'Email'],
        [undefined, 'Phone'],
      ]);
      const unclear = await agentAct([{ label: 'Email', action: 'set', args: ['a@b.co'] }]);
      expect(unclear.results[0]).toHaveProperty(
        'error',
        expect.stringMatching(
          /^"Email" names 2 controls: "Auth > Sign in > Email" \(c\d+\), "Auth > Create an account > Email" \(c\d+\)\. Name one as written here, or use its ref\.$/
        )
      );
      // The nearest section is enough, ignoring case; so is the whole path.
      const done = await agentAct([
        { label: 'sign in > email', action: 'set', args: ['a@b.co'] },
        { label: 'Auth > Create an account > Email', action: 'set', args: ['c@d.co'] },
        { label: 'Sign in > Email', action: 'expect', args: [{ value: 'a@b.co' }] },
      ]);
      expect(done.ok).toBe(true);
      // Sections may skip parts, so an outer one alone still names both.
      const wrong = await agentAct([{ label: 'Auth > Email', action: 'set', args: ['x'] }]);
      expect(wrong.results[0]).toMatchObject({
        ok: false,
        error: expect.stringMatching(/^"Auth > Email" names 2 controls: /),
      });
      // A name that matches nothing says what is on screen, so one more call fixes it.
      const none = await agentAct([{ label: 'Sign up > Email', action: 'set', args: ['x'] }]);
      expect(none.results[0]).toMatchObject({
        ok: false,
        error:
          'No control is labelled "Sign up > Email". On screen: "Auth > Sign in > Email", "Auth > Create an account > Email".',
      });
      expect(agentQuery('create an').map(({ section }) => section)).toEqual([
        'Auth > Create an account',
      ]);
    } finally {
      off.forEach((unregister) => unregister());
    }
  });

  it('prefers a label that has the separator in it to a section', async () => {
    const off = [field('Size > Width'), field('Width', 'Size')];
    try {
      const done = await agentAct([{ label: 'Size > Width', action: 'set', args: ['4'] }]);
      expect(done.results[0]).toMatchObject({ ok: true });
      expect(agentSnapshot()[0]!.state).toEqual({ value: '4' });
    } finally {
      off.forEach((unregister) => unregister());
    }
  });
});

describe('agentSubscribe', () => {
  const frame = () => new Promise((resolve) => setTimeout(resolve, 20));
  // Half a second between a live control's reports, less the millisecond a timer may fire
  // early by.
  const LIVE_GAP = 490;

  it('reports what came within reach, what changed and what left, once per frame', async () => {
    const changes: { added: string[]; changed: string[]; removed: string[] }[] = [];
    const stop = agentSubscribe((change) =>
      changes.push({
        added: change.added.map(({ label }) => label ?? ''),
        changed: change.changed.map(({ label, state }) => `${label}=${state.value}`),
        removed: change.removed,
      })
    );
    const control = volume();
    try {
      await frame();
      expect(changes).toEqual([{ added: ['Volume'], changed: [], removed: [] }]);
      const ref = agentSnapshot()[0]!.ref;

      // Two changes in one frame are one report.
      await agentAct([{ label: 'Volume', action: 'set', args: [5] }]);
      noteAgentChange();
      noteAgentChange();
      await frame();
      expect(changes.at(-1)).toEqual({ added: [], changed: ['Volume=5'], removed: [] });
      const reports = changes.length;

      // A render that changed nothing is not reported.
      noteAgentChange();
      await frame();
      expect(changes).toHaveLength(reports);

      // Covered by an overlay, the control leaves the snapshot; it comes back with it.
      const close = openAgentLayer('sheet');
      await frame();
      expect(changes.at(-1)).toEqual({ added: [], changed: [], removed: [ref] });
      close();
      await frame();
      expect(changes.at(-1)).toEqual({ added: ['Volume'], changed: [], removed: [] });
    } finally {
      control.unregister();
      stop();
    }
    await frame();
    // Nothing is reported once unsubscribed.
    expect(changes.at(-1)!.removed).toEqual([]);
  });

  it('reports a live control at most twice a second, and its latest state', async () => {
    let position = 0;
    const unregister = registerAgentControl({
      kind: 'playhead',
      label: 'Playhead',
      live: true,
      read: () => ({ value: position }),
      actions: {},
    });
    const heard: { value: unknown; at: number }[] = [];
    const stop = agentSubscribe((change) =>
      change.changed.forEach((control) =>
        heard.push({ value: control.state.value, at: Date.now() })
      )
    );
    try {
      expect(agentSnapshot()[0]).toMatchObject({ label: 'Playhead', live: true });
      // Every frame moves it: the first change is reported at once, the rest wait their turn.
      for (let frames = 0; frames < 10; frames += 1) {
        position += 1;
        noteAgentChange();
        await frame();
      }
      await new Promise((resolve) => setTimeout(resolve, 600));
      expect(heard[0]!.value).toBe(1);
      // Load only stretches the gaps, so this holds on a slow machine too.
      heard.slice(1).forEach((report, index) => {
        expect(report.at - heard[index]!.at).toBeGreaterThanOrEqual(LIVE_GAP);
      });
      // Once the half second is up, the latest state follows.
      expect(heard.at(-1)!.value).toBe(10);
    } finally {
      stop();
      unregister();
    }
  });
});

describe('one act call at a time', () => {
  afterEach(() => setAgentGuard(undefined));

  /** A guard that holds every step until `approve` runs, as a person deciding does. */
  function holdingGuard() {
    let approve!: () => void;
    const asked = new Promise<void>((resolveAsked) => {
      setAgentGuard(
        () =>
          new Promise<boolean>((resolve) => {
            approve = () => resolve(true);
            resolveAsked();
          })
      );
    });
    return { asked, approve: () => approve() };
  }

  it('runs a second call after the first, not between its steps', async () => {
    const order: number[] = [];
    let level = 0;
    const unregister = registerAgentControl({
      kind: 'slider',
      label: 'Volume',
      read: () => ({ value: level }),
      actions: {
        set: (next) => {
          level = Number(next);
          order.push(level);
        },
      },
    });
    const person = holdingGuard();
    try {
      const first = agentAct([{ label: 'Volume', action: 'set', args: [1] }]);
      const second = agentAct([{ label: 'Volume', action: 'set', args: [2] }]);
      await person.asked;
      person.approve();
      await first;
      // The second call's guard asks only once the first call has answered.
      await new Promise((resolve) => setTimeout(resolve, 20));
      person.approve();
      expect((await second).ok).toBe(true);
      expect(order).toEqual([1, 2]);
    } finally {
      unregister();
    }
  });

  it('cancels a waiting call at once, and a running one while its guard waits', async () => {
    const control = volume();
    const person = holdingGuard();
    try {
      const running = new AbortController();
      const queued = new AbortController();
      const first = agentAct([{ label: 'Volume', action: 'set', args: [7] }], {
        signal: running.signal,
      });
      const second = agentAct([{ label: 'Volume', action: 'set', args: [8] }], {
        signal: queued.signal,
      });
      await person.asked;

      queued.abort();
      expect(await second).toEqual({
        ok: false,
        results: [{ label: 'Volume', action: 'set', ok: false, error: 'Cancelled before it ran.' }],
      });
      expect(isAgentRunning()).toBe(true);

      running.abort();
      expect((await first).results[0]).toMatchObject({
        ok: false,
        error: 'Cancelled before it ran.',
      });
      // The person's late answer runs nothing.
      person.approve();
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(agentSnapshot()[0]!.state).toMatchObject({ value: 3 });
      expect(isAgentRunning()).toBe(false);
    } finally {
      control.unregister();
    }
  });
});
