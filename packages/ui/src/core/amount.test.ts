import { acceptAmountText, amountToMinor, currencyDecimals } from './amount';

describe('amounts', () => {
  it('takes each currency’s decimals from Intl', () => {
    expect([currencyDecimals('EUR'), currencyDecimals('JPY'), currencyDecimals('KWD')]).toEqual([
      2, 0, 3,
    ]);
  });

  it('turns text into minor units exactly, and half-typed text into nothing', () => {
    expect(amountToMinor('12.5', 2)).toBe(1250);
    expect(amountToMinor('0.1', 2)).toBe(10);
    expect(amountToMinor('-3.07', 2)).toBe(-307);
    expect(amountToMinor('1200', 0)).toBe(1200);
    expect(['', '-', '.', '-.'].map((text) => amountToMinor(text, 2))).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });

  it('reads a trailing point as the whole amount, so a field mid-typing still has a value', () => {
    expect(amountToMinor('12.', 2)).toBe(1200);
    expect(amountToMinor('-12.', 2)).toBe(-1200);
    expect(amountToMinor('.5', 2)).toBe(50);
  });

  it('refuses more decimals than the currency has, rather than shifting the amount', () => {
    // Padded but never cut, these read as 125 yen and 12.34 euros.
    expect(amountToMinor('12.5', 0)).toBeNull();
    expect(amountToMinor('1.234', 2)).toBeNull();
    expect(amountToMinor('12.', 0)).toBe(12);
  });

  it('accepts text as a field keeps it, a comma read as the decimal point', () => {
    expect(acceptAmountText('12,5', 2)).toBe('12.5');
    expect(acceptAmountText('12.', 2)).toBe('12.');
    expect(acceptAmountText('', 2)).toBe('');
  });

  it("refuses what the currency cannot hold: a decimal too many, a sign it doesn't take", () => {
    expect(acceptAmountText('1.234', 2)).toBeNull();
    expect(acceptAmountText('1.5', 0)).toBeNull();
    expect(acceptAmountText('-3', 2)).toBeNull();
    expect(acceptAmountText('-3', 2, true)).toBe('-3');
    expect(acceptAmountText('1a', 2)).toBeNull();
  });

  it('refuses a number past what JavaScript holds exactly, rather than rounding it', () => {
    expect(acceptAmountText('123456789012345', 0)).toBe('123456789012345');
    expect(acceptAmountText('1234567890123456', 0)).toBeNull();
  });
});
