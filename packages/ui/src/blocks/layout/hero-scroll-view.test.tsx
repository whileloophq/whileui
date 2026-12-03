import { StyleSheet, Text } from 'react-native';
import { render, screen } from '../../test/render';
import { Button, ButtonText } from '../../components/button';
import { HeroScrollView, heroTransform } from './hero-scroll-view';

describe('HeroScrollView', () => {
  it('lays the hero, its overlay and the content in one scrolling page', async () => {
    await render(
      <HeroScrollView
        hero={<Text>Photo</Text>}
        overlay={<Text>Lisbon & Sintra</Text>}
        title="Lisbon & Sintra"
        leading={
          <Button accessibilityLabel="Back">
            <ButtonText>Back</ButtonText>
          </Button>
        }
      >
        <Text>Day one</Text>
      </HeroScrollView>
    );
    expect(screen.getByText('Photo')).toBeOnTheScreen();
    expect(screen.getByText('Day one')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Back' })).toBeOnTheScreen();
    // The overlay's title is the one a reader meets; the bar's copy of it is hidden.
    const titles = screen.getAllByText('Lisbon & Sintra', { includeHiddenElements: true });
    expect(titles).toHaveLength(2);
    expect(screen.getAllByText('Lisbon & Sintra')).toHaveLength(1);
  });

  it("rises its sheet by the sheet's own corner and leaves the overlay's sides to the app", async () => {
    await render(
      <HeroScrollView hero={<Text>Photo</Text>} overlay={<Text>Lisbon</Text>} heroHeight={400}>
        <Text>Day one</Text>
      </HeroScrollView>
    );
    const style = (node: { props: { style?: unknown } } | null) =>
      StyleSheet.flatten(node?.props.style as never) ?? {};
    const sheet = style(screen.getByText('Day one').parent);
    const overlay = style(screen.getByText('Lisbon').parent);
    const heroSpace = style(screen.getByText('Lisbon').parent?.parent ?? null);
    expect(heroSpace.height).toBe(400 - sheet.borderTopLeftRadius);
    expect(overlay.paddingHorizontal).toBeUndefined();
    expect(overlay.paddingBottom).toBeGreaterThan(sheet.borderTopLeftRadius);
  });

  // The pull moved the picture up by the pull, so its top left the screen and its bottom
  // stayed put while the sheet came down: a pull past the sheet's corner opened a gap.
  it('stretches the hero from the top of the screen when pulled down', () => {
    const height = 400;
    /** Where the hero's top and bottom edges land: a scale works about the centre. */
    const edges = (y: number) => {
      let translate = 0;
      let scale = 1;
      for (const step of heroTransform(y, height, true)) {
        if ('translateY' in step) translate += step.translateY ?? 0;
        if ('scale' in step) scale *= step.scale ?? 1;
      }
      const centre = height / 2 + translate;
      return { top: centre - (scale * height) / 2, bottom: centre + (scale * height) / 2 };
    };
    // Pulled 120pt, the sheet's top is 120pt lower; the hero follows it there.
    expect(edges(-120)).toEqual({ top: 0, bottom: height + 120 });
    expect(edges(0)).toEqual({ top: 0, bottom: height });
    expect(edges(100)).toEqual({ top: -50, bottom: height - 50 });
    expect(heroTransform(100, height, false)).toEqual([{ translateY: -100 }]);
  });
});
