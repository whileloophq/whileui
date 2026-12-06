import { format } from 'node:util';
import '@testing-library/react-native/dist/matchers/extend-expect';
import { enableAgentControls } from '../core/agent-registry';

// Every suite may read controls the way an agent does, as an app with the bridge installed.
enableAgentControls();

// SDK 58 initializes the native Worklets and CSS bridges during module import.
// `jest.config.cjs` selects their supported test-safe paths.
jest.mock('react-native-reanimated', () => {
  const mock = jest.requireActual('react-native-reanimated/mock');
  const { useState } = jest.requireActual<typeof import('react')>('react');
  return {
    ...mock,
    // The library mock makes a new shared value on every render; the real hook keeps one
    // for the component's life, so an effect that lists one does not re-run on every render.
    useSharedValue: <T>(init: T) => useState(() => mock.useSharedValue(init))[0],
    // The library mock returns the bare initial value, which a module-level clock cannot
    // write to; the real `makeMutable` returns a shared value.
    makeMutable: <T>(value: T) => ({ value }),
    // The library mock calls an animation's callback at once; the real one calls it when
    // the animation ends. An overlay that unmounts on its exit's callback would otherwise
    // vanish in tests while it still shows in an app.
    withTiming: <T>(
      toValue: T,
      config?: { duration?: number },
      callback?: (finished: boolean) => void
    ) => {
      if (callback) setTimeout(() => callback(true), config?.duration ?? 0);
      return toValue;
    },
    interpolate: (value: number, input: number[], output: number[]) => {
      const inputSpan = input[input.length - 1] - input[0];
      const progress = inputSpan === 0 ? 0 : (value - input[0]) / inputSpan;
      return output[0] + progress * (output[output.length - 1] - output[0]);
    },
  };
});

// Uniwind resolves CSS variables from Metro-compiled CSS, which Jest has no way to
// produce. Returning undefined drives components down the same fallback path they
// take when a consuming app omits a token — the behaviour worth testing — without a
// "couldn't find your variable" warning per render.
jest.mock('uniwind', () => ({
  ...jest.requireActual('uniwind'),
  useCSSVariable: jest.fn((names: string | string[]) =>
    Array.isArray(names) ? names.map(() => undefined) : undefined
  ),
}));

// A warning React or a library prints is a defect the test did not look for: an update
// outside act(), a list without keys, a prop a component does not take. It fails the test
// that raised it. A test that means to raise one spies on the console itself, which
// replaces this spy; a suite's own spy, made once for all its tests, is left alone.
let warned: string[] = [];
let spies: jest.SpyInstance[] = [];
beforeEach(() => {
  warned = [];
  spies = (['error', 'warn'] as const)
    .filter((kind) => !jest.isMockFunction(console[kind]))
    .map((kind) =>
      jest.spyOn(console, kind).mockImplementation((...args: unknown[]) => {
        warned.push(`console.${kind}: ${format(...args)}`.slice(0, 600));
      })
    );
});

afterEach(() => {
  jest.clearAllMocks();
  // Only the spies made above, never a suite's own.
  for (const spy of spies) spy.mockRestore();
  if (warned.length > 0) throw new Error(`The test printed:\n${warned.join('\n')}`);
});
