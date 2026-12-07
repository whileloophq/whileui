import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Keyboard,
  Modal,
  Platform,
  TextInput,
  View,
  type HostInstance,
  type ModalProps,
  type ViewInstance,
} from 'react-native';
import { PortalHost } from '@rn-primitives/portal';
import {
  AgentLayerContext,
  AgentSectionRoot,
  useAgentControl,
  useAgentHidden,
} from '../lib/agent-control';
import { openAgentLayer } from '../core/agent-registry';
import { focusedField } from '../lib/keyboard-lift';
import type * as PopoverPrimitive from '@rn-primitives/popover';
import { useWebModalRef } from './web-modal-ref';

type PortalContainer = React.ComponentProps<typeof PopoverPrimitive.Portal>['container'];

interface NestedOverlay {
  close: () => void;
}

/** What the overlay says, as its title and description show it, for agents to read. */
interface OverlayWords {
  title?: string;
  description?: string;
}

interface OverlayHostValue {
  hostName: string;
  container: PortalContainer;
  register: (overlay: NestedOverlay) => () => void;
  titleId: string;
  registerTitle: () => () => void;
  /** Records what the title or description says until the returned function runs. */
  tellWords: (part: keyof OverlayWords, text: string) => () => void;
}

const OverlayHostContext = createContext<OverlayHostValue | null>(null);

/** What a surface opened over a form does with the field that was focused behind it. */
export interface OverlayFocusProps {
  /**
   * iOS and Android: once the overlay has closed, focus the text field that was focused
   * when it opened, keyboard and all, as after a sheet opened mid-form. The field is
   * released as the overlay opens either way. The web keeps the browser's own focus
   * handling. @default false
   */
  returnFocus?: boolean;
}

export interface OverlayHostProps
  extends Pick<ModalProps, 'animationType' | 'onShow' | 'onDismiss'>, OverlayFocusProps {
  open: boolean;
  /**
   * The overlay's accessible name when nothing inside it is a title. A title rendered with
   * `useOverlayTitleId` names the overlay itself, and wins over this.
   */
  label?: string;
  /**
   * The id of an element outside the overlay that names it, such as the trigger that
   * opened it. Used when there is neither a title nor a `label`.
   */
  labelledBy?: string;
  /** Android back and web Escape. Omit for a host that only closes from inside. */
  onRequestClose?: () => void;
  /**
   * True while the overlay animates out with `open` still true. Agents stop reaching the
   * controls inside, as a person can no longer reach them. @default false
   */
  closing?: boolean;
  children: React.ReactNode;
}

interface EscapeKeyTarget {
  addEventListener(
    type: 'keydown',
    listener: (event: { key: string }) => void,
    capture: boolean
  ): void;
  removeEventListener(
    type: 'keydown',
    listener: (event: { key: string }) => void,
    capture: boolean
  ): void;
}

// Radix closes a nested overlay on the Escape keydown; React Native Web closes the Modal
// on the keyup of the same press. Seeing the keydown first lets the host drop that keyup.
const escapeKeyTarget =
  Platform.OS === 'web' ? (globalThis as { document?: EscapeKeyTarget }).document : undefined;

/**
 * The platform `Modal` every WhileUI overlay is hosted in. Each Modal is its own window,
 * so the platform already routes Android back and web Escape to the topmost one and, on
 * web, traps and restores focus. The host adds what a root-level portal cannot reach:
 * nested Select, Popover, Tooltip and HoverCard content renders inside this window, and a
 * dismiss request closes the topmost nested overlay before the host itself.
 */
