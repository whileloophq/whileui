/**
 * The web's `bundleHost`: during development (`__DEV__`), the Expo dev server serves the
 * page on `location.host` and exposes the same `/expo-dev-plugins/broadcast` channel as
 * iOS and Android. In a static production export (`__DEV__` false), returns undefined so
 * no stray WebSocket is opened while `window.__agent` still works.
 */
export function bundleHost(): string | undefined {
  if (typeof __DEV__ === 'undefined' || !__DEV__) return undefined;
  const loc = (globalThis as { location?: { protocol?: string; host?: string } }).location;
  if (!loc?.host) return undefined;
  return loc.protocol === 'http:' || loc.protocol === 'https:' ? loc.host : undefined;
}
