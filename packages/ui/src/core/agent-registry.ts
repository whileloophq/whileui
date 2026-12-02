// Experimental. Behaviors register what an agent may read and do; the bridge in
// `../agent.ts` serves it. Nothing here reaches the screen or the platform, so the same
// code answers on iOS, Android and the web.

/** One registered control as an agent sees it. */
export interface AgentControlSnapshot {
  /** Stable while the control stays mounted; pass it back to `act`. */
  ref: string;
  /** The behavior behind the control, such as `multi-selection`. */
  kind: string;
  /** The control's name, as a screen reader would announce it. */
  label?: string;
  /** The actions `act` accepts for this control. Anything else is refused. */
  actions: string[];
  /** The control's current state; its shape depends on `kind`. */
  state: Record<string, unknown>;
  /** What a person must approve before an agent acts on it, such as `Delete account`. */
  confirm?: string;
}

/**
 * One step of an `act` call. Name the control by `ref`, or by its `label` when an earlier
 * step mounts it: each step runs after the previous one has rendered.
 */
export interface AgentStep {
  ref?: string;
  /** The control's label, ignoring case. Refused when it names more than one control. */
  label?: string;
  action: string;
  args?: unknown[];
}

/** A status a step raised, such as a toast: what its snapshot shows, without a ref. */
export interface AgentStatus {
  kind: string;
  label?: string;
  state: Record<string, unknown>;
}

/**
 * `statuses` lists what the step raised while it ran, such as the toast a save shows, in
 * order; it is absent when the step raised nothing. A toast waiting for a closing form may
 * not be on screen yet: take its ref from a later snapshot to act on it.
 */
export type AgentStepResult =
  | {
      ref: string;
      action: string;
      ok: true;
      state: Record<string, unknown>;
      statuses?: AgentStatus[];
    }
  | {
      ref?: string;
      label?: string;
      action: string;
      ok: false;
      error: string;
      statuses?: AgentStatus[];
    };

export interface AgentActResult {
  /** True when every step ran. `act` stops at the first step that fails. */
  ok: boolean;
  results: AgentStepResult[];
}

/** What a behavior registers. */
export interface AgentControl {
  kind: string;
  /** Read at every snapshot, so it may be a getter. */
  label?: string;
  /** What a person must approve before any action runs. Read like `label`. */
  confirm?: string;
  read: () => Record<string, unknown>;
  /** Each action throws to refuse; its message goes back to the agent. */
  actions: Record<string, (...args: unknown[]) => void>;
  /** The overlay layer the control sits in; omitted for the screen itself. */
  layer?: string;
  /** Reachable on every layer, as an announcement is: a toast. */
  ambient?: boolean;
  /** Choosing the value already chosen is an action of its own; see `useSingleSelection`. */
  reselect?: boolean;
}

const controls = new Map<string, AgentControl>();
let nextRef = 1;

/** What a guard sees before a step runs. */
export interface AgentGuardRequest {
  ref: string;
  kind: string;
  label?: string;
  action: string;
  args: unknown[];
  state: Record<string, unknown>;
  /**
   * Set when the control needs a person's approval: what they are approving. A guard that
   * returns `true` without reading it approves for them.
   */
  confirm?: string;
}

/**
 * Decides whether a step may run: `true` lets it, `false` or a message refuses it, and a
 * promise can wait for a person to confirm. Without a guard, a step on a control with
 * `confirm` is refused and every other step runs.
 */
export type AgentGuard = (
  request: AgentGuardRequest
) => boolean | string | Promise<boolean | string>;

let guard: AgentGuard | undefined;

/** Sets the guard every step passes; `installAgentBridge` takes one. */
export function setAgentGuard(next: AgentGuard | undefined): void {
  guard = next;
}

let acting = false;

/**
 * True while an agent's step runs, so a handler can tell an agent's change from a
 * person's, to log it or offer an undo. Read it before the handler's first `await`.
 */
export function isAgentActing(): boolean {
  return acting;
}

let running = 0;
const runningListeners = new Set<() => void>();

function setRunning(change: 1 | -1): void {
  running += change;
  runningListeners.forEach((listener) => listener());
}

/**
 * True from the start of an `act` call to its answer, across every step and the waits
 * between them; a toast holds its timer meanwhile, so the agent can still read it.
 */
export function isAgentRunning(): boolean {
  return running > 0;
}

/** Calls `listener` when an `act` call starts or ends; returns the unsubscribe. */
export function subscribeAgentRunning(listener: () => void): () => void {
  runningListeners.add(listener);
  return () => {
    runningListeners.delete(listener);
  };
}

// What the step running now has raised; undefined between steps.
let raised: AgentStatus[] | undefined;

/** Adds a status, such as a toast, to the result of the step running now, if one is. */
export function reportAgentStatus(status: AgentStatus): void {
  raised?.push(status);
}

// Open modal overlays, oldest first. A person can only reach the newest one, or the
// screen when none is open, so that is all an agent sees.
const layers: string[] = [];