export function OverlayHost({
  open,
  label,
  labelledBy,
  onRequestClose,
  closing = false,
  children,
  animationType,
  onShow,
  onDismiss,
  returnFocus = false,
}: OverlayHostProps) {
  // An open overlay is the layer agents reach; it shuts as soon as the overlay starts
  // closing, while its exit animation still shows it.
  const layer = useId();
  // The field released as the overlay opened, for `returnFocus` once it has gone.
  const behindRef = useRef<HostInstance | null>(null);
  const released = useReleaseFocusBehind(open, behindRef);
  const giveFocusBack = useCallback(() => {
    const field = behindRef.current;
    behindRef.current = null;
    if (returnFocus && field) TextInput.State.focusTextInput(field);
  }, [returnFocus]);
  // Focused once the Modal has gone, the field brings its keyboard back. iOS says when that
  // is; elsewhere it is by the next frame.
  useEffect(() => {
    if (open || Platform.OS === 'ios') return;
    const frame = requestAnimationFrame(giveFocusBack);
    return () => cancelAnimationFrame(frame);
  }, [open, giveFocusBack]);
  const agentHidden = useAgentHidden();
  const reachable = open && released && !closing && !agentHidden;
  // In the commit that opens or closes it, as controls register: see `useAgentControl`.
  useLayoutEffect(() => (reachable ? openAgentLayer(layer) : undefined), [layer, reachable]);
  // The keyboard leaves with the overlay, not after its exit animation has unmounted the
  // field that held it.
  useEffect(() => {
    if (!reachable) return;
    return () => {
      if (focusedField()) Keyboard.dismiss();
    };
  }, [reachable]);
  const hostName = useId();
  const titleId = useId();
  const [titled, setTitled] = useState(0);
  const registerTitle = useCallback(() => {
    setTitled((count) => count + 1);
    return () => setTitled((count) => count - 1);
  }, []);
  // Written by the title and description as they mount; read when an agent asks.
  const words = useRef<OverlayWords>({});
  const tellWords = useCallback((part: keyof OverlayWords, text: string) => {
    words.current[part] = text;
    return () => {
      if (words.current[part] === text) delete words.current[part];
    };
  }, []);
  const nested = useRef<NestedOverlay[]>([]);
  const consumedByNested = useRef(false);
  const [container, setContainer] = useState<PortalContainer>(undefined);

  const register = useCallback((overlay: NestedOverlay) => {
    nested.current = [...nested.current, overlay];
    return () => {
      nested.current = nested.current.filter((entry) => entry !== overlay);
    };
  }, []);

  const requestClose = useCallback(() => {
    if (consumedByNested.current) {
      consumedByNested.current = false;
      return;
    }
    const topmost = nested.current.at(-1);
    if (topmost) {
      topmost.close();
      return;
    }
    onRequestClose?.();
  }, [onRequestClose]);

  useEffect(() => {
    if (!escapeKeyTarget || !open) return;
    const markConsumed = (event: { key: string }) => {
      if (event.key === 'Escape' && nested.current.length > 0) consumedByNested.current = true;
    };
    escapeKeyTarget.addEventListener('keydown', markConsumed, true);
    return () => {
      escapeKeyTarget.removeEventListener('keydown', markConsumed, true);
      consumedByNested.current = false;
    };
  }, [open]);

  const attachContainer = useCallback((node: ViewInstance | null) => {
    setContainer(node as unknown as PortalContainer);
  }, []);

  const value = useMemo(
    () => ({ hostName, container, register, titleId, registerTitle, tellWords }),
    [hostName, container, register, titleId, registerTitle, tellWords]
  );

  // The web Modal is the element assistive technology lands on (`role="dialog"`), and it
  // passes these through. Point at the title only while one is mounted, so the reference
  // never dangles. React Native's own Modal ignores props it does not know.
  const name =
    titled > 0
      ? { 'aria-labelledby': titleId }
      : label
        ? { 'aria-label': label }
        : labelledBy
          ? { 'aria-labelledby': labelledBy }
          : undefined;

  const modalRef = useWebModalRef();

  return (
    <Modal
      ref={modalRef}
      visible={open && released}
      transparent
      animationType={animationType}
      presentationStyle="overFullScreen"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={requestClose}
      onShow={onShow}
      onDismiss={() => {
        giveFocusBack();
        onDismiss?.();
      }}
      {...(name as Partial<ModalProps> | undefined)}
    >
      <OverlayHostContext.Provider value={value}>
        <AgentLayerContext.Provider value={layer}>
          <AgentSectionRoot>
            <OverlayAgentControl
              words={words}
              label={label}
              dismiss={onRequestClose ? requestClose : undefined}
            />
            {children}
          </AgentSectionRoot>
        </AgentLayerContext.Provider>
        {Platform.OS === 'web' ? <View ref={attachContainer} /> : <PortalHost name={hostName} />}
      </OverlayHostContext.Provider>
    </Modal>
  );
}

