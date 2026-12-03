import { useCSSVariable } from 'uniwind';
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

  afterEach(() => {
    jest.mocked(useCSSVariable).mockImplementation((names: string[]) => names.map(() => undefined));
  });
});
