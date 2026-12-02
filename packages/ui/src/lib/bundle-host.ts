import { TurboModuleRegistry } from 'react-native';

/**
 * iOS and Android: the dev server that served this bundle, as `host:port`, read from the
 * bundle's URL. Undefined in a build that was not served, such as a release.
 */
export function bundleHost(): string | undefined {
  const sourceCode = TurboModuleRegistry.get<{
    getConstants: () => { scriptURL?: string };
  }>('SourceCode');
  const scriptURL = sourceCode?.getConstants().scriptURL;
  const match = scriptURL?.match(/^https?:\/\/([^/?#]+)/);
  return match?.[1];
}
