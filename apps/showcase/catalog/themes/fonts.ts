/**
 * Each look's type: the families `FontProvider` hands every component, the display face
 * the catalog's own chrome speaks in, and the modules `expo-font` loads. Paper loads at
 * boot; another look loads its families the first time it is chosen. No two looks share
 * the same pairing.
 */
import {
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_800ExtraBold,
} from '@expo-google-fonts/bricolage-grotesque';
import {
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  Geist_700Bold,
} from '@expo-google-fonts/geist';
import {
  InstrumentSerif_400Regular,
  InstrumentSerif_400Regular_Italic,
} from '@expo-google-fonts/instrument-serif';
import {
  InterTight_400Regular,
  InterTight_500Medium,
  InterTight_600SemiBold,
  InterTight_700Bold,
} from '@expo-google-fonts/inter-tight';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';
import {
  Urbanist_400Regular,
  Urbanist_500Medium,
  Urbanist_600SemiBold,
  Urbanist_700Bold,
  Urbanist_800ExtraBold,
} from '@expo-google-fonts/urbanist';
import type { FontSource } from 'expo-font';
import type { FontFamilyMap } from '@thewhileloop/whileui';
import type { ThemeKey } from './palette';

export interface ThemeFonts {
  /** What every component types in, by weight class. */
  map: FontFamilyMap;
  /** The catalog chrome's display face, bold and a lighter cut. */
  display: { bold: string; medium: string };
  /** Everything `expo-font` must load before the look is shown. */
  sources: Record<string, FontSource>;
}

const INTER_TIGHT: FontFamilyMap = {
  'font-normal': 'InterTight_400Regular',
  'font-medium': 'InterTight_500Medium',
  'font-semibold': 'InterTight_600SemiBold',
  'font-bold': 'InterTight_700Bold',
};
const INTER_TIGHT_SOURCES = {
  InterTight_400Regular,
  InterTight_500Medium,
  InterTight_600SemiBold,
  InterTight_700Bold,
};

export const THEME_FONTS: Record<ThemeKey, ThemeFonts> = {
  paper: {
    map: INTER_TIGHT,
    display: { bold: 'BricolageGrotesque_800ExtraBold', medium: 'BricolageGrotesque_600SemiBold' },
    sources: {
      ...INTER_TIGHT_SOURCES,
      BricolageGrotesque_600SemiBold,
      BricolageGrotesque_800ExtraBold,
    },
  },
  atelier: {
    map: {
      'font-normal': 'Geist_400Regular',
      'font-medium': 'Geist_500Medium',
      'font-semibold': 'Geist_600SemiBold',
      'font-bold': 'Geist_700Bold',
    },
    // One cut of a serif: the weight comes from size, as it does on a printed page.
    display: { bold: 'InstrumentSerif_400Regular', medium: 'InstrumentSerif_400Regular' },
    sources: {
      Geist_400Regular,
      Geist_500Medium,
      Geist_600SemiBold,
      Geist_700Bold,
      InstrumentSerif_400Regular,
      InstrumentSerif_400Regular_Italic,
    },
  },
  dusk: {
    // A neutral grotesk for the pills, a serif only for the wordmark and covers.
    map: INTER_TIGHT,
    display: { bold: 'InstrumentSerif_400Regular', medium: 'InstrumentSerif_400Regular' },
    sources: { ...INTER_TIGHT_SOURCES, InstrumentSerif_400Regular },
  },
  tungsten: {
    map: {
      'font-normal': 'SpaceGrotesk_400Regular',
      'font-medium': 'SpaceGrotesk_500Medium',
      'font-semibold': 'SpaceGrotesk_600SemiBold',
      'font-bold': 'SpaceGrotesk_700Bold',
    },
    display: { bold: 'SpaceGrotesk_700Bold', medium: 'SpaceGrotesk_500Medium' },
    sources: {
      SpaceGrotesk_400Regular,
      SpaceGrotesk_500Medium,
      SpaceGrotesk_600SemiBold,
      SpaceGrotesk_700Bold,
      SpaceMono_400Regular,
    },
  },
  grain: {
    map: {
      'font-normal': 'Geist_400Regular',
      'font-medium': 'Geist_500Medium',
      'font-semibold': 'Geist_600SemiBold',
      'font-bold': 'Geist_700Bold',
    },
    // The grotesk at display size, set wide: a photo caption blown up.
    display: { bold: 'SpaceGrotesk_700Bold', medium: 'SpaceGrotesk_500Medium' },
    sources: {
      Geist_400Regular,
      Geist_500Medium,
      Geist_600SemiBold,
      Geist_700Bold,
      SpaceGrotesk_500Medium,
      SpaceGrotesk_700Bold,
    },
  },
  mono: {
    // Two cuts only: medium and semibold round up to bold, as on a typewriter.
    map: {
      'font-normal': 'SpaceMono_400Regular',
      'font-medium': 'SpaceMono_700Bold',
      'font-semibold': 'SpaceMono_700Bold',
      'font-bold': 'SpaceMono_700Bold',
    },
    display: { bold: 'SpaceMono_700Bold', medium: 'SpaceMono_400Regular' },
    sources: { SpaceMono_400Regular, SpaceMono_700Bold },
  },
  bloom: {
    map: {
      'font-normal': 'Urbanist_400Regular',
      'font-medium': 'Urbanist_500Medium',
      'font-semibold': 'Urbanist_600SemiBold',
      'font-bold': 'Urbanist_700Bold',
    },
    display: { bold: 'Urbanist_800ExtraBold', medium: 'Urbanist_600SemiBold' },
    sources: {
      Urbanist_400Regular,
      Urbanist_500Medium,
      Urbanist_600SemiBold,
      Urbanist_700Bold,
      Urbanist_800ExtraBold,
    },
  },
};
