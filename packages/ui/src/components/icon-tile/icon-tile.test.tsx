import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { Text } from '../text';
import { IconTile } from './icon-tile';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

describe('IconTile', () => {
  it('is decorative: the row it leads names it', async () => {
    await render(
      <IconTile testID="tile">
        <Text>🏠</Text>
      </IconTile>
    );
    expect(screen.queryByTestId('tile')).toBeNull();
  });

  it('rounds its corner with its size, up to the theme’s largest radius', async () => {
    await render(
      <>
        <IconTile testID="small" size={40}>
          <Text>a</Text>
        </IconTile>
        <IconTile testID="large" size={200}>
          <Text>b</Text>
        </IconTile>
      </>
    );
    const small = flat(screen.getByTestId('small', { includeHiddenElements: true }).props.style);
    const large = flat(screen.getByTestId('large', { includeHiddenElements: true }).props.style);
    expect(small.borderRadius).toBe(11);
    expect(large.borderRadius).toBeLessThan(56);
  });

  it('fades for an entry that no longer counts', async () => {
    await render(
      <IconTile testID="tile" dimmed>
        <Text>a</Text>
      </IconTile>
    );
    expect(
      flat(screen.getByTestId('tile', { includeHiddenElements: true }).props.style).opacity
    ).toBe(0.45);
  });
});
