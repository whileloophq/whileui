import { StyleSheet } from 'react-native';
import { act, render, screen } from '../../test/render';
import { SmartImage } from './smart-image';

type Rendered = Awaited<ReturnType<typeof render>>;

function imageIn(result: Rendered) {
  const [image] = result.root!.queryAll(
    (instance) => instance.props.source != null && typeof instance.props.onLoad === 'function'
  );
  if (!image) throw new Error('SmartImage did not render its image');
  return image;
}

function skeletonIn(result: Rendered) {
  return result.root!.queryAll((instance) => {
    const className = instance.props.className as unknown;
    return typeof className === 'string' && className.includes('absolute inset-0');
  });
}

describe('SmartImage', () => {
  it('sizes and fits its image through props, which expo-image reads, not classes', async () => {
    const result = await render(
      <SmartImage source={{ uri: 'a.png' }} alt="Bowl" objectFit="contain" />
    );
    const image = imageIn(result);
    // Uniwind drops a class on a component it does not wrap, so a sized class would leave
    // the image at no size on device.
    expect(image.props.className).toBeUndefined();
    expect(image.props.style).toEqual(expect.objectContaining({ width: '100%', height: '100%' }));
    expect(image.props.contentFit).toBe('contain');
  });

  it('keeps the part of the picture its caller names in the crop', async () => {
    const result = await render(
      <SmartImage source={{ uri: 'a.png' }} alt="Pizza" objectPosition={{ right: 0, top: '20%' }} />
    );
    expect(imageIn(result).props.contentPosition).toEqual({ right: 0, top: '20%' });
  });

  it('fetches a high-priority picture first and at once', async () => {
    const result = await render(
      <SmartImage source={{ uri: 'a.png' }} alt="Hero" priority="high" />
    );
    const image = imageIn(result);
    expect(image.props.priority).toBe('high');
    expect(image.props.loading).toBe('eager');
  });

  it('leaves a picture lazy unless its caller asks for it first', async () => {
    const result = await render(<SmartImage source={{ uri: 'a.png' }} alt="Later" />);
    expect(imageIn(result).props.loading).toBeUndefined();
  });

  it('keeps the image’s own props still as it loads, so iOS does not load it again', async () => {
    const result = await render(<SmartImage source={{ uri: 'a.png' }} alt="Bowl" />);
    const before = imageIn(result).props.style;
    await act(async () => imageIn(result).props.onLoad({ nativeEvent: {} }));
    expect(imageIn(result).props.style).toEqual(before);
    expect(skeletonIn(result)).toHaveLength(0);
  });

  it('exposes its image to screen readers under its alt text', async () => {
    const result = await render(<SmartImage source={{ uri: 'a.png' }} alt="Celadon bowl" />);
    const image = imageIn(result);
    // On iOS and Android expo-image skips an image that is not `accessible`.
    expect(image.props.accessible).toBe(true);
    expect(image.props.accessibilityRole).toBe('image');
    expect(image.props.accessibilityLabel).toBe('Celadon bowl');
  });

  it('returns to its loading phase when the rendered image starts another load', async () => {
    const result = await render(
      <SmartImage source={{ uri: 'first.png' }} alt="Preview" className="h-20 w-20" />
    );
    expect(skeletonIn(result)).toHaveLength(1);

    await act(async () => imageIn(result).props.onLoad({ nativeEvent: {} }));
    expect(skeletonIn(result)).toHaveLength(0);

    await act(async () => imageIn(result).props.onLoadStart());
    expect(skeletonIn(result)).toHaveLength(1);
  });

  // Once a load had failed over to the fallback, it stayed there for every later source.
  it('shows a new source after an earlier one fell back', async () => {
    const result = await render(
      <SmartImage source={{ uri: 'broken.png' }} fallbackSource={{ uri: 'fallback.png' }} alt="" />
    );
    await act(async () => imageIn(result).props.onError({ nativeEvent: {} }));
    expect([imageIn(result).props.source].flat()).toEqual([{ uri: 'fallback.png' }]);

    await result.rerender(
      <SmartImage source={{ uri: 'next.png' }} fallbackSource={{ uri: 'fallback.png' }} alt="" />
    );
    expect([imageIn(result).props.source].flat()).toEqual([{ uri: 'next.png' }]);
    expect(skeletonIn(result)).toHaveLength(1);

    // A new object for the same picture is the same source: nothing starts over.
    await act(async () => imageIn(result).props.onLoad({ nativeEvent: {} }));
    await result.rerender(
      <SmartImage source={{ uri: 'next.png' }} fallbackSource={{ uri: 'fallback.png' }} alt="" />
    );
    expect(skeletonIn(result)).toHaveLength(0);
  });
});

// Uniwind applies inline style after `className`, so the token radius beat a caller's class.
describe('SmartImage class overrides', () => {
  it("lets a caller's radius class beat the token radius", async () => {
    await render(<SmartImage testID="themed" source={{ uri: 'a.png' }} alt="Bowl" />);
    expect(StyleSheet.flatten(screen.getByTestId('themed').props.style).borderRadius).toEqual(
      expect.any(Number)
    );

    await render(
      <SmartImage testID="classed" source={{ uri: 'a.png' }} alt="Bowl" className="rounded-[3px]" />
    );
    expect(StyleSheet.flatten(screen.getByTestId('classed').props.style)).not.toHaveProperty(
      'borderRadius'
    );
  });
});
