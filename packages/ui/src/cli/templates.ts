/** The files `init` writes, and the text `doctor` shows when one is missing or wrong. */

export const PACKAGE_NAME = '@thewhileloop/whileui';

export function metroConfig(cssEntry: string): string {
  return `const { getDefaultConfig } = require('expo/metro-config');
const { withWhileUIMetro } = require('${PACKAGE_NAME}/metro');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

module.exports = withWhileUIMetro(config, {
  cssEntryFile: './${cssEntry}',
});
`;
}

export const IMPORT_TAILWIND = `@import 'tailwindcss';`;
export const IMPORT_UNIWIND = `@import 'uniwind';`;
export const IMPORT_WHILEUI = `@import '${PACKAGE_NAME}/whileui.css';`;
export const BASE_IMPORTS = [IMPORT_TAILWIND, IMPORT_UNIWIND, IMPORT_WHILEUI];

export function importTheme(themeFile: string): string {
  return `@import './${themeFile}';`;
}

export const ROOT_WIRING = `import { WhileUIProvider } from '${PACKAGE_NAME}';

  <WhileUIProvider>
    {/* your app */}
  </WhileUIProvider>`;
