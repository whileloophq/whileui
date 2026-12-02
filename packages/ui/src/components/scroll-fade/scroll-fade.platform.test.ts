import type * as NativeFade from './scroll-fade';
import type * as WebFade from './scroll-fade.web';

// A platform pair is one contract with two implementations: this holds the two files to
// the same module signature, both ways, at typecheck time.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const fadePair: Same<typeof NativeFade, typeof WebFade> = true;

test('the native and web ScrollFade files share one signature', () => {
  expect(fadePair).toBe(true);
});
