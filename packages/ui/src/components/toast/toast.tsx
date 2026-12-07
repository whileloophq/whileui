import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  AccessibilityInfo,
  Platform,
  useWindowDimensions,
  View,
  type ViewProps,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  usePanGesture,
} from 'react-native-gesture-handler';
import Animated, {
  Easing,
  FadeOutDown,
  FadeOutUp,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Pressable } from '../pressable';
import { Text } from '../text';
import { AgentHidden, useAgentControl } from '../../lib/agent-control';
import {
  isAgentRunning,
  reportAgentStatus,
  subscribeAgentRunning,
} from '../../core/agent-registry';
import { useBottomChromeHeight } from '../../lib/bottom-chrome';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { CheckGlyph } from '../../parts/check-glyph';
import { CrossGlyph } from '../../parts/cross-glyph';
import { useKeyboardHeight } from '../../lib/keyboard-height';
import { useMotionPolicy } from '../../lib/motion-policy';
import { subscribeToastHolds, toastsHeld } from '../../lib/toast-hold';
import { tv, type VariantProps } from '../../lib/tv';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useThemeColors } from '../../lib/theme-colors';
import {
  controlHitSlop,
  shadowStyle,
  surfacePadding,
  surfaceRadius,
  typographyStyle,
} from '../../lib/recipes';

export interface ToastData {
  id: string;
  /** One line, cut with an ellipsis when longer. */
  title?: string;
  /** A second, smaller line under the title, also cut at one line. */
  description?: string;
  /**
   * `destructive` is announced at once, as an alert; `default` and `success` are polite
   * status messages that wait for the screen reader to finish. @default 'default'
   */
  variant?: 'default' | 'destructive' | 'success';
  /**
   * How long it stays, in milliseconds; 0 keeps it until dismissed. A pause restarts it
   * in full. @default 4000, or 6000 with an `action`
   */
  duration?: number;
  /** One text button at the end, such as Undo or View. Pressing it dismisses the toast. */
  action?: {
    label: string;
    onPress: () => void;
  };
}

interface ToastContextValue {
  /** The toasts showing, oldest first; one waiting for a closing form is not here yet. */
  toasts: ToastData[];
  toast: (data: Omit<ToastData, 'id'>) => string;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    // The message names `WhileUIProvider`, not `ToastProvider`: an app told to add
    // `ToastProvider` would add a second root.
    throw new Error(
      'useToast needs a toast provider above it: render the app inside WhileUIProvider, which brings one.'
    );
  }
  return context;
}

export interface ToastProviderProps {
  children: React.ReactNode;
}

/** What an agent reads of a toast, beside its label. */
function toastState({
  title,
  description,
  variant = 'default',
  action,
}: Omit<ToastData, 'id'>): Record<string, unknown> {
  return {
    ...(title && description ? { description } : null),
    ...(variant === 'default' ? null : { variant }),
    ...(action ? { action: action.label } : null),
  };
}

/** A toast raised while a hold is on waits, unseen, until the last hold is released. */
interface ToastEntry {
  data: ToastData;
  waiting: boolean;
}

let toastId = 0;

