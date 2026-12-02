// class-overrides: none -- a provider; it draws nothing of its own.
import React from 'react';
import { ToastContainer, ToastProvider, type ToastContainerProps } from '../../components/toast';
import { FontProvider, type FontFamilyMap } from '../../lib/font-context';
import { MotionProvider, type MotionMode } from '../../lib/motion-policy';
import { PortalHost } from '../../lib/portal';

export interface WhileUIProviderProps {
  /**
   * The app: its own providers and its navigator. A provider that content in a portal
   * reads, such as a query client, goes outside `WhileUIProvider` instead, so that a
   * `Select` or `Popover` drawn in the portal host can read it too.
   */
  children: React.ReactNode;
  /**
   * The font family registered for each weight class, as `FontProvider` takes it. Leave
   * it out to use the platform's font.
   */
  fonts?: FontFamilyMap;
  /** How much the interface moves, as `MotionProvider` takes it. @default 'system' */
  motion?: MotionMode;
  /** Props for the `ToastContainer` it renders, such as `position`. */
  toast?: ToastContainerProps;
}

/**
 * The root every WhileUI app sets up: fonts, the motion policy, toasts with their
 * container, and the host that portalled content draws in, in the order they need. Wrap
 * the app's navigator in it once.
 */
export function WhileUIProvider({ children, fonts, motion, toast }: WhileUIProviderProps) {
  const tree = (
    <MotionProvider mode={motion}>
      <ToastProvider>
        {children}
        <ToastContainer {...toast} />
        <PortalHost />
      </ToastProvider>
    </MotionProvider>
  );
  return fonts ? <FontProvider value={fonts}>{tree}</FontProvider> : tree;
}
