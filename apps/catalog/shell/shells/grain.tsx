import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import Svg, { Defs, Image as SvgImage, Pattern, Rect } from 'react-native-svg';
import { cn, Text, useMotionPolicy, useShadowStyle, useThemeColors } from '@thewhileloop/whileui';
import { THEME_ART } from '../../themes/art';
import type { SectionProps } from '../../ui';
import { Wordmark } from '../brand';
import { categories, type ShowcaseCategory } from '../categories';
import { DisplayText } from '../display-text';
import { ChromeRow, IconButton, pad, VeiledPicture } from './parts';
import type { ChromeAction, LookShell } from './types';
import { useCatalogTheme } from '../theme';

/**
 * Analog: a film still. The photograph fills the page with grain over everything, the
 * controls included; the chrome is a dark strip across the print; the categories are a
 * contact sheet with the chosen frame ringed in grease pencil; every section is a print
 * with sprocket holes and a frame number. A category change is a short exposure fade.
 */

const NOISE = require('../../assets/art/grain-noise.png');

function GrainBackdrop() {
  return <VeiledPicture art={THEME_ART.grain} opacity={0.85} veil={[0.15, 0.6, 1]} />;
}

/** The noise tile's size: it repeats at its own pixels, so the grain stays sharp. */
const TILE = 128;

/** Film grain over the whole screen: a small noise tile, repeated, never touched. */
function GrainOverlay() {
  return (
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%" opacity={0.55}>
        <Defs>
          <Pattern id="grain" width={TILE} height={TILE} patternUnits="userSpaceOnUse">
            <SvgImage href={NOISE} width={TILE} height={TILE} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#grain)" />
      </Svg>
    </View>
  );
}

/**
 * The strip across the print is the darker of the page and its ink, so it stays a dark
 * strip at noon and at night; the words on it are the lighter one.
 */
function useDarkStrip() {
  const { scheme } = useCatalogTheme();
  const colors = useThemeColors();
  const night = scheme === 'dark';
  return {
    strip: night ? 'bg-background/60' : 'bg-foreground/60',
    words: night ? 'text-foreground' : 'text-background',
    wordsQuiet: night ? 'text-foreground/70' : 'text-background/70',
    edge: night ? 'border-foreground/40' : 'border-background/40',
    glyph: night ? colors.foreground : colors.background,
  };
}

/** A row of sprocket holes along a strip of film. */
function Sprockets({ count }: { count: number }) {
  return (
    <View aria-hidden className="flex-row gap-1.5">
      {Array.from({ length: count }, (_, index) => (
        <View key={index} className="h-1.5 w-2.5 rounded-sm bg-foreground/20" />
      ))}
    </View>
  );
}

function GrainChrome({ wide, actions }: { wide: boolean; actions: ChromeAction[] }) {
  const { strip, words, wordsQuiet, edge, glyph } = useDarkStrip();
  return (
    <ChromeRow
      className={cn(strip, wide ? 'h-16 px-6' : 'h-14 px-5')}
      wordmark={
        <Wordmark
          size={wide ? 'lg' : 'default'}
          version="plain"
          className={words}
          versionClassName={wordsQuiet}
        />
      }
      actions={actions}
      renderAction={(action) => (
        <IconButton
          action={action}
          color={glyph}
          className={cn('h-10 w-10 rounded-sm border', edge)}
        />
      )}
    />
  );
}

function GrainGroupLabel({ label }: { label: string }) {
  return (
    <View className="mb-2 mt-4 flex-row items-center gap-2 px-3">
      <Sprockets count={3} />
      <Text className="text-xs uppercase tracking-widest text-muted-foreground">{label}</Text>
    </View>
  );
}

function GrainNavFrame({ rail, children }: { rail: boolean; children: React.ReactNode }) {
  return (
    <View
      className={
        rail
          ? 'mx-3 mt-4 rounded-sm border border-border bg-card/90 px-1 pb-2'
          : 'border-b border-border bg-card/90 py-1'
      }
    >
      {children}
    </View>
  );
}

function GrainCover({ category, wide }: { category: ShowcaseCategory; wide: boolean }) {
  return (
    <View className={cn('gap-4 pb-10', wide ? 'pt-14' : 'pt-8')}>
      <View className="flex-row items-center gap-3">
        <Sprockets count={5} />
        <Text className="text-xs font-semibold uppercase tracking-widest text-foreground/70">
          Frame {pad(categories.indexOf(category) + 1)} / {pad(categories.length)}
        </Text>
      </View>
      <DisplayText
        accessibilityRole="header"
        aria-level={1}
        className={cn('leading-tight text-foreground', wide ? 'text-6xl' : 'text-4xl')}
        style={{ letterSpacing: 0.5 }}
      >
        {category.label}
      </DisplayText>
      <Text className="max-w-[560px] text-base leading-relaxed text-foreground/80">
        {category.description}
      </Text>
    </View>
  );
}

/** A section as a print: sprocket holes and its frame number, the heading, the demo. */
function GrainSection({ title, subtitle, ordinal, children }: SectionProps) {
  const motion = useMotionPolicy();
  const entering = motion.animationsEnabled ? FadeIn.duration(motion.durations.fast) : undefined;
  const lift = useShadowStyle('md');
  return (
    <Animated.View entering={entering} className="mb-6">
      <View className="rounded-md border border-border bg-card p-5" style={lift}>
        <View className="mb-4 flex-row items-center justify-between">
          <Sprockets count={8} />
          {ordinal ? (
            <Text
              aria-hidden
              className="text-xs font-semibold uppercase tracking-widest text-muted-foreground"
            >
              FR {pad(ordinal)}
            </Text>
          ) : null}
        </View>
        <Text
          className="text-lg font-semibold text-foreground"
          accessibilityRole="header"
          aria-level={2}
        >
          {title}
        </Text>
        {subtitle ? <Text className="mt-1 text-sm text-muted-foreground">{subtitle}</Text> : null}
        <View className="mt-5 gap-4">{children}</View>
      </View>
    </Animated.View>
  );
}

export const grainShell: LookShell = {
  Backdrop: GrainBackdrop,
  Overlay: GrainOverlay,
  Chrome: GrainChrome,
  nav: {
    // The chosen frame on a contact sheet, ringed in grease pencil.
    highlight: (colors, visual) => ({
      borderWidth: 2,
      borderColor: colors.accent,
      borderRadius: visual.radiusSm,
    }),
    spring: { damping: 26, stiffness: 300, mass: 0.7, overshootClamping: true },
    chip: {
      horizontal: 'h-9 px-3',
      vertical: 'h-9 px-3',
      inactive: 'rounded-sm web:hover:bg-state-hover',
    },
    label: {
      active: 'text-xs font-semibold text-foreground',
      inactive: 'text-xs font-medium text-muted-foreground',
      style: { letterSpacing: 1.2, textTransform: 'uppercase' },
    },
    icon: null,
    gap: 2,
    GroupLabel: GrainGroupLabel,
  },
  NavFrame: GrainNavFrame,
  railClassName: '',
  Cover: GrainCover,
  Section: GrainSection,
};
