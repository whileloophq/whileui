/**
 * The catalog's seven looks, as colour and shape. Pure data: `scripts/theme.ts` turns it
 * into `theme.generated.css` (one Uniwind variant per look and scheme) and the app reads
 * it for the theme picker. Fonts live in `fonts.ts`, which only the app can load.
 *
 * Each look is a genre, not a palette swap: print, editorial, a dusk photograph under an
 * ASCII dither, hardware, film grain, brutalist print and cut paper. Switching looks
 * is the token system's acceptance test: every component should feel like it belongs to
 * a different product with no component code involved.
 */
import { themeFromSeeds, type ThemePreset } from '@thewhileloop/whileui/core';

export type ThemeKey = 'paper' | 'atelier' | 'dusk' | 'tungsten' | 'grain' | 'mono' | 'bloom';

export interface CatalogPalette {
  key: ThemeKey;
  name: string;
  tagline: string;
  preset: ThemePreset;
}

export const PALETTES: CatalogPalette[] = [
  {
    key: 'paper',
    name: 'Paper',
    tagline: 'Classic print: ink, paper and poster red',
    preset: themeFromSeeds({
      name: 'paper',
      description: 'Ink on paper, ultramarine and poster red',
      light: {
        background: '#F6F4EF',
        foreground: '#17171E',
        primary: '#3338D6',
        accent: '#D7261E',
      },
      dark: { background: '#141519', foreground: '#EDECE6', primary: '#9A9CFF', accent: '#FF5A4E' },
      overrides: {
        light: {
          card: '#FFFFFF',
          popover: '#FFFFFF',
          mutedForeground: '#5F6068',
          border: '#DAD8D0',
        },
        dark: {
          card: '#1D1E25',
          popover: '#22232B',
          mutedForeground: '#A1A2AB',
          border: '#2E2F38',
        },
      },
      visual: {
        radiusSm: 8,
        radiusMd: 12,
        radiusLg: 16,
        radiusXl: 22,
        badgeRadius: 6,
        shadowOpacitySm: 0.05,
        shadowOpacityMd: 0.09,
        shadowOpacityLg: 0.16,
        letterSpacingHeadline: -0.6,
        fontSizeDisplay: 40,
      },
    }),
  },
  {
    key: 'atelier',
    name: 'Atelier',
    tagline: 'Editorial: linen, terracotta and a serif',
    preset: themeFromSeeds({
      name: 'atelier',
      description: 'Linen, terracotta and verdigris',
      light: {
        background: '#F3EDE2',
        foreground: '#2B2118',
        primary: '#A84A22',
        accent: '#1F6F54',
      },
      dark: { background: '#1A1510', foreground: '#EFE6D8', primary: '#E8935F', accent: '#6FD0A8' },
      overrides: {
        light: {
          card: '#FBF7EF',
          popover: '#FFFDF8',
          border: '#CDBFAC',
          mutedForeground: '#6B5B4A',
        },
        dark: {
          card: '#241C15',
          popover: '#2A2119',
          border: '#4A3D30',
          mutedForeground: '#A8977F',
        },
      },
      visual: {
        radiusSm: 3,
        radiusMd: 5,
        radiusLg: 8,
        radiusXl: 12,
        badgeRadius: 3,
        controlHeightSm: 32,
        controlHeightDefault: 40,
        controlHeightLg: 48,
        controlPaddingXDefault: 14,
        surfacePaddingDefault: 18,
        fontSizeBase: 14,
        fontSizeLg: 16,
        fontSizeXl: 19,
        fontSize2xl: 23,
        fontSizeDisplay: 38,
        borderWidthControl: 1.25,
        shadowOpacitySm: 0.1,
        shadowOpacityMd: 0.16,
        shadowOpacityLg: 0.24,
        shadowRadiusSm: 2,
        shadowRadiusMd: 8,
        shadowRadiusLg: 22,
        shadowOffsetYSm: 1,
        shadowOffsetYMd: 3,
        shadowOffsetYLg: 10,
        blurIntensitySubtle: 0,
        blurIntensityMedium: 0,
        blurIntensityStrong: 0,
        frostedHighlightHeight: 0,
      },
    }),
  },
  {
    key: 'dusk',
    name: 'Dusk',
    tagline: 'Glass over a dusk photograph',
    preset: (() => {
      // By day the photograph sits under a morning haze and the glass turns milky; by
      // night it is the whole page and the glass is dark. Ink, ember and sea-glass in both.
      const dawn = {
        background: '#E9ECF4',
        foreground: '#171B27',
        primary: '#A8461F',
        accent: '#18665F',
      };
      const night = {
        background: '#171B27',
        foreground: '#F4F3F8',
        primary: '#FFC9A0',
        accent: '#8FE3DC',
      };
      // Translucent surfaces: the photograph shows through every card and pill.
      const milk = {
        card: 'rgba(255, 255, 255, 0.55)',
        popover: '#F7F8FC',
        border: 'rgba(23, 27, 39, 0.12)',
        muted: 'rgba(23, 27, 39, 0.06)',
        mutedForeground: '#474D60',
        input: 'rgba(255, 255, 255, 0.6)',
      };
      const glass = {
        card: 'rgba(0, 0, 0, 0.3)',
        popover: '#222738',
        border: 'rgba(255, 255, 255, 0.12)',
        muted: 'rgba(255, 255, 255, 0.12)',
        mutedForeground: '#CDD0DC',
        input: 'rgba(0, 0, 0, 0.35)',
      };
      const preset = themeFromSeeds({
        name: 'dusk',
        description: 'A dusk photograph under glass',
        light: dawn,
        dark: night,
        overrides: { light: milk, dark: glass },
        visual: {
          radiusSm: 14,
          radiusMd: 999,
          radiusLg: 28,
          radiusXl: 36,
          badgeRadius: 999,
          controlHeightSm: 40,
          controlHeightDefault: 52,
          controlHeightLg: 60,
          controlPaddingXDefault: 22,
          blurIntensitySubtle: 24,
          blurIntensityMedium: 36,
          blurIntensityStrong: 48,
          frostedHighlightHeight: 0,
          blurSaturationPct: 150,
          shadowOpacitySm: 0.2,
          shadowOpacityMd: 0.3,
          shadowOpacityLg: 0.4,
          shadowRadiusSm: 6,
          shadowRadiusMd: 18,
          shadowRadiusLg: 36,
          letterSpacingHeadline: -0.4,
          fontSizeDisplay: 42,
        },
      });
      // Lit glass, not plastic: a bright rim along the top edge, a faint one elsewhere,
      // clear glass for chrome and navigation, and a glassy selected segment. Milky by
      // day, a neutral black tint by night so warm light glows instead of going grey.
      preset.light.surfaceHighlight = 'rgba(255, 255, 255, 0.85)';
      preset.light.surfaceBorder = 'rgba(255, 255, 255, 0.5)';
      preset.light.surfaceTranslucent = 'rgba(255, 255, 255, 0.4)';
      preset.light.surfaceElevated = 'rgba(255, 255, 255, 0.75)';
      preset.light.shadow = '#2A3450';
      preset.dark.surfaceHighlight = 'rgba(255, 255, 255, 0.2)';
      preset.dark.surfaceBorder = 'rgba(255, 255, 255, 0.08)';
      preset.dark.surfaceTranslucent = 'rgba(255, 255, 255, 0.06)';
      preset.dark.surfaceElevated = 'rgba(255, 255, 255, 0.18)';
      return preset;
    })(),
  },
  {
    key: 'tungsten',
    name: 'Tungsten',
    tagline: 'Graphite or aluminium, and a filament glow',
    preset: (() => {
      // By day a brushed-aluminium panel with the filament's amber burnt dark enough to
      // read; by night graphite with the filament lit.
      const aluminium = {
        background: '#E6E4DE',
        foreground: '#1B1C1F',
        primary: '#8A5300',
        accent: '#3D5A73',
      };
      const graphite = {
        background: '#121315',
        foreground: '#ECEAE4',
        primary: '#F2A93B',
        accent: '#9DB4C8',
      };
      const preset = themeFromSeeds({
        name: 'tungsten',
        description: 'Graphite or aluminium, and a warm filament glow',
        light: aluminium,
        dark: graphite,
        overrides: {
          light: {
            card: '#EFEEE9',
            popover: '#F5F4F0',
            border: '#C6C3BB',
            mutedForeground: '#56564F',
          },
          dark: {
            card: '#1A1B1F',
            popover: '#1F2025',
            border: '#2C2E34',
            mutedForeground: '#9A9A96',
          },
        },
        visual: {
          radiusSm: 10,
          radiusMd: 999,
          radiusLg: 20,
          radiusXl: 28,
          badgeRadius: 999,
          controlHeightDefault: 46,
          controlPaddingXDefault: 20,
          letterSpacingHeadline: -0.8,
          shadowOpacitySm: 0.12,
          shadowOpacityMd: 0.22,
          shadowOpacityLg: 0.32,
          shadowRadiusSm: 8,
          shadowRadiusMd: 20,
          shadowRadiusLg: 40,
          shadowOffsetYSm: 0,
          shadowOffsetYMd: 0,
          shadowOffsetYLg: 0,
          fontSizeDisplay: 44,
        },
      });
      // Shadows are derived, not seeded: a low amber glow instead of black, day and night.
      preset.light.shadow = preset.dark.shadow = '#F2A93B';
      return preset;
    })(),
  },
  {
    key: 'grain',
    name: 'Grain',
    tagline: 'Film grain: bone, olive and rust',
    preset: themeFromSeeds({
      name: 'grain',
      description: 'Bone, olive and rust',
      light: {
        background: '#E9E4D8',
        foreground: '#2E2A22',
        primary: '#556634',
        accent: '#A84E18',
      },
      dark: { background: '#1E1C17', foreground: '#ECE6D8', primary: '#A3B56E', accent: '#E08A4F' },
      overrides: {
        light: {
          card: '#F1EDE3',
          popover: '#F6F3EB',
          border: '#CFC7B5',
          mutedForeground: '#5E574A',
          accentForeground: '#FFFFFF',
        },
        dark: {
          card: '#28251F',
          popover: '#2E2B24',
          border: '#44403A',
          mutedForeground: '#A8A08F',
        },
      },
      visual: {
        radiusSm: 6,
        radiusMd: 10,
        radiusLg: 14,
        radiusXl: 18,
        badgeRadius: 4,
        letterSpacingLabel: 0.3,
        letterSpacingCaption: 0.4,
        shadowOpacitySm: 0.08,
        shadowOpacityMd: 0.12,
        shadowOpacityLg: 0.18,
        shadowRadiusSm: 2,
        shadowRadiusMd: 6,
        shadowRadiusLg: 16,
        blurIntensitySubtle: 0,
        blurIntensityMedium: 0,
        blurIntensityStrong: 0,
        frostedHighlightHeight: 0,
        fontSizeDisplay: 40,
      },
    }),
  },
  {
    key: 'mono',
    name: 'Mono',
    tagline: 'Brutalist: black, white, one hot accent',
    preset: themeFromSeeds({
      name: 'mono',
      description: 'Black, white and one hot accent',
      light: {
        background: '#FFFFFF',
        foreground: '#000000',
        primary: '#000000',
        accent: '#FF3B00',
      },
      dark: { background: '#000000', foreground: '#FFFFFF', primary: '#FFFFFF', accent: '#FF3B00' },
      overrides: {
        light: {
          card: '#FFFFFF',
          popover: '#FFFFFF',
          border: '#000000',
          muted: '#F0F0F0',
          mutedForeground: '#4A4A4A',
          ring: '#FF3B00',
        },
        dark: {
          card: '#000000',
          popover: '#0A0A0A',
          border: '#FFFFFF',
          muted: '#161616',
          mutedForeground: '#B5B5B5',
          ring: '#FF3B00',
        },
      },
      visual: {
        radiusSm: 0,
        radiusMd: 0,
        radiusLg: 0,
        radiusXl: 0,
        badgeRadius: 0,
        borderWidthHairline: 1,
        borderWidthControl: 2,
        borderWidthEmphasis: 3,
        letterSpacingLabel: 0.6,
        letterSpacingCaption: 0.8,
        letterSpacingHeadline: 0,
        shadowOpacitySm: 1,
        shadowOpacityMd: 1,
        shadowOpacityLg: 1,
        shadowRadiusSm: 0,
        shadowRadiusMd: 0,
        shadowRadiusLg: 0,
        shadowOffsetYSm: 2,
        shadowOffsetYMd: 4,
        shadowOffsetYLg: 8,
        blurIntensitySubtle: 0,
        blurIntensityMedium: 0,
        blurIntensityStrong: 0,
        frostedHighlightHeight: 0,
        fontSizeDisplay: 36,
      },
    }),
  },
  {
    key: 'bloom',
    name: 'Bloom',
    tagline: 'Cut paper: coral, butter and cornflower',
    preset: (() => {
      const preset = themeFromSeeds({
        name: 'bloom',
        description: 'Butter, cornflower and coral',
        light: {
          background: '#FFF9EC',
          foreground: '#2B2A3A',
          primary: '#3E63DD',
          accent: '#FFC53D',
        },
        dark: {
          background: '#24233A',
          foreground: '#FFF7E8',
          primary: '#9DB0FF',
          accent: '#FFD36A',
        },
        overrides: {
          // Coral is the third paper: the secondary fill, in both schemes.
          light: {
            card: '#FFFFFF',
            popover: '#FFFFFF',
            border: '#F0E2C8',
            mutedForeground: '#66657A',
            secondary: '#F4846C',
            secondaryForeground: '#2B2A3A',
          },
          dark: {
            secondary: '#F4846C',
            secondaryForeground: '#2B2A3A',
            card: '#2E2D47',
            popover: '#353452',
            border: '#4A4968',
            mutedForeground: '#B9B7D0',
          },
        },
        visual: {
          radiusSm: 16,
          radiusMd: 20,
          radiusLg: 26,
          radiusXl: 32,
          badgeRadius: 999,
          controlHeightSm: 40,
          controlHeightDefault: 50,
          controlHeightLg: 58,
          controlPaddingXDefault: 18,
          shadowOpacitySm: 0.1,
          shadowOpacityMd: 0.16,
          shadowOpacityLg: 0.24,
          shadowRadiusSm: 8,
          shadowRadiusMd: 18,
          shadowRadiusLg: 36,
          fontSizeDisplay: 42,
        },
      });
      // A cornflower shadow by day: depth in the brand colour, never grey.
      preset.light.shadow = '#3E63DD';
      return preset;
    })(),
  },
];

export const DEFAULT_THEME: ThemeKey = 'paper';

export function paletteFor(key: ThemeKey): CatalogPalette {
  return PALETTES.find((palette) => palette.key === key) ?? PALETTES[0];
}
