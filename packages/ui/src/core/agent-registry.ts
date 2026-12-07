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
  /**
   * The named parts of the screen the control sits in, outermost first, joined by ` > `:
   * `Sign in` or `Settings > Email`. A step names a control that shares its label with
   * another as `Sign in > Email`.
   */
  section?: string;
  /** The actions `act` accepts for this control. Anything else is refused. */
  actions: string[];
  /** The control's current state; its shape depends on `kind`. */
  state: Record<string, unknown>;
  /** What a person must approve before an agent acts on it, such as `Delete account`. */
  confirm?: string;
  /** Set when its state moves on its own, as a playhead's does; see `AgentControl.live`. */
  live?: true;
}

/**
 * One step of an `act` call. Name the control by `ref`, or by its `label` when an earlier
 * step mounts it: each step runs after the previous one has rendered.
 */
export interface AgentStep {
  ref?: string;
  /**
   * The control's label, ignoring case, with its section in front when the label alone
   * names more than one control: `Sign in > Email`. The sections given must come in order
   * but may leave parts out: `Settings > Card name` names `Settings > Billing > Card name`.
   */
  label?: string;
  action: string;
  args?: unknown[];
}

/** A part of the screen a control opens in place, such as a tab's panel. */
export interface AgentPlace {
  id: string;
  label?: string;
}

/** An action and its arguments, as a step names them. */
export interface AgentMove {
  action: string;
  args: unknown[];
}

/**
 * The parts of the screen a control opens in place: tab panels, accordion sections, a
 * collapsible's content. A step whose label names nothing on screen looks behind them, as
 * find in page does, and opens the one place that holds its control.
 */
