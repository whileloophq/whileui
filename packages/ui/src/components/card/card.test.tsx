import { StyleSheet, View } from 'react-native';
import { render, screen } from '../../test/render';
import { Card, CardDescription, CardHeader, CardTitle } from './card';

describe('CardTitle', () => {
  it('is a heading, so a screen reader can move between cards by title', async () => {
    await render(
      <Card>
        <CardHeader>
          <CardTitle>People</CardTitle>
          <CardDescription>Who is in this group.</CardDescription>
        </CardHeader>
      </Card>
    );
    expect(screen.getByRole('header', { name: 'People' })).toBeOnTheScreen();
  });
});

// A pressed row at the edge keeps the card's rounded corners. The clip is a view inside
// the card, because clipping the card itself drops its shadow on iOS.
describe('Card flush', () => {
  it('clips its rows to its corners inside, and keeps its shadow on the card', async () => {
    await render(
      <Card flush testID="card">
        <View testID="row" />
      </Card>
    );
    const card = StyleSheet.flatten(screen.getByTestId('card').props.style);
    const clip = StyleSheet.flatten(screen.getByTestId('row').parent!.props.style);
    expect(card).toMatchObject({ padding: 0 });
    expect(card.overflow).toBeUndefined();
    expect(card.boxShadow).toBeTruthy();
    expect(clip).toMatchObject({ overflow: 'hidden' });
    expect(clip.borderRadius).toBeGreaterThan(0);
  });
});
