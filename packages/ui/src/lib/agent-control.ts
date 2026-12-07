// Experimental. How behaviors and components register with the agent registry. Four
// shapes cover the library: a button, an on/off control, a group of choices, and a text
// field. Each reads the latest render through a ref, so a registration lives as long as
// the control's kind and actions do, however often its props change.
import {
  createContext,
  createElement,
  Fragment,
  isValidElement,
  useCallback,
  useContext,
  useId,
  useMemo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { GestureResponderEvent } from 'react-native';
import {
  agentControlsEnabled,
  nextAgentTextOrder,
  noteAgentChange,
  openAgentLayer,
  registerAgentControl,
  registerAgentText,
  type AgentAction,
  type AgentPlaces,
} from '../core/agent-registry';
import { textOfNode } from './node-text';

/** What a behavior tells the agent bridge about its control. */
export interface AgentControlOptions {
  /** What the control is, in a word an agent can act on: `slider`, `rating`, `tabs`. */
  kind: string;
  /**
   * The control's name, as a screen reader says it; steps find it by this. A function
   * when the name is only known after mount, such as a `FormLabel`'s text.
   */
  label?: string | (() => string | undefined);
  /**
   * What a person must approve before an agent acts, as a short sentence: `Delete the
   * project`. Steps on it wait for the bridge's guard and are refused without one.
   */
  confirm?: string | (() => string | undefined);
  /**
   * What a person can see of the control now, as plain data. Never a secret: a password
   * reports that it is one, not its text.
   */
  read: () => Record<string, unknown>;
  /**
   * What an agent may do, by name. Prefer the state wanted (`set(60)`) over a flip, so a
   * repeated step changes nothing. Throw to refuse; the message goes back to the agent,
   * so say what the control takes. Return `'unchanged'` when the control already holds
   * what was asked in another form, as `'5'` for a field holding 5: the step succeeds.
   */
  actions: Record<string, AgentAction>;
  /** Reachable on every layer, as an announcement is. @default false */
  ambient?: boolean;
  /**
   * Choosing the value already chosen is an action, not a no-op: a second press on a
   * navigation tab returns its stack to the top. @default false
   */
  reselect?: boolean;
  /**
   * The parts of the screen the control opens in place, such as tab panels, so a step
   * can look behind them for a control that is not on screen. Only for content that opens
   * where it is: never navigation, an overlay, or a choice that changes data.
   */
  places?: AgentPlaces;
  /**
   * The state moves on its own, many times a second, as a playhead, a timer or an upload's
   * progress does. Subscribers then hear of it at most twice a second, and the snapshot
   * marks it `live`, so an agent reads it rather than waits for it. @default false
   */
  live?: boolean;
}

/**
 * The overlay layer a control sits in, set by `OverlayHost`. Agents reach only the newest
 * open layer, as a person does; a closing overlay's layer is already shut.
 */
export const AgentLayerContext = createContext<string | undefined>(undefined);

const AgentHiddenContext = createContext(false);

/** Whether an ancestor `AgentHidden` currently hides this subtree from agents. */
export function useAgentHidden(): boolean {
  return useContext(AgentHiddenContext);
}

export interface AgentLayerProps {
  /** Whether this overlay layer is currently open and reachable by agents. */
  open: boolean;
  /** Optional accessible name for the layer's dialog control, when dismissible or named. */
  label?: string;
  /** Optional dismiss handler exposed on the layer's dialog control. */
  onDismiss?: () => void;
  children: React.ReactNode;
}

function AgentLayerControl({ label, onDismiss }: { label?: string; onDismiss?: () => void }) {
  useAgentControl(
    label || onDismiss
      ? {
          kind: 'dialog',
          label,
          read: () => ({}),
          actions: onDismiss ? { dismiss: () => onDismiss() } : {},
        }
      : null
  );
  return null;
}

/**
 * Isolates a non-`OverlayHost` overlay (such as a web/tablet popover or in-tree overlay
 * dialog) on its own agent layer while `open`, respecting `AgentHidden`.
 */
export function AgentLayer({ open, label, onDismiss, children }: AgentLayerProps) {
  const outerLayer = useContext(AgentLayerContext);
  const outerSection = useContext(AgentSectionContext);
  const layer = useId();
  const hidden = useAgentHidden();
  const active = open && !hidden;
  useLayoutEffect(() => (active ? openAgentLayer(layer) : undefined), [active, layer]);
  return createElement(
    AgentLayerContext.Provider,
    { value: active ? layer : outerLayer },
    createElement(
      AgentSectionContext.Provider,
      { value: active ? undefined : outerSection },
      active && (label || onDismiss)
        ? createElement(AgentLayerControl, { label, onDismiss })
        : null,
      children
    )
  );
}

export interface AgentHiddenProps {
  children: React.ReactNode;
  /**
   * Whether its controls are hidden now. Pass a condition for what a person cannot see
   * at the moment, such as a tab screen a navigator keeps mounted while another shows.
   * An outer `AgentHidden` still hides them whatever this says. @default true
   */
  hidden?: boolean;
}

/**
 * Hides every control inside it from agents, while a person sees and uses them as usual:
 * for what an agent must neither read nor operate, such as a payment form or an admin
 * tool, or for what a person cannot see right now. The guard refuses an action; this
 * keeps the control out of the snapshot entirely.
 */
export function AgentHidden({ children, hidden = true }: AgentHiddenProps) {
  const outer = useContext(AgentHiddenContext);
  return createElement(AgentHiddenContext.Provider, { value: outer || hidden }, children);
}

// The section path where a control or text sits, read when an agent asks: a part's name
// may only be known after mount, as a tab panel's is once its trigger has rendered.
type SectionPath = () => string | undefined;
const AgentSectionContext = createContext<SectionPath | undefined>(undefined);

/** Starts a new section path, as an overlay does: its controls are in a window of their own. */
export const AgentSectionRoot = ({ children }: { children: React.ReactNode }) =>
  createElement(AgentSectionContext.Provider, { value: undefined }, children);

export interface AgentSectionProps {
  /**
   * The part's name, as its heading shows it: `Sign in`, `Notifications`. A function when
   * the name is only known after mount, read each time an agent asks; keep it stable with
   * `useCallback`, as a new one re-registers every control inside.
   */
  label: string | (() => string | undefined) | undefined;
  children: React.ReactNode;
}

/**
 * Names a part of the screen for agents, as a heading names it for a reader. The controls
 * and text inside carry it as their `section`, so a step tells two `Email` fields apart as
 * `Sign in > Email` and `Create an account > Email`. Sections nest; one without a label
 * adds nothing. `SectionedList` headings, `ListItem` rows, tab panels, accordion sections
 * and collapsibles name theirs already.
 */
export function AgentSection({ label, children }: AgentSectionProps) {
  const outer = useContext(AgentSectionContext);
  const path = useMemo<SectionPath>(
    () => () => {
      const own = typeof label === 'function' ? label() : label;
      const before = outer?.();
      return own ? (before ? `${before} > ${own}` : own) : before;
    },
    [label, outer]
  );
  return createElement(AgentSectionContext.Provider, { value: path }, children);
}

/**
 * Makes a behavior's control readable and operable by agents through
 * `@thewhileloop/whileui/agent`, while mounted. It reads the latest render, keeps to the
 * overlay layer a person can reach, honours `AgentHidden` and the bridge's guard, and lets
 * a step find the control by `label`. It registers nothing until the bridge is installed
 * or `enableAgentControls()` runs; pass `null` to register nothing at all. Every WhileUI
 * control and behavior hook is built on it.
 */
export function useAgentControl(option: AgentControlOptions | null): void {
  const layer = useContext(AgentLayerContext);
  const section = useContext(AgentSectionContext);
  const control = useContext(AgentHiddenContext) ? null : option;
  const latest = useRef(control);
  useLayoutEffect(() => {
    latest.current = control;
    // A render may have changed what the control reads; a subscriber hears of it.
    noteAgentChange();
  });

  const kind = control?.kind;
  const ambient = control?.ambient ?? false;
  const reselect = control?.reselect ?? false;
  const live = control?.live ?? false;
  const opens = control?.places !== undefined;
  const names = control ? Object.keys(control.actions).join(' ') : '';

  // In the commit that mounts or removes the control: a passive effect can run after a step
  // settles, so its answer would still list a sheet the step dismissed.
  useLayoutEffect(() => {
    if (!kind) return undefined;
    const current = () => {
      if (!latest.current) throw new Error('This control is no longer available.');
      return latest.current;
    };
    return registerAgentControl({
      kind,
      layer,
      get section() {
        return section?.();
      },
      ambient,
      reselect,
      live,
      get label() {
        const label = latest.current?.label;
        return typeof label === 'function' ? label() : label;
      },
      get confirm() {
        const confirm = latest.current?.confirm;
        return typeof confirm === 'function' ? confirm() : confirm;
      },
      read: () => current().read(),
      places: opens
        ? {
            closed: () => current().places?.closed() ?? [],
            opening: (id) => current().places!.opening(id),
            putBack: (before) => current().places?.putBack(before),
          }
        : undefined,
      actions: Object.fromEntries(
        names
          .split(' ')
          .filter(Boolean)
          .map((name) => [name, (...args: unknown[]) => current().actions[name]?.(...args)])
      ),
    });
  }, [ambient, kind, layer, live, names, opens, reselect, section]);
}

// Inside a text that has already told agents its words, which include this one's.
const InsideAgentText = createContext(false);

// The components that draw text and register it themselves: `Text`, `Label`, `ButtonText`.
const textParts = new WeakSet<object>();

/** Marks a component as one that registers its own words, so an outer text may hold them. */
export function markAgentTextPart(type: object): void {
  textParts.add(type);
}

/**
 * Lets agents read a text's words with `agentRead`, in its section and on its overlay
 * layer, in the order the screen first drew it, unless `AgentHidden` or `hidden` keeps
 * them out. When every element inside is itself a text part, the outer text tells all the
 * words as one line and returns `true`: wrap the children in `AgentTextScope` so the inner
 * ones stay quiet. When anything else is inside, such as a component that draws its own
 * words, the text tells only its own strings and each inner text tells its own.
 */
export function useAgentText(
  children: React.ReactNode,
  { heading = false, hidden = false }: { heading?: boolean; hidden?: boolean }
): boolean {
  const inside = useContext(InsideAgentText);
  const off = inside || hidden || !agentControlsEnabled();
  const whole = !off && holdsOnlyText(children);
  const words = off ? undefined : whole ? textOfNode(children) : ownWords(children);
  useRegisteredText(words, heading, off);
  return whole && hasElements(children);
}

function useRegisteredText(words: string | undefined, heading: boolean, off: boolean): void {
  const layer = useContext(AgentLayerContext);
  const section = useContext(AgentSectionContext);
  const silent = useContext(AgentHiddenContext) || off || !agentControlsEnabled();
  // Taken at the first render, which runs in reading order: a parent before its children,
  // siblings top to bottom. It holds when the text registers again after `AgentHidden`.
  const [order] = useState(nextAgentTextOrder);
  const latest = useRef(words);
  useEffect(() => {
    latest.current = words;
  }, [words]);
  useEffect(
    () =>
      silent
        ? undefined
        : registerAgentText({
            text: () => latest.current,
            order,
            layer,
            get section() {
              return section?.();
            },
            heading,
          }),
    [heading, layer, order, section, silent]
  );
}

// Whether every element inside is a text part or a fragment of them: then the words all
// render in one run, and the outer text can tell them.
function holdsOnlyText(node: React.ReactNode): boolean {
  if (Array.isArray(node)) return node.every(holdsOnlyText);
  if (!isValidElement<{ children?: React.ReactNode; 'aria-hidden'?: boolean }>(node)) return true;
  if (node.props['aria-hidden'] === true) return true;
  if (node.type !== Fragment && !textParts.has(node.type as object)) return false;
  return holdsOnlyText(node.props.children);
}

// The strings and numbers a text holds itself, through fragments; elements tell their own.
function ownWords(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(ownWords).join('');
  if (isValidElement<{ children?: React.ReactNode }>(node) && node.type === Fragment) {
    return ownWords(node.props.children);
  }
  return '';
}

function hasElements(node: React.ReactNode): boolean {
  return Array.isArray(node) ? node.some(hasElements) : isValidElement(node);
}

/** Around a text's children, so a text inside it leaves its words to the outer one. */
function AgentTextScope({ active, children }: { active: boolean; children?: React.ReactNode }) {
  const inside = useContext(InsideAgentText);
  return createElement(InsideAgentText.Provider, { value: inside || active }, children);
}

/**
 * `text` inside a scope that quiets the texts within it when `scoped`, as `useAgentText`
 * asks. While agent controls are on, the scope is always there, so the element above
 * `text` keeps its type as its children change, and the text is never remounted.
 */
export function scopeAgentText(text: React.ReactElement, scoped: boolean): React.ReactElement {
  return agentControlsEnabled() ? createElement(AgentTextScope, { active: scoped }, text) : text;
}

export interface AgentTextProps {
  /** The words a person sees in `children`, as one line. Nothing is read when unset. */
  text: string | undefined;
  /** Whether the words head a part of the screen. @default false */
  heading?: boolean;
  children?: React.ReactNode;
}

/**
 * Tells agents the words of something that draws its own text, such as a chart from
 * another library, so `agentRead` reads them in their place on the screen. WhileUI texts
 * inside leave their words to it. `AgentHidden` and closed overlays apply as to any text.
 */
export function AgentText({ text, heading = false, children }: AgentTextProps) {
  useRegisteredText(text, heading, useContext(InsideAgentText));
  return createElement(InsideAgentText.Provider, { value: true }, children);
}

/** `"Label"`, or `fallback` for a control with no name, for refusal messages. */
function quoted(label: (() => string | undefined) | undefined, fallback: string): string {
  const name = label?.();
  return name ? `"${name}"` : fallback;
}

/** A control's name as a screen reader takes it: the caller's, then its words. */
export function agentNameOf(props: {
  'aria-label'?: string;
  accessibilityLabel?: string;
  children?: unknown;
}): string | undefined {
  const children = typeof props.children === 'function' ? undefined : props.children;
  const text = () =>
    textOfNode(children as React.ReactNode)
      .replace(/\s+/g, ' ')
      .trim();
  return props['aria-label'] ?? props.accessibilityLabel ?? (text() || undefined);
}

// What an agent's press hands the handler in place of a touch or click. Handlers that read
// position get zeros; web link handlers (such as Expo Router's `shouldHandleMouseEvent`)
// see a primary-button click with no modifiers; `preventDefault()` and `stopPropagation()`
// record cancellation so downstream handlers can respect it.
export function agentPressEvent(): GestureResponderEvent {
  let defaultPrevented = false;
  let propagationStopped = false;
  const event = {
    nativeEvent: { locationX: 0, locationY: 0, pageX: 0, pageY: 0, timestamp: Date.now() },
    button: 0,
    metaKey: false,
    altKey: false,
    ctrlKey: false,
    shiftKey: false,
    currentTarget: {},
    get defaultPrevented() {
      return defaultPrevented;
    },
    isDefaultPrevented: () => defaultPrevented,
    isPropagationStopped: () => propagationStopped,
    preventDefault: () => {
      defaultPrevented = true;
    },
    stopPropagation: () => {
      propagationStopped = true;
    },
    persist: () => {},
  };
  return event as unknown as GestureResponderEvent;
}

/**
 * Parses a numeric agent input without coercing empty strings, whitespace, or booleans to
 * `0`/`1`. Returns `NaN` for anything that is not a number or non-empty numeric string.
 */
export function parseAgentNumber(input: unknown): number {
  if (typeof input === 'number') return input;
  if (typeof input === 'string' && input.trim() !== '') return Number(input);
  return Number.NaN;
}

export interface AgentButtonOptions {
  /** `button` unless the press means something narrower, such as a `menuitem`. */
  kind?: string;
  label: () => string | undefined;
  onPress?: ((event: GestureResponderEvent) => void) | null;
  disabled?: boolean | null;
  busy?: boolean;
  /** More state, such as a select's current choice. */
  read?: () => Record<string, unknown>;
  /** A sentence a person must approve before an agent presses it; `true` uses the label. */
  confirm?: string | boolean;
}

/** Lets an agent press a button. A button with no `onPress` registers nothing. */
export function useAgentButton({
  kind = 'button',
  label,
  onPress,
  disabled,
  busy,
  read,
  confirm,
}: AgentButtonOptions): void {
  useAgentControl(
    onPress
      ? {
          kind,
          label,
          confirm: confirm === true ? label : confirm || undefined,
          read: () => ({
            ...read?.(),
            ...(disabled ? { disabled: true } : null),
            ...(busy ? { busy: true } : null),
          }),
          actions: {
            press: () => {
              const name = quoted(label, 'This button');
              // Busy first: a saving button is often disabled too, and "busy" says to wait.
              if (busy) throw new Error(`${name} is busy.`);
              if (disabled) throw new Error(`${name} is disabled.`);
              onPress(agentPressEvent());
            },
          },
        }
      : null
  );
}

export interface AgentSwitchOptions {
  /** `checkbox`, `switch`, `toggle`, or `disclosure` for something that opens. */
  kind: string;
  label: () => string | undefined;
  on: boolean;
  disabled?: boolean | null;
  /** Flips the control, exactly as a press does. */
  flip: () => void;
  /** What `on` means in the state. @default 'checked' */
  state?: 'checked' | 'pressed' | 'open';
  /** Registers nothing: the control is drawn for show and nothing can change it. */
  inert?: boolean;
  /** Turning it on opens content in place, which a step may look behind. @default false */
  opensInPlace?: boolean;
}

/**
 * Lets an agent set an on/off control with `set(true)` or `set(false)`: the state it
 * wants, not a flip.
 */
export function useAgentSwitch({
  kind,
  label,
  on,
  disabled,
  flip,
  state = 'checked',
  inert = false,
  opensInPlace = false,
}: AgentSwitchOptions): void {
  useAgentControl(
    inert
      ? null
      : {
          kind,
          label,
          read: () => ({ [state]: on, ...(disabled ? { disabled: true } : null) }),
          places: opensInPlace
            ? {
                closed: () => (on || disabled ? [] : [{ id: 'content' }]),
                opening: () => ({ action: 'set', args: [true] }),
                putBack: (before) =>
                  before[state] === on ? undefined : { action: 'set', args: [before[state]] },
              }
            : undefined,
          actions: {
            set: (input) => {
              const name = quoted(label, 'This control');
              if (typeof input !== 'boolean') throw new Error(`set takes true or false.`);
              if (disabled) throw new Error(`${name} is disabled.`);
              if (input === on) return 'unchanged';
              flip();
            },
          },
        }
  );
}

/** One choice in a group, as an agent sees it. */
export interface AgentChoice {
  id: string;
  label?: string;
  disabled?: boolean;
}

interface AgentChoiceList {
  add: (choice: AgentChoice) => () => void;
  /** The name of the part a choice opens, as a step names it: `Settings > Billing`. */
  placeName: (id: string) => string | undefined;
}

const AgentChoicesContext = createContext<AgentChoiceList | null>(null);

/** Wraps a group's items, so each one's `useAgentChoice` reaches the group. */
export const AgentChoicesProvider = AgentChoicesContext.Provider;

/** Adds an item to the nearest group's choices while it is mounted. */
export function useAgentChoice({ id, label, disabled }: AgentChoice): void {
  const list = useContext(AgentChoicesContext);
  useLayoutEffect(() => list?.add({ id, label, disabled }), [list, id, label, disabled]);
}

/**
 * Names the part of the screen a choice opens, a tab's panel or an accordion section, after
 * its group and its item: the controls inside are `Settings > Billing > Card name`, as a
 * step that opens the closed place names them.
 */
export function AgentChoiceSection({ id, children }: { id: string; children: React.ReactNode }) {
  const list = useContext(AgentChoicesContext);
  const label = useCallback(() => list?.placeName(id), [list, id]);
  return createElement(AgentSection, { label, children });
}

export interface AgentChoiceGroupOptions {
  /** `radio-group`, `tabs`, `toggle-group`, `navigation`, `accordion` and so on. */
  kind: string;
  label?: () => string | undefined;
  /** The chosen id, or every chosen id for a group that takes several. */
  value: string | readonly string[] | undefined;
  disabled?: boolean | null;
  /** Chooses an id as a press on its item does; in a group of several, flips it. */
  choose?: (id: string) => void;
  /** Several at once: the action is `toggle`. One at a time: `select`. */
  multiple?: boolean;
  /** Selecting the chosen item is an action of its own; see `AgentControlOptions.reselect`. */
  reselect?: boolean;
  /**
   * Every choice, when the group knows them without its items mounted, as a navigation
   * block or `useMultiSelection` does. Otherwise the items add themselves.
   */
  choices?: readonly AgentChoice[];
  /**
   * Each choice opens a part of the screen in place, as a tab or an accordion section
   * does, so a step may look behind the closed ones. @default false
   */
  opensInPlace?: boolean;
}

/**
 * Lets an agent read a group's choices and choose one. Returns the list its items join:
 * pass it to `AgentChoicesProvider` around them. The registrations write to a set, so an
 * item mounting re-renders nothing.
 */
export function useAgentChoiceGroup({
  kind,
  label,
  value,
  disabled,
  choose,
  multiple = false,
  reselect,
  choices,
  opensInPlace = false,
}: AgentChoiceGroupOptions): AgentChoiceList {
  const [mounted] = useState(() => new Set<AgentChoice>());
  const named = useRef({ label, choices });
  useLayoutEffect(() => {
    named.current = { label, choices };
  });
  const [list] = useState<AgentChoiceList>(() => ({
    add: (choice) => {
      mounted.add(choice);
      noteAgentChange();
      return () => {
        mounted.delete(choice);
        noteAgentChange();
      };
    },
    placeName: (id) => {
      const listed = named.current.choices ?? [...mounted];
      const item = listed.find((choice) => choice.id === id)?.label;
      const group = named.current.label?.();
      return [group, item].filter(Boolean).join(' > ') || undefined;
    },
  }));
  const all = () => choices ?? [...mounted];
  const chosen = (id: string) => (typeof value === 'string' ? value === id : value?.includes(id));
  const action = multiple ? 'toggle' : 'select';
  // The next choice to flip back towards `before`: one opened since, or one closed since.
  const backTowards = (before: unknown): string | undefined => {
    if (!multiple) {
      if (typeof before === 'string' && before !== value) return before;
      if (before === undefined && typeof value === 'string') return value;
      return undefined;
    }
    const was = Array.isArray(before) ? (before as string[]) : [];
    const now = Array.isArray(value) ? (value as readonly string[]) : [];
    // Reopen first: in an accordion that keeps one section open, that closes the other.
    return was.find((id) => !now.includes(id)) ?? now.find((id) => !was.includes(id));
  };

  useAgentControl({
    kind,
    label,
    reselect,
    read: () => ({
      value,
      items: all().map((choice) => ({
        id: choice.id,
        label: choice.label,
        ...(chosen(choice.id) ? { selected: true } : null),
        ...(choice.disabled ? { disabled: true } : null),
      })),
      ...(disabled ? { disabled: true } : null),
    }),
    places:
      opensInPlace && choose
        ? {
            closed: () =>
              disabled
                ? []
                : all()
                    .filter((choice) => !choice.disabled && !chosen(choice.id))
                    .map(({ id, label: name }) => ({ id, label: name })),
            opening: (id) => ({ action, args: [id] }),
            putBack: (before) => {
              const id = backTowards(before.value);
              return id === undefined ? undefined : { action, args: [id] };
            },
          }
        : undefined,
    actions: choose
      ? {
          [action]: (input) => {
            const id = String(input);
            const choice = all().find((entry) => entry.id === id);
            if (disabled) throw new Error(`${quoted(label, 'This group')} is disabled.`);
            if (!choice) {
              const ids = all()
                .map((entry) => entry.id)
                .join(', ');
              throw new Error(`No item "${id}". Items: ${ids}.`);
            }
            if (choice.disabled) throw new Error(`"${choice.label ?? id}" is disabled.`);
            choose(id);
          },
        }
      : {},
  });
  return list;
}

/** The shape every navigation block shares: items with keys, the current key, a setter. */
export interface AgentNavigationOptions {
  label: string;
  items: readonly { key: string; label: string }[];
  value?: string;
  onValueChange?: (key: string) => void;
}

/** Lets an agent read where the user is and go to another item with `select`. */
export function useAgentNavigation({
  label,
  items,
  value,
  onValueChange,
}: AgentNavigationOptions): void {
  useAgentChoiceGroup({
    kind: 'navigation',
    label: () => label,
    value,
    choose: onValueChange,
    reselect: true,
    choices: items.map((item) => ({ id: item.key, label: item.label })),
  });
}

export interface AgentTextFieldOptions {
  /** Read when an agent asks: the caller's name for the field, its FormLabel, its placeholder. */
  label: () => string | undefined;
  value?: string;
  defaultValue?: string;
  onChangeText?: (text: string) => void;
  editable: boolean;
  /** A password or other secret: agents may write it but never read it. */
  secret?: boolean;
  maxLength?: number;
}

/**
 * Lets an agent read a text field and replace its text with `set`. Spread the returned
 * `value` and `onChangeText` onto the `TextInput`. An uncontrolled field stays
 * uncontrolled until an agent writes to it; from then on it holds the text in state, so
 * the new text reaches the screen through React Native's ordinary `value` path.
 */
export function useAgentTextField({
  label,
  value,
  defaultValue,
  onChangeText,
  editable,
  secret = false,
  maxLength,
}: AgentTextFieldOptions): { value: string | undefined; onChangeText: (text: string) => void } {
  const controlled = value !== undefined;
  const [agentText, setAgentText] = useState<string>();
  // An uncontrolled field's text as of the last keystroke or agent write, which may not
  // render. A controlled field's text is what its owner rendered: an owner that refuses a
  // change leaves it as it was, and the agent hears so.
  const text = useRef(defaultValue ?? '');

  const handleChangeText = (next: string) => {
    if (!controlled) text.current = next;
    // An uncontrolled field may not render for a keystroke.
    noteAgentChange();
    if (!controlled && agentText !== undefined) setAgentText(next);
    onChangeText?.(next);
  };

  useAgentControl({
    kind: 'text-field',
    label,
    read: () => ({
      ...(secret ? { secret: true } : { value: controlled ? value : text.current }),
      ...(editable ? null : { readOnly: true }),
      ...(maxLength === undefined ? null : { maxLength }),
    }),
    actions: {
      set: (input) => {
        const field = quoted(label, 'This field');
        if (input === undefined || input === null) throw new Error(`${field} takes text.`);
        const next = String(input);
        if (!editable) throw new Error(`${field} is read-only.`);
        if (controlled && !onChangeText) {
          throw new Error(`${field} has a value and no onChangeText, so it cannot change.`);
        }
        if (maxLength !== undefined && next.length > maxLength) {
          throw new Error(`${field} takes at most ${maxLength} characters.`);
        }
        const current = controlled ? value : text.current;
        if (!secret && next === current) return 'unchanged';
        if (!controlled) {
          setAgentText(next);
          text.current = next;
        }
        onChangeText?.(next);
      },
    },
  });

  return { value: controlled ? value : agentText, onChangeText: handleChangeText };
}
