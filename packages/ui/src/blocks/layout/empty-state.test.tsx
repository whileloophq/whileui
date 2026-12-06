import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { EmptyState } from './empty-state';

// Uniwind applies inline style after `className`, so a token padding set inline would
// beat a caller's class.
describe('EmptyState', () => {
  it("lets a caller's padding class beat the token padding", async () => {
    await render(<EmptyState testID="themed" title="Nothing yet" />);
    expect(StyleSheet.flatten(screen.getByTestId('themed').props.style).padding).toEqual(
      expect.any(Number)
    );

    await render(<EmptyState testID="classed" title="Nothing yet" className="p-[13px]" />);
    expect(StyleSheet.flatten(screen.getByTestId('classed').props.style)).not.toHaveProperty(
      'padding'
    );
  });
});