/**
 * The overlay itself, as agents see it: what it says, and `dismiss` where a person can
 * dismiss it too, with Android back or Escape. It sits in the overlay's own layer, so it
 * is listed while the overlay is the one a person can reach.
 */
function OverlayAgentControl({
  words,
  label,
  dismiss,
}: {
  words: React.RefObject<OverlayWords>;
  label?: string;
  dismiss?: () => void;
}) {
  useAgentControl({
    kind: 'dialog',
    label: () => words.current.title ?? label,
    read: () => {
      const { description } = words.current;
      return description ? { description } : {};
    },
    actions: dismiss ? { dismiss } : {},
  });
  return null;
}

/**
 * Holds an overlay back for one frame while it blurs the field focused behind it. On iOS a
 * field still focused when the Modal presents comes back after it closes with a caret and
 * focus ring but no keyboard, and blurring as the Modal mounts is too late. The field is
 * kept in `behindRef` for `returnFocus`. Returns whether the overlay may show.
 */
function useReleaseFocusBehind(
  open: boolean,
  behindRef: React.RefObject<HostInstance | null>
): boolean {
  const [holding, setHolding] = useState(false);
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    // Closed within the frame: nothing is held for the next opening.
    setHolding(open && focusedField() !== null);
  }
  // Opened with nothing focused: drop a field kept from an earlier opening. This runs
  // before the effect below blurs the field.
  useEffect(() => {
    if (open && !focusedField()) behindRef.current = null;
  }, [open, behindRef]);
  useEffect(() => {
    if (!holding) return;
    const field = focusedField();
    behindRef.current = field;
    if (field) TextInput.State.blurTextInput(field);
    const frame = requestAnimationFrame(() => setHolding(false));
    return () => cancelAnimationFrame(frame);
  }, [holding, behindRef]);
  return !holding;
}

/** Portal props for content rendered inside the nearest host. An explicit `portalHost` wins. */
export function useOverlayPortalTarget(portalHost?: string): {
  hostName?: string;
  container?: PortalContainer;
} {
  const host = useContext(OverlayHostContext);
  if (portalHost !== undefined) return { hostName: portalHost };
  return { hostName: host?.hostName, container: host?.container };
}

/**
 * For an overlay's title: the id to render it with (`nativeID`), which also makes it the
 * overlay's accessible name. `text` is what the title says, which agents read as the
 * overlay's name. Outside a host it returns undefined and does nothing.
 */
export function useOverlayTitleId(text: string | undefined): string | undefined {
  const host = useContext(OverlayHostContext);
  const registerTitle = host?.registerTitle;
  useEffect(() => registerTitle?.(), [registerTitle]);
  const tellWords = host?.tellWords;
  useLayoutEffect(() => (text ? tellWords?.('title', text) : undefined), [tellWords, text]);
  return host?.titleId;
}

/** For an overlay's description: tells agents what it says, as the title does. */
export function useOverlayDescription(text: string | undefined): void {
  const tellWords = useContext(OverlayHostContext)?.tellWords;
  useLayoutEffect(() => (text ? tellWords?.('description', text) : undefined), [tellWords, text]);
}

/** Lets the nearest host close this overlay before itself while `open` is true. */
export function useNestedOverlay(open: boolean, close: () => void) {
  const host = useContext(OverlayHostContext);
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!host || !open) return;
    return host.register({ close: () => closeRef.current() });
  }, [host, open]);
}
