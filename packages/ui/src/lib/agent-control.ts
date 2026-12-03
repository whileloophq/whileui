// Experimental. How behaviors and components register with the agent registry. Four
// shapes cover the library: a button, an on/off control, a group of choices, and a text
// field. Each reads the latest render through a ref, so a registration lives as long as
// the control's kind and actions do, however often its props change.
import {
  createContext,
  createElement,
  isValidElement,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { GestureResponderEvent } from 'react-native';
import { noteAgentChange, registerAgentControl } from '../core/agent-registry';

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
   * so say what the control takes.
   */
  actions: Record<string, (...args: unknown[]) => void>;
  /** Reachable on every layer, as an announcement is. @default false */
  ambient?: boolean;
  /**
   * Choosing the value already chosen is an action, not a no-op to refuse: a second
   * press on a navigation tab returns its stack to the top. @default false
   */
  reselect?: boolean;
}

/**
 * The overlay layer a control sits in, set by `OverlayHost`. Agents reach only the newest
 * open layer, as a person does; a closing overlay's layer is already shut.
 */
export const AgentLayerContext = createContext<string | undefined>(undefined);

const AgentHiddenContext = createContext(false);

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

const AgentSectionContext = createContext<string | undefined>(undefined);

/** Starts a new section path, as an overlay does: its controls are in a window of their own. */
export const AgentSectionRoot = ({ children }: { children: React.ReactNode }) =>
  createElement(AgentSectionContext.Provider, { value: undefined }, children);

export interface AgentSectionProps {
  /** The part's name, as its heading shows it: `Sign in`, `Notifications`. */
  label: string | undefined;
  children: React.ReactNode;
}

/**
 * Names a part of the screen for agents, as a heading names it for a reader. The controls
 * inside carry it as their `section`, so a step tells two `Email` fields apart as
 * `Sign in > Email` and `Create an account > Email`. Sections nest; one without a label
 * adds nothing. `SectionedList` headings and `ListItem` rows name theirs already.
 */
export function AgentSection({ label, children }: AgentSectionProps) {
  const outer = useContext(AgentSectionContext);
  const path = label ? (outer ? `${outer} > ${label}` : label) : outer;
  return createElement(AgentSectionContext.Provider, { value: path }, children);
}

/**
 * Makes a behavior's control readable and operable by agents through
 * `@thewhileloop/whileui/agent`, while mounted. It reads the latest render, keeps to the
 * overlay layer a person can reach, honours `AgentHidden` and the bridge's guard, and lets
 * a step find the control by `label`. Without the bridge installed the registration is
 * one map entry nothing reads; pass `null` to register nothing. Every WhileUI control and
 * behavior hook is built on it.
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
  const names = control ? Object.keys(control.actions).join(' ') : '';

  useEffect(() => {
    if (!kind) return undefined;
    const current = () => {
      if (!latest.current) throw new Error('This control is no longer available.');
      return latest.current;
    };
    return registerAgentControl({
      kind,
      layer,
      section,
      ambient,
      reselect,
      get label() {
        const label = latest.current?.label;
        return typeof label === 'function' ? label() : label;
      },
      get confirm() {
        const confirm = latest.current?.confirm;
        return typeof confirm === 'function' ? confirm() : confirm;
      },
      read: () => current().read(),
      actions: Object.fromEntries(
        names
          .split(' ')
          .filter(Boolean)
          .map((name) => [name, (...args: unknown[]) => current().actions[name]?.(...args)])
      ),
    });
  }, [ambient, kind, layer, names, reselect, section]);
}

/** `"Label"`, or `fallback` for a control with no name, for refusal messages. */
function quoted(label: (() => string | undefined) | undefined, fallback: string): string {
  const name = label?.();
  return name ? `"${name}"` : fallback;
}

/** The words inside a control, as a screen reader would join them; icons add nothing. */
function agentTextOf(node: React.ReactNode): string | undefined {
  const parts: string[] = [];
  const visit = (child: React.ReactNode) => {
    if (typeof child === 'string' || typeof child === 'number') {
      parts.push(String(child));
    } else if (Array.isArray(child)) {
      child.forEach(visit);
    } else if (isValidElement<{ children?: React.ReactNode; 'aria-hidden'?: boolean }>(child)) {
      if (!child.props['aria-hidden']) visit(child.props.children);
    }
  };
  visit(node);
  const text = parts.join(' ').replace(/\s+/g, ' ').trim();
  return text || undefined;
}

/** A control's name as a screen reader takes it: the caller's, then its words. */
export function agentNameOf(props: {
  'aria-label'?: string;
  accessibilityLabel?: string;
  children?: unknown;
}): string | undefined {
  const children = typeof props.children === 'function' ? undefined : props.children;
  return (
    props['aria-label'] ?? props.accessibilityLabel ?? agentTextOf(children as React.ReactNode)
  );
}

// What an agent's press hands the handler in place of a touch. Handlers that read the
// event's position get zeros; ones that cancel it get the usual methods.
export function agentPressEvent(): GestureResponderEvent {
  return {
    nativeEvent: { locationX: 0, locationY: 0, pageX: 0, pageY: 0, timestamp: Date.now() },
    defaultPrevented: false,
    isDefaultPrevented: () => false,
    isPropagationStopped: () => false,
    preventDefault: () => {},
    stopPropagation: () => {},
    persist: () => {},
  } as unknown as GestureResponderEvent;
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
}: AgentSwitchOptions): void {
  useAgentControl(
    inert
      ? null
      : {
          kind,
          label,
          read: () => ({ [state]: on, ...(disabled ? { disabled: true } : null) }),
          actions: {
            set: (input) => {
              const name = quoted(label, 'This control');
              if (typeof input !== 'boolean') throw new Error(`set takes true or false.`);
              if (disabled) throw new Error(`${name} is disabled.`);
              if (input !== on) flip();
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
}

const AgentChoicesContext = createContext<AgentChoiceList | null>(null);

/** Wraps a group's items, so each one's `useAgentChoice` reaches the group. */
export const AgentChoicesProvider = AgentChoicesContext.Provider;

/** Adds an item to the nearest group's choices while it is mounted. */
export function useAgentChoice({ id, label, disabled }: AgentChoice): void {
  const list = useContext(AgentChoicesContext);
  useEffect(() => list?.add({ id, label, disabled }), [list, id, label, disabled]);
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
}: AgentChoiceGroupOptions): AgentChoiceList {
  const [mounted] = useState(() => new Set<AgentChoice>());
  const [list] = useState<AgentChoiceList>(() => ({
    add: (choice) => {
      mounted.add(choice);
      return () => {
        mounted.delete(choice);
      };
    },
  }));
  const all = () => choices ?? [...mounted];
  const chosen = (id: string) => (typeof value === 'string' ? value === id : value?.includes(id));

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
    actions: choose
      ? {
          [multiple ? 'toggle' : 'select']: (input) => {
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
        const next = String(input);
        const field = quoted(label, 'This field');
        if (!editable) throw new Error(`${field} is read-only.`);
        if (controlled && !onChangeText) {
          throw new Error(`${field} has a value and no onChangeText, so it cannot change.`);
        }
        if (maxLength !== undefined && next.length > maxLength) {
          throw new Error(`${field} takes at most ${maxLength} characters.`);
        }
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
