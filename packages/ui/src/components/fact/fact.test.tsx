import { render, screen } from '../../test/render';
import { Fact } from './fact';

describe('Fact', () => {
  // Two texts read one after the other lost which value belonged to which label.
  it('reads as one element: its label, then its value', async () => {
    await render(<Fact label="Paid by" value="Ash" />);
    expect(screen.getByLabelText('Paid by, Ash')).toBeOnTheScreen();
  });

  it('draws an absent value lighter', async () => {
    await render(<Fact label="Phone" value="Not set" muted />);
    expect(screen.getByText('Not set').props.className).toContain('text-muted-foreground');
  });
});
