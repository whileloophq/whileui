import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { ImageSource } from 'expo-image';
import type { LookArt } from '../../themes/art';
import { useCatalogTheme } from '../theme';
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import {
  cn,
  colorWithOpacity,
  Pressable,
  SmartImage,
  Text,
  useThemeColors,
} from '@thewhileloop/whileui';
import type { ChromeAction } from './types';

/** The chrome's layout, shared by every look: the wordmark, then the actions. */
export function ChromeRow({
  className,
  wordmark,
  actions,
  renderAction,
}: {
  className?: string;
  wordmark: React.ReactNode;
  actions: ChromeAction[];
  renderAction: (action: ChromeAction) => React.ReactNode;
}) {
  return (
    <View className={cn('flex-row items-center justify-between', className)}>
      {wordmark}
      <View className="flex-row items-center gap-2">
        {actions.map((action) => (
          <React.Fragment key={action.label}>{renderAction(action)}</React.Fragment>
        ))}
      </View>
    </View>
  );
}

/** An icon-only button with the action's name; the look supplies its shape and colour. */
export function IconButton({
  action,
  className,
  color,
  children,
}: {
  action: ChromeAction;
  className?: string;
  color: string;
  /** A frame drawn around the glyph, such as a piece of glass. */
  children?: (glyph: React.ReactNode) => React.ReactNode;
}) {
  const glyph = <Feather name={action.icon} size={18} color={color} />;
  return (
    <Pressable
      accessibilityLabel={action.label}
      testID={action.testID}
      onPress={action.onPress}
      feedback="default"
      className={cn('items-center justify-center', className)}
      // The looks draw it 40 or 44 points square; the slop takes either to 48.
      hitSlop={4}
    >
      {children ? children(glyph) : glyph}
    </Pressable>
  );
}

/** The tracked eyebrow most looks put above each group in the rail. */
export function EyebrowGroupLabel({ label }: { label: string }) {
  return (
    <Text variant="eyebrow" className="mb-2 mt-4 px-3.5 text-xs uppercase tracking-widest">
      {label}
    </Text>
  );
}

/**
 * The look's picture behind the page, veiled into the page colour from a point down the
 * screen: `veil` gives where the veil starts, where it is two-thirds on, and where the
 * page colour is solid, as fractions of the height.
 */
export function VeiledPicture({
  art,
  opacity,
  veil,
}: {
  art: LookArt;
  opacity: number;
  veil: [number, number, number];
}) {
  const { background } = useThemeColors();
  const source = useArt(art);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Backdrop source={source} transition={400} style={[StyleSheet.absoluteFill, { opacity }]} />
      <LinearGradient
        colors={[colorWithOpacity(background, 0), colorWithOpacity(background, 0.7), background]}
        locations={veil}
        style={StyleSheet.absoluteFill}
      />
    </View>
  );
}

/** A look's picture behind the page: decorative, so it has no name and no placeholder. */
export function Backdrop({
  source,
  transition,
  style,
}: {
  source: ImageSource;
  transition?: number;
  style?: React.ComponentProps<typeof SmartImage>['style'];
}) {
  return (
    <SmartImage
      source={source}
      alt=""
      radius="none"
      skeleton={false}
      transition={transition}
      pointerEvents="none"
      style={style}
    />
  );
}

/** Two digits, as catalogues and contact sheets number things. */
export const pad = (n: number) => String(n).padStart(2, '0');

/** The look's picture for the scheme on screen. */
export function useArt(art: LookArt): ImageSource {
  return art[useCatalogTheme().scheme];
}
