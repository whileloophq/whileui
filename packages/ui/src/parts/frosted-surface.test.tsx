import { Platform, StyleSheet, Text } from 'react-native';
import { useCSSVariable } from 'uniwind';
import { render, screen } from '../test/render';
import { Card } from '../components/card/card';
import { Surface } from '../components/surface/surface';
import { Sheet, SheetContent } from '../blocks/layout/sheet';
import { registerFrostedBlurView } from './frosted-surface';

/**
 * Blur comes only from a BlurView the app registers. The library never requires expo-blur
 * itself, even by a computed name: Jest resolves one, Metro cannot, and on a device every
 * frosted surface would throw a red error box instead of tinting.
 */
describe('frosted surfaces', () => {
  afterEach(() => registerFrostedBlurView(null));

  it('tint, and never load a blur library, when no BlurView is registered', async () => {
    const loaded = jest.fn();
    jest.doMock(
      'expo-blur',
      () => {
        loaded();
        return { BlurView: () => null };
      },
      { virtual: true }
    );

    await render(
      <Surface frosted>
        <Text>Glass</Text>
      </Surface>
    );

    expect(screen.getByText('Glass')).toBeOnTheScreen();
    expect(loaded).not.toHaveBeenCalled();
    jest.dontMock('expo-blur');
  });

  it('blur through the BlurView the app registers', async () => {
    const BlurView = jest.fn(() => null);
    registerFrostedBlurView(BlurView);

    await render(
      <Surface frosted>
        <Text>Glass</Text>
      </Surface>
    );

    expect(BlurView).toHaveBeenCalled();
  });

  it('blur a backdrop with the dark tint in a named dark theme', async () => {
    const BlurView = jest.fn((_props: { tint?: string }) => null);
    registerFrostedBlurView(BlurView);
    jest
      .spyOn(jest.requireMock<typeof import('uniwind')>('uniwind'), 'useUniwind')
      .mockReturnValue({ theme: 'paper-dark', hasAdaptiveThemes: false } as never);

    await render(
      <Sheet open frosted onOpenChange={() => {}}>
        <SheetContent>
          <Text>Glass</Text>
        </SheetContent>
      </Sheet>
    );

    const tints = BlurView.mock.calls.map(([props]) => props.tint);
    expect(tints.length).toBeGreaterThan(0);
    expect(new Set(tints)).toEqual(new Set(['dark']));
    jest.restoreAllMocks();
  });

  // Every flattened style in the rendered tree that `match` accepts.
  const styles = (match: (style: Record<string, unknown>) => boolean) => {
    type Node = { props?: { style?: unknown }; children?: (Node | string)[] | null };
    const found: Record<string, unknown>[] = [];
    const walk = (node: Node | Node[] | string | null) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach(walk);
      const style = StyleSheet.flatten(node.props?.style as never) as Record<string, unknown>;
      if (style && match(style)) found.push(style);
      (node.children ?? []).forEach(walk);
    };
    walk(screen.toJSON() as Node);
    return found;
  };
  const highlight = () =>
    styles(
      (style) =>
        typeof style.backgroundImage === 'string' && style.backgroundImage.includes('gradient')
    );

  it("blur within the surface's own corners on the web", async () => {
    jest.replaceProperty(Platform, 'OS', 'web');
    await render(
      <Surface frosted>
        <Text>Glass</Text>
      </Surface>
    );
    const found = styles((style) => 'backdropFilter' in style);
    expect(found).toHaveLength(1);
    expect(found[0]!.borderRadius).toBe('inherit');
    // The tint is not on the blur: there it took the outer corner inside the border and
    // left a sliver of the page at each corner. On a layer of its own, the clip shapes it.
    expect(found[0]!.backgroundColor).toBeUndefined();
    const tint = styles(
      (style) =>
        style.position === 'absolute' &&
        typeof style.backgroundColor === 'string' &&
        style.backgroundColor !== 'transparent' &&
        !('backdropFilter' in style)
    );
    expect(tint).toHaveLength(1);
    expect(tint[0]!.borderRadius).toBeUndefined();
    jest.restoreAllMocks();
  });

  it('light the top edge with a sheen that fades in, not a band with a hard edge', async () => {
    await render(
      <Surface frosted>
        <Text>Glass</Text>
      </Surface>
    );
    const [edge] = highlight();
    expect(edge?.backgroundImage).toMatch(
      /^linear-gradient\(to bottom, .+, rgba\(.+, 0\) \d+px\)$/
    );
    expect(edge?.borderTopWidth).toBeUndefined();
  });

  // A rounded layer of its own drew a second curve beside the border's at each corner.
  it("leave the lit edge's corners to the surface's clip, over its border", async () => {
    for (const os of ['ios', 'web'] as const) {
      jest.replaceProperty(Platform, 'OS', os);
      const result = await render(
        <Card frosted>
          <Text>Glass</Text>
        </Card>
      );
      // The surface clips what it holds, so the clip rounds the layer.
      const [frame] = result.root!.queryAll(
        (node) =>
          typeof node.props.className === 'string' &&
          node.props.className.includes('overflow-hidden')
      );
      expect(frame).toBeDefined();
      const [edge] = highlight();
      expect(edge?.borderRadius).toBeUndefined();
      expect(edge).toEqual(expect.objectContaining({ top: -1, left: -1, right: -1, bottom: -1 }));
      jest.restoreAllMocks();
    }
  });

  it("light each edge that faces the theme's light, as strongly as it faces it", async () => {
    jest
      .mocked(useCSSVariable)
      .mockImplementation((names: string[]) =>
        names.map((name) => (name === '--ui-light-angle' ? '315' : undefined))
      );
    await render(
      <Surface frosted>
        <Text>Glass</Text>
      </Surface>
    );
    const [edge] = highlight();
    const sheens = String(edge?.backgroundImage).split(/,\s*(?=linear-gradient)/);
    // From the top left: the top fades down, the left fades right, the others stay dark.
    expect(sheens.map((sheen) => sheen.match(/^linear-gradient\(to (\w+)/)?.[1])).toEqual([
      'bottom',
      'right',
    ]);
    jest.mocked(useCSSVariable).mockImplementation((names: string[]) => names.map(() => undefined));
  });
});