export function ToastProvider({ children }: ToastProviderProps) {
  const [entries, setEntries] = useState<ToastEntry[]>([]);

  // A form route holds toasts while it saves and slides away; they show once it has gone.
  useEffect(
    () =>
      subscribeToastHolds(() => {
        if (toastsHeld()) return;
        setEntries((prev) =>
          prev.some((entry) => entry.waiting)
            ? prev.map((entry) => (entry.waiting ? { data: entry.data, waiting: false } : entry))
            : prev
        );
      }),
    []
  );

  const toast = useCallback((data: Omit<ToastData, 'id'>) => {
    const id = `toast-${++toastId}`;
    // The agent step that raised it hears of it now, held or not.
    reportAgentStatus({
      kind: 'status',
      label: data.title ?? data.description,
      state: toastState(data),
    });
    const waiting = toastsHeld();
    setEntries((prev) => [...prev, { data: { ...data, id }, waiting }]);
    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setEntries((prev) => prev.filter((entry) => entry.data.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setEntries([]);
  }, []);

  const toasts = useMemo(
    () => entries.filter((entry) => !entry.waiting).map((entry) => entry.data),
    [entries]
  );

  const contextValue = useMemo(
    () => ({ toasts, toast, dismiss, dismissAll }),
    [dismiss, dismissAll, toast, toasts]
  );

  return <ToastContext.Provider value={contextValue}>{children}</ToastContext.Provider>;
}

// A toast is a bar on the inverse surface (the theme's foreground as fill, its background
// as ink), so it stands apart in light and dark themes. Older toasts stack behind the newest.

/** How many toasts show in the stack; older ones wait, hidden, behind it. */
const STACK_VISIBLE = 3;
/** How far each older toast peeks out from behind the one in front, in points. */
const STACK_PEEK = 8;
/** How much smaller each older toast is than the one in front. */
const STACK_SHRINK = 0.05;
/** Between toasts in an expanded stack, and between the stack and what it sits above. */
const GAP = 8;
/** A swipe toward the screen edge past this many points, or this fast, dismisses. */
const SWIPE_DISTANCE = 24;
const SWIPE_VELOCITY = 500;
/** The bar's least height: a touch target's, whatever the theme's control height. */
const MIN_HEIGHT = 48;
/** How far a toast rises, or drops, as it fades in. */
const ENTER_RISE = 16;
/** From this window width the web stacks toasts in a corner, as a desktop app does. */
const WIDE_BREAKPOINT = 768;
const WIDE_WIDTH = 360;

const DEFAULT_DURATION = 4000;
/** Long enough to read the words and reach the button. */
const ACTION_DURATION = 6000;

const toastVariants = tv({
  base: 'w-full max-w-md flex-row items-center gap-3 self-center bg-foreground',
  variants: {
    // The status is the mark beside the words; the surface is the same for every one.
    variant: {
      default: '',
      destructive: '',
      success: '',
    },
  },
  defaultVariants: {
    variant: 'default',
  },
});

/**
 * A filled disc with a check or an exclamation, drawn from views as the Checkbox tick is:
 * the package carries no icon set, and a web consumer need not bundle an SVG renderer.
 * The disc is ringed in the bar's ink, so its edge reads on the inverse surface even
 * where the status colour is close to it, as a light green is on a light bar.
 */
function StatusMark({ variant }: { variant: 'destructive' | 'success' }) {
  const visual = useVisualTokens();
  const success = variant === 'success';
  const ink = success ? 'border-success-foreground' : 'bg-destructive-foreground';
  return (
    <View
      aria-hidden
      className={cn(
        'h-5 w-5 items-center justify-center rounded-full border-background',
        success ? 'bg-success' : 'bg-destructive'
      )}
      style={{ borderWidth: visual.borderWidthHairline * 1.5 }}
    >
      {success ? (
        <CheckGlyph size={12} className={ink} />
      ) : (
        <View className="items-center gap-0.5">
          <View className={cn('h-2 w-0.5 rounded-full', ink)} />
          <View className={cn('h-0.5 w-0.5 rounded-full', ink)} />
        </View>
      )}
    </View>
  );
}

const DISMISS_ACTIONS = [{ name: 'dismiss', label: 'Dismiss' }];

function readAgentRunning() {
  return isAgentRunning();
}

export interface ToastProps extends ViewProps, VariantProps<typeof toastVariants> {
  toast: ToastData;
  onDismiss: () => void;
  /**
   * Holds the dismiss timer, as while a finger is on the toast or the pointer over the
   * stack. It also holds while an agent's `act` call runs. @default false
   */
  paused?: boolean;
  /**
   * Draws the surface without its words, as a toast waiting behind another does; its
   * timer, announcement and agent status carry on. @default false
   */
  concealed?: boolean;
}

function Toast({
  toast: toastData,
  onDismiss,
  paused = false,
  concealed = false,
  className,
  style,
  ...props
}: ToastProps) {
  const { title, description, variant = 'default', action } = toastData;
  const duration = toastData.duration ?? (action ? ACTION_DURATION : DEFAULT_DURATION);
  const visual = useVisualTokens();
  const colors = useThemeColors();
  // An agent reads what a step raised after the step; the toast must still be there.
  const agentRunning = useSyncExternalStore(
    subscribeAgentRunning,
    readAgentRunning,
    readAgentRunning
  );
  const held = paused || agentRunning;
  // A toast that stays until dismissed keeps a close button everywhere; one that leaves
  // on its own is swiped away on a phone, and the web, with no swipe, keeps the button.
  const closable = Platform.OS === 'web' || duration <= 0;

  // Restarts in full after a pause: a reader who stopped to look gets the whole time.
  useEffect(() => {
    if (duration > 0 && !held) {
      const timer = setTimeout(onDismiss, duration);
      return () => clearTimeout(timer);
    }
  }, [duration, onDismiss, held]);

  // A status, not a control: agents read it on any layer, as a screen reader hears it.
  useAgentControl({
    kind: 'status',
    label: title ?? description,
    ambient: true,
    read: () => toastState(toastData),
    actions: {
      dismiss: () => onDismiss(),
      ...(action
        ? {
            action: () => {
              action.onPress();
              onDismiss();
            },
          }
        : null),
    },
  });

  // Android and the web announce through the live region below; iOS has no live
  // regions, so it is told once, when the toast appears.
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    const message = [title, description].filter(Boolean).join('. ');
    if (message) AccessibilityInfo.announceForAccessibility(message);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per toast, by design
  }, []);

  // Only a failure interrupts; a confirmation waits for the screen reader to finish.
  const alert = variant === 'destructive';
  const padding = surfacePadding(visual, 'sm');
  return (
    <View
      // Announced where it appears, without moving focus. Set before the spread so a
      // caller can still override. Not itself one element, so its buttons stay reachable.
      role={alert ? 'alert' : 'status'}
      aria-live={alert ? 'assertive' : 'polite'}
      className={cn(toastVariants({ variant }), className)}
      style={[
        withoutClassOverrides(
          {
            minHeight: Math.max(visual.controlHeightDefault, MIN_HEIGHT),
            borderRadius: surfaceRadius(visual, 'lg'),
            paddingVertical: Math.round(padding * 0.5),
            paddingLeft: padding,
            paddingRight: action || closable ? Math.round(padding * 0.5) : padding,
          },
          className
        ),
        shadowStyle(visual, colors, 'lg'),
        style,
      ]}
      {...props}
    >
      {concealed ? null : (
        <>
          {variant === 'default' ? null : <StatusMark variant={variant} />}
          <View
            // The words are one element, which a screen reader dismisses with a custom
            // action: iOS offers those only on an accessibility element, and a passing
            // toast has no close button on a phone.
            accessible
            accessibilityActions={DISMISS_ACTIONS}
            onAccessibilityAction={(event) => {
              if (event.nativeEvent.actionName === 'dismiss') onDismiss();
            }}
            className="min-w-0 flex-1 justify-center"
          >
            {title ? (
              <Text
                numberOfLines={1}
                className="font-medium text-background"
                style={typographyStyle(visual, 'label')}
              >
                {title}
              </Text>
            ) : null}
            {description ? (
              <Text
                numberOfLines={1}
                className={title ? 'text-background/75' : 'font-medium text-background'}
                style={typographyStyle(visual, title ? 'caption' : 'label')}
              >
                {description}
              </Text>
            ) : null}
          </View>
          {/* The toast registers its own `status` control with `action` and `dismiss`. */}
          <AgentHidden>
            {action ? (
              <Pressable
                onPress={() => {
                  action.onPress();
                  onDismiss();
                }}
                className="justify-center active:opacity-70"
                // As tall as a small control, reaching the touch minimum through its slop.
                style={{
                  minHeight: visual.controlHeightSm,
                  paddingHorizontal: visual.controlPaddingXSm,
                }}
                hitSlop={controlHitSlop(visual, 'sm')}
              >
                {/* The bar's own ink, not the primary colour: it reads on the inverse
                    surface whatever the theme's primary is. */}
                <Text
                  className="font-semibold text-background"
                  style={typographyStyle(visual, 'label')}
                >
                  {action.label}
                </Text>
              </Pressable>
            ) : null}
            {closable ? (
              <Pressable
                accessibilityLabel="Dismiss"
                onPress={onDismiss}
                // 44 px everywhere, since hitSlop does nothing on the web; the negative margin
                // keeps the bar as compact as a 32 px button would.
                hitSlop={2}
                className="-my-1.5 h-11 w-11 items-center justify-center rounded-full active:opacity-70"
              >
                <CrossGlyph size={12} className="bg-background" />
              </Pressable>
            ) : null}
          </AgentHidden>
        </>
      )}
    </View>
  );
}

