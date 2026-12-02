import React, { useEffect, useRef, useState } from 'react';
import { type LayoutRectangle, ScrollView, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Feather } from '@expo/vector-icons';
import {
  cn,
  Pressable,
  ScrollFade,
  Text,
  type ThemeColors,
  useMotionPolicy,
  useShadowStyle,
  useThemeColors,
  useVisualTokens,
} from '@thewhileloop/whileui';
import { categories, type CategoryKey, type ShowcaseCategory } from './categories';
import type { NavSkin } from './shells/types';

/** Settles in about 160ms with no overshoot, so a gliding mark never covers a neighbour. */
export const HIGHLIGHT_SPRING = {
  damping: 30,
  stiffness: 420,
  mass: 0.6,
  overshootClamping: true,
};

/** The strip's side padding: the page's own gutter on a phone. */
const STRIP_INSET = 20;

/** An indicator beside the active label; inactive chips keep the space so labels align. */
function Marker({
  kind,
  active,
  horizontal,
  colors,
}: {
  kind: 'dot' | 'rule' | 'square';
  active: boolean;
  horizontal: boolean;
  colors: ThemeColors;
}) {
  const glow = useShadowStyle('md');
  if (kind === 'square') {
    // A poster-red square, the Swiss signal.
    return (
      <View
        className="h-2 w-2"
        style={{ backgroundColor: active ? colors.accent : 'transparent' }}
      />
    );
  }
  if (kind === 'dot') {
    // Lit, it glows in the theme's shadow colour (amber in the look that uses it).
    return (
      <View
        className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-primary' : 'bg-border')}
        style={active ? glow : undefined}
      />
    );
  }
  if (horizontal) {
    // Under the label, like a running head's rule.
    return active ? (
      <View
        className="absolute bottom-0 left-3 right-3 h-0.5"
        style={{ backgroundColor: colors.primary }}
      />
    ) : null;
  }
  return (
    <View
      className="h-4 w-0.5"
      style={{ backgroundColor: active ? colors.primary : 'transparent' }}
    />
  );
}

/** Holds one chip: measures it for the gliding mark, and bounces it when it becomes active. */
function ChipBox({
  active,
  bounce,
  style,
  onLayout,
  children,
}: {
  active: boolean;
  bounce: boolean;
  style?: object;
  onLayout: (layout: LayoutRectangle) => void;
  children: React.ReactNode;
}) {
  const scale = useSharedValue(1);
  const wasActive = useRef(active);
  useEffect(() => {
    if (bounce && active && !wasActive.current) {
      scale.value = withSequence(
        withTiming(0.9, { duration: 70 }),
        withSpring(1, { damping: 7, stiffness: 320, mass: 0.6 })
      );
    }
    wasActive.current = active;
  }, [active, bounce, scale]);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View
      style={[style, animated]}
      onLayout={(event) => onLayout(event.nativeEvent.layout)}
    >
      {children}
    </Animated.View>
  );
}

/**
 * The category navigation: a row of chips on a phone, a rail on a wide screen. The roles,
 * focus, measurement and scrolling are shared; the look's `NavSkin` decides how the
 * active category is marked: a gliding highlight, a filled chip, a dot or a rule.
 */
