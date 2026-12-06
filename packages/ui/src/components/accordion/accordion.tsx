import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';
import { View, type ViewProps } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import {
  AgentChoiceSection,
  AgentChoicesProvider,
  agentNameOf,
  useAgentChoice,
  useAgentChoiceGroup,
} from '../../lib/agent-control';
import { plainTextChildren } from '../../lib/node-text';
import { cn } from '../../lib/cn';
import { composeEventHandlers } from '../../lib/compose-event-handlers';
import { useMotionPolicy } from '../../lib/motion-policy';
import { Pressable, type PressableProps } from '../pressable';
import { Text } from '../text';

type AccordionType = 'single' | 'multiple';

interface AccordionContextValue {
  type: AccordionType;
  value: string[];
  onValueChange: (itemValue: string) => void;
  collapsible: boolean;
}

const AccordionContext = createContext<AccordionContextValue>({
  type: 'single',
  value: [],
  onValueChange: () => {},
  collapsible: true,
});

interface AccordionItemContextValue {
  value: string;
  isOpen: boolean;
}

const AccordionItemContext = createContext<AccordionItemContextValue>({
  value: '',
  isOpen: false,
});

export interface AccordionProps extends ViewProps {
  /** Names the accordion group for agent actions; each header names its own section. */
  'aria-label'?: string;
  type?: AccordionType;
  defaultValue?: string | string[];
  collapsible?: boolean;
  className?: string;
}

export interface AccordionItemProps extends ViewProps {
  value: string;
  className?: string;
}

export interface AccordionTriggerState {
  /** Whether this item's panel is open. */
  open: boolean;
}

export interface AccordionTriggerProps extends Omit<PressableProps, 'children'> {
  className?: string;
  /**
   * The header's content, beside the open/closed sign. A function of `{ open }` draws the
   * whole header, its own sign included, and the built-in one is left out.
   */
  children?: React.ReactNode | ((state: AccordionTriggerState) => React.ReactNode);
}

export interface AccordionContentProps extends ViewProps {
  className?: string;
}

function Accordion({
  type = 'single',
  defaultValue,
  collapsible = true,
  className,
  children,
  'aria-label': ariaLabel,
  accessibilityLabel,
  ...props
}: AccordionProps) {
  // The name is the agents' alone. On the root, a view with no role, the web names nothing
  // and Android reads it as one more description; each header names its own section.
  const label = ariaLabel ?? accessibilityLabel;
  const [value, setValue] = useState<string[]>(() => {
    if (!defaultValue) return [];
    return Array.isArray(defaultValue) ? defaultValue : [defaultValue];
  });

  const onValueChange = useCallback(
    (itemValue: string) => {
      setValue((prev) => {
        if (type === 'single') {
          if (prev.includes(itemValue) && collapsible) return [];
          if (prev.includes(itemValue)) return prev;
          return [itemValue];
        }
        if (prev.includes(itemValue)) return prev.filter((v) => v !== itemValue);
        return [...prev, itemValue];
      });
    },
    [type, collapsible]
  );
  const contextValue = useMemo(
    () => ({ type, value, onValueChange, collapsible }),
    [collapsible, onValueChange, type, value]
  );
  // `toggle`, as a press on a header does: opens it, or closes it when it may close.
  const choices = useAgentChoiceGroup({
    kind: 'accordion',
    label: () => label,
    value,
    multiple: true,
    choose: onValueChange,
    opensInPlace: true,
  });

  return (
    <AccordionContext.Provider value={contextValue}>
      <View className={cn('w-full', className)} {...props}>
        <AgentChoicesProvider value={choices}>{children}</AgentChoicesProvider>
      </View>
    </AccordionContext.Provider>
  );
}

function AccordionItem({ value, className, children, ...props }: AccordionItemProps) {
  const { value: selectedValues } = useContext(AccordionContext);
  const isOpen = selectedValues.includes(value);
  const contextValue = useMemo(() => ({ value, isOpen }), [isOpen, value]);

  return (
    <AccordionItemContext.Provider value={contextValue}>
      <View className={cn('border-b border-border', className)} {...props}>
        {children}
      </View>
    </AccordionItemContext.Provider>
  );
}

function AccordionTrigger({ className, children, onPress, ...props }: AccordionTriggerProps) {
  const { onValueChange } = useContext(AccordionContext);
  const { value, isOpen } = useContext(AccordionItemContext);
  const customHeader = typeof children === 'function';
  const drawn = customHeader ? children({ open: isOpen }) : children;
  const label = plainTextChildren(drawn);
  const content = label !== undefined ? <Text className="text-foreground">{label}</Text> : drawn;
  useAgentChoice({
    id: value,
    label: agentNameOf({ ...props, children: drawn }),
    disabled: Boolean(props.disabled),
  });

  // `aria-expanded` tells a screen reader whether its panel is open.
  // The pattern also wraps each header in a heading, but its level belongs to the page,
  // which a library cannot know, and a wrong level misleads more than none.
  return (
    <Pressable
      className={cn('flex flex-row items-center justify-between py-4', className)}
      aria-expanded={isOpen}
      feedback="default"
      {...props}
      // After the spread: a caller's `onPress` runs before the toggle instead of replacing it.
      onPress={composeEventHandlers(onPress, () => onValueChange(value))}
    >
      {customHeader ? (
        content
      ) : (
        <>
          {content}
          <View
            aria-hidden
            className={cn(
              'border-foreground h-2 w-2 rotate-45 border-b-2 border-r-2 transition-transform',
              isOpen && 'rotate-[225deg]'
            )}
          />
        </>
      )}
    </Pressable>
  );
}

function AccordionContent({ className, children, style, ...props }: AccordionContentProps) {
  const { value, isOpen } = useContext(AccordionItemContext);
  const motion = useMotionPolicy();
  const opacity = useSharedValue(isOpen ? 1 : 0);

  React.useEffect(() => {
    opacity.value = withTiming(isOpen ? 1 : 0, {
      duration: motion.durations.normal,
      easing: Easing.inOut(Easing.ease),
      reduceMotion: motion.reanimatedReduceMotion,
    });
  }, [isOpen, opacity, motion.durations.normal, motion.reanimatedReduceMotion]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!isOpen) return null;

  return (
    <Animated.View
      className={cn('pb-4 overflow-hidden', className)}
      {...props}
      style={[animatedStyle, style]}
    >
      <AgentChoiceSection id={value}>{children}</AgentChoiceSection>
    </Animated.View>
  );
}

Accordion.displayName = 'Accordion';
AccordionItem.displayName = 'AccordionItem';
AccordionTrigger.displayName = 'AccordionTrigger';
AccordionContent.displayName = 'AccordionContent';

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
