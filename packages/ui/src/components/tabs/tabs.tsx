import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { Platform, StyleSheet, type ViewProps } from 'react-native';
import * as TabsPrimitive from '@rn-primitives/tabs';
import {
  AgentChoiceSection,
  AgentChoicesProvider,
  agentNameOf,
  useAgentChoice,
  useAgentChoiceGroup,
} from '../../lib/agent-control';
import { plainTextChildren } from '../../lib/node-text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { tv } from '../../lib/tv';
import { Pressable, type PressableProps } from '../pressable';
import { Text, type TextProps } from '../text';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { controlHitSlop, typographyStyle } from '../../lib/recipes';
import { TAB_GROUP_ROLE } from '../../behavior/single-selection';

interface TabsContextValue {
  value: string;
  onValueChange: (value: string) => void;
  /** The root's name, which the tablist carries. */
  label?: string;
}

const TabsContext = createContext<TabsContextValue>({
  value: '',
  onValueChange: () => {},
});

/** Whether the trigger around a `TabsTriggerText` is the active tab. */
const TabsTriggerContext = createContext({ active: false });

const tabsTriggerVariants = tv({
  base: 'inline-flex items-center justify-center',
});

const tabsTriggerTextVariants = tv({
  base: 'font-medium',
  variants: {
    state: {
      active: 'text-foreground',
      inactive: 'text-muted-foreground',
    },
  },
  defaultVariants: {
    state: 'inactive',
  },
});

function getTabsListStyle(
  visual: ReturnType<typeof useVisualTokens>,
  colors: ReturnType<typeof useThemeColors>
) {
  const inset = Math.max(4, Math.round(visual.controlPaddingYSm * 0.5));
  return {
    borderRadius: visual.radiusXl,
    backgroundColor: colors.muted,
    padding: inset,
  };
}

function getTabsTriggerStyle(
  visual: ReturnType<typeof useVisualTokens>,
  colors: ReturnType<typeof useThemeColors>,
  active: boolean
) {
  return {
    minHeight: visual.controlHeightDefault,
    borderRadius: visual.radiusLg,
    paddingHorizontal: visual.controlPaddingXDefault,
    paddingVertical: visual.controlPaddingYDefault,
    borderWidth: active ? visual.borderWidthHairline : 0,
    borderColor: active ? colors.surfaceBorder : 'transparent',
    backgroundColor: active ? colors.surfaceElevated : 'transparent',
  };
}

export interface TabsProps extends ViewProps {
  /** Names the tab list for assistive technology and agent actions. */
  'aria-label'?: string;
  /** The tab shown first, before any choice. */
  defaultValue: string;
  /** The tab shown, when you hold the choice yourself. */
  value?: string;
  /**
   * Called with a tab's `value` when it is chosen. An agent looking for a control behind a
   * closed tab chooses that tab, and the one that was open again afterwards.
   */
  onValueChange?: (value: string) => void;
  /** Additional classes. */
  className?: string;
}

export interface TabsListProps extends ViewProps {
  className?: string;
}

export interface TabsTriggerProps extends PressableProps {
  value: string;
  /** Text labels are drawn as `TabsTriggerText`; elements are drawn as given. */
  children?: ReactNode;
  className?: string;
}

export type TabsTriggerTextProps = TextProps;

export interface TabsContentProps extends ViewProps {
  value: string;
  className?: string;
}

function Tabs({
  defaultValue,
  value: controlledValue,
  onValueChange,
  className,
  children,
  'aria-label': ariaLabel,
  accessibilityLabel,
  ...props
}: TabsProps) {
  // The name goes to the tablist: on the root, a view with no role, the web names nothing
  // and Android reads it as one more description.
  const label = ariaLabel ?? accessibilityLabel;
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = controlledValue ?? internalValue;

  const handleValueChange = useCallback(
    (newValue: string) => {
      // A web click reports twice — Radix selects on mousedown, the press on click — and
      // the second finds the value already set.
      if (newValue === value) return;
      setInternalValue(newValue);
      onValueChange?.(newValue);
    },
    [onValueChange, value]
  );
  const contextValue = useMemo(
    () => ({ value, onValueChange: handleValueChange, label }),
    [handleValueChange, label, value]
  );
  const choices = useAgentChoiceGroup({
    kind: 'tabs',
    label: () => label,
    value,
    choose: handleValueChange,
    opensInPlace: true,
  });

  // One Tab stop in the list, arrow keys between tabs, and panels labelled by their tab:
  // `@rn-primitives/tabs` (Radix on web), drawn here.
  return (
    <TabsContext.Provider value={contextValue}>
      <TabsPrimitive.Root
        value={value}
        onValueChange={handleValueChange}
        className={cn('w-full', className)}
        {...props}
      >
        <AgentChoicesProvider value={choices}>{children}</AgentChoicesProvider>
      </TabsPrimitive.Root>
    </TabsContext.Provider>
  );
}

