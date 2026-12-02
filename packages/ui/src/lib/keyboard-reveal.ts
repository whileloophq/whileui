import { createContext, useContext, useEffect, type RefObject } from 'react';
import { Keyboard, Platform, type ScrollViewInstance, type ViewInstance } from 'react-native';

/** Scrolls a node of the nearest WhileUI scroll view to just above the on-screen keyboard. */
export type KeyboardReveal = (node: ViewInstance) => void;

/**
 * Provided by `KeyboardAwareScrollView` and `SheetContent`. The OS scrolls only a focused
 * field above the keyboard; what opens under a field, such as an autocomplete's
 * suggestions, asks for the same through this.
 */
export const KeyboardRevealContext = createContext<KeyboardReveal | null>(null);

/**
 * Keeps `node` above the keyboard while `active`, inside a scroll view that provides
 * `KeyboardRevealContext`. Returns the `onLayout` to put on the node: it reveals each time
 * the node's size changes, and again when the keyboard finishes showing, since a fast
 * typist fills the list before the keyboard has said how tall it is.
 */
export function useRevealAboveKeyboard(
  node: RefObject<ViewInstance | null>,
  active: boolean
): () => void {
  const reveal = useContext(KeyboardRevealContext);
  useEffect(() => {
    if (!active || !reveal) return;
    const shown = Keyboard.addListener('keyboardDidShow', () => {
      if (node.current) reveal(node.current);
    });
    return () => shown.remove();
  }, [active, reveal, node]);
  return () => {
    if (node.current) reveal?.(node.current);
  };
}

const GAP = 12;

/**
 * Scrolls `scrollView` down just far enough that `node` ends `GAP` points above whichever
 * comes first, the keyboard or the scroll view's own bottom edge, and not at all when it
 * already does. The bottom edge matters inside a surface that has lifted itself above the
 * keyboard, such as a sheet, where a footer sits between the list and the keyboard. React
 * Native's `scrollResponderScrollNativeHandleToKeyboard` assumes the scroll view starts at
 * the top of the screen, so under a header it stops short by the header's height; this
 * measures where the scroll view really is. Nothing happens on the web, where the browser
 * reveals the focused field itself.
 */
export function revealAboveKeyboard(scrollView: unknown, node: ViewInstance): void {
  if (Platform.OS === 'web') return;
  const view = scrollView as ScrollViewInstance | null | undefined;
  const content = view?.getInnerViewRef?.();
  if (!view || !content) return;
  const keyboardTop = Keyboard.metrics()?.screenY ?? Number.POSITIVE_INFINITY;
  view.measureInWindow((_vx, viewTop, _vw, viewHeight) => {
    node.measureInWindow((_x, nodeTop, _width, height) => {
      const overlap = revealOverlap({ nodeTop, height, viewTop, viewHeight, keyboardTop });
      if (overlap <= 0) return;
      node.measureLayout(content, (_lx, contentTop) => {
        // Where the content sits now, from where the node is in it and on screen.
        const offset = contentTop - (nodeTop - viewTop);
        view.scrollTo({ y: offset + overlap, animated: true });
      });
    });
  });
}

/**
 * How far `node` reaches past the lowest visible point of its scroll view, plus `GAP`:
 * the keyboard's top or the scroll view's bottom, whichever is higher. 0 or less when it
 * is already in view. All values are in window coordinates.
 */
export function revealOverlap({
  nodeTop,
  height,
  viewTop,
  viewHeight,
  keyboardTop,
}: {
  nodeTop: number;
  height: number;
  viewTop: number;
  viewHeight: number;
  keyboardTop: number;
}): number {
  const visibleBottom = Math.min(keyboardTop, viewTop + viewHeight);
  return nodeTop + height + GAP - visibleBottom;
}

interface FocusableNode extends ViewInstance {
  isFocused?: () => boolean;
}

/**
 * For a field that grows as its text does, such as a `Textarea`: returns the
 * `onContentSizeChange` that keeps the field's bottom, where the new line is, above the
 * keyboard. iOS scrolls the caret into view once, when the keyboard opens; a line added
 * after that went under the keyboard. Acts only while the field has focus, inside a
 * scroll view that provides `KeyboardRevealContext`, and calls the caller's handler too.
 */
export function useRevealWhileGrowing<E>(
  field: RefObject<FocusableNode | null>,
  onContentSizeChange?: (event: E) => void
): (event: E) => void {
  const reveal = useContext(KeyboardRevealContext);
  return (event: E) => {
    onContentSizeChange?.(event);
    const node = field.current;
    if (reveal && node?.isFocused?.()) reveal(node);
  };
}
