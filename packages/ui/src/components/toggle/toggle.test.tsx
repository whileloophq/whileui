import { StyleSheet, View } from 'react-native';
import { FontProvider } from '../../lib/font-context';
import { render, screen } from '../../test/render';
import { Toggle, ToggleText } from './toggle';

// A caller's class beats the value the component sets inline from its tokens. Uniwind
// applies inline style after className, so the inline value is left out where a class sets
// the same property; kept, it would beat `rounded-full` with no error.
describe('Toggle classes', () => {
  it('lets classes replace the token radius and type size', async () => {
    await render(
      <Toggle pressed={false} onPressedChange={() => {}} className="rounded-full">
        <ToggleText className="text-[15px]">Bold</ToggleText>
      </Toggle>
    );
    const style = StyleSheet.flatten(screen.getByRole('button', { name: 'Bold' }).props.style);
    expect(style.borderRadius).toBeUndefined();
    expect(style.minHeight).toBeGreaterThan(0);
    expect(StyleSheet.flatten(screen.getByText('Bold').props.style).fontSize).toBeUndefined();
  });

  // A toggle that is only an icon, sized with `h-11 w-11`, kept the label padding inside
  // that width and clipped its icon.
  it('is square and unpadded at the icon size', async () => {
    await render(
      <Toggle size="icon" accessibilityLabel="Dark theme" pressed onPressedChange={() => {}}>
        <View />
      </Toggle>
    );
    const style = StyleSheet.flatten(screen.getByLabelText('Dark theme').props.style);
    expect(style).toMatchObject({ paddingHorizontal: 0, width: style.minHeight });
  });
});

describe('Toggle font', () => {
  it('sets its text in the app font', async () => {
    await render(
      <FontProvider
        value={{
          'font-normal': 'Brand_400Regular',
          'font-medium': 'Brand_500Medium',
          'font-semibold': 'Brand_600SemiBold',
        }}
      >
        <Toggle pressed={false} onPressedChange={() => {}}>
          <ToggleText>Bold</ToggleText>
        </Toggle>
      </FontProvider>
    );
    expect(StyleSheet.flatten(screen.getByText('Bold').props.style).fontFamily).toBe(
      'Brand_500Medium'
    );
  });
});

describe('Toggle appearance', () => {
  it('rests on a fill when off and swaps it for the accent when on', async () => {
    await render(
      <>
        <Toggle accessibilityLabel="Bold">
          <ToggleText>B</ToggleText>
        </Toggle>
        <Toggle accessibilityLabel="Italic" pressed>
          <ToggleText>I</ToggleText>
        </Toggle>
      </>
    );
    const classes = (name: string) =>
      String(screen.getByLabelText(name).props.className).split(/\s+/);
    expect(classes('Bold')).toContain('bg-muted');
    expect(classes('Italic')).toContain('bg-accent');
    expect(classes('Italic')).not.toContain('bg-muted');
  });
});
