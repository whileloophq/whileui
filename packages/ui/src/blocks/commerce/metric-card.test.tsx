import { render, screen } from '../../test/render';
import { MetricCard } from './metric-card';

describe('MetricCard', () => {
  it('shows its figure without announcing it as a heading', async () => {
    await render(
      <>
        <MetricCard label="Revenue" value="$12,450" subtitle="75% of Q1 target" />
        <MetricCard label="Orders" value="122" />
      </>
    );
    expect(screen.getByText('$12,450')).toBeOnTheScreen();
    // A dashboard of cards must not read as a list of top-level headings, one per number.
    expect(screen.queryAllByRole('header')).toHaveLength(0);
  });
});
