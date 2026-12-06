import { StyleSheet } from 'react-native';
import { act, render, screen } from '../../test/render';
import { Text } from '../../components/text';
import { Sheet, SheetContent, SheetFooter, SheetHeader } from './sheet';

describe('Sheet', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('stays mounted through its exit animation and unmounts after it', async () => {
    jest.useFakeTimers();
    const result = await render(
      <Sheet open onOpenChange={jest.fn()}>
        <SheetContent>
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );
    // The Modal mock renders nothing once hidden, so an unmounted sheet has no Modal node.
    const modals = () => result.root!.queryAll((instance) => instance.type === 'Modal');
    expect(modals()[0]!.props.visible).toBe(true);

    await result.rerender(
      <Sheet open={false} onOpenChange={jest.fn()}>
        <SheetContent>
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );
    expect(modals()[0]!.props.visible).toBe(true);

    await act(() => {
      jest.runAllTimers();
    });
    expect(modals()).toHaveLength(0);
  });

  it('owns nested scrolling while preserving caller content styles', async () => {
    await render(
      <Sheet open onOpenChange={jest.fn()} maxHeight="half">
        <SheetContent testID="sheet-content" contentContainerStyle={{ paddingBottom: 48 }}>
          <Text>Scrollable settings</Text>
        </SheetContent>
      </Sheet>
    );

    const content = screen.getByTestId('sheet-content');
    expect(content.props.nestedScrollEnabled).toBe(true);
    expect(content.props.keyboardShouldPersistTaps).toBe('handled');
    expect(content.props.contentContainerStyle).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ padding: expect.any(Number) }),
        { paddingBottom: 48 },
      ])
    );
  });

  it('does not report a second close while its exit animation is still mounted', async () => {
    jest.useFakeTimers();
    const onOpenChange = jest.fn();
    const result = await render(
      <Sheet open onOpenChange={onOpenChange}>
        <SheetContent>
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );
    await result.rerender(
      <Sheet open={false} onOpenChange={onOpenChange}>
        <SheetContent>
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );
    const [modal] = result.root!.queryAll((instance) => instance.type === 'Modal');
    modal!.props.onRequestClose();
    expect(onOpenChange).not.toHaveBeenCalled();
  });

  it('is named by its label when no header title names it, and by the title when one does', async () => {
    const pictured = await render(
      <Sheet open onOpenChange={jest.fn()} label="Open studio weekend">
        <SheetContent>
          <Text>Two days of open wheels</Text>
        </SheetContent>
      </Sheet>
    );
    const [modal] = pictured.root!.queryAll((instance) => instance.type === 'Modal');
    expect(modal!.props['aria-label']).toBe('Open studio weekend');
    await pictured.unmount();

    const titled = await render(
      <Sheet open onOpenChange={jest.fn()} label="Fallback">
        <SheetHeader title="Order 4821" />
      </Sheet>
    );
    const [titledModal] = titled.root!.queryAll((instance) => instance.type === 'Modal');
    expect(titledModal!.props['aria-labelledby']).toEqual(expect.any(String));
    expect(titledModal!.props['aria-label']).toBeUndefined();
  });

  it('closes from the platform dismiss request — Android back, web Escape', async () => {
    const onOpenChange = jest.fn();
    const result = await render(
      <Sheet open onOpenChange={onOpenChange}>
        <SheetContent>
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );

    const [modal] = result.root!.queryAll((instance) => instance.type === 'Modal');
    modal!.props.onRequestClose();
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('opens a full sheet at full height: the backdrop takes no share of the column', async () => {
    type Node = { type: unknown; props: { className?: string } };
    const backdrops = (root: { queryAll: (test: (node: Node) => boolean) => Node[] }) =>
      root.queryAll(
        (node) =>
          typeof node.type === 'string' &&
          /\binset-0\b/.test(node.props.className ?? '') &&
          /\bflex-1\b/.test(node.props.className ?? '')
      );
    const full = await render(
      <Sheet open onOpenChange={jest.fn()}>
        <SheetContent>
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );
    expect(backdrops(full.root!)).toHaveLength(0);
    await full.unmount();

    const half = await render(
      <Sheet open onOpenChange={jest.fn()} maxHeight="half">
        <SheetContent>
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );
    expect(backdrops(half.root!)).toHaveLength(1);
  });

  it('sizes its content to fit under a numeric ceiling, rather than to nothing', async () => {
    const result = await render(
      <Sheet open onOpenChange={jest.fn()} maxHeight={600}>
        <SheetContent testID="content">
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );
    const content = screen.getByTestId('content');
    expect([content.props.style].flat(3)).toContainEqual(
      expect.objectContaining({ flexGrow: 0, flexShrink: 1 })
    );
    // `flex-1` would fight the inline `flexGrow: 0`, so it must not be there.
    expect(content.props.className ?? '').not.toMatch(/\bflex-1\b/);
    await result.unmount();

    await render(
      <Sheet open onOpenChange={jest.fn()} maxHeight="half">
        <SheetContent testID="content">
          <Text>Body</Text>
        </SheetContent>
      </Sheet>
    );
    const half = [screen.getByTestId('content').props.style].flat(3);
    expect(half).not.toContainEqual(expect.objectContaining({ flexGrow: 0 }));
  });
});

// Uniwind applies inline style after `className`, so a token padding set inline would
// beat a caller's class.
describe('Sheet parts with a caller class', () => {
  const flat = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style);

  it('let a padding class beat the token padding and keep the token border', async () => {
    await render(
      <Sheet open onOpenChange={jest.fn()}>
        <SheetHeader testID="header" title="Filters" className="p-[13px]" />
        <SheetContent testID="content" scrollEnabled={false} className="p-[13px]">
          <Text>Body</Text>
        </SheetContent>
        <SheetFooter testID="footer" className="p-[13px]" />
      </Sheet>
    );

    for (const part of ['header', 'footer']) {
      expect(flat(part)).not.toHaveProperty('paddingHorizontal');
      expect(flat(part)).not.toHaveProperty('paddingVertical');
    }
    expect(flat('header').borderBottomWidth).toEqual(expect.any(Number));
    expect(flat('footer').borderTopWidth).toEqual(expect.any(Number));
    expect(flat('content')).not.toHaveProperty('padding');
  });
});