/** Marks an overlay layer open until the returned function runs. */
export function openAgentLayer(layer: string): () => void {
  layers.push(layer);
  return () => {
    const index = layers.lastIndexOf(layer);
    if (index >= 0) layers.splice(index, 1);
  };
}

function reachable(control: AgentControl): boolean {
  return control.ambient === true || control.layer === layers[layers.length - 1];
}

let enabled = false;

/**
 * Lets controls register with agents from now on. `installAgentBridge` calls it; an app whose
 * own assistant drives its screens calls it once, before the first render, since a control
 * mounted earlier is not registered. Until then no control registers, so an app that never
 * uses agents keeps no registry of its screens.
 */
export function enableAgentControls(): void {
  enabled = true;
}

/** Registers a control and returns the function that removes it; nothing until enabled. */
export function registerAgentControl(control: AgentControl): () => void {
  if (!enabled) return () => {};
  const ref = `c${nextRef++}`;
  controls.set(ref, control);
  return () => {
    controls.delete(ref);
  };
}

function describe(ref: string, control: AgentControl): AgentControlSnapshot {
  const confirm = control.confirm;
  return {
    ref,
    kind: control.kind,
    label: control.label,
    actions: Object.keys(control.actions),
    state: control.read(),
    ...(confirm ? { confirm } : null),
  };
}

/** Every mounted control, in the order they registered. */
export function agentSnapshot(): AgentControlSnapshot[] {
  return [...controls]
    .filter(([, control]) => reachable(control))
    .map(([ref, control]) => describe(ref, control));
}

/**
 * The controls whose label, or any of whose items' labels, contains `text`, ignoring
 * case. Cheaper for an agent than a full snapshot on a busy screen.
 */
export function agentQuery(text: string): AgentControlSnapshot[] {
  const needle = text.toLowerCase();
  return agentSnapshot().filter((control) =>
    JSON.stringify([control.label, control.state.items]).toLowerCase().includes(needle)
  );
}

function find(
  step: AgentStep
): { ref: string; control: AgentControl } | { error: string; missing?: boolean } {
  const covered = (name: string) =>
    `${name} is behind an open overlay; act on the overlay or close it first.`;
  if (step.ref !== undefined) {
    const control = controls.get(step.ref);
    if (!control) return { error: `No control "${step.ref}" is mounted.`, missing: true };
    // A control in a closing overlay is on no open layer: it is about to unmount.
    if (control.layer !== undefined && !layers.includes(control.layer)) {
      return { error: `No control "${step.ref}" is mounted.`, missing: true };
    }
    return reachable(control) ? { ref: step.ref, control } : { error: covered(step.ref) };
  }
  if (step.label === undefined) return { error: 'A step names a control by ref or by label.' };
  const wanted = step.label.toLowerCase();
  const named = [...controls].filter(([, control]) => control.label?.toLowerCase() === wanted);
  const reached = named.filter(([, control]) => reachable(control));
  // One control can register twice, as a disclosure whose trigger is a Button does: the
  // one that takes the action is the one meant.
  const acting = reached.filter(([, control]) => step.action in control.actions);
  const matches = acting.length === 1 ? acting : reached;
  if (matches.length === 1) return { ref: matches[0][0], control: matches[0][1] };
  if (matches.length === 0) {
    const behind = named.some(
      ([, control]) => control.layer === undefined || layers.includes(control.layer)
    );
    // Covered, not missing: it is there, so waiting for it to mount would not help.
    if (behind) return { error: covered(`"${step.label}"`) };
    return { error: `No control is labelled "${step.label}".`, missing: true };
  }
  const refs = matches.map(([ref]) => ref).join(', ');
  return { error: `"${step.label}" names ${matches.length} controls (${refs}); use a ref.` };
}

/** How long a step waits for its control to mount, as a slow screen may take that long. */
const MOUNT_TIMEOUT_MS = 1500;

/**
 * Finds the step's control, waiting for it to mount: the previous step may have opened a
 * screen or a sheet that React has not finished rendering.
 */
async function findMounted(step: AgentStep): Promise<ReturnType<typeof find>> {
  const deadline = Date.now() + MOUNT_TIMEOUT_MS;
  let found = find(step);
  while ('error' in found && found.missing && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 50));
    found = find(step);
  }
  return found;
}

/**
 * Actions that set a control's own state. One that leaves the state as it was did nothing
 * a person would see, so the step fails rather than report success.
 */
const SETTERS = new Set(['set', 'select', 'toggle', 'move', 'go']);

/** Whether `actual` holds every value in `expected`; objects match on the keys given. */
function holds(actual: unknown, expected: unknown): boolean {
  if (Array.isArray(expected)) {
    return (
      Array.isArray(actual) &&
      actual.length === expected.length &&
      expected.every((item, index) => holds(actual[index], item))
    );
  }
  if (expected !== null && typeof expected === 'object') {
    if (actual === null || typeof actual !== 'object') return false;
    const record = actual as Record<string, unknown>;
    return Object.entries(expected).every(([key, value]) => holds(record[key], value));
  }
  return Object.is(actual, expected);
}

