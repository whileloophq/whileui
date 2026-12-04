import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { View, type GestureResponderEvent, type ViewProps } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { AgentSection, agentNameOf } from '../../lib/agent-control';
import { useDisclosure } from '../../behavior/disclosure';
import { cn } from '../../lib/cn';
import { composeEventHandlers, type AsChildElement } from '../../lib/compose-event-handlers';
import { Pressable, type PressableProps } from '../pressable';

interface CollapsibleContextValue {
  isOpen: boolean;
  toggle: () => void;
  disabled: boolean;
}

const CollapsibleContext = createContext<CollapsibleContextValue>({
  isOpen: false,
  toggle: () => {},
  disabled: false,
});

// The trigger's words, which name the disclosure for agents; a ref, so naming it
// re-renders nothing. Not part of `useCollapsible`.
// The trigger's name, set once it renders: the disclosure is called by it, and the
// content is the section a step names after it.
interface TriggerName {
  get: () => string | undefined;
  set: (name: string | undefined) => void;
}
const CollapsibleNameContext = createContext<TriggerName | null>(null);

function createTriggerName(): TriggerName {
  let name: string | undefined;
  return {
    get: () => name,
    set: (next) => {
      name = next;
    },
  };
}

export function useCollapsible() {
  return useContext(CollapsibleContext);
}

export interface CollapsibleProps extends ViewProps {
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export interface CollapsibleTriggerProps extends PressableProps {
  className?: string;
  asChild?: boolean;
}

export interface CollapsibleContentProps extends ViewProps {
  className?: string;
  /**
   * Keep the content mounted while closed, so its state survives closing. Closed, it takes
   * no touches, is hidden from screen readers, and leaves the layout and the Tab order
   * once its fade has finished. @default false
   */
  forceMount?: boolean;
}

function Collapsible({
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  disabled = false,
  className,
  children,
  ...props
}: CollapsibleProps) {
  const [triggerName] = useState(createTriggerName);
  const disclosure = useDisclosure({
    open: controlledOpen,
    defaultOpen,
    onOpenChange,
    disabled,
    label: triggerName.get,
    inPlace: true,
  });
  const { open: isOpen, toggle } = disclosure;
  const contextValue = useMemo(() => ({ isOpen, toggle, disabled }), [disabled, isOpen, toggle]);

  return (
    <CollapsibleContext.Provider value={contextValue}>
      <CollapsibleNameContext.Provider value={triggerName}>
        <View className={cn(className)} {...props}>
          {children}
        </View>
      </CollapsibleNameContext.Provider>
    </CollapsibleContext.Provider>
  );
}

function CollapsibleTrigger({
  className,
  children,
  asChild,
  onPress,
  ...props
}: CollapsibleTriggerProps) {
  const { isOpen, toggle, disabled } = useContext(CollapsibleContext);
  const triggerName = useContext(CollapsibleNameContext);
  const name = agentNameOf({ ...props, children });
  useEffect(() => {
    triggerName?.set(name);
  }, [name, triggerName]);

  const handlePress = (e: GestureResponderEvent) => {
    onPress?.(e);
    toggle();
  };

  // `asChild` gives the child the press and the state; wrapping it in another Pressable,
  // as this once did, put one control inside another.
  if (asChild && React.isValidElement(children)) {
    const child = children as AsChildElement;
    return React.cloneElement(child, {
      ...props,
      className: cn(child.props.className, className),
      onPress: composeEventHandlers(child.props.onPress, handlePress),
      disabled,
      'aria-expanded': isOpen,
    } as Partial<PressableProps>);
  }

  return (
    <Pressable
      className={cn(className)}
      onPress={handlePress}
      disabled={disabled}
      aria-expanded={isOpen}
      feedback="default"
      {...props}
    >
      {children}
    </Pressable>
  );
}

const collapsedStyle = { display: 'none' } as const;

function CollapsibleContent({
  className,
  children,
  forceMount,
  style,
  ...props
}: CollapsibleContentProps) {
  const { isOpen } = useContext(CollapsibleContext);
  const triggerName = useContext(CollapsibleNameContext);
  const opacity = useSharedValue(isOpen ? 1 : 0);
  // Mounted but closed content leaves the layout once its fade ends, and comes back in the
  // render that opens it, so the fade in has something to show.
  const [collapsed, setCollapsed] = useState(!isOpen);
  const [prevOpen, setPrevOpen] = useState(isOpen);
  if (prevOpen !== isOpen) {
    setPrevOpen(isOpen);
    if (isOpen) setCollapsed(false);
  }
  const latest = useRef(0);

  React.useEffect(() => {
    latest.current += 1;
    const run = latest.current;
    // Only the latest fade may collapse it, so a close that an open interrupted never does.
    const collapseIfLatest = () => {
      if (latest.current === run) setCollapsed(true);
    };
    opacity.value = withTiming(
      isOpen ? 1 : 0,
      { duration: 200, easing: Easing.inOut(Easing.ease) },
      (finished) => {
        'worklet';
        if (finished && !isOpen) scheduleOnRN(collapseIfLatest);
      }
    );
  }, [isOpen, opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!isOpen && !forceMount) return null;

  return (
    <Animated.View
      className={cn(className)}
      {...props}
      // Closed, a mounted panel is invisible, so it must not take touches or be read out.
      pointerEvents={isOpen ? props.pointerEvents : 'none'}
      aria-hidden={isOpen ? props['aria-hidden'] : true}
      importantForAccessibility={isOpen ? props.importantForAccessibility : 'no-hide-descendants'}
      // The collapse goes after the caller's style: a closed panel must not show again.
      style={[animatedStyle, style, !isOpen && collapsed ? collapsedStyle : null]}
    >
      {/* Named after its trigger, as a step that opens it names it: `Show fees > Fee note`. */}
      <AgentSection label={triggerName?.get}>{children}</AgentSection>
    </Animated.View>
  );
}

Collapsible.displayName = 'Collapsible';
CollapsibleTrigger.displayName = 'CollapsibleTrigger';
CollapsibleContent.displayName = 'CollapsibleContent';

export { Collapsible, CollapsibleTrigger, CollapsibleContent };
