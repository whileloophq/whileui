import type * as NativeContent from './select-content';
import type * as WebContent from './select-content.web';
import type * as NativeItem from './select-item';
import type * as WebItem from './select-item.web';
import type * as NativeTrigger from './select-trigger';
import type * as WebTrigger from './select-trigger.web';

// A platform pair is one contract with two implementations. tsc types the base file and
// Metro picks the `.web` one, so nothing else would notice the two drifting apart: a prop
// one accepts and the other ignores, or an export one has and the other lacks. This holds
// each pair to the same module signature, both ways, at typecheck time.

type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;

const contentPair: Same<typeof NativeContent, typeof WebContent> = true;
const itemPair: Same<typeof NativeItem, typeof WebItem> = true;
const triggerPair: Same<typeof NativeTrigger, typeof WebTrigger> = true;

test('the native and web Select files share one signature', () => {
  expect(contentPair && itemPair && triggerPair).toBe(true);
});
