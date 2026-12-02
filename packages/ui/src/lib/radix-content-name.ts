import { useCallback } from 'react';

// The DOM surface this needs. The package compiles without DOM types.
interface NamedElement {
  closest(selector: string): NamedElement | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  ownerDocument: { getElementById(id: string): unknown } | null;
}

export interface RadixContentName {
  /** The accessible name as text. Wins over `labelledBy`. */
  label?: string;
  /** Space-separated ids. Only those in the document when the content mounts are used. */
  labelledBy?: string;
}

/**
 * Web only: names the element Radix draws around an overlay's content, the `role="dialog"`
 * of a Popover or the `role="listbox"` of a Select. `@rn-primitives` hands Radix a fixed
 * allowlist of props that has no `aria-*`, and renders the caller's view one level inside
 * the element that carries the role, so a screen reader announced only "dialog" or
 * "listbox". Returns a ref for that inner view: when it mounts inside the role element,
 * the name goes on that element. React never sets these attributes on it, so it never
 * clears them. Reaching the element this way keeps the primitive's root, and its context,
 * as the one that owns the overlay.
 */
export function useRadixContentName(
  role: 'dialog' | 'listbox',
  { label, labelledBy }: RadixContentName
) {
  return useCallback(
    (node: unknown) => {
      const element = (node as Partial<NamedElement> | null)?.closest?.(`[role="${role}"]`);
      if (!element) return;
      if (label) {
        element.setAttribute('aria-label', label);
        element.removeAttribute('aria-labelledby');
        return;
      }
      element.removeAttribute('aria-label');
      // An id with no element names nothing, and axe flags the reference.
      const present = (labelledBy?.split(/\s+/) ?? []).filter(
        (id) => id && element.ownerDocument?.getElementById(id)
      );
      if (present.length > 0) element.setAttribute('aria-labelledby', present.join(' '));
      else element.removeAttribute('aria-labelledby');
    },
    [label, labelledBy, role]
  );
}
