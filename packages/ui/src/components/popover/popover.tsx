import * as React from 'react';
import type { GestureResponderEvent } from 'react-native';
import { useComposedRefs } from '@rn-primitives/hooks';
import * as PopoverPrimitive from '@rn-primitives/popover';
import { agentNameOf, useAgentButton } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import type { AsChildElement } from '../../lib/compose-event-handlers';
import { useDismissKeyboardOnOpen } from '../../lib/dismiss-keyboard-on-open';
import type { ForwardRefComponent } from '../../lib/ref-types';
import type { PressableProps } from '../pressable';
import { PopoverContent } from './popover-content';
import {
  PopoverTriggerIdContext,
  type PopoverCloseProps,
  type PopoverContentProps,
  type PopoverProps,
  type PopoverTriggerProps,
} from './popover-shared';

// The root, trigger and close render the same everywhere. The content is a panel in a
// native portal on iOS and Android and a Radix dialog on web: `popover-content.tsx` is the
// native file, its `.web.tsx` sibling the browser one. Metro and Vite pick the web file;
// tsc, Jest and the agent docs read the base.

function Popover({ onOpenChange, children }: PopoverProps) {
  const triggerId = React.useId();
  return (
    <PopoverTriggerIdContext.Provider value={triggerId}>
      <PopoverPrimitive.Root onOpenChange={onOpenChange}>{children}</PopoverPrimitive.Root>
    </PopoverTriggerIdContext.Provider>
  );
}

const PopoverTrigger: ForwardRefComponent<PopoverPrimitive.TriggerRef, PopoverTriggerProps> =
  React.forwardRef(({ className, asChild, children, ...props }, ref) => {
    const { open, onOpenChange, setTriggerPosition } = PopoverPrimitive.useRootContext();
    const triggerId = React.useContext(PopoverTriggerIdContext);
    const triggerRef = React.useRef<PopoverPrimitive.TriggerRef>(null);
    const composedRef = useComposedRefs(triggerRef, ref);
    useDismissKeyboardOnOpen(open, triggerRef, setTriggerPosition);

    const child =
      asChild && React.isValidElement(children)
        ? (children as AsChildElement & {
            props: Pick<PressableProps, 'disabled' | 'loading' | 'agentConfirm'>;
          })
        : null;
    const disabled = Boolean(props.disabled || child?.props.disabled);
    const busy = Boolean(child?.props.loading);
    const confirm = child?.props.agentConfirm;
    // The primitive renders a raw RN Pressable (or injects `aria-expanded` onto `asChild`,
    // which suppresses WhileUI's Pressable registration), so the trigger registers itself.
    useAgentButton({
      label: () => agentNameOf({ ...props, children }),
      disabled,
      busy,
      confirm,
      read: () => ({ expanded: open }),
      onPress: (event: GestureResponderEvent) => {
        child?.props.onPress?.(event);
        props.onPress?.(event);
        if (event.defaultPrevented) return;
        if (open) {
          if (triggerRef.current?.close) triggerRef.current.close();
          else onOpenChange(false);
        } else if (triggerRef.current?.open) {
          triggerRef.current.open();
        } else {
          onOpenChange(true);
        }
      },
    });

    return (
      <PopoverPrimitive.Trigger
        ref={composedRef}
        nativeID={triggerId}
        asChild={asChild}
        className={cn(className)}
        {...props}
      >
        {children}
      </PopoverPrimitive.Trigger>
    );
  });
PopoverTrigger.displayName = 'PopoverTrigger';

const PopoverClose: ForwardRefComponent<PopoverPrimitive.CloseRef, PopoverCloseProps> =
  React.forwardRef(({ className, asChild, children, ...props }, ref) => {
    const { onOpenChange } = PopoverPrimitive.useRootContext();
    // Without `asChild`, the primitive renders a raw RN Pressable; with `asChild`, the child
    // WhileUI Pressable registers itself.
    useAgentButton({
      label: () => agentNameOf({ ...props, children }),
      disabled: Boolean(props.disabled),
      onPress: asChild
        ? undefined
        : (event: GestureResponderEvent) => {
            props.onPress?.(event);
            onOpenChange(false);
          },
    });
    return (
      <PopoverPrimitive.Close ref={ref} asChild={asChild} className={cn(className)} {...props}>
        {children}
      </PopoverPrimitive.Close>
    );
  });
PopoverClose.displayName = 'PopoverClose';

export { Popover, PopoverTrigger, PopoverContent, PopoverClose };
export type { PopoverProps, PopoverTriggerProps, PopoverContentProps, PopoverCloseProps };
