import { render, screen } from '../../test/render';
import { UsageBar } from './usage-bar';

describe('UsageBar', () => {
  it('is one progress bar a screen reader can name and read', async () => {
    await render(<UsageBar label="Storage" used={8} limit={10} />);
    const bar = screen.getByRole('progressbar', { name: 'Storage' });
    expect(bar).toHaveAccessibilityValue({ min: 0, max: 10, now: 8, text: '8 of 10' });
    // The visible label and count are hidden, so they are not read twice.
    expect(screen.queryByText('8/10')).toBeNull();
    expect(screen.getByText('8/10', { includeHiddenElements: true })).toBeTruthy();
  });
});
