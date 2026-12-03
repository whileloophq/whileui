import * as React from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import * as SelectPrimitive from '@rn-primitives/select';
import { useAgentButton } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import type { FrostedSurfaceProps } from '../../parts/frosted-surface';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { useMotionPolicy } from '../../lib/motion-policy';
import { typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';
import { useVisualTokens } from '../../lib/visual-tokens';

// What every Select file shares: the prop contracts, the small parts that render the same
// on every platform, the trigger's id, and the context the list uses to tell a sheet row
// from a popover row. The trigger, the content and the item have a native and a web
// implementation beside this file.

/** A list longer than this offers search in the sheet without being asked. */
export const SEARCH_THRESHOLD = 12;

export type SelectOption = SelectPrimitive.Option;

export type SelectTriggerRef = SelectPrimitive.TriggerRef;

export interface SelectProps {
  defaultValue?: SelectOption;
  /**
   * The chosen option. `null` keeps the Select controlled with nothing chosen, so the
   * placeholder shows again after a form reset; `undefined` leaves it uncontrolled.
   */
  value?: SelectOption | null;
  /** Called with the chosen option, its `label` that of the item chosen. */
  onValueChange?: (option: SelectOption | undefined) => void;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  children: React.ReactNode;
}

export interface SelectTriggerProps extends Omit<
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>,
  'style'
> {
  className?: string;
  'aria-invalid'?: boolean;
  /**
   * Object form only. On web this primitive is merged through a Slot that spreads
   * `style`, which cannot carry a state callback — a function silently becomes `{}` and
   * every style is lost. Rejecting it at compile time is the honest contract, and it is
   * the same on both platforms so the API does not diverge.
   */
  style?: StyleProp<ViewStyle>;
}

export interface SelectValueProps {
  className?: string;
  placeholder?: string;
}

export interface SelectContentProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>, FrostedSurfaceProps {
  className?: string;
  portalHost?: string;
  insets?: { top?: number; bottom?: number; left?: number; right?: number };
  /**
   * Web only. `popper` floats the list at the trigger; `item-aligned` lines the chosen
   * option up with it, as a browser's own `<select>` does. A phone shows a sheet and a
   * tablet a popper whichever is set.
   * @default 'popper'
   */
  position?: 'popper' | 'item-aligned';
  /**
   * A search field above the options, in the sheet a phone shows. On by itself past
   * twelve options; pass `true` or `false` to decide. The web list has typeahead instead.
   */
  searchable?: boolean;
  /** @default 'Search' */
  searchPlaceholder?: string;
  /** Shown when the search matches nothing. @default 'No results' */
  emptyText?: string;
  /**
   * The list's accessible name, such as the field's label: the sheet's on native, the
   * listbox's on web. Without it the web listbox is named by its trigger.
   */
  label?: string;
}

export interface SelectItemProps extends Omit<
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>,
  'style'
> {
  className?: string;
  children?: React.ReactNode;
  /** Object form only — see `SelectTriggerProps.style`. */
  style?: StyleProp<ViewStyle>;
}

export interface SelectItemIconProps {
  className?: string;
  children?: React.ReactNode;
}

export interface SelectGroupProps extends React.ComponentPropsWithoutRef<
  typeof SelectPrimitive.Group
> {
  className?: string;
}

export interface SelectLabelProps extends React.ComponentPropsWithoutRef<
  typeof SelectPrimitive.Label
> {
  className?: string;
}

export interface SelectSeparatorProps extends React.ComponentPropsWithoutRef<
  typeof SelectPrimitive.Separator
> {
  className?: string;
}

/**
 * The id of the value's text, made by the root. On web the combobox and its listbox are
 * named by it, after the FormField's label when there is one: what the trigger shows.
 */
export const SelectValueIdContext = React.createContext<string | undefined>(undefined);

/**
 * Every item's label by its value, filled by the items as they render. The web primitive
 * reports a choice as `{ value, label: value }`, so the root looks the label up here.
 */
export const SelectLabelsContext = React.createContext<
  React.RefObject<Map<string, string>> | undefined
>(undefined);

/** The label of the item whose value this is, or the option's own label. */
export function labelFrom(
  labels: Map<string, string> | undefined,
  option: NonNullable<SelectOption>
): string {
  return labels?.get(option.value) ?? option.label;
}

/** Half a turn on open, on the motion curve; still when motion is reduced. */
export function useTurn(open: boolean) {
  const motion = useMotionPolicy();
  const interaction = useInteractionTokens();
  const turn = useSharedValue(open ? 1 : 0);
  React.useEffect(() => {
    turn.value = withTiming(open ? 1 : 0, {
      duration: motion.animationsEnabled ? interaction.motionFast : 0,
      reduceMotion: motion.reanimatedReduceMotion,
    });
  }, [interaction.motionFast, motion.animationsEnabled, motion.reanimatedReduceMotion, open, turn]);
  return useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.value * 180}deg` }] }));
}

/** Where the options are drawn: a sheet on a phone, a popover on a tablet or the web. */
/**
 * The trigger as an agent sees it: a `select` whose `press` opens the list, reporting the
 * current choice where the platform's context knows it (Radix keeps it on the web).
 */
export function useAgentSelectTrigger({
  label,
  disabled,
  openList,
}: {
  label: () => string | undefined;
  disabled?: boolean | null;
  openList: () => void;
}) {
  const { open, value } = SelectPrimitive.useRootContext();
  const labels = React.useContext(SelectLabelsContext);
  useAgentButton({
    kind: 'select',
    label,
    onPress: openList,
    disabled,
    read: () => ({
      ...(value?.value ? { value: labelFrom(labels?.current, value) } : null),
      expanded: open,
    }),
  });
}

/**
 * An open list's row as an agent sees it: an `option` whose `press` chooses it. Only while
 * the list is open, as a person reaches it: the web draws a closed list's rows too. The
 * row also enters its label in `SelectLabelsContext`.
 */
export function useAgentSelectOption({ value, label, disabled }: SelectItemProps) {
  const root = SelectPrimitive.useRootContext();
  const labels = React.useContext(SelectLabelsContext);
  React.useEffect(() => {
    const map = labels?.current;
    if (!map) return;
    map.set(value, label);
    return () => {
      if (map.get(value) === label) map.delete(value);
    };
  }, [labels, value, label]);
  useAgentButton({
    kind: 'option',
    label: () => label,
    onPress: root.open
      ? () => {
          root.onValueChange({ value, label });
          root.onOpenChange(false);
        }
      : undefined,
    disabled,
    read: () => (root.value?.value === value ? { selected: true } : {}),
  });
}

export const SelectPresentationContext = React.createContext<'sheet' | 'popover'>('popover');

export function SelectItemIcon({ className, children }: SelectItemIconProps) {
  return <View className={cn('items-center justify-center', className)}>{children}</View>;
}
SelectItemIcon.displayName = 'SelectItemIcon';

export const SelectLabel: ForwardRefComponent<SelectPrimitive.LabelRef, SelectLabelProps> =
  React.forwardRef(({ className, style: styleProp, ...props }, ref) => {
    const visual = useVisualTokens();
    return (
      <SelectPrimitive.Label
        ref={ref}
        className={cn('text-muted-foreground px-2 py-2', className)}
        style={StyleSheet.flatten([
          withoutClassOverrides(typographyStyle(visual, 'caption'), className),
          styleProp,
        ])}
        {...props}
      />
    );
  });
SelectLabel.displayName = 'SelectLabel';

export const SelectSeparator: ForwardRefComponent<
  SelectPrimitive.SeparatorRef,
  SelectSeparatorProps
> = React.forwardRef(({ className, ...props }, ref) => (
  <SelectPrimitive.Separator
    ref={ref}
    className={cn('bg-border -mx-1 my-1 h-px web:pointer-events-none', className)}
    {...props}
  />
));
SelectSeparator.displayName = 'SelectSeparator';
