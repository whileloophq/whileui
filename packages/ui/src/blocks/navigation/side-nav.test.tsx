import { Dimensions } from 'react-native';
import { agentQuery } from '../../core/agent-registry';
import { useNavLayout } from '../../lib/nav-layout';
import { TAB_GROUP_ROLE } from '../../behavior/single-selection';
import { act, fireEvent, render, screen, within } from '../../test/render';
import { Text } from '../../components/text';
import { BottomNav } from './bottom-nav';
import { SideNav } from './side-nav';

const items = ['Home', 'Friends', 'Groups', 'You'].map((label) => ({
  key: label.toLowerCase(),
  label,
  icon: <Text>{label[0]}</Text>,
}));

describe('SideNav', () => {
  it('draws the places as tabs, and the main action as a button beside them', async () => {
    const add = jest.fn();
    const change = jest.fn();
    await render(
      <SideNav
        aria-label="Sections"
        items={items}
        value="home"
        onValueChange={change}
        action={{
          label: 'Log an expense or money in',
          shortLabel: 'Log an expense',
          icon: <Text>+</Text>,
          onPress: add,
        }}
      />
    );
    // Named in full, showing the short words: the name contains what is seen.
    const button = screen.getByRole('button', { name: 'Log an expense or money in' });
    expect(within(button).getByText('Log an expense')).toBeOnTheScreen();
    await fireEvent.press(button);
    expect(add).toHaveBeenCalledTimes(1);

    const tablist = screen.getByLabelText('Sections');
    expect(tablist.props.accessibilityRole).toBe(TAB_GROUP_ROLE);
    // The arrow keys move down the rail, and a browser's reader says so.
    expect(tablist.props['aria-orientation']).toBe('vertical');
    expect(within(tablist).getAllByRole('tab')).toHaveLength(4);
    expect(within(tablist).queryByRole('button')).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Groups' }));
    expect(change).toHaveBeenCalledWith('groups');
  });

  // A bar on a phone and a rail on a desktop are one control to an agent, so its steps
  // work at any width.
  it('gives agents the same control as BottomNav', async () => {
    const props = { 'aria-label': 'Sections', items, value: 'friends', onValueChange: () => {} };
    const bar = await render(<BottomNav {...props} />);
    const asBar = agentQuery('sections').map(({ kind, label, state }) => ({ kind, label, state }));
    await bar.unmount();
    await render(<SideNav {...props} />);
    const asRail = agentQuery('sections').map(({ kind, label, state }) => ({ kind, label, state }));
    expect(asRail).toEqual(asBar);
    expect(asRail).toHaveLength(1);
  });
});

describe('navigation badges', () => {
  it('caps the count at 99+ in the name, and shows nothing at 0', async () => {
    await render(
      <SideNav
        aria-label="Sections"
        items={[
          { key: 'inbox', label: 'Inbox', icon: <Text>I</Text>, badge: 120 },
          { key: 'done', label: 'Done', icon: <Text>D</Text>, badge: 0 },
        ]}
        value="inbox"
        onValueChange={() => {}}
      />
    );
    expect(screen.getByRole('tab', { name: 'Inbox, 99+' })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Done' })).toBeOnTheScreen();
    expect(screen.queryByText('0')).toBeNull();
  });
});

describe('useNavLayout', () => {
  const phone = Dimensions.get('window');
  // Inside `act`: the window change re-renders whatever the test left mounted.
  afterEach(async () => {
    await act(() => Dimensions.set({ window: phone, screen: phone }));
  });

  function Probe() {
    return <Text>{useNavLayout()}</Text>;
  }

  it('is a bar on a phone and a rail from 1024 points wide', async () => {
    await render(<Probe />);
    expect(screen.getByText('bar')).toBeOnTheScreen();
    const wide = { ...phone, width: 1280, height: 860 };
    await act(() => Dimensions.set({ window: wide, screen: wide }));
    await render(<Probe />);
    expect(screen.getByText('rail')).toBeOnTheScreen();
  });
});
