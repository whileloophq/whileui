import { MotionProvider } from '../../lib/motion-policy';
import { StyleSheet } from 'react-native';
import { render, screen } from '../../test/render';
import { Skeleton, SkeletonGroup } from './skeleton';

// The module object the component calls through; a namespace import is a copy of it.
const Reanimated =
  jest.requireMock<typeof import('react-native-reanimated')>('react-native-reanimated');
const withRepeat = jest.spyOn(Reanimated, 'withRepeat');
const cancelAnimation = jest.spyOn(Reanimated, 'cancelAnimation');

afterEach(() => {
  withRepeat.mockClear();
  cancelAnimation.mockClear();
});

describe('Skeleton', () => {
  it('runs one clock for every skeleton on screen, and stops it with the last', async () => {
    // The test wrapper disables motion so other suites are deterministic; turn it on here.
    const { unmount } = await render(
      <MotionProvider mode="full">
        <Skeleton className="h-4" />
        <Skeleton className="h-4" />
        <Skeleton className="h-4" />
      </MotionProvider>
    );
    expect(withRepeat).toHaveBeenCalledTimes(1);
    await unmount();
    expect(cancelAnimation).toHaveBeenCalledTimes(1);
  });

  it('holds still when motion is reduced', async () => {
    const { unmount } = await render(
      <MotionProvider mode="reduced">
        <Skeleton className="h-4" />
      </MotionProvider>
    );
    expect(withRepeat).not.toHaveBeenCalled();
    await unmount();
  });

  it('inside a group, leaves the pulse to the group', async () => {
    const { toJSON, unmount } = await render(
      <MotionProvider mode="full">
        <SkeletonGroup testID="group">
          <Skeleton testID="bone" className="h-4" />
          <Skeleton testID="bone" className="h-4" />
        </SkeletonGroup>
      </MotionProvider>
    );
    // The group's clock is the only one; the bones draw no animated style of their own.
    expect(withRepeat).toHaveBeenCalledTimes(1);
    const bones = JSON.stringify(toJSON()).match(/"testID":"bone"/g) ?? [];
    expect(bones).toHaveLength(2);
    await unmount();
  });
});

describe('a class on Skeleton', () => {
  it("beats the theme's radius, in every variant", async () => {
    const { unmount } = await render(
      <>
        <Skeleton testID="pulse" className="rounded-[3px]" />
        <Skeleton testID="shimmer" variant="shimmer" className="rounded-[3px]" />
        <Skeleton testID="plain" />
      </>
    );
    const radius = (id: string) =>
      StyleSheet.flatten(screen.getByTestId(id).props.style).borderRadius;
    expect(radius('pulse')).toBeUndefined();
    expect(radius('shimmer')).toBeUndefined();
    expect(radius('plain')).toBeGreaterThan(0);
    await unmount();
  });
});
