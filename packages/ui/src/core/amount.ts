// Money entry with no renderer: a currency's decimals, the text a field may hold, and its
// value in minor units. `useAmountInput` builds the field's props on these.

/** The currency's decimal places, as `Intl` knows them. An unknown code throws. */
export function currencyDecimals(currency: string): number {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions()
    .maximumFractionDigits!;
}

/**
 * `text` in minor units, or `null` for a field with no digit yet, such as `-` or `.`, or
 * for text that is not an amount in a currency with `decimals` places, such as `1.234` in
 * euros. A trailing point reads as the whole amount, so `12.` is 1200 cents while the
 * field is mid-typing. Integer arithmetic on the digits, so `0.1 + 0.2` errors never
 * reach money.
 */
export function amountToMinor(text: string, decimals: number): number | null {
  const match = /^(-?)(\d*)(?:\.(\d*))?$/.exec(text);
  if (!match || (!match[2] && !match[3])) return null;
  const [, sign, whole = '', fraction = ''] = match;
  // Padded, never cut: cutting would read `12.5` yen as 12, and appending as 125.
  if (fraction.length > decimals) return null;
  const minor = Number(`${whole || '0'}${fraction.padEnd(decimals, '0')}`);
  if (!Number.isSafeInteger(minor)) return null;
  return sign && minor ? -minor : minor;
}

/**
 * `raw` as an amount field keeps it, or `null` when it is not an amount in a currency with
 * `decimals` places. A comma is the decimal point, as the decimal pad types one in much of
 * the world; a minus sign only when `signed`; a decimal past the currency's, or a number
 * past what JavaScript holds exactly, is refused rather than rounded.
 */
export function acceptAmountText(raw: string, decimals: number, signed = false): string | null {
  const next = raw.replace(',', '.');
  const shape = new RegExp(
    `^${signed ? '-?' : ''}\\d*${decimals ? `(?:\\.\\d{0,${decimals}})?` : ''}$`
  );
  if (!shape.test(next)) return null;
  if (next.replace(/\D/g, '').length > 15) return null;
  return next;
}
