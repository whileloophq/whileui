import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, within } from '../../test/render';
import { Text } from '../../components/text';
import { FloatingBottomNav } from './floating-bottom-nav';
import { BottomNav } from './bottom-nav';
import { TabBar } from './tab-bar';
import { TAB_GROUP_ROLE } from '../../behavior/single-selection';

describe('FloatingBottomNav', () => {
  it('names every tab, including inactive ones that render only an icon', async () => {
    await render(
      <FloatingBottomNav
        value="home"
        onValueChange={jest.fn()}
        items={[
          { key: 'home', label: 'Home', icon: <Text>H</Text> },
          { key: 'search', label: 'Search', icon: <Text>S</Text> },
        ]}
      />
    );

    expect(screen.getByRole('tab', { name: 'Home', selected: true })).toBeOnTheScreen();
    expect(screen.getByRole('tab', { name: 'Search', selected: false })).toBeOnTheScreen();
  });
});

describe('navigation bar icons', () => {
  it('give each icon its tab colour: readable on the active pill, muted elsewhere', async () => {
    const { useThemeColors } = jest.requireActual('../../lib/theme-colors');
    const seen: Record<string, { active: boolean; color: string }> = {};
    let colors: { primary: string; primaryForeground: string; mutedForeground: string } = {
      primary: '',
      primaryForeground: '',
      mutedForeground: '',
    };
    function Probe() {
      colors = useThemeColors();
      return null;
    }
    const items = ['home', 'search'].map((key) => ({
      key,
      label: key,
      icon: (state: { active: boolean; color: string }) => {
        seen[key] = state;
        return null;
      },
    }));

    await render(
      <>
        <Probe />
        <FloatingBottomNav value="home" onValueChange={jest.fn()} items={items} />
      </>
    );
    // The floating pill is filled with primary, so its icon takes primary-foreground.
    expect(seen.home).toEqual({ active: true, color: colors.primaryForeground });
    expect(seen.search).toEqual({ active: false, color: colors.mutedForeground });

    await render(<BottomNav value="search" onValueChange={jest.fn()} items={items} />);
    expect(seen.search).toEqual({ active: true, color: colors.primary });
    expect(seen.home).toEqual({ active: false, color: colors.mutedForeground });
  });

  it('turns to glass when frosted: no solid card fill behind the tabs', async () => {
    const items = [
      { key: 'home', label: 'Home', icon: <Text>H</Text> },
      { key: 'search', label: 'Search', icon: <Text>S</Text> },
    ];
    // The tab list is a container, which a role query does not return; read it directly.
    const tablistClass = (result: Awaited<ReturnType<typeof render>>) =>
      String(
        result.root!.queryAll((node) => node.props.accessibilityRole === TAB_GROUP_ROLE)[0]?.props
          .className
      );
    const solid = await render(
      <FloatingBottomNav value="home" onValueChange={jest.fn()} items={items} />
    );
    expect(tablistClass(solid)).toContain('bg-card');
    await solid.unmount();

    const glass = await render(
      <FloatingBottomNav frosted value="home" onValueChange={jest.fn()} items={items} />
    );
    expect(tablistClass(glass)).not.toContain('bg-card');
    // Still a tab list with both tabs, under the glass.
    expect(screen.getAllByRole('tab')).toHaveLength(2);
  });
});

describe('navigation items', () => {
  it('take a testID, so a UI test finds a tab whatever else shares its label', async () => {
    const items = [
      { key: 'home', label: 'Home', icon: null, testID: 'tab-home' },
      { key: 'groups', label: 'Groups', icon: null, testID: 'tab-groups' },
    ];
    for (const Nav of [BottomNav, FloatingBottomNav, TabBar]) {
      const { unmount } = await render(<Nav items={items} value="home" onValueChange={() => {}} />);
      expect(screen.getByTestId('tab-groups')).toBeTruthy();
      await unmount();
    }
  });
});

describe('BottomNav safe area', () => {
  const items = [{ key: 'home', label: 'Home', icon: <Text>H</Text> }];
  const bottom = async (safeArea?: boolean) => {
    await render(
      <BottomNav
        testID="bar"
        safeArea={safeArea}
        value="home"
        onValueChange={jest.fn()}
        items={items}
      />
    );
    return StyleSheet.flatten(screen.getByTestId('bar').props.style).paddingBottom;
  };

  // The item's own padding stacked on the whole inset left a gap under the labels that
  // read as a bar cut short. The inset's strip is the space under them instead.
  it('lets the home indicator stand for the space under the labels', async () => {
    expect(await bottom(true)).toBe(34 - 8);
  });

  it('adds nothing for the inset inside AppShell, whose safe area pads it', async () => {
    expect(await bottom()).toBe(4);
  });
});

// A floating `+` covered the rows under it; the action now has its own place in the bar.
describe('BottomNav action', () => {
  const items = ['Home', 'Friends', 'Groups', 'You'].map((label) => ({
    key: label.toLowerCase(),
    label,
    icon: <Text>{label[0]}</Text>,
  }));

  it('is a named button between the tabs, outside their tablist', async () => {
    const add = jest.fn();
    const change = jest.fn();
    await render(
      <BottomNav
        aria-label="Sections"
        items={items}
        value="home"
        onValueChange={change}
        action={{ label: 'Log an expense', icon: <Text>+</Text>, onPress: add }}
      />
    );
    const button = screen.getByRole('button', { name: 'Log an expense' });
    await fireEvent.press(button);
    expect(add).toHaveBeenCalledTimes(1);

    const tablist = screen.getByLabelText('Sections');
    expect(tablist.props.accessibilityRole).toBe(TAB_GROUP_ROLE);
    expect(within(tablist).getAllByRole('tab')).toHaveLength(4);
    expect(within(tablist).queryByRole('button', { name: 'Log an expense' })).toBeNull();

    await fireEvent.press(screen.getByRole('tab', { name: 'Groups' }));
    expect(change).toHaveBeenCalledWith('groups');
  });
});
