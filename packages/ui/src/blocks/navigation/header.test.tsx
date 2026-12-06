import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { Text } from '../../components/text';
import { Header } from './header';

describe('Header', () => {
  it('names icon-only actions from their accessibilityLabel', async () => {
    const onPress = jest.fn();
    await render(
      <Header
        title="Settings"
        rightActions={[
          { key: 'search', icon: <Text>🔍</Text>, onPress, accessibilityLabel: 'Search' },
        ]}
      />
    );

    expect(screen.getByRole('button', { name: 'Search' })).toBeOnTheScreen();
  });
});

// Uniwind applies inline style after `className`, so a token padding set inline would
// beat a caller's class.
describe('Header class overrides', () => {
  it("lets a caller's horizontal padding class beat the token padding only", async () => {
    await render(<Header testID="header" title="Settings" className="px-[13px]" />);
    const style = StyleSheet.flatten(screen.getByTestId('header').props.style);
    expect(style).not.toHaveProperty('paddingHorizontal');
    expect(style.paddingVertical).toEqual(expect.any(Number));
  });
});
