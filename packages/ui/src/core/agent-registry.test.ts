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

  // A repeated step answers at once, rather than failing after the time an owner may take.
  it('succeeds at once, running nothing, when the control already holds the value', async () => {
    const guard = jest.fn(() => true);
    setAgentGuard(guard);
    const same = volume();
    try {
      const start = Date.now();
      const result = await agentAct([
        { label: 'Volume', action: 'set', args: [3] },
        { label: 'Volume', action: 'set', args: [5] },
        { label: 'Volume', action: 'set', args: [5] },
      ]);
      expect(Date.now() - start).toBeLessThan(500);
      expect(result.ok).toBe(true);
      expect(result.results).toMatchObject([
        { ok: true, unchanged: true, state: { value: 3 } },
        { ok: true, state: { value: 5 } },
        { ok: true, unchanged: true, state: { value: 5 } },
      ]);
      expect(result.results[1]).not.toHaveProperty('unchanged');
      // Nothing to approve where nothing changes.
      expect(guard).toHaveBeenCalledTimes(1);
    } finally {
      setAgentGuard(undefined);
      same.unregister();
    }
  });

  it('succeeds when the action finds the control already as asked, in another form', async () => {
    let level = 3;
    const set = jest.fn((next: unknown) => {
      if (Number(next) === level) return 'unchanged' as const;
      level = Number(next);
    });
    const off = registerAgentControl({
      kind: 'number-field',
      label: 'Seats',
      read: () => ({ value: level }),
      actions: { set },
    });
    try {
      const result = await agentAct([{ label: 'Seats', action: 'set', args: ['3'] }]);
      expect(result.results[0]).toMatchObject({ ok: true, unchanged: true, state: { value: 3 } });
      expect(set).toHaveBeenCalledWith('3');
    } finally {
      off();
    }
  });

  it("fails a step its control's owner ignores", async () => {
    const ignored = volume(true);
    try {
      expect(
        (await agentAct([{ label: 'Volume', action: 'set', args: [7] }])).results[0]
      ).toMatchObject({
        ok: false,
        error:
          '"set" left Volume as it was ({"value":3,"muted":false}): the app did not take the change.',
      });
    } finally {
      ignored.unregister();
    }
  });

  // Over JSON an agent can send anything: a string must not spread into characters, nor a
  // name every object inherits run as an action.
  it('refuses arguments that are not a list, and actions the control does not own', async () => {
    const control = volume();
    try {
      const spread = await agentAct([
        { label: 'Volume', action: 'set', args: '7' as unknown as unknown[] },
      ]);
      expect(spread.results[0]).toMatchObject({
        ok: false,
        error: '"args" is a list of arguments, such as [3].',
      });
      for (const action of ['constructor', 'toString', '__proto__']) {
        const inherited = await agentAct([{ label: 'Volume', action }]);
        expect(inherited.results[0]).toMatchObject({
          ok: false,
          error: expect.stringMatching(
            new RegExp(`^"${action}" is not an action of c\\d+\\. Allowed: set\\.$`)
          ),
        });
      }
    } finally {
      control.unregister();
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

  // The core runs where nothing draws, such as Bun, which has no frame clock; a step that
  // waited on one there would never settle.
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

  // The agent still gets an answer when the guard's own check fails.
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

  // A save's toast may be its only sign it worked, and can time out before a second snapshot.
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

  it("queries names and items' labels and ids, never the snapshot's keys", () => {
    const off = [
      registerAgentControl({
        kind: 'radio-group',
        label: 'Size',
        read: () => ({ value: 'm', items: [{ id: 'xl-38', label: 'Medium', selected: true }] }),
        actions: { select: () => {} },
      }),
    ];
    try {
      expect(agentQuery('medium').map(({ label }) => label)).toEqual(['Size']);
      expect(agentQuery('size').map(({ label }) => label)).toEqual(['Size']);
      // The id an agent passes to `select`, as an earlier result or error gave it.
      expect(agentQuery('xl-38').map(({ label }) => label)).toEqual(['Size']);
      for (const key of ['label', 'selected', 'id', 'items']) expect(agentQuery(key)).toEqual([]);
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
  // The registry reports a frame and a task after a change; waiting the same way, queued
  // after it, orders the two by the timer queue, which a fixed delay does not under load.
  const frame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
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

// Tabs whose panel mounts its fields some time after the tab opens, as a lazy screen does
// on a cold start. Closing a tab unmounts its fields.
function slowTabs(mountAfterMs: number) {
  let open = 'home';
  let unmount: (() => void) | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const show = (tab: string) => {
    open = tab;
    clearTimeout(timer);
    unmount?.();
    unmount = undefined;
    if (tab === 'billing') {
      timer = setTimeout(() => {
        let value = '';
        unmount = registerAgentControl({
          kind: 'text-field',
          label: 'Card name',
          read: () => ({ value }),
          actions: { set: (next) => (value = String(next)) },
        });
      }, mountAfterMs);
    }
  };
  const off = registerAgentControl({
    kind: 'tabs',
    label: 'Settings',
    read: () => ({ value: open }),
    actions: { select: (tab) => show(String(tab)) },
    places: {
      closed: () =>
        ['home', 'billing'].filter((tab) => tab !== open).map((id) => ({ id, label: id })),
      opening: (id) => ({ action: 'select', args: [id] }),
      putBack: (before) =>
        before.value === open ? undefined : { action: 'select', args: [before.value] },
    },
  });
  return () => {
    clearTimeout(timer);
    unmount?.();
    off();
  };
}

describe('looking behind closed places', () => {
  it('finds a control that mounts a few frames after its place opens', async () => {
    const off = slowTabs(40);
    try {
      const outcome = await agentAct([{ label: 'Card name', action: 'set', args: ['Ana'] }]);
      expect(outcome.results[0]).toMatchObject({ ok: true, opened: ['Settings > billing'] });
    } finally {
      off();
    }
  });
});

describe('registry stability regressions', () => {
  it('short-circuits idempotent checked/pressed/open setters without running the guard', async () => {
    const guard = jest.fn(() => true);
    const flip = jest.fn();
    setAgentGuard(guard);
    const offChecked = registerAgentControl({
      kind: 'checkbox',
      label: 'Terms',
      read: () => ({ checked: true }),
      actions: { set: flip },
    });
    const offPressed = registerAgentControl({
      kind: 'toggle',
      label: 'Bold',
      read: () => ({ pressed: false }),
      actions: { set: flip },
    });
    const offOpen = registerAgentControl({
      kind: 'disclosure',
      label: 'Details',
      read: () => ({ open: true }),
      actions: { set: flip },
    });
    try {
      const outcome = await agentAct([
        { label: 'Terms', action: 'set', args: [true] },
        { label: 'Bold', action: 'set', args: [false] },
        { label: 'Details', action: 'set', args: [true] },
      ]);
      expect(outcome.ok).toBe(true);
      expect(outcome.results).toMatchObject([
        { ok: true, unchanged: true },
        { ok: true, unchanged: true },
        { ok: true, unchanged: true },
      ]);
      expect(guard).not.toHaveBeenCalled();
      expect(flip).not.toHaveBeenCalled();
    } finally {
      setAgentGuard(undefined);
      offChecked();
      offPressed();
      offOpen();
    }
  });

  it('refuses when a control unmounts or is covered by an overlay while an async guard waits', async () => {
    const press = jest.fn();
    let resolveGuard!: (value: boolean) => void;
    let guardCalled!: () => void;
    let waitForGuard = new Promise<void>((resolve) => (guardCalled = resolve));
    setAgentGuard(
      () =>
        new Promise((resolve) => {
          resolveGuard = resolve;
          guardCalled();
        })
    );

    const offUnmount = registerAgentControl({
      kind: 'button',
      label: 'Vanishing',
      read: () => ({}),
      actions: { press },
    });
    const pendingUnmount = agentAct([{ label: 'Vanishing', action: 'press' }]);
    await waitForGuard;
    offUnmount();
    resolveGuard(true);
    const unmountResult = await pendingUnmount;
    expect(unmountResult.ok).toBe(false);
    expect(unmountResult.results[0]).toMatchObject({
      ok: false,
      error: 'Vanishing is no longer available.',
    });
    expect(press).not.toHaveBeenCalled();

    waitForGuard = new Promise<void>((resolve) => (guardCalled = resolve));
    const offCovered = registerAgentControl({
      kind: 'button',
      label: 'Behind',
      read: () => ({}),
      actions: { press },
    });
    const pendingCovered = agentAct([{ label: 'Behind', action: 'press' }]);
    await waitForGuard;
    const closeLayer = openAgentLayer('modal');
    resolveGuard(true);
    const coveredResult = await pendingCovered;
    closeLayer();
    offCovered();
    setAgentGuard(undefined);
    expect(coveredResult.ok).toBe(false);
    expect(coveredResult.results[0]).toMatchObject({
      ok: false,
      error: 'Behind is behind an open overlay.',
    });
    expect(press).not.toHaveBeenCalled();
  });

  it('cancels immediately on an already-aborted signal without waiting for queued work', async () => {
    let releaseFirst!: (value: boolean) => void;
    let guardCalled!: () => void;
    const waitForGuard = new Promise<void>((resolve) => (guardCalled = resolve));
    setAgentGuard(
      () =>
        new Promise((resolve) => {
          releaseFirst = resolve;
          guardCalled();
        })
    );
    const off = registerAgentControl({
      kind: 'button',
      label: 'Slow',
      read: () => ({}),
      actions: { press: jest.fn() },
    });
    const first = agentAct([{ label: 'Slow', action: 'press' }]);
    await waitForGuard;
    const aborted = new AbortController();
    aborted.abort();
    const second = await agentAct([{ label: 'Slow', action: 'press' }], {
      signal: aborted.signal,
    });
    expect(second.ok).toBe(false);
    expect(second.results[0]).toMatchObject({ ok: false, error: 'Cancelled before it ran.' });
    releaseFirst(true);
    await first;
    setAgentGuard(undefined);
    off();
  });

  it('returns ok: false instead of rejecting when control.read() throws', async () => {
    const off = registerAgentControl({
      kind: 'button',
      label: 'Broken',
      read: () => {
        throw new Error('read exploded');
      },
      actions: { press: jest.fn() },
    });
    try {
      const outcome = await agentAct([{ label: 'Broken', action: 'press' }]);
      expect(outcome.ok).toBe(false);
      expect(outcome.results[0]).toMatchObject({ ok: false, error: 'read exploded' });
    } finally {
      off();
    }
  });
});
