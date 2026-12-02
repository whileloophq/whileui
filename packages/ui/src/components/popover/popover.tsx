import * as React from 'react';
import { useComposedRefs } from '@rn-primitives/hooks';
import * as PopoverPrimitive from '@rn-primitives/popover';
import { cn } from '../../lib/cn';
import { useDismissKeyboardOnOpen } from '../../lib/dismiss-keyboard-on-open';
import type { ForwardRefComponent } from '../../lib/ref-types';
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
  React.forwardRef(({ className, ...props }, ref) => {
    const { open, setTriggerPosition } = PopoverPrimitive.useRootContext();
    const triggerId = React.useContext(PopoverTriggerIdContext);
    const triggerRef = React.useRef<PopoverPrimitive.TriggerRef>(null);
    const composedRef = useComposedRefs(triggerRef, ref);
    useDismissKeyboardOnOpen(open, triggerRef, setTriggerPosition);
    return (
      <PopoverPrimitive.Trigger
        ref={composedRef}
        nativeID={triggerId}
        className={cn(className)}
        {...props}
      />
    );
  });
PopoverTrigger.displayName = 'PopoverTrigger';

const PopoverClose: ForwardRefComponent<PopoverPrimitive.CloseRef, PopoverCloseProps> =
  React.forwardRef(({ className, ...props }, ref) => (
    <PopoverPrimitive.Close ref={ref} className={cn(className)} {...props} />
  ));
PopoverClose.displayName = 'PopoverClose';

export { Popover, PopoverTrigger, PopoverContent, PopoverClose };
export type { PopoverProps, PopoverTriggerProps, PopoverContentProps, PopoverCloseProps };
