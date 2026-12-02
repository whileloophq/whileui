import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

/**
 * The software keyboard's height while it is up, and 0 while it is not. Always 0 on the
 * web, where the browser makes room for its keyboard itself.
 */
export function useKeyboardHeight(): number {
  const [height, setHeight] = useState(() =>
    Platform.OS === 'web' ? 0 : (Keyboard.metrics()?.height ?? 0)
  );
  useEffect(() => {
    if (Platform.OS === 'web') return;
    // iOS says where the keyboard is going before it moves, so what sits above it moves
    // with it; Android says only once it is there.
    const ios = Platform.OS === 'ios';
    const shown = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (event) =>
      setHeight(event.endCoordinates.height)
    );
    const hidden = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () =>
      setHeight(0)
    );
    return () => {
      shown.remove();
      hidden.remove();
    };
  }, []);
  return height;
}
