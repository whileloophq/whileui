import { I18nManager } from 'react-native';
import { act, fireEvent, render, screen } from '../../test/render';
import { DrawerMenu } from './drawer-menu';

const sections = [{ items: [{ key: 'history', label: 'History' }] }];

type Rendered = Awaited<ReturnType<typeof render>>;

/** The panel is the one animated view whose style carries a transform. */
function panelTranslateX(result: Rendered) {
  const [panel] = result.root!.queryAll((instance) => {
    const className = instance.props.className as unknown;
    return (
      typeof instance.type === 'string' &&
      typeof className === 'string' &&
      className.includes('relative overflow-hidden')
    );
  });
  if (!panel) {
    throw new Error('Drawer panel has no animated transform');
  }
  const style = panel.props.style as Array<{ transform?: { translateX?: unknown }[] }>;
  const transform = style.find((entry) => entry?.transform)?.transform;
  if (!transform) {
    throw new Error('Drawer panel has no translate transform');
  }
  const translate = transform[0];
  if (typeof translate.translateX !== 'number') {
    throw new Error('Drawer panel has no numeric translateX');
  }
  return translate.translateX;
}

describe('DrawerMenu', () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  // The rows past the list's first render batch were drawn but never reached the iOS
  // accessibility tree, so VoiceOver could not reach the later entries. A drawer is
  // short, so every row renders at once.
  it('renders every item at once, past the first virtualized batch', async () => {
    const many = [
      {
        title: 'Components',
        items: ['a', 'b', 'c', 'd'].map((k) => ({ key: k, label: `Item ${k}` })),
      },
      {
        title: 'Blocks',
        items: ['e', 'f', 'g', 'h', 'i', 'j', 'k'].map((k) => ({ key: k, label: `Item ${k}` })),
      },
    ];
    await render(<DrawerMenu open onOpenChange={jest.fn()} sections={many} />);
    expect(screen.getByRole('button', { name: 'Item k' })).toBeOnTheScreen();
  });

  // The active row was only tinted: a screen reader heard every row the same.
  it('marks the row of the screen showing as selected, and only that row', async () => {
    const items = [
      { key: 'history', label: 'History' },
      { key: 'settings', label: 'Settings' },
    ];
    await render(
      <DrawerMenu open onOpenChange={jest.fn()} sections={[{ items }]} value="settings" />
    );
    expect(screen.getByRole('button', { name: 'Settings' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'History' })).not.toBeSelected();
  });

  it('keeps navigation items in a scroll owner', async () => {
    const result = await render(<DrawerMenu open onOpenChange={jest.fn()} sections={sections} />);

    expect(result.root!.queryAll((instance) => instance.type === 'RCTScrollView')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'History' })).toBeOnTheScreen();
  });

  it('exits towards the leading edge, which is the right in RTL', async () => {
    jest.useFakeTimers();
    // The mocked style is read at render, and opening and closing set the progress in an
    // effect after it, so one more render shows where each animation is heading.
    const ltr = await render(<DrawerMenu open onOpenChange={jest.fn()} sections={sections} />);
    await ltr.rerender(<DrawerMenu open onOpenChange={jest.fn()} sections={sections} />);
    expect(panelTranslateX(ltr)).toBe(0);
    await ltr.rerender(<DrawerMenu open={false} onOpenChange={jest.fn()} sections={sections} />);
    await ltr.rerender(<DrawerMenu open={false} onOpenChange={jest.fn()} sections={sections} />);
    expect(panelTranslateX(ltr)).toBeLessThan(0);
    await ltr.unmount();

    jest.replaceProperty(I18nManager, 'isRTL', true);
    const rtl = await render(<DrawerMenu open onOpenChange={jest.fn()} sections={sections} />);
    await rtl.rerender(<DrawerMenu open={false} onOpenChange={jest.fn()} sections={sections} />);
    await rtl.rerender(<DrawerMenu open={false} onOpenChange={jest.fn()} sections={sections} />);
    expect(panelTranslateX(rtl)).toBeGreaterThan(0);
  });

  it('cancels a pending exit when reopened, and unmounts cleanly mid-exit', async () => {
    jest.useFakeTimers();
    const result = await render(<DrawerMenu open onOpenChange={jest.fn()} sections={sections} />);

    await result.rerender(<DrawerMenu open={false} onOpenChange={jest.fn()} sections={sections} />);
    await result.rerender(<DrawerMenu open onOpenChange={jest.fn()} sections={sections} />);
    await act(() => {
      jest.runAllTimers();
    });
    expect(screen.getByRole('button', { name: 'History' })).toBeOnTheScreen();

    await result.rerender(<DrawerMenu open={false} onOpenChange={jest.fn()} sections={sections} />);
    await result.unmount();
    expect(() => jest.runAllTimers()).not.toThrow();
  });

  it('ignores a dismiss request that arrives during its exit', async () => {
    jest.useFakeTimers();
    const onClose = jest.fn();
    const result = await render(<DrawerMenu open onOpenChange={onClose} sections={sections} />);
    await result.rerender(<DrawerMenu open={false} onOpenChange={onClose} sections={sections} />);
    const [modal] = result.root!.queryAll((instance) => instance.type === 'Modal');
    modal!.props.onRequestClose();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('reports the selection and unmounts once the owner closes it to navigate', async () => {
    jest.useFakeTimers();
    const onSelect = jest.fn();
    const result = await render(
      <DrawerMenu open onOpenChange={jest.fn()} onValueChange={onSelect} sections={sections} />
    );

    const item = screen.getByRole('button', { name: 'History' });
    await fireEvent(item, 'click', { nativeEvent: {} });
    expect(onSelect).toHaveBeenCalledWith('history');

    await result.rerender(
      <DrawerMenu
        open={false}
        onOpenChange={jest.fn()}
        onValueChange={onSelect}
        sections={sections}
      />
    );
    await act(() => {
      jest.runAllTimers();
    });
    expect(screen.queryByRole('button', { name: 'History' })).toBeNull();
  });
});
