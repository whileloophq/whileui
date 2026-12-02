import { StyleSheet, Text } from 'react-native';
import { render, screen } from '../../test/render';
import { Button, ButtonText } from '../../components/button';
import { HeroScrollView } from './hero-scroll-view';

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
});