/** Checks `ready` until it is true or the mount timeout passes, letting React render between. */
async function within(ready: () => boolean): Promise<boolean> {
  const deadline = Date.now() + MOUNT_TIMEOUT_MS;
  while (!ready()) {
    if (Date.now() >= deadline) return false;
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  return true;
}

/**
 * Waits until React has rendered what the last action changed, so the next step and the
 * state `act` reports see the screen as the user would. Where nothing draws, as under Bun,
 * there is no frame clock and nothing to wait for but the next turn. Read through
 * `globalThis` at each call: a test's fake timers arrive after this module loads, and a
 * browser refuses the function called detached from its window.
 */
function settle(): Promise<void> {
  return new Promise((resolve) => {
    const next = () => setTimeout(resolve, 0);
    if (typeof globalThis.requestAnimationFrame === 'function') {
      globalThis.requestAnimationFrame(next);
    } else {
      next();
    }
  });
}

/** Runs the steps in order, each after the previous one has rendered, and stops at the
 * first one that fails. */
export async function agentAct(steps: readonly AgentStep[]): Promise<AgentActResult> {
  setRunning(1);
  try {
    return await runSteps(steps);
  } finally {
    raised = undefined;
    setRunning(-1);
  }
}

async function runSteps(steps: readonly AgentStep[]): Promise<AgentActResult> {
  const results: AgentStepResult[] = [];
  // Each result takes the statuses raised since its step began.
  const record = (result: AgentStepResult) => {
    const statuses = raised;
    raised = undefined;
    results.push(statuses?.length ? { ...result, statuses } : result);
  };
  for (const step of steps) {
    raised = [];
    const { action, args = [] } = step;
    const failed = (error: string): AgentActResult => {
      record({ ref: step.ref, label: step.label, action, ok: false, error });
      return { ok: false, results };
    };
    const found = await findMounted(step);
    if ('error' in found) return failed(found.error);
    const { ref, control } = found;
    const name = control.label ?? ref;
    if (action === 'expect') {
      // Read-only, so no guard: it checks what a person would see, waiting a moment for a
      // save or an animation to land.
      const [wanted] = args;
      if (wanted === null || typeof wanted !== 'object') {
        return failed('"expect" takes the state to check, such as { "value": 3 }.');
      }
      const live = () => controls.get(ref)?.read();
      if (!(await within(() => holds(live(), wanted)))) {
        const now = live();
        return failed(
          now
            ? `Expected ${name} to hold ${JSON.stringify(wanted)}; it holds ${JSON.stringify(now)}.`
            : `${name} unmounted before it held ${JSON.stringify(wanted)}.`
        );
      }
      record({ ref, action, ok: true, state: live() ?? {} });
      continue;
    }
    const run = control.actions[action];
    if (!run) {
      const allowed = Object.keys(control.actions).join(', ');
      return failed(`"${action}" is not an action of ${ref}. Allowed: ${allowed}.`);
    }
    const confirm = control.confirm;
    if (confirm && !guard) {
      return failed(`Waits for a person to approve "${confirm}", and no guard can ask them.`);
    }
    if (guard) {
      // A guard that fails has approved nothing: the step fails with its reason, and the
      // agent still gets an answer.
      let verdict: Awaited<ReturnType<AgentGuard>>;
      try {
        verdict = await guard({
          ref,
          kind: control.kind,
          label: control.label,
          action,
          args,
          state: control.read(),
          ...(confirm ? { confirm } : null),
        });
      } catch (error) {
        return failed(error instanceof Error ? error.message : String(error));
      }
      if (verdict !== true) {
        return failed(
          typeof verdict === 'string' ? verdict : `"${action}" on ${name} is not allowed.`
        );
      }
    }
    const state = control.read();
    // A secret reads the same before and after, so its state cannot show a change; nor
    // does a second press on the tab showing, which acts on the screen and not the bar.
    const reselected = control.reselect === true && args[0] === state.value;
    const before =
      SETTERS.has(action) && !state.secret && !reselected ? JSON.stringify(state) : undefined;
    try {
      acting = true;
      run(...args);
    } catch (error) {
      return failed(error instanceof Error ? error.message : String(error));
    } finally {
      acting = false;
    }
    await settle();
    if (before !== undefined) {
      // A controlled component whose owner ignores the change looks exactly like this.
      const unchanged = () => {
        const current = controls.get(ref);
        return current !== undefined && JSON.stringify(current.read()) === before;
      };
      if (unchanged() && !(await within(() => !unchanged()))) {
        return failed(
          `"${action}" left ${name} as it was (${before}): it was already so, or the app did not take the change.`
        );
      }
    }
    // The action may have unmounted its own control, for example by navigating away.
    const after = controls.get(ref);
    record({ ref, action, ok: true, state: after ? after.read() : {} });
  }
  return { ok: true, results };
}
