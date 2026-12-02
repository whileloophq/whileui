import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compare, findings } from './check-design.mjs';

const ids = (source, file = 'apps/showcase/x/src/screens/Home.tsx') =>
  findings(source, file).map((f) => f.rule.id);

test('a theme colour written in a screen is caught; in a palette file it is the point', () => {
  assert.deepEqual(ids(`<Feather color="#9FE2BF" />`), ['hex']);
  assert.deepEqual(
    ids(`export const C = { signal: '#FF4D00' };`, 'apps/showcase/x/src/palette.ts'),
    []
  );
});

test('one-off sizes and off-preset radii are caught, the scale is not', () => {
  assert.deepEqual(ids(`<Text className="text-[19px]" />`), ['text-size']);
  assert.deepEqual(ids(`<View className="rounded-3xl" />`), ['radius']);
  assert.deepEqual(ids(`<View className="rounded-xl rounded-full" /><Text size="lg" />`), []);
});

test('a hand-rolled shadow is caught', () => {
  assert.deepEqual(ids(`style={{ shadowOpacity: 0.2 }}`), ['shadow']);
});

test('inline values are caught like their class forms, except in value files', () => {
  assert.deepEqual(ids(`style={{ boxShadow: '0 4px 12px black' }}`), ['shadow']);
  assert.deepEqual(ids(`const SHADE = 'rgba(12, 8, 6, 0.65)';`), ['hex']);
  assert.deepEqual(ids(`style={{ fontSize: 28 }}`), ['text-size']);
  assert.deepEqual(ids(`style={{ borderTopLeftRadius: 10 }}`), ['radius']);
  assert.deepEqual(ids(`const F = { fontSize: 28 };`, 'apps/showcase/x/fonts.ts'), []);
  assert.deepEqual(ids(`<Text>Done ✓</Text>`), ['emoji']);
});

test('the shapes a second review found are caught too', () => {
  assert.deepEqual(ids(`const c = '#fff';`), ['hex']);
  assert.deepEqual(ids(`style={{ color: 'oklch(0.7 0.1 30)' }}`), ['hex']);
  assert.deepEqual(ids(`<Text>★ Featured</Text>`), ['emoji']);
});


test('an emoji in the interface is caught', () => {
  assert.deepEqual(ids(`<Text>Hi, Morgan 👋</Text>`), ['emoji']);
});

test('the allowance is a ratchet: more fails, fewer asks for the number to come down', () => {
  const rule = { why: 'why' };
  const two = {
    hex: [
      { rule, where: 'a:1' },
      { rule, where: 'a:2' },
    ],
  };
  assert.deepEqual(compare('app', two, { hex: 2 }), []);
  assert.match(compare('app', two, { hex: 1 })[0], /2 hex \(allowed 1\)/);
  assert.match(compare('app', {}, { hex: 2 })[0], /down to 0 from 2. Lower ALLOWANCES.app/);
  assert.match(compare('app', two)[0], /allowed 0/);
});
