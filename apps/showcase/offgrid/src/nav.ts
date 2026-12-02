import { useCallback } from 'react';
import { Platform } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

/**
 * Every move between screens goes through expo-router, so Android back, the browser's
 * history and a deep link (offgrid://product/001, /product/001 on the web) all reach the
 * same screens.
 */
export const nav = {
  product: (id: string) => router.push({ pathname: '/product/[id]', params: { id } }),
  bag: () => router.push('/bag'),
  /** Back one screen; a screen opened from a link has nothing behind it, so go to the shop. */
  back: () => (router.canGoBack() ? router.back() : router.replace('/')),
  /** The shop, dropping whatever was opened on top of it. */
  home: () => router.dismissTo('/'),
};

/** Names the page in the browser's tab and history while its screen is in focus. */
export function usePageTitle(title: string) {
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS === 'web' && typeof document !== 'undefined') document.title = title;
    }, [title])
  );
}
