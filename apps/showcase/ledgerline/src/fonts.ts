import type { FontFamilyMap } from '@thewhileloop/whileui';
import {
  InterTight_300Light,
  InterTight_400Regular,
  InterTight_500Medium,
  InterTight_600SemiBold,
} from '@expo-google-fonts/inter-tight';

/**
 * Inter Tight throughout. Large figures are set light (`font-light`), so a balance reads
 * as calm rather than loud; everything a reader acts on is medium or semibold.
 */
export const FONT_FILES: Record<string, number> = {
  InterTight_300Light,
  InterTight_400Regular,
  InterTight_500Medium,
  InterTight_600SemiBold,
};

export const FONT_MAP: FontFamilyMap = {
  'font-light': 'InterTight_300Light',
  'font-normal': 'InterTight_400Regular',
  'font-medium': 'InterTight_500Medium',
  'font-semibold': 'InterTight_600SemiBold',
  'font-bold': 'InterTight_600SemiBold',
  'font-extrabold': 'InterTight_600SemiBold',
};
