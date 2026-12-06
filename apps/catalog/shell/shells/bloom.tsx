import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { cn, Text, useMotionPolicy, useShadowStyle, useThemeColors } from '@thewhileloop/whileui';
import { THEME_ART } from '../../themes/art';
import type { SectionProps } from '../../ui';
import { Wordmark } from '../brand';
import type { ShowcaseCategory } from '../categories';
import { DisplayText } from '../display-text';
import { Backdrop, ChromeRow, IconButton, useArt } from './parts';
import type { ChromeAction, LookShell } from './types';

/**
 * Cut paper: a children's book cover. The cover is a collage panel that ends in a
 * scalloped paper edge, with the title as a paper tag pinned on it at a slant; the
 * categories are paper tags, the chosen one butter yellow with a small bounce; sections
 * are paper cards with a thicker bottom edge and a soft cornflower shadow. Rounded
 * everything. Coral is the theme's secondary fill, so the chrome buttons and every
 * secondary button share it.
 */

function BloomChrome({ wide, actions }: { wide: boolean; actions: ChromeAction[] }) {
  const { secondaryForeground } = useThemeColors();
  const lift = useShadowStyle('sm');
  return (
    <ChromeRow
      className={wide ? 'h-20 px-8' : 'h-16 px-5'}
      wordmark={
        <View className="rounded-full bg-card px-4 py-1.5" style={lift}>
          <Wordmark version="none" />
        </View>
      }
      actions={actions}
      renderAction={(action) => (
        <IconButton
          action={action}
          color={secondaryForeground}
          className="h-11 w-11 rounded-full"
          children={(glyph) => (
            <View
              className="h-11 w-11 items-center justify-center rounded-full bg-secondary"
              style={lift}
            >
              {glyph}
            </View>
          )}
        />
      )}
    />
  );
}

function BloomNavFrame({ rail, children }: { rail: boolean; children: React.ReactNode }) {
  return <View className={rail ? 'px-4 pt-4' : 'py-3'}>{children}</View>;
}

/**
 * The cover is the collage: a panel of the picture with the title tag pinned on it and
 * the paper edge along its foot. It scrolls with the page, so the edge never hangs over
 * the sections, and it is tall enough that the tag never hides the edge.
 */
function BloomCover({ category, wide }: { category: ShowcaseCategory; wide: boolean }) {
  const { width } = useWindowDimensions();
  const { background } = useThemeColors();
  const art = useArt(THEME_ART.bloom);
  const lift = useShadowStyle('md');
  const radius = 22;
  const step = 30;
  return (
    <View
      className={cn(
        'mb-8 mt-2 overflow-hidden rounded-xl',
        wide ? 'px-10 pb-16 pt-24' : 'px-5 pb-14 pt-20'
      )}
    >
      <Backdrop source={art} transition={400} style={StyleSheet.absoluteFill} />
      <View
        className="self-start rounded-xl bg-card px-6 py-5"
        style={[lift, { maxWidth: 560, transform: [{ rotate: '-1.5deg' }] }]}
      >
        {/* A step smaller than the other looks on a phone: Bloom's face is wide, and at 5xl
            "Components" breaks mid-word inside the padded card. */}
        <DisplayText
          accessibilityRole="header"
          aria-level={1}
          className={cn('leading-tight text-foreground', wide ? 'text-6xl' : 'text-4xl')}
        >
          {category.label}
        </DisplayText>
        <Text className="mt-3 text-base leading-relaxed text-muted-foreground">
          {category.description}
        </Text>
      </View>
      {/* The paper edge: page-coloured circles centred on the panel's foot. */}
      {Array.from({ length: Math.ceil(width / step) + 2 }, (_, index) => (
        <View
          key={index}
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: -radius,
            left: index * step - radius,
            width: radius * 2,
            height: radius * 2,
            borderRadius: radius,
            backgroundColor: background,
          }}
        />
      ))}
    </View>
  );
}

/** A section as a paper card: a thicker bottom edge and a soft cornflower shadow. */
function BloomSection({ title, subtitle, ordinal, children }: SectionProps) {
  const motion = useMotionPolicy();
  const { border } = useThemeColors();
  const lift = useShadowStyle('md');
  const entering = motion.animationsEnabled
    ? FadeInUp.duration(motion.durations.normal).delay(Math.min(ordinal ?? 1, 3) * 50)
    : undefined;
  return (
    <Animated.View entering={entering} className="mb-5">
      <View
        className="rounded-xl bg-card p-5"
        style={[lift, { borderWidth: 1, borderBottomWidth: 4, borderColor: border }]}
      >
        <Text
          className="text-xl font-bold text-foreground"
          accessibilityRole="header"
          aria-level={2}
        >
          {title}
        </Text>
        {subtitle ? <Text className="mt-1 text-base text-muted-foreground">{subtitle}</Text> : null}
        <View className="mt-5 gap-4">{children}</View>
      </View>
    </Animated.View>
  );
}

export const bloomShell: LookShell = {
  Chrome: BloomChrome,
  nav: {
    highlight: null,
    spring: null,
    chip: {
      horizontal: 'h-10 rounded-full border border-border bg-card px-4',
      vertical: 'h-10 rounded-full border border-border bg-card px-4',
      active: 'border-accent bg-accent',
      inactive: 'web:hover:bg-muted',
    },
    label: { active: 'font-bold text-accent-foreground', inactive: 'font-medium text-foreground' },
    icon: (colors, active) => (active ? colors.accentForeground : colors.mutedForeground),
    gap: 8,
    bounce: true,
  },
  NavFrame: BloomNavFrame,
  railClassName: '',
  Cover: BloomCover,
  Section: BloomSection,
};
