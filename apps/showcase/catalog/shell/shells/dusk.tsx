import type React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { FadeInUp } from 'react-native-reanimated';
import {
  cn,
  colorWithOpacity,
  Surface,
  Text,
  useIconColors,
  useMotionPolicy,
  useShadowStyle,
  useThemeColors,
  useVisualTokens,
} from '@thewhileloop/whileui';
import { THEME_ART } from '../../themes/art';
import type { SectionProps } from '../../ui';
import { DisplayText } from '../display-text';
import type { ShowcaseCategory } from '../categories';
import { HIGHLIGHT_SPRING } from '../category-nav';
import { Wordmark } from '../brand';
import { Backdrop, ChromeRow, IconButton } from './parts';
import { useCatalogTheme } from '../theme';
import type { ChromeAction, LookShell } from './types';

interface GlassProps {
  children?: React.ReactNode;
  /** Clear glass for chrome and navigation; dimmed glass where text must stay readable. */
  tint?: 'clear' | 'dim';
  /** A capsule instead of the look's large radius. */
  pill?: boolean;
  className?: string;
}

/**
 * The poster shell. The photograph is the whole page and is never veiled into a flat
 * colour; readability comes from glass. The chrome is three glass circles, the cover is a
 * serif name and one line, and every section sits in its own glass panel so the picture
 * shows between them. Two text colours: the foreground, and the foreground at 70 percent.
 * By night the glass is dark; by day the picture sits under a morning haze and the glass
 * turns milky, with ink for text.
 */

/**
 * Glass as a material, not a tint: the picture blurred and saturated behind it, almost
 * no colour of its own, a rim that reads as a lens edge (bright along the top, faint
 * elsewhere), a diagonal catch of light, and the theme's shadow lifting it off the
 * picture. `dim` takes the card's tint, for panels that carry a demo's text.
 */