export function CategoryNav({
  activeKey,
  onSelect,
  orientation,
  skin,
}: {
  activeKey: CategoryKey;
  onSelect: (key: CategoryKey) => void;
  orientation: 'horizontal' | 'vertical';
  skin: NavSkin;
}) {
  const colors = useThemeColors();
  const visual = useVisualTokens();
  const motion = useMotionPolicy();
  const horizontal = orientation === 'horizontal';
  const layouts = useRef<Partial<Record<CategoryKey, LayoutRectangle>>>({});
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const stripWidth = useRef(0);
  // The active chip's layout once it is known.
  const [target, setTarget] = useState<LayoutRectangle | null>(null);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const width = useSharedValue(0);
  const height = useSharedValue(0);
  const placed = useSharedValue(0);
  const animate = motion.animationsEnabled;
  // A scroll is not a Reanimated animation, so it does not hear the system's reduced motion.
  const glide = animate && !motion.reduceMotion;

  useEffect(() => {
    const layout = layouts.current[activeKey];
    if (layout) setTarget(layout);
  }, [activeKey]);

  useEffect(() => {
    if (!target) return;
    if (skin.highlight) {
      // The first placement is instant: a mark should never glide in from the origin.
      const spring = placed.value === 1 && animate ? skin.spring : null;
      const to = (value: number) => (spring ? withSpring(value, spring) : value);
      x.value = to(target.x);
      y.value = to(target.y);
      width.value = to(target.width);
      height.value = to(target.height);
      placed.value = 1;
    }
    // Centre the active chip in the strip, so its neighbours show whole on both sides
    // rather than as a sliver cut by the edge.
    if (horizontal) {
      const left = STRIP_INSET + target.x - (stripWidth.current - target.width) / 2;
      scrollRef.current?.scrollTo({ x: Math.max(0, left), animated: glide });
    }
  }, [animate, glide, height, horizontal, placed, skin, target, width, x, y]);

  const highlightStyle = useAnimatedStyle(() => ({
    opacity: placed.value,
    width: width.value,
    height: height.value,
    transform: [{ translateX: x.value }, { translateY: y.value }],
  }));

  const chip = (category: ShowcaseCategory, first: boolean) => {
    const active = category.key === activeKey;
    const iconColor = skin.icon?.(colors, active);
    // A bordered table overlaps its borders: every chip after the first steps back by one.
    const overlap =
      skin.gap < 0 && !first ? { [horizontal ? 'marginLeft' : 'marginTop']: skin.gap } : undefined;
    return (
      <ChipBox
        key={category.key}
        active={active}
        bounce={Boolean(skin.bounce) && animate}
        style={overlap}
        onLayout={(layout) => {
          layouts.current[category.key] = layout;
          if (active) setTarget(layout);
        }}
      >
        <Pressable
          accessibilityRole="button"
          aria-pressed={active}
          onPress={() => onSelect(category.key)}
          className={cn(
            'flex-row items-center gap-2.5',
            horizontal ? skin.chip.horizontal : skin.chip.vertical,
            active ? skin.chip.active : skin.chip.inactive
          )}
        >
          {skin.marker ? (
            <Marker kind={skin.marker} active={active} horizontal={horizontal} colors={colors} />
          ) : null}
          {iconColor ? (
            <Feather aria-hidden name={category.icon} size={15} color={iconColor} />
          ) : null}
          <Text
            className={cn('text-sm', active ? skin.label.active : skin.label.inactive)}
            style={skin.label.style}
          >
            {category.label}
          </Text>
        </Pressable>
      </ChipBox>
    );
  };

  const highlight = skin.highlight ? (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', top: 0, left: 0 },
        skin.highlight(colors, visual, horizontal),
        highlightStyle,
      ]}
    />
  ) : null;

  const spacing = Math.max(skin.gap, 0);

  if (!horizontal) {
    // Group labels and chips are direct children of one view: a chip's layout is relative
    // to its parent, and the highlight is positioned in that same parent.
    const GroupLabel = skin.GroupLabel;
    return (
      <View style={{ gap: spacing }}>
        {highlight}
        {(['Components', 'Blocks'] as const).flatMap((group) => [
          GroupLabel ? (
            <GroupLabel key={group} label={group} />
          ) : (
            <View key={group} className="h-3" />
          ),
          ...categories
            .filter((category) => category.group === group)
            .map((category, index) => chip(category, index === 0)),
        ])}
      </View>
    );
  }

  return (
    <ScrollFade
      ref={scrollRef}
      contentContainerStyle={{ paddingHorizontal: STRIP_INSET }}
      onLayout={(event) => {
        stripWidth.current = event.nativeEvent.layout.width;
      }}
    >
      <View className="flex-row" style={{ gap: spacing }}>
        {highlight}
        {categories.map((category, index) => chip(category, index === 0))}
      </View>
    </ScrollFade>
  );
}
