/**
 * The artwork behind each look, by scheme. Generated for the catalog (abstract or
 * photographic, no text, no third-party imagery), 1200 to 1400px wide WebP, each in the
 * look's genre: terracotta on linen, a dusk photograph, a tungsten glow on brushed
 * graphite, a film-grained doorway, brutalist print and cut paper. A light
 * piece has a night version, so a dark page never fades a bright picture into black.
 * Paper has no picture: its specimen grid is drawn.
 */
import type { ImageSource } from 'expo-image';
import type { ThemeKey } from './palette';

export interface LookArt {
  light: ImageSource;
  dark: ImageSource;
}

const DUSK = require('../assets/art/dusk.webp');
const TUNGSTEN = require('../assets/art/tungsten.webp');

export const THEME_ART = {
  atelier: {
    light: require('../assets/art/atelier.webp'),
    dark: require('../assets/art/atelier-dark.webp'),
  },
  // Night pictures: by day the shell lays a haze of the page colour over the same one.
  dusk: { light: DUSK, dark: DUSK },
  tungsten: { light: TUNGSTEN, dark: TUNGSTEN },
  grain: {
    light: require('../assets/art/grain.webp'),
    dark: require('../assets/art/grain-dark.webp'),
  },
  mono: {
    light: require('../assets/art/mono.webp'),
    dark: require('../assets/art/mono-dark.webp'),
  },
  bloom: {
    light: require('../assets/art/bloom.webp'),
    dark: require('../assets/art/bloom-dark.webp'),
  },
} satisfies Partial<Record<ThemeKey, LookArt>>;