function DuskGlass({ tint = 'clear', pill = false, className, children }: GlassProps) {
  const visual = useVisualTokens();
  const { surfaceBorder, surfaceHighlight } = useThemeColors();
  const lift = useShadowStyle('lg');
  return (
    <Surface
      frosted
      blurIntensity={tint === 'dim' ? 44 : 32}
      blurTintToken={tint === 'dim' ? 'card' : 'surfaceTranslucent'}
      level="base"
      padding="none"
      bordered={false}
      className={cn('relative overflow-hidden', className)}
      style={[
        lift,
        {
          // The look's medium radius is its capsule.
          borderRadius: pill ? visual.radiusMd : visual.radiusXl,
          borderWidth: visual.borderWidthHairline,
          borderColor: surfaceBorder,
          borderTopColor: surfaceHighlight,
        },
      ]}
    >
      <LinearGradient
        pointerEvents="none"
        colors={[
          colorWithOpacity(surfaceHighlight, 0.2),
          colorWithOpacity(surfaceHighlight, 0.04),
          colorWithOpacity(surfaceHighlight, 0),
        ]}
        locations={[0, 0.35, 0.7]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.7, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {children}
    </Surface>
  );
}

function DuskBackdrop() {
  const { scheme } = useCatalogTheme();
  const { background } = useThemeColors();
  const day = scheme === 'light';
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Backdrop source={THEME_ART.dusk[scheme]} transition={600} style={StyleSheet.absoluteFill} />
      {/* By night, a little weight at the foot of the page so the last panels do not
          float. By day, a haze of the page colour over the whole picture, so ink reads on
          it and the glass above it turns milky. */}
      <LinearGradient
        colors={
          day
            ? [colorWithOpacity(background, 0.6), colorWithOpacity(background, 0.85)]
            : [colorWithOpacity(background, 0), colorWithOpacity(background, 0.35)]
        }
        locations={day ? [0, 1] : [0.55, 1]}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

function DuskCover({ category, wide }: { category: ShowcaseCategory; wide: boolean }) {
  return (
    <View className={cn('gap-3 pb-6', wide ? 'pt-16' : 'pt-10')}>
      <DisplayText
        accessibilityRole="header"
        aria-level={1}
        className={cn('leading-tight text-foreground', wide ? 'text-7xl' : 'text-4xl')}
      >
        {category.label}
      </DisplayText>
      <Text className="max-w-[520px] text-lg leading-relaxed text-foreground/70">
        {category.description}
      </Text>
    </View>
  );
}

/** A demo in a glass panel: title, one line, and the demo itself at a reading width. */
function DuskSection({ title, subtitle, ordinal, children }: SectionProps) {
  const motion = useMotionPolicy();
  const entering = motion.animationsEnabled
    ? FadeInUp.duration(motion.durations.slow).delay(Math.min(ordinal ?? 1, 3) * 60)
    : undefined;
  return (
    <Animated.View entering={entering} className="mb-6">
      <DuskGlass tint="dim" className="p-6">
        {/* One voice per panel: the text face, semibold, so the demo's own display type can lead. */}
        <View className="mb-6 gap-1">
          <Text
            className="text-xl font-semibold text-foreground"
            accessibilityRole="header"
            aria-level={2}
          >
            {title}
          </Text>
          {subtitle ? <Text className="text-base text-foreground/70">{subtitle}</Text> : null}
        </View>
        {/* Demos keep a reading width; a button as wide as the panel is a banner. */}
        <View className="w-full max-w-[560px] gap-4">{children}</View>
      </DuskGlass>
    </Animated.View>
  );
}

function DuskChrome({ wide, actions }: { wide: boolean; actions: ChromeAction[] }) {
  const colors = useIconColors();
  return (
    <ChromeRow
      className={wide ? 'h-20 px-8' : 'h-16 px-5'}
      wordmark={<Wordmark size="xl" version="none" />}
      actions={actions}
      renderAction={(action) => (
        <IconButton action={action} color={colors.foreground} className="h-11 w-11 rounded-full">
          {(glyph) => (
            <DuskGlass pill className="h-11 w-11 items-center justify-center">
              {glyph}
            </DuskGlass>
          )}
        </IconButton>
      )}
    />
  );
}

/** The rail is bare words on the picture; the phone strip is one capsule of clear glass. */
function DuskNavFrame({ rail, children }: { rail: boolean; children: React.ReactNode }) {
  const { background } = useThemeColors();
  if (rail) return <View className="mt-16 px-3">{children}</View>;
  return (
    <DuskGlass pill className="mx-5 my-3 p-1">
      {children}
      {/* The strip scrolls; its last chip fades out instead of being cut by the capsule. */}
      <LinearGradient
        pointerEvents="none"
        colors={[colorWithOpacity(background, 0), colorWithOpacity(background, 0.45)]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: 48 }}
      />
    </DuskGlass>
  );
}

export const duskShell: LookShell = {
  Backdrop: DuskBackdrop,
  Chrome: DuskChrome,
  nav: {
    // The active capsule is itself a small piece of glass, lit along its top.
    highlight: (colors, visual) => ({
      backgroundColor: colors.surfaceElevated,
      borderTopWidth: visual.borderWidthHairline,
      borderColor: colors.surfaceHighlight,
      borderRadius: visual.radiusMd,
    }),
    spring: HIGHLIGHT_SPRING,
    chip: {
      horizontal: 'h-10 rounded-full px-4',
      vertical: 'h-11 rounded-full px-3.5',
      inactive: 'web:hover:bg-state-hover',
    },
    label: {
      active: 'font-semibold text-foreground',
      inactive: 'font-medium text-muted-foreground',
    },
    icon: (colors, active) => (active ? colors.foreground : colors.mutedForeground),
    gap: 4,
  },
  NavFrame: DuskNavFrame,
  railClassName: '',
  Cover: DuskCover,
  Section: DuskSection,
  footer: 'Every screen here is built only from the library.',
};
