// For apps routed with expo-router, an optional peer: install nothing more unless you import
// this entry. A navigator's own tab bar is not a WhileUI control, and a navigator keeps the
// screens it is not showing mounted; these two pieces make both what a person sees.

import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { useIsFocused, useNavigation, usePreventRemove } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { AgentHidden } from './lib/agent-control';
import { NAV_RAIL_BREAKPOINT, useNavLayout } from './lib/nav-layout';
import { holdToasts } from './lib/toast-hold';
import {
  DiscardChangesSheet,
  FormModalScreen,
  type FormModalScreenProps,
} from './blocks/layout/form-modal-screen';

/** One tab of the navigator. */
export interface RouterTab {
  /** The route's name, such as `index` or `friends`: the value the nav selects. */
  name: string;
  /** The screen's `title` option, or its name when it has none. */
  title: string;
}

export interface RouterTabs {
  /** Every tab, in the navigator's order. */
  tabs: RouterTab[];
  /** The route name of the tab showing: the nav's `value`. */
  value: string;
  /**
   * Goes to a tab as the navigator's own bar does: it emits `tabPress`, so a screen can stop
   * the switch or pop its stack to the top, then switches. The nav's `onValueChange`.
   */
  onValueChange: (name: string) => void;
}

/**
 * The navigator's tabs for WhileUI's `BottomNav`, `FloatingBottomNav` or `TabBar`, drawn as
 * the `Tabs` navigator's `tabBar`. The nav then follows the theme, and agents select a tab by
 * its route name, which the navigator's own bar does not let them do.
 */
export function tabsFromRouter({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: BottomTabBarProps): RouterTabs {
  const tabs = state.routes
    .filter((route) => {
      const options = descriptors[route.key]?.options as { href?: unknown } | undefined;
      return options?.href !== null;
    })
    .map((route) => {
      const options = descriptors[route.key]!.options;
      const label = typeof options.tabBarLabel === 'string' ? options.tabBarLabel : undefined;
      return {
        name: route.name,
        title: label ?? options.title ?? route.name,
      };
    });
  const value = state.routes[state.index]!.name;

  function onValueChange(name: string) {
    const route = state.routes.find((item) => item.name === name);
    if (!route) return;
    const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
    if (name !== value && !event.defaultPrevented) navigateToTab(route.key);
  }

  return { tabs, value, onValueChange };
}

function Focused({ children }: { children: ReactNode }) {
  return <AgentHidden hidden={!useIsFocused()}>{children}</AgentHidden>;
}

/**
 * Pass as each navigator's `screenLayout`. A navigator keeps the tab you left and the screen
 * under the one on top mounted; this hides their controls from agents, so an agent reaches
 * only the screen a person sees, and a label two screens share names one control.
 */
export function focusedScreenLayout({ children }: { children: ReactElement }): ReactElement {
  return <Focused>{children}</Focused>;
}

/**
 * Where the `Tabs` navigator puts its bar: `left` when the window has room for a `SideNav`,
 * `bottom` otherwise. Pass it as `screenOptions.tabBarPosition`, and draw the bar from
 * `useNavLayout()` with the same breakpoint, so the rail and its place agree.
 */
export function useTabBarPosition(breakpoint: number = NAV_RAIL_BREAKPOINT): 'left' | 'bottom' {
  return useNavLayout(breakpoint) === 'rail' ? 'left' : 'bottom';
}

/**
 * How long a saved route that has not unmounted keeps holding toasts: it stayed open, as
 * a save-and-continue form does, and nothing else will release them.
 */
const SAVED_HOLD_MS = 1000;

/** The navigation that tried to leave, held while the person decides. */
type LeaveAction = Parameters<
  NonNullable<Parameters<typeof usePreventRemove>[1]>
>[0]['data']['action'];

export interface FormModalRouteProps extends FormModalScreenProps {
  /**
   * Toasts raised by the save wait until the route has gone, so one thing moves at a time
   * and the toast is not missed behind the closing modal. False shows them as they are
   * raised, for an app that wants the toast with the save itself. @default true
   */
  holdToasts?: boolean;
}

/**
 * `FormModalScreen` as a route's whole screen. While `dirty`, leaving by any way at all
 * (Cancel, a swipe down, Android back, the browser's back) asks "Discard changes?"
 * first. `onClose` leaves the route, as `router.back()` does.
 *
 * `onSave` resolves once saved and rejects when it did not save, having shown why. While
 * it runs, Save is busy and a second tap does nothing. A saved form leaves with its input
 * still "dirty", and the router carries that leave out after `onSave` has resolved, so the
 * guard stays down from the save on. A rejection brings it back: the input is still
 * unsaved. A form that stays open after saving passes `dirty={false}` once its saved input
 * is the new baseline, and the guard is back for the next edit.
 *
 * A toast raised during the save, such as "Saved" after `router.back()`, waits until the
 * route has unmounted, so it appears once the modal has gone rather than while it slides
 * away. It shows at once when the save fails, and after a second when the route stays.
 */
export function FormModalRoute({
  dirty = false,
  onSave,
  holdToasts: holdsToasts = true,
  ...props
}: FormModalRouteProps) {
  const navigation = useNavigation<{ dispatch: (action: LeaveAction) => void }>();
  // `saving` while `onSave` runs; `saved` once it resolved, for the leave that follows.
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  // Saved and still here: once the form is clean again, its next edits are unsaved.
  if (saved && !dirty) setSaved(false);
  const [leaving, setLeaving] = useState<LeaveAction | null>(null);
  // Discarded: the guard turns off first, then the held leave goes out. Sent while the
  // guard is on, the leave would be caught again and the question come straight back.
  const [discarded, setDiscarded] = useState<LeaveAction | null>(null);
  usePreventRemove(dirty && !saving && !saved && discarded === null, ({ data }) =>
    setLeaving(data.action)
  );
  useEffect(() => {
    if (discarded) navigation.dispatch(discarded);
  }, [discarded, navigation]);

  // Unless `holdToasts` is false, toasts wait from Save until the route has gone.
  const toastHold = useRef<{ release: () => void; timer?: ReturnType<typeof setTimeout> }>(null);
  const releaseToasts = () => {
    const hold = toastHold.current;
    toastHold.current = null;
    clearTimeout(hold?.timer);
    hold?.release();
  };
  useEffect(() => releaseToasts, []);

  const save = onSave
    ? async () => {
        setSaving(true);
        releaseToasts();
        if (holdsToasts) toastHold.current = { release: holdToasts() };
        // A rejection goes on to the screen, which holds Save busy until it settles. The
        // form has said why it did not save; the guard is back on its input.
        try {
          await onSave();
          setSaved(true);
          const hold = toastHold.current;
          if (hold) hold.timer = setTimeout(releaseToasts, SAVED_HOLD_MS);
        } catch (error) {
          releaseToasts();
          throw error;
        } finally {
          setSaving(false);
        }
      }
    : undefined;

  return (
    <>
      {/* Cancel leaves the route, so the guard above asks; the screen need not. */}
      <FormModalScreen {...props} onSave={save} dirty={false} />
      <DiscardChangesSheet
        open={leaving !== null}
        onOpenChange={(open) => (open ? undefined : setLeaving(null))}
        onDiscard={() => setDiscarded(leaving)}
      />
    </>
  );
}