export interface ToastContainerProps extends ViewProps {
  /**
   * The edge toasts come from. At the bottom they sit above WhileUI's `BottomNav`,
   * `FloatingBottomNav`, `TabBar`, `DockedInput` or `Chat` composer along that edge, and above the
   * keyboard while it is open, whichever reaches higher. On the web from 768 points wide
   * they stack in that edge's right-hand corner. @default 'bottom'
   */
  position?: 'top' | 'bottom';
  /**
   * At the bottom: how far up from the edge a bar of the app's own reaches, in points, so
   * toasts sit above it. Only for a bar not built from WhileUI; WhileUI's bars report
   * themselves. @default 0
   */
  offset?: number;
}

interface Size {
  width: number;
  height: number;
}

interface ToastContainerItemProps {
  toast: ToastData;
  dismiss: (id: string) => void;
  /** 0 for the newest toast, 1 for the one behind it, and so on. */
  depth: number;
  /** How far from the edge this toast sits in the stack, in points. */
  lift: number;
  /** Laid out as a list with each toast whole, rather than peeking from behind. */
  expanded: boolean;
  edge: 'top' | 'bottom';
  /**
   * The front toast's size. One behind it takes this, so only its edge peeks out whatever
   * its own words; undefined when the toast is drawn whole.
   */
  clip?: Size;
  /** Reports the toast's own size while it is drawn whole. */
  onSize?: (id: string, size: Size) => void;
  /** Reports that focus moved into this toast. */
  onFocusIn: (id: string) => void;
  paused: boolean;
}

