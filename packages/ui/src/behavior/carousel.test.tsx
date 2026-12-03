import { act, renderHook } from '@testing-library/react-native';
import { useCarousel } from './carousel';

const SLIDES = [
  { id: 'wheel', label: 'Saturday wheel workshop' },
  { id: 'glaze', label: 'Glaze chemistry evening' },
  { id: 'raku', label: 'Raku firing day' },
];

describe('useCarousel', () => {
  it('opens on its starting slide, and keeps it in place when its width changes', async () => {
    const onIndexChange = jest.fn();
    const { result } = await renderHook(() =>
      useCarousel({ slides: SLIDES, label: 'Featured classes', defaultIndex: 2, onIndexChange })
    );
    const scrollTo = jest.fn();
    const props = () => result.current.getScrollProps();
    (props().ref as { current: unknown }).current = { scrollTo };
    const layout = (width: number) =>
      act(async () =>
        props().onLayout!({ nativeEvent: { layout: { width, height: 200 } } } as never)
      );
    const scroll = (x: number) =>
      act(async () => props().onScroll({ nativeEvent: { contentOffset: { x, y: 0 } } } as never));

    await layout(300);
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 600, animated: false });
    // The scroll the placement makes lands where it was headed, and moves nothing.
    await scroll(600);
    // A rotation: the same slide, at the new width, at once.
    await layout(400);
    expect(scrollTo).toHaveBeenLastCalledWith({ x: 800, animated: false });
    await scroll(800);
    expect(result.current.index).toBe(2);
    expect(onIndexChange).not.toHaveBeenCalled();
    // A swipe after it is followed as before.
    await scroll(400);
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
  });
});
