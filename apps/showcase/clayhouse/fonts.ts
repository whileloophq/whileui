import type { FontFamilyMap } from '@thewhileloop/whileui';
import {
  InstrumentSerif_400Regular,
  InstrumentSerif_400Regular_Italic,
} from '@expo-google-fonts/instrument-serif';
import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold } from '@expo-google-fonts/geist';
import { GeistMono_500Medium } from '@expo-google-fonts/geist-mono';

export const fonts = {
  InstrumentSerif_400Regular,
  InstrumentSerif_400Regular_Italic,
  Geist_400Regular,
  Geist_500Medium,
  Geist_600SemiBold,
  GeistMono_500Medium,
};

// Instrument Serif takes every bold role, so headings, prices and readings inside the
// library's own components turn serif without touching a component. It has one weight;
// its size and contrast do the work a heavier weight would.
export const fontMap: FontFamilyMap = {
  'font-normal': 'Geist_400Regular',
  'font-medium': 'Geist_500Medium',
  'font-semibold': 'Geist_600SemiBold',
  'font-bold': 'InstrumentSerif_400Regular',
  'font-extrabold': 'InstrumentSerif_400Regular',
  // The instrument labels: kiln readings, cone numbers, stock levels, dates.
  'font-mono': 'GeistMono_500Medium',
};

/** The italic cut, for the one or two words on a screen that deserve a voice. */
export const serifItalic = { fontFamily: 'InstrumentSerif_400Regular_Italic' } as const;

/**
 * The two sizes outside the type scale: the kiln's live reading, the subject of its screen,
 * and the member card's watermark. Set as style: a custom size class such as `text-reading`
 * reads to WhileUI's Text as a colour, so the scale's size would win over it.
 */
export const poster = {
  reading: { fontSize: 96, lineHeight: 96 },
  watermark: { fontSize: 180, lineHeight: 180 },
} as const;
