import { useLayoutEffect } from 'react';
import { View } from 'react-native';
import { GestureDetector, GestureHandlerRootView, State } from 'react-native-gesture-handler';
import { fireGestureHandler } from 'react-native-gesture-handler/jest-utils';
import { act, fireEvent, render, screen } from '../../test/render';
import { useSwipeActions, type SwipeActionsRow } from '../../behavior/swipe-actions';
import { runAgent } from '../../test/agent';
import { agentSnapshot } from '../../core/agent-registry';
import { Text } from '../text';
import { SwipeRow } from './swipe-row';

function setup(disabled = false) {
  const onArchive = jest.fn();
  const onDelete = jest.fn();
  const onOpen = jest.fn();
  return {
    onArchive,
    onDelete,
    onOpen,
    ui: (
      <SwipeRow
        label="Invoice 1042"
        disabled={disabled}
        onPress={onOpen}
        leading={[{ id: 'archive', label: 'Archive', onPress: onArchive }]}
        trailing={[{ id: 'delete', label: 'Delete', onPress: onDelete, destructive: true }]}
      >
        <Text>Invoice 1042</Text>
      </SwipeRow>
    ),
  };
}

const row = () => screen.getByText('Invoice 1042');
const content = () => {
  let node = row().parent;
  while (node && !node.props.accessibilityActions) node = node.parent;
  return node!;
};

describe('SwipeRow', () => {
  it('offers every action in the screen reader’s actions menu', async () => {
    const { ui, onArchive, onDelete } = setup();
    await render(ui);
    expect(content().props.accessibilityActions).toEqual([
      { name: 'archive', label: 'Archive' },
      { name: 'delete', label: 'Delete' },
    ]);
    await fireEvent(content(), 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onArchive).not.toHaveBeenCalled();
  });

  it('presses the row itself, and hides the closed buttons from native readers', async () => {
    const { ui, onOpen } = setup();
    await render(ui);
    await fireEvent.press(row());
    expect(onOpen).toHaveBeenCalledTimes(1);
    // Closed, the buttons are out of a native reader's reach; the actions menu has them.
    expect(screen.queryByText('Archive')).toBeNull();
    expect(screen.getByText('Archive', { includeHiddenElements: true })).toBeTruthy();
  });

  it('is one agent control: its press and each action by id', async () => {
    const { ui, onArchive, onOpen } = setup();
    await render(ui);
    expect(agentSnapshot()).toMatchObject([
      {
        kind: 'swipe-row',
        label: 'Invoice 1042',
        actions: ['press', 'archive', 'delete'],
        state: { open: null, actions: [{ id: 'archive' }, { id: 'delete', destructive: true }] },
      },
    ]);
    await runAgent([{ label: 'Invoice 1042', action: 'archive' }]);
    expect(onArchive).toHaveBeenCalledTimes(1);
    await runAgent([{ label: 'Invoice 1042', action: 'press' }]);
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('runs nothing while disabled', async () => {
    const { ui, onDelete } = setup(true);
    await render(ui);
    await fireEvent(content(), 'accessibilityAction', { nativeEvent: { actionName: 'delete' } });
    expect(onDelete).not.toHaveBeenCalled();
    expect(agentSnapshot()[0]).toMatchObject({ actions: [], state: { disabled: true } });
  });

  it('opens on a flick whose movement arrives only with the release', async () => {
    // A quick flick on a device can lift before any update reports how far it went.
    let row: SwipeActionsRow | undefined;
    function Flick() {
      const swipe = useSwipeActions({
        label: 'Invoice 1042',
        actionWidth: 80,
        trailing: [{ id: 'delete', label: 'Delete', onPress: () => {} }],
      });
      useLayoutEffect(() => {
        row = swipe;
      });
      return (
        <GestureHandlerRootView>
          <GestureDetector gesture={swipe.gesture}>
            <View />
          </GestureDetector>
        </GestureHandlerRootView>
      );
    }
    await render(<Flick />);
    await act(async () => {
      fireGestureHandler(row!.gesture, [
        { state: State.BEGAN, translationX: 0 },
        { state: State.ACTIVE, translationX: -12 },
        { state: State.END, translationX: -220, velocityX: -2400 },
      ]);
    });
    expect(row!.open).toBe('trailing');
  });
});
