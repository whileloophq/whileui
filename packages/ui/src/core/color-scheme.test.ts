import { colorSchemeOf } from './color-scheme';

describe('colorSchemeOf', () => {
  it('reads the scheme from a theme name', () => {
    expect(colorSchemeOf('light')).toBe('light');
    expect(colorSchemeOf('dark')).toBe('dark');
    expect(colorSchemeOf('paper-light')).toBe('light');
    expect(colorSchemeOf('paper-dark')).toBe('dark');
  });

  it('treats an unknown or missing name as light', () => {
    expect(colorSchemeOf('atelier')).toBe('light');
    expect(colorSchemeOf(null)).toBe('light');
    expect(colorSchemeOf(undefined)).toBe('light');
  });
});