function ToastContainerItem({
  toast,
  dismiss,
  depth,
  lift,
  expanded,
  edge,
  clip,
  onSize,
  onFocusIn,
  paused,
}: ToastContainerItemProps) {
  const motion = useMotionPolicy();
  const animate = motion.animationsEnabled;
  const fast = motion.durations.fast;
  const normal = motion.durations.normal;
  // The policy's choice, so `mode="reduced"` and `mode="full"` hold over the system setting.
  const reduceMotion = motion.reanimatedReduceMotion;
  const [held, setHeld] = useState(false);
  const handleDismiss = useCallback(() => dismiss(toast.id), [dismiss, toast.id]);
  // -1 when the stack sits at the top, so "toward the edge" is up; 1 at the bottom.
  const toward = edge === 'top' ? -1 : 1;
  const front = depth === 0;
  // Past the visible few a toast has faded out, so it is out of reach even in the list.
  const shown = depth < STACK_VISIBLE && (front || expanded);

  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const stackY = useSharedValue(0);
  const stackScale = useSharedValue(1);
  const stackOpacity = useSharedValue(1);
  // 0 while the toast arrives, 1 once it rests: a rise from its edge and a fade in.
  const enter = useSharedValue(animate ? 0 : 1);

  // The entrance runs on the inner view like the stack does, never as a keyframe on the
  // outer one: on the web, Reanimated pins a view whose custom entering keyframe has
  // finished to the place it ended, and a pinned toast no longer follows its stack.
  useEffect(() => {
    // Once at rest it stays: a rerun eases 1 to 1.
    if (animate) {
      enter.set(
        withTiming(1, { duration: normal, easing: Easing.out(Easing.cubic), reduceMotion })
      );
    }
  }, [animate, enter, normal, reduceMotion]);

  // Behind toasts step away from the edge and, collapsed, shrink; past the visible few
  // they fade. An ease-out curve, not a spring: nothing overshoots its place.
  useEffect(() => {
    const y = -toward * lift;
    const scale = expanded ? 1 : 1 - Math.min(depth, STACK_VISIBLE) * STACK_SHRINK;
    const opacity = depth < STACK_VISIBLE ? 1 : 0;
    const ease = { duration: normal, easing: Easing.out(Easing.cubic), reduceMotion };
    stackY.set(animate ? withTiming(y, ease) : y);
    stackScale.set(animate ? withTiming(scale, ease) : scale);
    stackOpacity.set(animate ? withTiming(opacity, { duration: fast, reduceMotion }) : opacity);
  }, [
    animate,
    depth,
    expanded,
    fast,
    lift,
    normal,
    reduceMotion,
    stackOpacity,
    stackScale,
    stackY,
    toward,
  ]);

  const pan = usePanGesture({
    enabled: front,
    testID: 'toast-swipe',
    onBegin: () => {
      'worklet';
      scheduleOnRN(setHeld, true);
    },
    onUpdate: (event) => {
      'worklet';
      dragX.set(event.translationX);
      // Toward the edge it follows the finger; away from it, it gives a little and resists.
      const towardEdge = event.translationY * toward > 0;
      dragY.set(towardEdge ? event.translationY : event.translationY * 0.15);
    },
    onDeactivate: (event) => {
      'worklet';
      const outY =
        event.translationY * toward > SWIPE_DISTANCE || event.velocityY * toward > SWIPE_VELOCITY;
      const outX =
        Math.abs(event.translationX) > SWIPE_DISTANCE * 4 ||
        Math.abs(event.velocityX) > SWIPE_VELOCITY * 2;
      if (event.canceled || (!outY && !outX)) {
        const back = { duration: animate ? normal : 0, easing: Easing.out(Easing.cubic) };
        dragX.set(withTiming(0, back));
        dragY.set(withTiming(0, back));
        return;
      }
      const leave = { duration: fast };
      const done = () => {
        'worklet';
        scheduleOnRN(handleDismiss);
      };
      if (outY) dragY.set(withTiming(toward * 200, leave, done));
      else dragX.set(withTiming(Math.sign(event.translationX) * 480, leave, done));
    },
    onFinalize: () => {
      'worklet';
      scheduleOnRN(setHeld, false);
    },
  });

  const stackStyle = useAnimatedStyle(() => ({
    opacity: enter.get() * stackOpacity.get() * (1 - Math.min(Math.abs(dragX.get()) / 320, 1)),
    transform: [
      { translateX: dragX.get() },
      { translateY: dragY.get() + stackY.get() + (1 - enter.get()) * toward * ENTER_RISE },
      { scale: stackScale.get() },
    ],
  }));

  // Fades back toward its edge as it leaves. A built-in exit is safe on the web: the view
  // is gone once it ends.
  const exiting = !animate ? undefined : (edge === 'top' ? FadeOutUp : FadeOutDown).duration(fast);

  return (
    // Leaves on the outer view; the entrance, the swipe and the stack move the inner one,
    // so the exit animation never overwrites the gesture's transform.
    <Animated.View
      exiting={exiting}
      // Every toast sits at the edge; the stack moves each one away from it.
      className={cn('absolute left-0 right-0 items-center', edge === 'top' ? 'top-0' : 'bottom-0')}
      style={{ zIndex: STACK_VISIBLE + 1 - Math.min(depth, STACK_VISIBLE) }}
      pointerEvents={shown ? 'box-none' : 'none'}
      // A toast behind another has been announced; it is not read again until in front.
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      onFocus={() => onFocusIn(toast.id)}
    >
      <Animated.View className="w-full" style={stackStyle} pointerEvents="box-none">
        <GestureDetector gesture={pan}>
          <Toast
            toast={toast}
            onDismiss={handleDismiss}
            paused={held || paused}
            concealed={!shown}
            onLayout={
              onSize
                ? (event) => {
                    const { width, height } = event.nativeEvent.layout;
                    onSize(toast.id, { width, height });
                  }
                : undefined
            }
            // Behind, the front toast's size, clipped: only an edge of each shows.
            style={
              clip && clip.height > 0
                ? { width: clip.width, height: clip.height, overflow: 'hidden' }
                : undefined
            }
          />
        </GestureDetector>
      </Animated.View>
    </Animated.View>
  );
}

