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
import { cn } from '../../lib/cn';
import { composeEventHandlers } from '../../lib/compose-event-handlers';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { Pressable, type PressableProps } from '../pressable';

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
  type?: AccordionType;
  defaultValue?: string | string[];
  collapsible?: boolean;
  className?: string;
}

export interface AccordionItemProps extends ViewProps {
  value: string;
  className?: string;
}

export interface AccordionTriggerProps extends Omit<PressableProps, 'children'> {
  className?: string;
  children?: React.ReactNode;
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
  ...props
}: AccordionProps) {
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
    label: () => props['aria-label'] ?? props.accessibilityLabel,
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
  useAgentChoice({
    id: value,
    label: agentNameOf({ ...props, children }),
    disabled: Boolean(props.disabled),
  });

  // Says whether its panel is open; without `aria-expanded` nothing told a screen reader.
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
      {children}
      <View
        aria-hidden
        className={cn(
          'border-foreground h-2 w-2 rotate-45 border-b-2 border-r-2 transition-transform',
          isOpen && 'rotate-[225deg]'
        )}
      />
    </Pressable>
  );
}

function AccordionContent({ className, children, style, ...props }: AccordionContentProps) {
  const { value, isOpen } = useContext(AccordionItemContext);
  const interaction = useInteractionTokens();
  const opacity = useSharedValue(isOpen ? 1 : 0);

  React.useEffect(() => {
    opacity.value = withTiming(isOpen ? 1 : 0, {
      duration: interaction.motionNormal,
      easing: Easing.inOut(Easing.ease),
    });
  }, [isOpen, opacity, interaction.motionNormal]);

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
