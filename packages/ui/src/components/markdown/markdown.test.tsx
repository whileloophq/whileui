import { StyleSheet } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { FontProvider } from '../../lib/font-context';
import { render, screen, userEvent } from '../../test/render';
import { Markdown } from './markdown';

describe('Markdown', () => {
  it('renders structured assistant content through the optional renderer', async () => {
    await render(<Markdown>{'# Result\n\n- first\n- second\n\n`const answer = 42`'}</Markdown>);

    expect(screen.getByText('Result')).toBeOnTheScreen();
    expect(screen.getByText('first')).toBeOnTheScreen();
    expect(screen.getByText('const answer = 42')).toBeOnTheScreen();
  });

  it('delegates links to the application', async () => {
    const onLinkPress = jest.fn();
    const user = userEvent.setup();
    await render(<Markdown onLinkPress={onLinkPress}>{'[Docs](https://example.com)'}</Markdown>);

    await user.press(screen.getByRole('link', { name: 'Docs' }));

    expect(onLinkPress).toHaveBeenCalledWith('https://example.com');
  });

  it('writes a link in the ink where the brand is too pale to read on the page', async () => {
    jest
      .mocked(useCSSVariable)
      .mockImplementation((names: string[]) =>
        names.map(
          (name) =>
            ({ '--color-primary': '#FFD60A', '--color-background': '#FFF8EF' })[name] as string
        )
      );
    await render(<Markdown onLinkPress={jest.fn()}>{'[Docs](https://example.com)'}</Markdown>);
    const className = String(screen.getByRole('link', { name: 'Docs' }).props.className);
    expect(className).toContain('text-foreground');
    expect(className).toContain('underline');
  });

  it("keeps a heading's face and weight in its emphasis", async () => {
    await render(
      <FontProvider
        value={{
          'font-normal': 'Brand_400Regular',
          'font-bold': 'Brand_700Bold',
          'font-display': 'Display_700Bold',
        }}
      >
        <Markdown>{'# Big *news* and **more**'}</Markdown>
      </FontProvider>
    );
    const family = (text: string) =>
      StyleSheet.flatten(screen.getByText(text).props.style).fontFamily;
    expect(family('news')).toBe('Display_700Bold');
    expect(family('more')).toBe('Display_700Bold');
    expect(StyleSheet.flatten(screen.getByText('news').props.style).fontStyle).toBe('italic');
    // The words inside a heading stay part of it, not headings of their own.
    expect(screen.getAllByRole('header')).toHaveLength(1);
  });

  it("keeps the caller's text colour in emphasis, and bolds strong text in the body face", async () => {
    await render(
      <FontProvider value={{ 'font-normal': 'Brand_400Regular', 'font-bold': 'Brand_700Bold' }}>
        <Markdown textStyle={{ color: 'rgb(1, 2, 3)' }}>{'Plain *soft* and **firm**'}</Markdown>
      </FontProvider>
    );
    const style = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style);
    expect(style('soft').color).toBe('rgb(1, 2, 3)');
    expect(style('soft').fontFamily).toBe('Brand_400Regular');
    expect(style('firm').color).toBe('rgb(1, 2, 3)');
    expect(style('firm').fontFamily).toBe('Brand_700Bold');
  });

  it('underlines a struck-through link and keeps it in the link colour', async () => {
    await render(
      <Markdown textStyle={{ color: 'rgb(1, 2, 3)' }} onLinkPress={jest.fn()}>
        {'~~[Old docs](https://example.com)~~'}
      </Markdown>
    );
    const style = StyleSheet.flatten(screen.getByRole('link', { name: 'Old docs' }).props.style);
    expect(style.textDecorationLine).toBe('underline line-through');
    expect(style.color).not.toBe('rgb(1, 2, 3)');
  });

  afterEach(() => {
    jest.mocked(useCSSVariable).mockImplementation((names: string[]) => names.map(() => undefined));
  });
});
