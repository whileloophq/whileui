import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { MotionProvider, type MotionMode } from './motion-policy';
import { useOverlayPresence } from './overlay-presence';

function renderPresence(mode: MotionMode, visible: boolean) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MotionProvider mode={mode}>{children}</MotionProvider>
  );
  return renderHook(
    ({ open }: { open: boolean }) =>
      useOverlayPresence({ visible: open, openDuration: 200, closeDuration: 150 }),
    { initialProps: { open: visible }, wrapper }
  );
}

describe('useOverlayPresence', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('mounts in the render that opens it, so the first frame has a panel', async () => {
    const { result, rerender } = await renderPresence('full', false);
    expect(result.current.mounted).toBe(false);
    await rerender({ open: true });
    expect(result.current.mounted).toBe(true);
  });

  it('stays mounted through the exit animation, then unmounts', async () => {
    const { result, rerender } = await renderPresence('full', true);
    await rerender({ open: false });
    expect(result.current.mounted).toBe(true);

    await act(async () => {
      jest.advanceTimersByTime(149);
    });
    expect(result.current.mounted).toBe(true);
    await act(async () => {
      jest.advanceTimersByTime(1);
    });
    expect(result.current.mounted).toBe(false);
  });

  it('unmounts at once when motion is reduced', async () => {
    const { result, rerender } = await renderPresence('reduced', true);
    await rerender({ open: false });
    await act(async () => {
      jest.advanceTimersByTime(0);
    });
    expect(result.current.mounted).toBe(false);
  });

  it('keeps the panel when it reopens before the exit finishes', async () => {
    const { result, rerender } = await renderPresence('full', true);
    await rerender({ open: false });
    await act(async () => {
      jest.advanceTimersByTime(100);
    });
    await rerender({ open: true });
    await act(async () => {
      jest.advanceTimersByTime(500);
    });
    expect(result.current.mounted).toBe(true);
  });
});
