import type { FontFamilyMap } from '@thewhileloop/whileui';
import { Anton_400Regular } from '@expo-google-fonts/anton';
import { SpaceMono_400Regular, SpaceMono_700Bold } from '@expo-google-fonts/space-mono';

/**
 * Space Mono for every word WhileUI draws; Anton, the display face, rides on `font-black`
 * so giant type can use `Text` and still follow FontProvider.
 */
export const FONT_FILES: Record<string, number> = {
  Anton_400Regular,
  SpaceMono_400Regular,
  SpaceMono_700Bold,
};
export const FONT_MAP: FontFamilyMap | null = {
  'font-normal': 'SpaceMono_400Regular',
  'font-medium': 'SpaceMono_400Regular',
  'font-semibold': 'SpaceMono_700Bold',
  'font-bold': 'SpaceMono_700Bold',
  'font-extrabold': 'SpaceMono_700Bold',
  'font-black': 'Anton_400Regular',
};

/**
 * Anton's steps, for the poster type a class cannot reach: `Display` stretches each word
 * with a transform and sizes its box from the font size, so it needs the number. Everything
 * in Space Mono takes the theme's scale through `Text`'s `size` instead (scripts/theme.ts).
 * Headlines that fill a width are sized from the layout, not from here (`fit`).
 */
export const DISPLAY_STEPS = {
  sm: 28,
  md: 38,
  lg: 44,
  xl: 80,
} as const;
export type DisplayStep = keyof typeof DISPLAY_STEPS;