function TabsList({ className, style, ...props }: TabsListProps) {
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const { label } = useContext(TabsContext);
  return (
    <TabsPrimitive.List
      aria-label={label}
      // The primitive sets `role="tablist"`, which wins over `accessibilityRole`: on iOS it
      // is cleared so the tab bar role reaches VoiceOver.
      {...(TAB_GROUP_ROLE === 'tabbar'
        ? { role: undefined, accessibilityRole: TAB_GROUP_ROLE }
        : null)}
      className={cn('flex flex-row items-center justify-center', className)}
      // Flattened: on web the primitive's Radix root spreads this into an object, and a style
      // array becomes numeric keys the browser rejects.
      style={StyleSheet.flatten([
        withoutClassOverrides(getTabsListStyle(visual, colors), className),
        style,
      ])}
      {...props}
    />
  );
}

function TabsTrigger({
  value: tabValue,
  children,
  className,
  disabled,
  style: styleProp,
  ...props
}: TabsTriggerProps) {
  const { value, onValueChange } = useContext(TabsContext);
  const isActive = value === tabValue;
  const trigger = useMemo(() => ({ active: isActive }), [isActive]);
  useAgentChoice({
    id: tabValue,
    label: agentNameOf({ ...props, children }),
    disabled: Boolean(disabled),
  });
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const tokenStyle = withoutClassOverrides(
    getTabsTriggerStyle(visual, colors, isActive),
    className
  );

  return (
    <TabsTriggerContext.Provider value={trigger}>
      <TabsPrimitive.Trigger value={tabValue} disabled={disabled ?? undefined} asChild>
        <Pressable
          className={cn(tabsTriggerVariants(), 'flex-1', className)}
          // The caller's style comes last, so it can change the geometry and fill set here.
          style={(state) => [
            tokenStyle,
            typeof styleProp === 'function' ? styleProp(state) : styleProp,
          ]}
          // The native primitive presses the tab itself. Its web trigger selects through
          // Radix's mouse and key handlers and passes no `onPress`, which the base needs
          // before it treats the tab as a control (focus ring, click, Space).
          onPress={Platform.OS === 'web' ? () => onValueChange(tabValue) : undefined}
          focusIndicator="inset"
          feedback="default"
          disabled={disabled}
          hitSlop={controlHitSlop(visual, 'default')}
          {...props}
        >
          {plainTextChildren(children) !== undefined ? (
            <TabsTriggerText>{children}</TabsTriggerText>
          ) : (
            children
          )}
        </Pressable>
      </TabsPrimitive.Trigger>
    </TabsTriggerContext.Provider>
  );
}

/**
 * A tab's label, in the foreground when its tab is active and muted when not. The colour
 * comes from the trigger, because the trigger is a view and its text cannot inherit it.
 */
function TabsTriggerText({ className, style, ...props }: TabsTriggerTextProps) {
  const { active } = useContext(TabsTriggerContext);
  const visual = useVisualTokens();
  return (
    <Text
      className={cn(tabsTriggerTextVariants({ state: active ? 'active' : 'inactive' }), className)}
      style={[withoutClassOverrides(typographyStyle(visual, 'label'), className), style]}
      numberOfLines={1}
      {...props}
    />
  );
}

function TabsContent({ value: tabValue, className, children, ...props }: TabsContentProps) {
  return (
    <TabsPrimitive.Content value={tabValue} className={cn('mt-2', className)} {...props}>
      <AgentChoiceSection id={tabValue}>{children}</AgentChoiceSection>
    </TabsPrimitive.Content>
  );
}

Tabs.displayName = 'Tabs';
TabsList.displayName = 'TabsList';
TabsTrigger.displayName = 'TabsTrigger';
TabsTriggerText.displayName = 'TabsTriggerText';
TabsContent.displayName = 'TabsContent';

export {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsTriggerText,
  TabsContent,
  tabsTriggerVariants,
  tabsTriggerTextVariants,
};
