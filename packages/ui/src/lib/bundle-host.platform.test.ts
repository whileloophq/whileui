import type * as NativeHost from './bundle-host';
import type * as WebHost from './bundle-host.web';

// A platform pair is one contract with two implementations: this holds the two files to
// the same module signature, both ways, at typecheck time.
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const hostPair: Same<typeof NativeHost, typeof WebHost> = true;

test('the native and web bundleHost files share one signature', () => {
  expect(hostPair).toBe(true);
});
