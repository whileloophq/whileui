import { RefreshControl } from 'react-native';
import { render, screen } from '../../test/render';
import { Text } from '../../components/text';
import { nextTask } from '../../test/async';
import { KeyboardAvoiderContext } from '../../lib/keyboard-lift';
import { PullToRefreshScrollView } from './pull-to-refresh-scroll-view';

describe('PullToRefreshScrollView', () => {
  it('owns the native refresh control and supports short iOS content', async () => {
    const onRefresh = jest.fn();

    await render(
      <PullToRefreshScrollView refreshing={false} onRefresh={onRefresh} testID="refresh-scroll">
        <Text>Activity</Text>
      </PullToRefreshScrollView>
    );

    const scrollView = screen.getByTestId('refresh-scroll');
    expect(scrollView.props.alwaysBounceVertical).toBe(true);
    expect(scrollView.props.refreshControl.type).toBe(RefreshControl);

    scrollView.props.refreshControl.props.onRefresh();
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('offers refresh as an accessibility action, for users who cannot pull', async () => {
    const onRefresh = jest.fn();
    const onAccessibilityAction = jest.fn();

    const result = await render(
      <PullToRefreshScrollView
        refreshing={false}
        onRefresh={onRefresh}
        accessibilityActions={[{ name: 'magicTap' }]}
        onAccessibilityAction={onAccessibilityAction}
        testID="refresh-scroll"
      >
        <Text>Activity</Text>
      </PullToRefreshScrollView>
    );

    const scrollView = screen.getByTestId('refresh-scroll');
    expect(scrollView.props.accessibilityActions).toEqual([
      { name: 'magicTap' },
      { name: 'refresh', label: 'Refresh' },
    ]);

    scrollView.props.onAccessibilityAction({ nativeEvent: { actionName: 'refresh' } });
    expect(onRefresh).toHaveBeenCalledTimes(1);

    scrollView.props.onAccessibilityAction({ nativeEvent: { actionName: 'magicTap' } });
    expect(onAccessibilityAction).toHaveBeenCalledTimes(1);

    await result.rerender(
      <PullToRefreshScrollView refreshing onRefresh={onRefresh} testID="refresh-scroll">
        <Text>Activity</Text>
      </PullToRefreshScrollView>
    );
    screen
      .getByTestId('refresh-scroll')
      .props.onAccessibilityAction({ nativeEvent: { actionName: 'refresh' } });
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  // The doc told every caller to catch; one that did not left an unhandled rejection.
  it('catches a refresh that fails, from a pull or the accessibility action', async () => {
    const onRefresh = jest.fn(() => Promise.reject(new Error('Offline')));
    await render(
      <PullToRefreshScrollView refreshing={false} onRefresh={onRefresh} testID="refresh-scroll">
        <Text>Activity</Text>
      </PullToRefreshScrollView>
    );
    const scrollView = screen.getByTestId('refresh-scroll');
    scrollView.props.refreshControl.props.onRefresh();
    scrollView.props.onAccessibilityAction({ nativeEvent: { actionName: 'refresh' } });
    await nextTask();
    expect(onRefresh).toHaveBeenCalledTimes(2);
  });

  // It forced true and overrode the scroll view's own default inside a sheet, so iOS
  // counted the keyboard twice: once in the inset and once in the sheet's lift.
  it('leaves keyboard avoidance to a sheet or dialog that lifts itself', async () => {
    await render(
      <KeyboardAvoiderContext.Provider value={{ register: () => () => {} }}>
        <PullToRefreshScrollView refreshing={false} onRefresh={jest.fn()} testID="refresh-scroll">
          <Text>Activity</Text>
        </PullToRefreshScrollView>
      </KeyboardAvoiderContext.Provider>
    );
    expect(screen.getByTestId('refresh-scroll').props.automaticallyAdjustKeyboardInsets).toBe(
      false
    );
  });
});
