import { StyleSheet } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { render, screen } from '../../test/render';
import { Progress } from './progress';

type Drawn = { props: { className?: string; style?: unknown }; children: Drawn[] };
const parts = () => {
  const track = screen.getByLabelText('Progress') as unknown as Drawn;
  const [indicator] = track.children;
  const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};
  return {
    track: { className: track.props.className ?? '', style: flat(track.props.style) },
    indicator: { className: indicator!.props.className ?? '', style: flat(indicator!.props.style) },
  };
};

describe('Progress', () => {
  afterEach(() => {
    jest.mocked(useCSSVariable).mockImplementation((names: string[]) => names.map(() => undefined));
  });

  it('draws its track in the neutral muted colour, not a brand colour', async () => {
    await render(<Progress value={40} />);
    expect(parts().track.className).toContain('bg-muted');
    expect(parts().track.className).not.toContain('bg-secondary');
  });

  it('draws an empty bar, and reports zero, for a value that is not a number', async () => {
    for (const value of [Number.NaN, Number.POSITIVE_INFINITY]) {
      const { unmount } = await render(<Progress value={value} />);
      expect(parts().indicator.style.width).toBe('0%');
      expect(screen.getByLabelText('Progress').props).toMatchObject({
        'aria-valuemin': 0,
        'aria-valuemax': 100,
        'aria-valuenow': 0,
      });
      await unmount();
    }
  });

  it('is a pill unless the theme squares its tracks', async () => {
    await render(<Progress value={40} />);
    expect(parts().track.style.borderRadius).toBeGreaterThan(100);
  });

  it('squares the track and its fill for a theme that sets trackRadius to 0', async () => {
    jest
      .mocked(useCSSVariable)
      .mockImplementation((names: string[]) =>
        names.map((name) => (name === '--ui-track-radius' ? '0px' : undefined))
      );
    await render(<Progress value={40} />);
    const { track, indicator } = parts();
    expect(track.style.borderRadius).toBe(0);
    expect(indicator.style.borderRadius).toBe(0);
    expect(indicator.style.width).toBe('40%');
  });

  it("lets a caller's radius class beat the theme's", async () => {
    await render(<Progress value={40} className="rounded-none" />);
    expect(parts().track.style.borderRadius).toBeUndefined();
  });
});
