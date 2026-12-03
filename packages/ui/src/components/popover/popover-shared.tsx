import * as React from 'react';
import type * as PopoverPrimitive from '@rn-primitives/popover';
import type { FrostedSurfaceProps } from '../../parts/frosted-surface';
import type { OverlayInsets } from '../../lib/overlay-insets';

// What every Popover file shares: the prop contracts and the trigger's id. The content has
// a native and a web implementation beside this file.

export interface PopoverProps {
  onOpenChange?: (open: boolean) => void;
  children: React.ReactNode;
}

export interface PopoverTriggerProps extends React.ComponentPropsWithoutRef<
  typeof PopoverPrimitive.Trigger
> {
  className?: string;
}

export interface PopoverContentProps
  extends React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>, FrostedSurfaceProps {
  className?: string;
  portalHost?: string;
  /**
   * Native only. Collision padding: the safe area plus a margin unless set, so the panel
   * never sits flush against an edge. The web popover ignores it.
   */
  insets?: Partial<OverlayInsets>;
}

export interface PopoverCloseProps extends React.ComponentPropsWithoutRef<
  typeof PopoverPrimitive.Close
> {
  className?: string;
}

/**
 * The trigger's id, made by the root. The trigger renders with it, and on web the dialog
 * is named by it unless the content has an `aria-label` or `aria-labelledby`. A trigger
 * given its own `nativeID` keeps that, and the content then needs a label of its own.
 */
export const PopoverTriggerIdContext = React.createContext<string | undefined>(undefined);
