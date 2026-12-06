import { useWindowDimensions } from 'react-native';

/** Side rail and a wide reading column from 1024; the phone composition below. */
export const WIDE_BREAKPOINT = 1024;

export function useLayout() {
  const { width } = useWindowDimensions();
  return { width, wide: width >= WIDE_BREAKPOINT };
}
