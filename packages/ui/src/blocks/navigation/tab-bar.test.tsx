import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { TabBar } from './tab-bar';

const ITEMS = [
  { key: 'all', label: 'All' },
  { key: 'unread', label: 'Unread' },
];

// Uniwind applies inline style after `className`, so a token radius set inline would
// beat a caller's class.
describe('TabBar', () => {
  it("lets a caller's radius class beat the pills track's token radius", async () => {
    await render(
      <TabBar testID="themed" items={ITEMS} value="all" onValueChange={jest.fn()} variant="pills" />
    );
    expect(StyleSheet.flatten(screen.getByTestId('themed').props.style).borderRadius).toEqual(
      expect.any(Number)
    );

    await render(
      <TabBar
        testID="classed"
        items={ITEMS}
        value="all"
        onValueChange={jest.fn()}
        variant="pills"
        className="rounded-[3px]"
      />
    );
    expect(StyleSheet.flatten(screen.getByTestId('classed').props.style)).not.toHaveProperty(
      'borderRadius'
    );
  });
});
