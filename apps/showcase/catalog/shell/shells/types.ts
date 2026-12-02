import type { ComponentType, ReactNode } from 'react';
import type { TextStyle, ViewStyle } from 'react-native';
import type { Feather } from '@expo/vector-icons';
import type { WithSpringConfig } from 'react-native-reanimated';
import type { ThemeColors, VisualTokens } from '@thewhileloop/whileui';
import type { SectionProps } from '../../ui';
import type { ShowcaseCategory } from '../categories';

/** One icon button in the chrome: the menu, the scheme switch or the look picker. */
export interface ChromeAction {
  label: string;
  icon: keyof typeof Feather.glyphMap;
  testID?: string;
  onPress: () => void;
}

/**
 * How the category navigation draws in a look. The nav itself (roles, focus, layout
 * measurement, scrolling) is shared; the look decides what marks the active category.
 */
export interface NavSkin {
  /**
   * A mark that glides behind the active chip, drawn from the theme; null for a look that
   * marks the active chip itself (`chip.active`) or with a `marker`.
   */
  highlight: ((colors: ThemeColors, visual: VisualTokens, horizontal: boolean) => ViewStyle) | null;
  /** How the highlight travels; null cuts straight to the new chip. */
  spring: WithSpringConfig | null;
  chip: {
    horizontal: string;
    vertical: string;
    /** Classes on the active chip, for looks without a gliding highlight. */
    active?: string;
    /** Classes on the others, typically a hover state. */
    inactive?: string;
  };
  label: { active: string; inactive: string; style?: TextStyle };
  /** Icon colour by state; null hides the icons, as an editorial list has none. */
  icon: ((colors: ThemeColors, active: boolean) => string) | null;
  /** A small mark beside the active label: an indicator dot, a rule or a square. */
  marker?: 'dot' | 'rule' | 'square';
  /** Space between chips; negative overlaps their borders by that much, as a table does. */
  gap: number;
  /** The heading above each group in the rail; a gap when absent. */
  GroupLabel?: ComponentType<{ label: string }>;
  /** The active chip settles with a small overshoot, the one bounce in a playful look. */
  bounce?: boolean;
}

/**
 * What a look owns beyond its tokens: the picture treatment, the chrome, the navigation,
 * the cover and the frame each demo section sits in. The demos themselves never change.
 * See apps/showcase/catalog/LOOKS.md for the board each shell is built from.
 */
export interface LookShell {
  /** The picture behind the page and how it is veiled, masked or textured. A look whose
      picture scrolls with the page draws it in its cover instead. */
  Backdrop?: ComponentType;
  /** Drawn over everything and never touched: film grain, for one. */
  Overlay?: ComponentType;
  /** The top row: the wordmark and the actions, in that order for Tab. */
  Chrome: ComponentType<{ wide: boolean; actions: ChromeAction[] }>;
  nav: NavSkin;
  /** The frame around the category nav: the rail on a wide screen, the strip on a phone. */
  NavFrame: ComponentType<{ rail: boolean; children: ReactNode }>;
  /** Classes on the rail's column, such as the rule that divides it from the page. */
  railClassName: string;
  Cover: ComponentType<{ category: ShowcaseCategory; wide: boolean }>;
  Section: ComponentType<SectionProps>;
  /** One quiet line at the end of every screen. */
  footer?: string;
}
