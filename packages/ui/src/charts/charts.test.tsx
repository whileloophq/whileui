import { StyleSheet, Text } from 'react-native';
import { render, screen } from '../test/render';
import { BarChart, DonutChart, LineChart, ProgressRing, Sparkline } from '../charts';

const MONTHS = [
  { label: 'Jan', value: 1200 },
  { label: 'Feb', value: 900 },
  { label: 'Mar', value: 1500 },
];

describe('charts', () => {
  it('a line chart is one image, named by a summary of its series', async () => {
    await render(<LineChart data={MONTHS} width={300} />);
    expect(
      screen.getByRole('image', {
        name: 'Line chart, 3 values, highest 1,500 at Mar, lowest 900 at Feb, from 1,200 to 1,500.',
      })
    ).toBeOnTheScreen();
  });

  it('says money as money when told how', async () => {
    const dollars = (value: number) => `$${value.toLocaleString('en-US')}`;
    await render(<BarChart data={MONTHS} width={300} formatValue={dollars} />);
    expect(screen.getByRole('image', { name: /highest \$1,500 at Mar/ })).toBeOnTheScreen();
  });

  it('labels its bars, the highlighted one in full strength', async () => {
    await render(<BarChart data={MONTHS} width={300} />);
    expect(screen.getByText('Mar').props.className).toContain('font-semibold');
    expect(screen.getByText('Jan').props.className).not.toContain('font-semibold');
  });

  it('reads a negative bar as the lowest value', async () => {
    await render(
      <BarChart
        data={[
          { label: 'Jan', value: 300 },
          { label: 'Feb', value: -120 },
        ]}
        width={300}
      />
    );
    expect(
      screen.getByRole('image', {
        name: 'Bar chart, 2 values, highest 300 at Jan, lowest -120 at Feb, from 300 to -120.',
      })
    ).toBeOnTheScreen();
  });

  it('lets a caller name it better', async () => {
    await render(<Sparkline data={[1, 3, 2]} width={80} accessibilityLabel="Spending, rising" />);
    expect(screen.getByRole('image', { name: 'Spending, rising' })).toBeOnTheScreen();
  });

  it('hides a sparkline whose label is empty, on every platform', async () => {
    await render(<Sparkline testID="trend" data={[1, 3, 2]} width={80} accessibilityLabel="" />);
    // An empty name on an image is an unnamed image (axe role-img-alt); the line only
    // decorates figures a screen reader reads beside it.
    expect(screen.queryByRole('image')).toBeNull();
    expect(screen.getByTestId('trend', { includeHiddenElements: true }).props).toMatchObject({
      'aria-hidden': true,
      importantForAccessibility: 'no-hide-descendants',
    });
  });

  it('a donut names every part and its share, and keeps the middle for the total', async () => {
    await render(
      <DonutChart
        segments={[
          { label: 'Rent', value: 1500 },
          { label: 'Food', value: 500 },
        ]}
      >
        <Text>$2,000</Text>
      </DonutChart>
    );
    expect(
      screen.getByRole('image', {
        name: 'Donut chart, 2 parts totalling 2,000: Rent 1,500, 75%; Food 500, 25%.',
      })
    ).toBeOnTheScreen();
    expect(screen.getByText('$2,000')).toBeOnTheScreen();
  });

  it('a progress ring reports its share as a progress bar', async () => {
    await render(<ProgressRing value={0.64} accessibilityLabel="Food budget" />);
    const ring = screen.getByRole('progressbar', { name: 'Food budget' });
    expect(ring.props.accessibilityValue).toEqual({ min: 0, max: 100, now: 64 });
  });

  it('never lets two labels under a line chart touch, inset or not', async () => {
    const days = Array.from({ length: 30 }, (_, i) => ({ label: `${i + 1} Nov`, value: i % 7 }));
    for (const labelInset of [0, 20]) {
      const result = await render(
        <LineChart data={days} width={393} showLabels labelInset={labelInset} />
      );
      const lefts = screen
        .getAllByText(/ Nov$/)
        .map((node) => StyleSheet.flatten(node.props.style).left as number)
        .sort((a, b) => a - b);
      expect(lefts.length).toBeGreaterThan(2);
      lefts.slice(1).forEach((left, i) => expect(left - lefts[i]!).toBeGreaterThanOrEqual(48));
      await result.unmount();
    }
  });
});
