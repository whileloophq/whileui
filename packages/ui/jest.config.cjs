/** @type {import('jest').Config} */
// RN and its ecosystem publish untranspiled Flow/ESM; everything listed here must go
// through babel rather than be treated as CommonJS.
const transformIgnorePatterns = [
  'node_modules/(?!(?:.pnpm/)?((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|uniwind|@rn-primitives/.*|react-native-calendars|react-native-reanimated|react-native-worklets))',
];

const native = {
  displayName: 'native',
  preset: 'jest-expo',
  // Jest has no native CSS event sink. The local resolver selects Reanimated's
  // platform-neutral initializer while leaving its testable animation engine intact.
  resolver: '<rootDir>/jest.resolver.cjs',
  moduleNameMapper: {
    '^react-native-worklets$': '<rootDir>/../../node_modules/react-native-worklets/src/mock.ts',
  },
  // Gesture Handler's native module and detectors, replaced by its own test doubles.
  setupFiles: ['react-native-gesture-handler/jestSetup'],
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
  testPathIgnorePatterns: ['/node_modules/', '\\.dom\\.test\\.ts$'],
  transformIgnorePatterns,
  collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.test.{ts,tsx}', '!src/test/**'],
};

// A browser DOM, for code that reads computed styles: React Native's jest setup cannot run
// beside jsdom, so these tests are their own project.
const dom = {
  displayName: 'dom',
  preset: 'jest-expo/web',
  testMatch: ['<rootDir>/src/**/*.dom.test.ts'],
  transformIgnorePatterns,
};

module.exports = {
  // Jest probes `watchman --version` before it runs; a wedged watchman daemon blocks that
  // call forever and the suite never starts. Node's own crawler is fast enough here.
  watchman: false,
  projects: [native, dom],
};
