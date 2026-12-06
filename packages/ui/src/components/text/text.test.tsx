import * as React from 'react';
import { StyleSheet } from 'react-native';
import { FontProvider } from '../../lib/font-context';
import { render, screen } from '../../test/render';
import { Text } from './text';

describe('Text', () => {
  // Padding on one side pushes every centred label (badge counts, button labels, initials)
  // off centre.
  it('takes the app font without padding one side', async () => {
    await render(
      <FontProvider value={{ 'font-normal': 'Brand_400Regular', 'font-bold': 'Brand_700Bold' }}>
        <Text className="font-bold">12</Text>
      </FontProvider>
    );
    const style = StyleSheet.flatten(screen.getByText('12').props.style);

    expect(style).toMatchObject({ fontFamily: 'Brand_700Bold' });
    expect(style).not.toHaveProperty('paddingRight');
  });

  it('renders an eyebrow at the label scale in the muted colour', async () => {
    await render(<Text variant="eyebrow">Members</Text>);

    const eyebrow = screen.getByText('Members');
    expect(eyebrow.props.className).toContain('text-muted-foreground');
    expect(eyebrow).toHaveStyle({ fontSize: 13 });
  });

  it('gives headings semantic navigation and the headline token scale', async () => {
    await render(<Text variant="heading">Overview</Text>);

    const heading = screen.getByRole('header', { name: 'Overview' });
    expect(heading).toHaveStyle({ fontSize: 24 });
  });

  it('steps up the scale with each size, so 3xl is larger than 2xl', async () => {
    await render(
      <>
        <Text size="2xl">Headline</Text>
        <Text size="3xl">Display</Text>
      </>
    );
    const size = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style).fontSize;
    expect(size('Display')).toBeGreaterThan(size('Headline') as number);
  });

  it('lets a caller override the semantic body style', async () => {
    await render(
      <Text variant="body" style={{ fontSize: 18 }}>
        Summary
      </Text>
    );

    expect(screen.getByText('Summary')).toHaveStyle({ fontSize: 18 });
  });

  it('does not override class-based sizing when no semantic role was requested', async () => {
    await render(<Text className="text-3xl">Custom display</Text>);

    expect(screen.getByText('Custom display')).not.toHaveStyle({ fontSize: 15 });
  });
});

// A caller's class beats the value the component sets inline from its tokens. Uniwind
// applies inline style after className, so the inline value is left out where a class sets
// the same property; kept, it would beat `rounded-full` with no error.
describe('Text classes', () => {
  it("lets a size class replace a variant's token size", async () => {
    await render(
      <>
        <Text variant="heading" className="text-6xl">
          Nature Power
        </Text>
        <Text variant="heading">Tyrolean Alps</Text>
      </>
    );
    expect(
      StyleSheet.flatten(screen.getByText('Nature Power').props.style).fontSize
    ).toBeUndefined();
    expect(
      StyleSheet.flatten(screen.getByText('Tyrolean Alps').props.style).fontSize
    ).toBeGreaterThan(0);
  });
});

describe('Text for agents', () => {
  it('keeps its node when its children change between words and nested texts', async () => {
    const ref = React.createRef<React.ComponentRef<typeof Text>>();
    const Total = ({ count }: { count: number }) => (
      <Text ref={ref} testID="total">
        Total {count > 0 && <Text>{count}</Text>}
      </Text>
    );
    const { rerender } = await render(<Total count={0} />);
    const first = ref.current;
    await rerender(<Total count={3} />);

    expect(ref.current).toBe(first);
    expect(screen.getByTestId('total')).toHaveTextContent('Total 3');
  });
});

// A look's voice is more than its weights: a face for headlines and one for code. Both
// keys are optional, so an app that names neither draws every variant in the family of
// its weight.
describe('Text faces', () => {
  const weights = {
    'font-normal': 'Body_400Regular',
    'font-medium': 'Body_500Medium',
    'font-semibold': 'Body_600SemiBold',
    'font-bold': 'Body_700Bold',
  };
  const familyOf = (text: string) =>
    StyleSheet.flatten(screen.getByText(text).props.style).fontFamily;

  it('draws display and heading text in the display face', async () => {
    await render(
      <FontProvider value={{ ...weights, 'font-display': 'Poster_400Regular' }}>
        <Text variant="display">$73,328</Text>
        <Text variant="heading">Accounts</Text>
        <Text variant="title">Recent</Text>
        <Text className="font-display">Drop 07</Text>
      </FontProvider>
    );
    expect(familyOf('$73,328')).toBe('Poster_400Regular');
    expect(familyOf('Accounts')).toBe('Poster_400Regular');
    expect(familyOf('Recent')).toBe('Body_600SemiBold');
    expect(familyOf('Drop 07')).toBe('Poster_400Regular');
    expect(screen.getByText('Accounts').props.className).not.toContain('font-display');
  });

  it('draws code in the mono face', async () => {
    await render(
      <FontProvider value={{ ...weights, 'font-mono': 'Code_400Regular' }}>
        <Text variant="code">npx whileui doctor</Text>
      </FontProvider>
    );
    expect(familyOf('npx whileui doctor')).toBe('Code_400Regular');
  });

  it('keeps the weight families when the map names no faces', async () => {
    await render(
      <FontProvider value={weights}>
        <Text variant="display">$73,328</Text>
        <Text variant="heading">Accounts</Text>
        <Text variant="code">npx whileui doctor</Text>
      </FontProvider>
    );
    expect(familyOf('$73,328')).toBe('Body_700Bold');
    expect(familyOf('Accounts')).toBe('Body_700Bold');
    expect(familyOf('npx whileui doctor')).toBe('Body_400Regular');
  });

  it("lets a caller's family class replace the display face", async () => {
    await render(
      <FontProvider value={{ ...weights, 'font-display': 'Poster_400Regular' }}>
        <Text variant="heading" className="font-sans">
          Accounts
        </Text>
      </FontProvider>
    );
    expect(familyOf('Accounts')).toBe('Body_700Bold');
  });
});
