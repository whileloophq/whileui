import type { FontFamilyMap } from '@thewhileloop/whileui';
import { Fraunces_400Regular_Italic, Fraunces_500Medium } from '@expo-google-fonts/fraunces';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
} from '@expo-google-fonts/plus-jakarta-sans';

/**
 * Fraunces, a soft old-style serif, takes every bold role, so headings and figures inside
 * the library's own parts turn editorial; Plus Jakarta Sans does the reading and the
 * controls. The italic is for the assistant's voice.
 */
export const FONT_FILES: Record<string, number> = {
  Fraunces_400Regular_Italic,
  Fraunces_500Medium,
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
};

export const FONT_MAP: FontFamilyMap = {
  'font-normal': 'PlusJakartaSans_400Regular',
  'font-medium': 'PlusJakartaSans_500Medium',
  'font-semibold': 'PlusJakartaSans_600SemiBold',
  'font-bold': 'Fraunces_500Medium',
  'font-extrabold': 'Fraunces_500Medium',
};

/** The serif's italic, for a line in the assistant's own voice. */
export const voice = { fontFamily: 'Fraunces_400Regular_Italic' } as const;
