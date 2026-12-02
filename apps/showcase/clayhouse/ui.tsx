import React from 'react';
import { ScrollView, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import {
  cn,
  colorWithOpacity,
  containerVariants,
  focusRing,
  Pressable,
  Text,
  useMotionPolicy,
  useThemeColors,
} from '@thewhileloop/whileui';

export type IconName = keyof typeof Feather.glyphMap;

/** Horizontal margin every screen aligns to. Full-bleed media ignores it on purpose. */
export const GUTTER = 20;

/** Room left under the last block so the floating nav never covers it. */
const NAV_CLEARANCE = 120;

/**
 * A tab's scrolling page. The column sits on the content container, a phone-width
 * `Container`, so the scrollbar stays at the window edge on the web.
 */
export function TabScreen({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      className="flex-1 bg-background"
      showsVerticalScrollIndicator={false}
      contentContainerClassName={containerVariants({ size: 'sm' })}
      contentContainerStyle={{ paddingBottom: insets.bottom + NAV_CLEARANCE }}
    >
      {children}
    </ScrollView>
  );
}

/** Title block for screens without a hero image; clears the status bar itself. */
export function ScreenHeader({ title, subtitle }: { title: string; subtitle: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 28, paddingHorizontal: GUTTER }}>
      <Text variant="display" accessibilityRole="header" className="font-bold text-foreground">
        {title}
      </Text>
      <Text size="base" className="mt-1 text-muted-foreground">
        {subtitle}
      </Text>
    </View>
  );
}

export function SectionHeader({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View
      className="mb-4 mt-10 flex-row items-end justify-between"
      style={{ paddingHorizontal: GUTTER }}
    >
      <Text size="2xl" accessibilityRole="header" className="font-bold text-foreground">
        {title}
      </Text>
      {action && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={12}
          className={cn('rounded-sm active:opacity-60', focusRing)}
        >
          <Text size="sm" className="font-medium text-primary">
            {action}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Staggers a screen's blocks in on mount. Renders still under reduced motion. */
export function Reveal({ order, children }: { order: number; children: React.ReactNode }) {
  const motion = useMotionPolicy();
  if (!motion.animationsEnabled) return <>{children}</>;
  return (
    <Animated.View entering={FadeInDown.delay(60 + order * 70).duration(motion.durations.slow)}>
      {children}
    </Animated.View>
  );
}

/** How dark the shade gets at its edge: enough for white type over any photograph. */
const SHADE_OPACITY = 0.65;

/**
 * A gradient laid over photography. `shade` darkens an edge with the theme's shadow ink
 * so light text stays legible in either theme; `page` dissolves the photo into the
 * background. LinearGradient is a native view that Uniwind does not wrap, so it is
 * positioned with style, not className.
 */
export function Scrim({
  edge,
  height,
  tone,
}: {
  edge: 'top' | 'bottom';
  height: number;
  tone: 'shade' | 'page';
}) {
  const { background, shadow } = useThemeColors();
  const base = tone === 'shade' ? shadow : background;
  const solid = tone === 'shade' ? colorWithOpacity(shadow, SHADE_OPACITY) : background;
  const clear = colorWithOpacity(base, 0);
  return (
    <LinearGradient
      pointerEvents="none"
      colors={edge === 'top' ? [solid, clear] : [clear, solid]}
      style={{ position: 'absolute', left: 0, right: 0, height, [edge]: 0 }}
    />
  );
}