export function ToastContainer({
  position = 'bottom',
  offset = 0,
  className,
  style,
  onPointerEnter,
  onPointerLeave,
  onFocus,
  onBlur,
  onKeyDown,
  ...props
}: ToastContainerProps) {
  const { toasts, dismiss } = useToast();
  const visual = useVisualTokens();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const chrome = useBottomChromeHeight();
  const keyboard = useKeyboardHeight();
  const [sizes, setSizes] = useState<Record<string, Size>>({});
  const [hovered, setHovered] = useState(false);
  // The toast holding keyboard focus. A browser fires no blur when the focused element is
  // removed, so focus counts only while its toast is still here.
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const focused = focusedId !== null && toasts.some((toast) => toast.id === focusedId);

  // A desktop browser: a corner, and a stack that opens into a list to be read.
  const wide = Platform.OS === 'web' && windowWidth >= WIDE_BREAKPOINT;
  // Someone reading or reaching for a toast: every one in the stack holds its timer.
  const attended = hovered || focused;
  const expanded = wide && attended;

  // The container is absolutely positioned at the screen edge, so it clears the status
  // bar, the home indicator, the app's bottom bar and the keyboard itself.
  const edgeInset =
    position === 'top'
      ? { paddingTop: insets.top + GAP }
      : { paddingBottom: Math.max(insets.bottom, chrome, keyboard, offset) + GAP };

  const ids = toasts.map((toast) => toast.id).join(' ');
  const handleSize = useCallback(
    (id: string, size: Size) =>
      setSizes((prev) => {
        const known = prev[id];
        if (known && known.width === size.width && known.height === size.height) return prev;
        // Keep only the toasts still here.
        const live = new Set(ids.split(' '));
        const next: Record<string, Size> = {};
        for (const key of Object.keys(prev)) if (live.has(key)) next[key] = prev[key];
        next[id] = size;
        return next;
      }),
    [ids]
  );

  const front = toasts[toasts.length - 1];
  const frontSize = (front && sizes[front.id]) || { width: 0, height: 0 };
  // Each toast's height, newest first; one not yet measured is taken to be the front's.
  const heights = toasts.map((toast) => sizes[toast.id]?.height || frontSize.height).reverse();
  const visible = Math.min(toasts.length, STACK_VISIBLE);
  // Expanded, each toast sits past the whole of every one in front of it.
  const listOffsets = heights.map((_, depth) =>
    heights.slice(0, depth).reduce((sum, height) => sum + height + GAP, 0)
  );
  const stackHeight = !toasts.length
    ? 0
    : expanded
      ? listOffsets[visible - 1] + heights[visible - 1]
      : frontSize.height + (visible - 1) * STACK_PEEK;

  return (
    <View
      className={cn(
        'absolute z-50 py-2',
        wide ? 'right-0' : 'left-0 right-0',
        position === 'top' ? 'top-0' : 'bottom-0',
        className
      )}
      style={[
        withoutClassOverrides({ paddingHorizontal: visual.surfacePaddingSm }, className),
        wide ? { width: WIDE_WIDTH + visual.surfacePaddingSm * 2 } : null,
        edgeInset,
        style,
      ]}
      pointerEvents="box-none"
      {...props}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        setHovered(true);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        setHovered(false);
      }}
      // Focus moving between two toasts blurs one and focuses the next in one batch; the
      // toast it lands in reports itself.
      onFocus={onFocus}
      onBlur={(event) => {
        onBlur?.(event);
        setFocusedId(null);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.nativeEvent.key === 'Escape' && front) dismiss(front.id);
      }}
    >
      {/* The swipe needs a gesture root of its own: the container floats over the app,
          outside whatever root the app's screens have. The cap is wider than any phone,
          so it only engages on tablets and the web. */}
      <GestureHandlerRootView
        className={wide ? 'w-full' : 'w-full max-w-md self-center'}
        style={{ height: stackHeight }}
        // In a desktop corner the stack's whole box is the hover target, the gaps between
        // open toasts included, so moving from one toast to the next keeps it open.
        pointerEvents={wide ? 'auto' : 'box-none'}
      >
        {toasts.map((toast, index) => {
          const depth = toasts.length - 1 - index;
          const whole = depth === 0 || expanded;
          return (
            <ToastContainerItem
              key={toast.id}
              toast={toast}
              dismiss={dismiss}
              depth={depth}
              lift={expanded ? listOffsets[depth] : Math.min(depth, STACK_VISIBLE) * STACK_PEEK}
              expanded={expanded}
              edge={position}
              clip={whole ? undefined : frontSize}
              onSize={whole ? handleSize : undefined}
              onFocusIn={setFocusedId}
              paused={attended}
            />
          );
        })}
      </GestureHandlerRootView>
    </View>
  );
}

export { Toast, toastVariants };
