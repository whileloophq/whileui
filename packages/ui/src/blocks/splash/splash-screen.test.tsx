import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { act, fireEvent, render, screen } from '../../test/render';
import { SplashScreen } from './splash-screen';

describe('SplashScreen', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('finishes once, on time, while its parent re-renders with a new callback', async () => {
    const finished = jest.fn();
    function App() {
      const [ticks, setTicks] = useState(0);
      return (
        <>
          <Pressable testID="tick" onPress={() => setTicks(ticks + 1)}>
            <Text>{ticks}</Text>
          </Pressable>
          {/* A new function every render, as an inline callback is. */}
          <SplashScreen appName="Kiln" duration={800} onAnimationComplete={() => finished()} />
        </>
      );
    }
    await render(<App />);

    for (let i = 0; i < 4; i++) {
      await act(async () => {
        jest.advanceTimersByTime(300);
      });
      await fireEvent.press(screen.getByTestId('tick'));
    }
    // 1200ms in, re-rendered every 300ms: the 800ms timer must have fired.
    expect(finished).toHaveBeenCalledTimes(1);
  });

  it('does not finish after it unmounts', async () => {
    const finished = jest.fn();
    const { unmount } = await render(
      <SplashScreen appName="Kiln" duration={800} onAnimationComplete={finished} />
    );
    await unmount();
    await act(async () => {
      jest.advanceTimersByTime(1000);
    });
    expect(finished).not.toHaveBeenCalled();
  });
});
