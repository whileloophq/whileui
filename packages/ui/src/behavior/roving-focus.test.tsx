import { Platform } from 'react-native';
import { renderHook } from '@testing-library/react-native';
import { rovingTabIndex, useRovingFocus } from './roving-focus';

/** Three DOM-like items that record focus, inside a container the hook queries. */
function fakeMenu() {
  const document = { activeElement: null as unknown };
  const items = ['Rename', 'Duplicate', 'Delete'].map((name) => {
    const item = {
      name,
      ownerDocument: document,
      focus: jest.fn(() => {
        document.activeElement = item;
      }),
      querySelectorAll: () => [],
    };
    return item;
  });
  const container = { ownerDocument: document, focus: jest.fn(), querySelectorAll: () => items };
  return { document, items, container };
}

function press(key: string) {
  return { nativeEvent: { key }, preventDefault: jest.fn() };
}

describe('useRovingFocus', () => {
  afterEach(() => jest.restoreAllMocks());

  it('moves focus with the arrows, wrapping, and jumps with Home and End on web', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const { result } = await renderHook(() => useRovingFocus('[role="menuitem"]', 'vertical'));
    const { document, items, container } = fakeMenu();
    (result.current.ref as { current: unknown }).current = container;
    const { onKeyDown } = result.current.keyboardProps!;
    const focused = () => (document.activeElement as { name: string } | null)?.name;

    result.current.focusFirst();
    expect(focused()).toBe('Rename');

    onKeyDown(press('ArrowDown'));
    expect(focused()).toBe('Duplicate');
    onKeyDown(press('ArrowUp'));
    onKeyDown(press('ArrowUp'));
    expect(focused()).toBe('Delete');
    onKeyDown(press('ArrowDown'));
    expect(focused()).toBe('Rename');
    onKeyDown(press('End'));
    expect(focused()).toBe('Delete');
    onKeyDown(press('Home'));
    expect(focused()).toBe('Rename');
    expect(items[0]!.focus).toHaveBeenCalled();
  });

  it('leaves other keys alone, so Tab and typing still work', async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    const { result } = await renderHook(() => useRovingFocus('[role="tab"]', 'horizontal'));
    (result.current.ref as { current: unknown }).current = fakeMenu().container;
    const tab = press('Tab');
    const down = press('ArrowDown');
    result.current.keyboardProps!.onKeyDown(tab);
    result.current.keyboardProps!.onKeyDown(down);
    expect(tab.preventDefault).not.toHaveBeenCalled();
    // A horizontal list ignores the vertical arrows.
    expect(down.preventDefault).not.toHaveBeenCalled();
  });

  it('attaches nothing on native, where screen readers move by swipe', async () => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const { result } = await renderHook(() => useRovingFocus('[role="tab"]', 'horizontal'));
    expect(result.current.keyboardProps).toBeNull();
    expect(rovingTabIndex(true)).toBeUndefined();
  });

  it('makes only the current item a Tab stop on web', () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    expect([rovingTabIndex(true), rovingTabIndex(false)]).toEqual([0, -1]);
  });
});