export interface AgentPlaces {
  /** The parts closed now that a person could open: none that are disabled. */
  closed: () => AgentPlace[];
  /** The move that opens one. The guard is asked about it as about any step. */
  opening: (id: string) => AgentMove;
  /** The next move back towards `before`, a state `read` returned; undefined once there. */
  putBack: (before: Record<string, unknown>) => AgentMove | undefined;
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
      /**
       * The closed places the step opened to reach its control, outermost first, as
       * `Settings > Billing`. Absent when its control was on screen.
       */
      opened?: string[];
      /** The control already held what the step asked for, so nothing ran. */
      unchanged?: true;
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

/**
 * An action of a control. It returns `'unchanged'` when the control already holds what was
 * asked, as a slider asked for a value that rounds to where its thumb is: the step then
 * succeeds and changes nothing. Anything else it returns is ignored.
 */
export type AgentAction = (...args: unknown[]) => unknown;

/** What a behavior registers. */
export interface AgentControl {
  kind: string;
  /** Read at every snapshot, so it may be a getter. */
  label?: string;
  /** See `AgentControlSnapshot.section`. */
  section?: string;
  /** What a person must approve before any action runs. Read like `label`. */
  confirm?: string;
  read: () => Record<string, unknown>;
  /**
   * Each action throws to refuse; its message goes back to the agent. One that finds the
   * control already as asked returns `'unchanged'`.
   */
  actions: Record<string, AgentAction>;
  /** The overlay layer the control sits in; omitted for the screen itself. */
  layer?: string;
  /** Reachable on every layer, as an announcement is: a toast. */
  ambient?: boolean;
  /** Choosing the value already chosen is an action of its own; see `useSingleSelection`. */
  reselect?: boolean;
  /** The parts of the screen it opens in place; see `AgentPlaces`. */
  places?: AgentPlaces;
  /**
   * Its state moves on its own, many times a second, as a playhead or a timer does.
   * Subscribers hear of its changes at most twice a second, not every frame.
   */
  live?: boolean;
}

const controls = new Map<string, AgentControl>();
// When a control last mounted or unmounted, or a layer opened or shut: a screen still
// changing may yet mount the control a step names.
let changedAt = 0;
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
  /**
   * Set when the bridge opens a closed place only to look for a step's control, and puts
   * it back if the control is not there. A guard that asks a person may let these through:
   * the place that holds the control is opened again, to stay, without `look`.
   */
  look?: true;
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
  changedAt = Date.now();
  noteAgentChange();
  return () => {
    const index = layers.lastIndexOf(layer);
    if (index >= 0) layers.splice(index, 1);
    changedAt = Date.now();
    noteAgentChange();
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

/** Whether controls and text register now; see `enableAgentControls`. */
export function agentControlsEnabled(): boolean {
  return enabled;
}

/** A run of text a person can see, as `agentRead` returns it. */
export interface AgentTextLine {
  text: string;
  /** Set on a heading. */
  heading?: true;
}

/** The lines of one named part of the screen; `section` is absent outside any. */
export interface AgentTextSection {
  section?: string;
  lines: AgentTextLine[];
}

export interface AgentReadOptions {
  /** Only the text in this section, named as a step names one: `Billing` or `Settings > Billing`. */
  section?: string;
}

export interface AgentReadResult {
  /** In screen order: each section where its first text sits, each line where it sits. */
  sections: AgentTextSection[];
  /** How many lines were left out to keep the answer short; read one section to see them. */
  more?: number;
}

/** What a text registers: its words, read when an agent asks, and its place in the order. */
export interface AgentTextSource {
  text: () => string | undefined;
  /** From `nextAgentTextOrder`, taken at first render: earlier on screen is lower. */
  order: number;
  layer?: string;
  section?: string;
  heading?: boolean;
}

const texts = new Map<number, AgentTextSource>();
let nextText = 1;
let nextOrder = 1;
/** About a thousand words: what a screen says, without crowding out the agent's work. */
const MAX_READ_CHARS = 4000;

/**
 * A text's place in reading order. Take it once, at first render: React renders a parent
 * before its children and a sibling before the next, as the screen reads, while effects
 * run children first. A text that leaves and comes back, as a screen does on refocus,
 * keeps its place.
 */
export function nextAgentTextOrder(): number {
  return nextOrder++;
}

/** Registers a text and returns the function that removes it; nothing until enabled. */
export function registerAgentText(text: AgentTextSource): () => void {
  if (!enabled) return () => {};
  const id = nextText++;
  texts.set(id, text);
  return () => {
    texts.delete(id);
  };
}

/**
 * The text a person can see now, grouped by section, headings marked: the newest open
 * overlay's, or the screen's when none is open. A long screen stops where it reaches the
 * limit, with `more` counting what is left; read one section to see the rest. A single
 * text longer than the limit is shortened, never dropped.
 */
export function agentRead({ section }: AgentReadOptions = {}): AgentReadResult {
  const wanted = section?.toLowerCase().split(IN_SECTION);
  const top = layers[layers.length - 1];
  const shown = [...texts.values()]
    .filter((entry) => entry.layer === top && (!wanted || inSection(entry.section, wanted)))
    .sort((one, other) => one.order - other.order)
    .map((entry) => ({ entry, text: entry.text()?.replace(/\s+/g, ' ').trim() ?? '' }))
    .filter(({ text }) => text.length > 0);
  // Each section sits where its first line does.
  const bySection = new Map<string | undefined, typeof shown>();
  for (const line of shown) {
    bySection.set(line.entry.section, [...(bySection.get(line.entry.section) ?? []), line]);
  }
  const sections: AgentTextSection[] = [];
  let size = 0;
  let total = 0;
  let kept = 0;
  for (const [name, lines] of bySection) {
    total += lines.length;
    if (size >= MAX_READ_CHARS) continue;
    const part: AgentTextSection = { ...(name ? { section: name } : null), lines: [] };
    for (const { entry, text } of lines) {
      if (size >= MAX_READ_CHARS) break;
      const room = MAX_READ_CHARS - size;
      // The first line of an answer always comes back, shortened if it must be.
      if (text.length > room && kept > 0) {
        size = MAX_READ_CHARS;
        break;
      }
      const fitted = text.length > room ? `${text.slice(0, room - 1)}…` : text;
      size += fitted.length;
      kept += 1;
      part.lines.push({ text: fitted, ...(entry.heading ? { heading: true as const } : null) });
    }
    if (part.lines.length > 0) sections.push(part);
  }
  return total > kept ? { sections, more: total - kept } : { sections };
}

/** Whether `path` holds the parts `wanted` names, one after another. */
function inSection(path: string | undefined, wanted: readonly string[]): boolean {
  const parts = path?.toLowerCase().split(IN_SECTION) ?? [];
  for (let start = 0; start + wanted.length <= parts.length; start += 1) {
    if (wanted.every((part, at) => parts[start + at] === part)) return true;
  }
  return false;
}

/** Registers a control and returns the function that removes it; nothing until enabled. */
export function registerAgentControl(control: AgentControl): () => void {
  if (!enabled) return () => {};
  const ref = `c${nextRef++}`;
  controls.set(ref, control);
  changedAt = Date.now();
  noteAgentChange();
  return () => {
    controls.delete(ref);
    changedAt = Date.now();
    noteAgentChange();
  };
}

function describe(ref: string, control: AgentControl): AgentControlSnapshot {
  const { confirm, section } = control;
  return {
    ref,
    kind: control.kind,
    label: control.label,
    ...(section ? { section } : null),
    actions: Object.keys(control.actions),
    state: control.read(),
    ...(confirm ? { confirm } : null),
    ...(control.live ? { live: true as const } : null),
  };
}

/**
 * Every control a person can reach, in the order they registered. When the screen has
 * closed places a step can open, a last entry of kind `closed` names them in `state.places`,
 * as a step names what is inside: `Settings > Billing` holds `Settings > Billing > Card name`.
 */
export function agentSnapshot(): AgentControlSnapshot[] {
  const reached = [...controls].filter(([, control]) => reachable(control));
  const listed = reached.map(([ref, control]) => describe(ref, control));
  const places = reached.flatMap(([, control]) =>
    control.places && !control.confirm
      ? control.places.closed().map((place) => placeName(control, place))
      : []
  );
  if (places.length === 0) return listed;
  return [
    ...listed,
    { ref: 'closed', kind: 'closed', label: 'Closed places', actions: [], state: { places } },
  ];
}

/**
 * The controls whose label, section, or one of whose items' labels or ids contains `text`,
 * ignoring case, then the `closed` entry with the closed places whose names contain it.
 * Cheaper for an agent than a full snapshot on a busy screen.
 */
export function agentQuery(text: string): AgentControlSnapshot[] {
  const needle = text.toLowerCase();
  return agentSnapshot().flatMap((control) => {
    if (control.kind === 'closed') {
      const places = (control.state.places as string[]).filter((place) =>
        place.toLowerCase().includes(needle)
      );
      return places.length > 0 ? [{ ...control, state: { places } }] : [];
    }
    const items = Array.isArray(control.state.items) ? control.state.items : [];
    const names = [
      control.section,
      control.label,
      ...items.flatMap((item) => [
        (item as { label?: unknown }).label,
        (item as { id?: unknown }).id,
      ]),
    ];
    const said = names.some(
      (name) => typeof name === 'string' && name.toLowerCase().includes(needle)
    );
    return said ? [control] : [];
  });
}

/** What changed in the snapshot since the last report: controls by ref. */
export interface AgentChange {
  /** Controls that came within reach: mounted, or uncovered as an overlay closed. */
  added: AgentControlSnapshot[];
  /** Controls whose label, state or actions changed. */
  changed: AgentControlSnapshot[];
  /** Refs that left the snapshot: unmounted, hidden, or covered by an overlay. */
  removed: string[];
}

const watchers = new Set<(change: AgentChange) => void>();
let reported = new Map<string, string>();
let pending = false;
/** The least time between two reports of one live control's changes. */
const LIVE_MS = 500;
// When each live control's change was last reported, and the report waiting for the next.
const liveReportedAt = new Map<string, number>();
let liveDue: ReturnType<typeof setTimeout> | undefined;
// True while a step looks behind closed places: what opens and shuts again is no change a
// subscriber should hear of. A report due meanwhile waits for the look to end.
let looking = false;
let missed = false;

function current(): Map<string, AgentControlSnapshot> {
  return new Map(agentSnapshot().map((control) => [control.ref, control]));
}

function report(): void {
  pending = false;
  if (watchers.size === 0) return;
  if (looking) {
    missed = true;
    return;
  }
  const now = current();
  const at = Date.now();
  const change: AgentChange = { added: [], changed: [], removed: [] };
  const next = new Map<string, string>();
  let wait = Infinity;
  for (const [ref, control] of now) {
    const seen = JSON.stringify(control);
    const before = reported.get(ref);
    // A live control changing again too soon keeps its last report; a later one sends it.
    const early = control.live ? (liveReportedAt.get(ref) ?? 0) + LIVE_MS - at : 0;
    if (before !== undefined && before !== seen && early > 0) {
      next.set(ref, before);
      wait = Math.min(wait, early);
      continue;
    }
    next.set(ref, seen);
    if (before === seen) continue;
    if (control.live) liveReportedAt.set(ref, at);
    if (before === undefined) change.added.push(control);
    else change.changed.push(control);
  }
  for (const ref of reported.keys()) {
    if (now.has(ref)) continue;
    change.removed.push(ref);
    liveReportedAt.delete(ref);
  }
  reported = next;
  if (wait < Infinity && liveDue === undefined) {
    liveDue = setTimeout(() => {
      liveDue = undefined;
      noteAgentChange();
    }, wait);
  }
  if (change.added.length || change.changed.length || change.removed.length) {
    watchers.forEach((watcher) => watcher(change));
  }
}

/**
 * Marks the snapshot as possibly changed: a control rendered, mounted or unmounted, or a
 * layer opened or shut. The check runs once after the frame, and only while something
 * subscribes, so an app no one watches pays nothing.
 */
export function noteAgentChange(): void {
  if (watchers.size === 0 || pending) return;
  pending = true;
  void settle().then(report);
}

/**
 * Calls `listener` with what changed in the snapshot after each frame that changed it,
 * until the returned function runs. A control changing while out of reach is not
 * reported; coming within reach or leaving it is.
 */
export function agentSubscribe(listener: (change: AgentChange) => void): () => void {
  if (watchers.size === 0) {
    reported = new Map([...current()].map(([ref, control]) => [ref, JSON.stringify(control)]));
    liveReportedAt.clear();
  }
  watchers.add(listener);
  return () => {
    watchers.delete(listener);
  };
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
  const named = byName(step.label);
  const reached = named.filter(([, control]) => reachable(control));
  // One control can register twice, as a disclosure whose trigger is a Button does: the
  // one that takes the action is the one meant.
  const acting = reached.filter(([, control]) => actionOf(control, step.action) !== undefined);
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
  const names = matches.map(([ref, control]) => `"${qualified(control)}" (${ref})`);
  const distinct = new Set(matches.map(([, control]) => qualified(control).toLowerCase()));
  const hint =
    distinct.size === matches.length ? 'Name one as written here, or use its ref.' : 'Use a ref.';
  return {
    error: `"${step.label}" names ${matches.length} controls: ${names.join(', ')}. ${hint}`,
  };
}

const IN_SECTION = ' > ';

/** A control's label with its section in front, as a step can name it. */
function qualified(control: AgentControl): string {
  const label = control.label ?? '';
  return control.section ? `${control.section}${IN_SECTION}${label}` : label;
}

/**
 * A closed place's name: its owner's, then its own, as `Settings > Billing`. The controls
 * inside carry it as their section once it opens.
 */
function placeName(owner: AgentControl, place: AgentPlace): string {
  return [qualified(owner), place.label].filter(Boolean).join(IN_SECTION) || place.id;
}

/**
 * Up to five controls on screen whose names share a word with `label`, so a step that
 * names nothing comes back with what it may have meant rather than a second call.
 */
function nearby(label: string): string[] {
  const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u);
  const wanted = new Set(words(label).filter((word) => word.length > 2));
  if (wanted.size === 0) return [];
  return [...controls]
    .filter(([, control]) => control.label && reachable(control))
    .map(([, control]) => qualified(control))
    .filter((name) => words(name).some((word) => wanted.has(word)))
    .slice(0, 5);
}

/**
 * The controls a step's label names: by the label alone, or, when none has it, by
 * `Section > Label`, where the sections given appear in the control's own, in order.
 */
function byName(label: string): [string, AgentControl][] {
  const wanted = label.toLowerCase();
  const all = [...controls];
  const exact = all.filter(([, control]) => control.label?.toLowerCase() === wanted);
  if (exact.length > 0 || !wanted.includes(IN_SECTION)) return exact;
  const parts = wanted.split(IN_SECTION);
  const name = parts.pop();
  return all.filter(([, control]) => {
    if (control.label?.toLowerCase() !== name) return false;
    const path = control.section?.toLowerCase().split(IN_SECTION) ?? [];
    let at = 0;
    for (const part of path) if (part === parts[at]) at += 1;
    return at === parts.length;
  });
}

/** How long a step waits for its control to mount, as a slow screen may take that long. */
const MOUNT_TIMEOUT_MS = 1500;
/** How long the screen must stay still before a step looks behind its closed places. */
const QUIET_MS = 200;
/** The most closed places one step opens to look, as find in page stops somewhere. */
const MAX_LOOKS = 24;
/** How long one step spends looking, however many of `MAX_LOOKS` are left. */
const LOOK_BUDGET_MS = 3000;
/** How deep a step looks: a section inside a tab, and no further. */
const MAX_DEPTH = 2;
/** How long an opened place may take to mount anything, as a lazy screen on a cold start may. */
const PLACE_MOUNT_MS = 300;

type Found = { ref: string; control: AgentControl; opened?: string[] };
type NotFound = { error: string; missing?: boolean };

/**
 * Finds the step's control, waiting for it to mount: the previous step may have opened a
 * screen or a sheet that React has not finished rendering. Once the screen has stayed still
 * a moment, a step named by label looks behind the screen's closed places too, unless it
 * is an `expect`, which only reads.
 */
async function findMounted(
  step: AgentStep,
  signal: AbortSignal | undefined
): Promise<Found | NotFound> {
  let deadline = Date.now() + MOUNT_TIMEOUT_MS;
  let found: Found | NotFound = find(step);
  let looked: number | undefined;
  let opened: string[] | undefined;
  const label = step.action === 'expect' ? undefined : step.label;
  while ('error' in found && found.missing && Date.now() < deadline && !signal?.aborted) {
    if (looked === undefined && label !== undefined && Date.now() - changedAt >= QUIET_MS) {
      const outcome = await lookBehind(label, signal);
      if ('error' in outcome) return outcome;
      looked = outcome.looked;
      if (outcome.opened) {
        opened = outcome.opened;
        // The place is open again, and what it holds gets the whole wait to mount: the
        // look may have spent the first.
        deadline = Date.now() + MOUNT_TIMEOUT_MS;
      }
      found = find(step);
      continue;
    }
    await new Promise((resolve) => setTimeout(resolve, 50));
    found = find(step);
  }
  if (!('error' in found) && opened) return { ...found, opened };
  if ('error' in found && found.missing && step.label !== undefined) {
    const places = looked ? ` Looked behind ${looked} closed place${looked === 1 ? '' : 's'}.` : '';
    const near = nearby(step.label);
    const hint =
      near.length > 0 ? ` On screen: ${near.map((name) => `"${name}"`).join(', ')}.` : '';
    return { ...found, error: `${found.error}${places}${hint}` };
  }
  return found;
}

/** Runs a move as a step would, while `isAgentActing` says so. A refused one is skipped. */
function perform(control: AgentControl, move: AgentMove): boolean {
  const run = actionOf(control, move.action);
  if (!run) return false;
  acting = true;
  try {
    run(...move.args);
    return true;
  } catch {
    return false;
  } finally {
    acting = false;
  }
}

/** One closed place a step opened, and how to find its control again once it remounts. */
interface Look {
  ref: string;
  kind: string;
  owner: string;
  id: string;
  name: string;
}

/**
 * Looks for a control named `label` behind the screen's closed places, opening each in
 * turn and putting it back, as find in page does. When exactly one place holds it, that
 * place is opened again and stays open. Each opening is a move the guard decides on, as
 * any step is; a place it refuses, a disabled one, or one whose control waits for a person
 * to approve it, stays closed.
 *
 * A label with sections in front looks first only in the places those sections name, and
 * in the rest only when none holds it: opening another tab unmounts the open one, and with
 * it what an earlier step typed into a field there that keeps its own state.
 */
async function lookBehind(
  label: string,
  signal: AbortSignal | undefined
): Promise<{ looked: number; opened?: string[] } | NotFound> {
  const hits: Look[][] = [];
  let looked = 0;
  // Set when a place the look opened changed under it: a person moved it, and stays put.
  let moved = false;
  const until = Date.now() + LOOK_BUDGET_MS;
  const here = () => byName(label).some(([, control]) => reachable(control));
  const sections = new Set(label.toLowerCase().split(IN_SECTION).slice(0, -1));
  const named = (place: string) =>
    place
      .toLowerCase()
      .split(IN_SECTION)
      .some((part) => sections.has(part));

  async function search(
    path: Look[],
    seen: ReadonlySet<string>,
    only?: (place: string) => boolean
  ): Promise<void> {
    const owners = [...controls].filter(
      ([ref, control]) => control.places && reachable(control) && !seen.has(ref)
    );
    const within = new Set([...seen, ...owners.map(([ref]) => ref)]);
    for (const [ref, owner] of owners) {
      for (const place of owner.places?.closed() ?? []) {
        if (moved || looked >= MAX_LOOKS || Date.now() >= until || signal?.aborted) return;
        const control = controls.get(ref);
        if (!control?.places || control.confirm) break;
        if (only && !only(placeName(control, place))) continue;
        const move = control.places.opening(place.id);
        if (!(await allowed(ref, control, move, signal, true))) continue;
        const before = control.read();
        const openedAt = Date.now();
        if (!perform(control, move)) continue;
        looked += 1;
        await placeMounted(here, openedAt, until);
        const now = () => JSON.stringify(controls.get(ref)?.read());
        const open = () =>
          !controls
            .get(ref)
            ?.places?.closed()
            .some((each) => each.id === place.id);
        if (!open()) {
          // Closed again with the state the look found: the control refused to open it.
          if (now() === JSON.stringify(before)) continue;
          moved = true;
          return;
        }
        const left = now();
        const look: Look = {
          ref,
          kind: control.kind,
          owner: qualified(control),
          id: place.id,
          name: placeName(control, place),
        };
        if (here()) hits.push([...path, look]);
        else if (path.length + 1 < MAX_DEPTH) await search([...path, look], within, only);
        // Putting it back would undo what the person chose.
        if (moved || !open() || now() !== left) {
          moved = true;
          return;
        }
        await putBack(ref, before);
      }
    }
  }

  looking = true;
  try {
    if (sections.size > 0) await search([], new Set(), named);
    if (hits.length === 0) await search([], new Set());
  } finally {
    looking = false;
    if (missed) {
      missed = false;
      noteAgentChange();
    }
  }
  if (signal?.aborted) return { error: CANCELLED };
  if (moved) {
    return {
      error: `Stopped looking for "${label}": the screen changed while the step looked behind its closed places. Read it again.`,
    };
  }
  if (hits.length > 1) {
    // The innermost place's name holds the outer ones: `Settings > Billing > Billing help > Invoices`.
    const places = hits.map((path) => `"${path[path.length - 1]!.name}"`);
    return {
      error: `"${label}" is behind ${hits.length} closed places: ${places.join(', ')}. Open one first.`,
    };
  }
  const [path] = hits;
  if (!path) return { looked };
  // Open the place again, the way it was found; a section inside a tab remounted with it.
  // This opening stays, so the guard decides on it as on any step.
  for (let index = 0; index < path.length; index++) {
    const look = path[index]!;
    const control = locate(look);
    if (!control?.places) return { looked };
    const move = control.places.opening(look.id);
    const ref = refOf(control);
    if (!ref || !(await allowed(ref, control, move, signal, false))) {
      if (signal?.aborted) return { error: CANCELLED };
      return { error: `"${label}" is behind "${look.name}", which the guard kept closed.` };
    }
    const openedAt = Date.now();
    perform(control, move);
    const next = path[index + 1];
    if (next) {
      await placeMounted(() => locate(next) !== undefined, openedAt, until);
    } else {
      await placeMounted(here, openedAt, until);
    }
  }
  return { looked, opened: path.map((look) => look.name) };
}

/**
 * Waits for a place just opened to mount what it holds: until the control is there, two
 * frames after the place's controls stop mounting, or `PLACE_MOUNT_MS` for a place that
 * mounts nothing. A tab's panel can mount a few frames late, so one frame is too few.
 */
async function placeMounted(here: () => boolean, openedAt: number, until: number) {
  const stop = Math.min(until, openedAt + PLACE_MOUNT_MS);
  let seen = changedAt;
  let still = 0;
  await settle();
  while (!here() && Date.now() < stop) {
    if (changedAt !== seen) {
      seen = changedAt;
      still = 0;
    } else if (changedAt >= openedAt && ++still >= 2) {
      return;
    }
    await settle();
  }
}

/** A place's owner again: the same one, or the one that remounted when its outer place opened. */
function locate(look: Look): AgentControl | undefined {
  const same = controls.get(look.ref);
  if (same) return same;
  return [...controls].find(
    ([, control]) =>
      control.kind === look.kind &&
      reachable(control) &&
      qualified(control) === look.owner &&
      control.places?.closed().some((place) => place.id === look.id)
  )?.[1];
}

/**
 * Moves the control back to `before`, one move a frame, as a person would. A move that
 * changes nothing ends it: a section that cannot close, in an accordion that keeps one
 * open, stays open.
 */
async function putBack(ref: string, before: Record<string, unknown>): Promise<void> {
  for (let move = 0; move < 4; move += 1) {
    const control = controls.get(ref);
    const next = control?.places?.putBack(before);
    if (!control || !next) return;
    const was = JSON.stringify(control.read());
    if (!perform(control, next)) return;
    await settle();
    if (JSON.stringify(controls.get(ref)?.read()) === was) return;
  }
}

function refOf(control: AgentControl): string | undefined {
  return [...controls].find(([, each]) => each === control)?.[0];
}

/** Whether the guard lets a step open a place; without a guard, it may. */
async function allowed(
  ref: string,
  control: AgentControl,
  move: AgentMove,
  signal: AbortSignal | undefined,
  look: boolean
): Promise<boolean> {
  if (!guard) return true;
  try {
    const verdict = await unlessAborted(
      Promise.resolve(
        guard({
          ref,
          kind: control.kind,
          label: control.label,
          action: move.action,
          args: move.args,
          state: control.read(),
          ...(look ? { look: true as const } : {}),
        })
      ),
      signal,
      false
    );
    return verdict === true;
  } catch {
    return false;
  }
}

/**
 * Actions that set a control's own state. Asked for the state the control holds, one
 * succeeds and changes nothing; one that leaves the state as it was otherwise did nothing
 * a person would see, so the step fails rather than report success.
 */
const SETTERS = new Set(['set', 'select', 'toggle', 'move', 'go']);

/** The control's own action of that name: never one every object inherits, `constructor`. */
function actionOf(control: AgentControl, action: string) {
  return Object.hasOwn(control.actions, action) ? control.actions[action] : undefined;
}

/**
 * Whether a setter's arguments name the state the control holds: its value, the `id` of
 * the option it holds, or, given several, each of its values in turn.
 */
function alreadyHeld(state: Record<string, unknown>, args: readonly unknown[]) {
  const value =
    'value' in state
      ? state.value
      : 'checked' in state
        ? state.checked
        : 'pressed' in state
          ? state.pressed
          : 'open' in state
            ? state.open
            : undefined;
  if (args.length !== 1) return Array.isArray(value) && holds(value, args);
  const [wanted] = args;
  if (Object.is(wanted, value)) return true;
  return value !== null && typeof value === 'object' && 'id' in value && value.id === wanted;
}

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

/**
 * Checks `ready` until it is true, the mount timeout passes or the call is cancelled,
 * letting React render between.
 */
async function within(ready: () => boolean, signal: AbortSignal | undefined): Promise<boolean> {
  const deadline = Date.now() + MOUNT_TIMEOUT_MS;
  while (!ready()) {
    if (Date.now() >= deadline || signal?.aborted) return false;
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

export interface AgentActOptions {
  /**
   * Cancels the call: one still waiting for an earlier call to finish never runs, and one
   * running stops before its next step, or at once while its guard waits for a person.
   */
  signal?: AbortSignal;
}

const CANCELLED = 'Cancelled before it ran.';

/** Resolves when `ahead` settles or `signal` aborts, whichever is first. */
function turnOrAbort(ahead: Promise<unknown>, signal: AbortSignal | undefined): Promise<void> {
  if (!signal) return ahead.then(() => undefined);
  if (signal.aborted) return Promise.resolve();
  return new Promise((resolve) => {
    signal.addEventListener('abort', () => resolve(), { once: true });
    void ahead.then(() => resolve());
  });
}

// The calls waiting to run, each after the one before: a second call's steps never run
// between a first call's, nor take its statuses.
let queue: Promise<unknown> = Promise.resolve();

/**
 * Runs the steps in order, each after the previous one has rendered, and stops at the
 * first one that fails. Calls run one at a time, in the order they were made.
 */
export async function agentAct(
  steps: readonly AgentStep[],
  { signal }: AgentActOptions = {}
): Promise<AgentActResult> {
  let done!: () => void;
  const mine = new Promise<void>((resolve) => (done = resolve));
  const ahead = queue;
  queue = ahead.then(() => mine);
  setRunning(1);
  try {
    await turnOrAbort(ahead, signal);
    if (signal?.aborted) {
      const [first] = steps;
      return {
        ok: false,
        results: first
          ? [
              {
                ref: first.ref,
                label: first.label,
                action: first.action,
                ok: false,
                error: CANCELLED,
              },
            ]
          : [],
      };
    }
    try {
      return await runSteps(steps, signal);
    } finally {
      raised = undefined;
    }
  } finally {
    setRunning(-1);
    done();
  }
}

/** Waits for `answer`, or settles at once with `cancelled` when `signal` aborts. */
function unlessAborted<T>(answer: Promise<T>, signal: AbortSignal | undefined, cancelled: T) {
  if (!signal) return answer;
  return Promise.race([
    answer,
    new Promise<T>((resolve) => {
      if (signal.aborted) resolve(cancelled);
      signal.addEventListener('abort', () => resolve(cancelled), { once: true });
    }),
  ]);
}

async function runSteps(
  steps: readonly AgentStep[],
  signal: AbortSignal | undefined
): Promise<AgentActResult> {
  const results: AgentStepResult[] = [];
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
    if (signal?.aborted) return failed(CANCELLED);
    // Over JSON a step may carry anything; a string would be spread into its characters.
    if (!Array.isArray(args)) return failed('"args" is a list of arguments, such as [3].');
    const found = await findMounted(step, signal);
    if (signal?.aborted) return failed(CANCELLED);
    if ('error' in found) return failed(found.error);
    const { ref, control } = found;
    const opened = found.opened ? { opened: found.opened } : null;
    const name = control.label ?? ref;
    if (action === 'expect') {
      // Read-only, so no guard: it checks what a person would see, waiting a moment for a
      // save or an animation to land.
      const [wanted] = args;
      if (wanted === null || typeof wanted !== 'object') {
        return failed('"expect" takes the state to check, such as { "value": 3 }.');
      }
      const live = () => controls.get(ref)?.read();
      if (!(await within(() => holds(live(), wanted), signal))) {
        if (signal?.aborted) return failed(CANCELLED);
        const now = live();
        return failed(
          now
            ? `Expected ${name} to hold ${JSON.stringify(wanted)}; it holds ${JSON.stringify(now)}.`
            : `${name} unmounted before it held ${JSON.stringify(wanted)}.`
        );
      }
      record({ ref, action, ok: true, state: live() ?? {}, ...opened });
      continue;
    }
    const run = actionOf(control, action);
    if (!run) {
      const allowed = Object.keys(control.actions).join(', ');
      return failed(`"${action}" is not an action of ${ref}. Allowed: ${allowed}.`);
    }
    const readState = (target: AgentControl) => {
      try {
        return { ok: true as const, state: target.read() };
      } catch (error) {
        return {
          ok: false as const,
          error: error instanceof Error ? error.message : String(error),
        };
      }
    };
    const initial = readState(control);
    if (!initial.ok) return failed(initial.error);
    const held = initial.state;
    // A setter asked for the state the control holds has nothing to do: the step succeeds
    // at once, without a guard, as a repeated step should. A second press on the tab
    // showing still acts, on the screen rather than the bar.
    if (
      SETTERS.has(action) &&
      args.length > 0 &&
      !held.secret &&
      control.reselect !== true &&
      alreadyHeld(held, args)
    ) {
      record({ ref, action, ok: true, state: held, unchanged: true, ...opened });
      continue;
    }
    const confirm = control.confirm;
    if (confirm && !guard) {
      return failed(`Waits for a person to approve "${confirm}", and no guard can ask them.`);
    }
    if (guard) {
      // A guard that fails has approved nothing: the step fails with its reason, and the
      // agent still gets an answer.
      let verdict: Awaited<ReturnType<AgentGuard>> | typeof CANCELLED;
      try {
        verdict = await unlessAborted(
          Promise.resolve(
            guard({
              ref,
              kind: control.kind,
              label: control.label,
              action,
              args,
              state: held,
              ...(confirm ? { confirm } : null),
            })
          ),
          signal,
          CANCELLED
        );
      } catch (error) {
        return failed(error instanceof Error ? error.message : String(error));
      }
      // The person had not answered; their answer, when it comes, changes nothing.
      if (verdict === CANCELLED && signal?.aborted) return failed(CANCELLED);
      if (verdict !== true) {
        return failed(
          typeof verdict === 'string' ? verdict : `"${action}" on ${name} is not allowed.`
        );
      }
      // The screen may have moved on while the guard waited: refuse if the control
      // unmounted or was covered by an overlay.
      if (controls.get(ref) !== control) {
        return failed(`${name} is no longer available.`);
      }
      if (!reachable(control)) {
        return failed(`${name} is behind an open overlay.`);
      }
    }
    // Read again: a guard may have waited on a person while the screen moved on.
    const current = readState(control);
    if (!current.ok) return failed(current.error);
    const state = current.state;
    // A secret reads the same before and after, so its state cannot show a change; nor
    // does a second press on the tab showing, which acts on the screen and not the bar.
    const reselected = control.reselect === true && args[0] === state.value;
    const before =
      SETTERS.has(action) && !state.secret && !reselected ? JSON.stringify(state) : undefined;
    let outcome: unknown;
    try {
      acting = true;
      outcome = run(...args);
    } catch (error) {
      return failed(error instanceof Error ? error.message : String(error));
    } finally {
      acting = false;
    }
    await settle();
    if (outcome === 'unchanged') {
      const afterUnchanged = controls.get(ref);
      if (afterUnchanged) {
        const next = readState(afterUnchanged);
        if (!next.ok) return failed(next.error);
        record({ ref, action, ok: true, state: next.state, unchanged: true, ...opened });
      } else {
        record({ ref, action, ok: true, state: {}, unchanged: true, ...opened });
      }
      continue;
    }
    if (before !== undefined) {
      // A controlled component whose owner ignores the change looks exactly like this.
      const unchanged = () => {
        const current = controls.get(ref);
        return current !== undefined && JSON.stringify(current.read()) === before;
      };
      // Not cut short by a cancel: the action has run, and its answer is still owed.
      try {
        if (unchanged() && !(await within(() => !unchanged(), undefined))) {
          return failed(
            `"${action}" left ${name} as it was (${before}): the app did not take the change.`
          );
        }
      } catch (error) {
        return failed(error instanceof Error ? error.message : String(error));
      }
    }
    // The action may have unmounted its own control, for example by navigating away.
    const after = controls.get(ref);
    if (after) {
      const next = readState(after);
      if (!next.ok) return failed(next.error);
      record({ ref, action, ok: true, state: next.state, ...opened });
    } else {
      record({ ref, action, ok: true, state: {}, ...opened });
    }
  }
  return { ok: true, results };
}
