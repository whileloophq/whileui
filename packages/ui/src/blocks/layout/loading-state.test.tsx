import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { LoadingScreen } from './loading-screen';
import { LoadingState } from './loading-state';

describe('LoadingState', () => {
  it('names its spinner for assistive technology and shows the label', async () => {
    await render(<LoadingState label="Loading expenses" />);

    // The progressbar role is React Native Web's; under Jest the spinner is reachable
    // by its accessible name alone.
    expect(screen.getByLabelText('Loading expenses')).toBeOnTheScreen();
    expect(screen.getByText('Loading expenses')).toBeOnTheScreen();
  });

  it('still has an accessible name without a label', async () => {
    await render(<LoadingState />);

    expect(screen.getByLabelText('Loading')).toBeOnTheScreen();
  });
});

// Uniwind applies inline style after `className`, so a token padding set inline would
// beat a caller's class.
describe('LoadingState class overrides', () => {
  it("lets a caller's padding class beat the token padding", async () => {
    await render(<LoadingState testID="themed" />);
    expect(StyleSheet.flatten(screen.getByTestId('themed').props.style).paddingVertical).toEqual(
      expect.any(Number)
    );

    await render(<LoadingState testID="classed" className="py-[13px]" />);
    expect(StyleSheet.flatten(screen.getByTestId('classed').props.style)).not.toHaveProperty(
      'paddingVertical'
    );
  });
});

describe('LoadingScreen', () => {
  it('names its spinner with the message and shows it', async () => {
    await render(<LoadingScreen message="Fetching bookings" />);

    expect(screen.getByLabelText('Fetching bookings')).toBeOnTheScreen();
    expect(screen.getByText('Fetching bookings')).toBeOnTheScreen();
  });

  it('draws the large spinner for size lg', async () => {
    await render(<LoadingScreen size="lg" />);

    expect(screen.getByLabelText('Loading').props.size).toBe('large');
  });
});
