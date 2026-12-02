import type * as NativeContent from './popover-content';
import type * as WebContent from './popover-content.web';

// A platform pair is one contract with two implementations. tsc types the base file and
// Metro picks the `.web` one, so nothing else would notice the two drifting apart. This
// holds the pair to the same module signature, both ways, at typecheck time.

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const contentPair: Same<typeof NativeContent, typeof WebContent> = true;

test('the native and web Popover files share one signature', () => {
  expect(contentPair).toBe(true);
});
