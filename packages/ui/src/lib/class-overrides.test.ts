import { withoutClassOverrides } from './class-overrides';

const TOKENS = {
  minHeight: 44,
  borderRadius: 12,
  paddingHorizontal: 16,
  paddingVertical: 10,
  backgroundColor: '#fff',
  borderWidth: 1,
  borderColor: '#ddd',
  fontSize: 14,
  letterSpacing: 0.2,
};

describe('withoutClassOverrides', () => {
  it('drops the token a class sets, keeping the rest', () => {
    expect(withoutClassOverrides(TOKENS, 'rounded-full h-[78px] bg-lime')).toEqual({
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: '#ddd',
      fontSize: 14,
      letterSpacing: 0.2,
    });
  });

  it('tells a type size from a text colour', () => {
    expect(withoutClassOverrides(TOKENS, 'text-[17px]')).not.toHaveProperty('fontSize');
    expect(withoutClassOverrides(TOKENS, 'text-lg')).not.toHaveProperty('fontSize');
    expect(withoutClassOverrides(TOKENS, 'text-white')).toHaveProperty('fontSize', 14);
    expect(withoutClassOverrides(TOKENS, 'text-[#333]')).toHaveProperty('fontSize', 14);
    expect(withoutClassOverrides({ color: '#000' }, 'text-center')).toEqual({ color: '#000' });
  });

  it('tells a border width from a border colour', () => {
    expect(withoutClassOverrides(TOKENS, 'border-0')).not.toHaveProperty('borderWidth');
    expect(withoutClassOverrides(TOKENS, 'border-0')).toHaveProperty('borderColor');
    expect(withoutClassOverrides(TOKENS, 'border-forest')).not.toHaveProperty('borderColor');
    expect(withoutClassOverrides(TOKENS, 'border-forest')).toHaveProperty('borderWidth', 1);
  });

  it('drops a grow the component sets when a class grows or fixes it', () => {
    const row = { flexGrow: 0, height: 40 };
    for (const cls of ['grow', 'grow-0', 'grow-[2]', 'flex-1', 'flex-auto', 'flex-none']) {
      expect(withoutClassOverrides(row, cls)).toEqual({ height: 40 });
    }
    expect(withoutClassOverrides(row, 'flex-row')).toEqual(row);
    expect(withoutClassOverrides(row, 'flex-wrap')).toEqual(row);
  });

  it('leaves the token for a sided radius, which already wins on its own', () => {
    expect(withoutClassOverrides(TOKENS, 'rounded-t-none')).toHaveProperty('borderRadius', 12);
  });

  it('drops the corners a radius class covers, which an inline corner would beat', () => {
    const sheet = { borderTopLeftRadius: 16, borderTopRightRadius: 16, borderWidth: 1 };
    expect(withoutClassOverrides(sheet, 'rounded-3xl')).toEqual({ borderWidth: 1 });
    expect(withoutClassOverrides(sheet, 'rounded-t-[28px]')).toEqual({ borderWidth: 1 });
    expect(withoutClassOverrides(sheet, 'rounded-b-xl')).toEqual(sheet);
    expect(withoutClassOverrides(sheet, 'rounded-tl-none')).toEqual({
      borderTopRightRadius: 16,
      borderWidth: 1,
    });
  });

  it('drops the edges a border class covers, which an inline edge would beat', () => {
    const panel = { borderTopWidth: 1, borderLeftWidth: 1, borderRightWidth: 1, padding: 8 };
    expect(withoutClassOverrides(panel, 'border-0')).toEqual({ padding: 8 });
    expect(withoutClassOverrides(panel, 'border-t-2')).toEqual({
      borderLeftWidth: 1,
      borderRightWidth: 1,
      padding: 8,
    });
    expect(withoutClassOverrides(panel, 'border-x')).toEqual({ borderTopWidth: 1, padding: 8 });
    // A side colour is not a width.
    expect(withoutClassOverrides(panel, 'border-t-forest')).toEqual(panel);
  });

  it('drops the padding a side class covers, and keeps the other sides as longhands', () => {
    const card = { padding: 16, backgroundColor: '#fff' };
    expect(withoutClassOverrides(card, 'pt-0')).toEqual({
      paddingBottom: 16,
      paddingLeft: 16,
      paddingRight: 16,
      backgroundColor: '#fff',
    });
    expect(withoutClassOverrides(card, 'pt-0 pb-2')).toEqual({
      paddingLeft: 16,
      paddingRight: 16,
      backgroundColor: '#fff',
    });
    expect(withoutClassOverrides(card, 'px-0')).toEqual({
      paddingTop: 16,
      paddingBottom: 16,
      backgroundColor: '#fff',
    });
    // An axis shorthand is more specific than `padding`, so its value fills its own sides.
    expect(withoutClassOverrides({ padding: 8, paddingVertical: 12 }, 'pb-0')).toEqual({
      paddingTop: 12,
      paddingLeft: 8,
      paddingRight: 8,
    });
    // A longhand the component set stays as it was.
    expect(withoutClassOverrides({ paddingVertical: 10, paddingTop: 4 }, 'pb-0')).toEqual({
      paddingTop: 4,
    });
  });

  it('answers each side class with its own side', () => {
    const sides = { paddingHorizontal: 16, paddingVertical: 10 };
    expect(withoutClassOverrides(sides, 'pb-[3px]')).toEqual({
      paddingHorizontal: 16,
      paddingTop: 10,
    });
    expect(withoutClassOverrides(sides, 'pl-0')).toEqual({
      paddingVertical: 10,
      paddingRight: 16,
    });
    expect(withoutClassOverrides(sides, 'pr-0')).toEqual({ paddingVertical: 10, paddingLeft: 16 });
    // A logical class keeps the other side logical, so it holds in a right-to-left layout.
    expect(withoutClassOverrides(sides, 'ps-0')).toEqual({ paddingVertical: 10, paddingEnd: 16 });
    expect(withoutClassOverrides(sides, 'pe-0')).toEqual({
      paddingVertical: 10,
      paddingStart: 16,
    });
    expect(withoutClassOverrides({ paddingStart: 4, paddingLeft: 4 }, 'pl-2')).toEqual({});
    // Not padding at all.
    expect(withoutClassOverrides(sides, 'pointer-events-none')).toBe(sides);
  });

  it('ignores platform and state classes, which apply only some of the time', () => {
    expect(withoutClassOverrides(TOKENS, 'web:rounded-full active:bg-lime ios:h-20')).toBe(TOKENS);
  });

  it('honours the important prefix', () => {
    expect(withoutClassOverrides(TOKENS, '!px-0')).not.toHaveProperty('paddingHorizontal');
  });

  it('returns the style untouched without a class', () => {
    expect(withoutClassOverrides(TOKENS, undefined)).toBe(TOKENS);
    expect(withoutClassOverrides(TOKENS, 'flex-row gap-2')).toBe(TOKENS);
    expect(withoutClassOverrides(null, 'rounded-full')).toBeNull();
  });
});
