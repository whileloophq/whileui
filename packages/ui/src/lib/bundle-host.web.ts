/**
 * The web's `bundleHost`: a browser agent reaches the page through `window.__agent`, not
 * the dev server, and React Native Web has no `TurboModuleRegistry` to read one from.
 */
export function bundleHost(): string | undefined {
  return undefined;
}
