import React from 'react';
import { Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import { useUniwind } from 'uniwind';
import { formatRgb, parseColor } from '../core/color';
import { lightOnEdge, type Edge } from '../core/light';
import type { ThemeColors } from '../lib/theme-colors';
import type { VisualTokens } from '../lib/visual-tokens';
import { colorSchemeOf } from '../core/color-scheme';

export type FrostedTintToken = 'surfaceElevated' | 'surfaceTranslucent' | 'card' | 'popover';
type FrostedBlurPreset = 'subtle' | 'medium' | 'strong';

export interface FrostedSurfaceProps {
  /** Enable the optional frosted overlay. */
  frosted?: boolean;
  /** Override blur amount directly. */
  blurIntensity?: number;
  /** Tint token used for frosted mode. */
  blurTintToken?: FrostedTintToken;
}

interface FrostedSurfaceOptions extends FrostedSurfaceProps {
  defaultTintToken: FrostedTintToken;
  defaultBlurPreset?: FrostedBlurPreset;
}

interface FrostedSurfaceResult {
  frosted: boolean;
  overlay: React.ReactNode;
  surfaceStyle: ViewStyle | undefined;
}

type BlurTint = string;

interface BlurViewProps {
  intensity?: number;
  tint?: BlurTint;
  experimentalBlurMethod?: 'none' | 'dimezisBlurView';
  style?: ViewStyle | ViewStyle[];
  pointerEvents?: 'box-none' | 'none' | 'box-only' | 'auto';
}

type BlurViewComponent = React.ComponentType<BlurViewProps>;
// Consumers register their own BlurView — expo-blur's, or something else entirely — and
// its props are theirs, not ours.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- props are contravariant, so only `any` accepts every component a caller could hand us
type RegisteredBlurViewComponent = React.ComponentType<any>;

let registeredBlurViewComponent: RegisteredBlurViewComponent | null = null;

/**
 * Registers the app's BlurView implementation (e.g. from expo-blur). Without one, frosted
 * surfaces tint only on iOS and Android, and use CSS `backdrop-filter` on the web.
 */
export function registerFrostedBlurView(
  blurView: RegisteredBlurViewComponent | null | undefined
): void {
  registeredBlurViewComponent = blurView ?? null;
}

/**
 * The BlurView the app registered, or null. The library never loads a blur library on its
 * own: a require by a computed name worked under Jest but not Metro, which threw on device.
 */
function getBlurViewComponent(): BlurViewComponent | null {
  return registeredBlurViewComponent as BlurViewComponent | null;
}

function resolveTintColor(colors: ThemeColors, tintToken: FrostedTintToken): string {
  if (tintToken === 'card') return colors.card;
  if (tintToken === 'popover') return colors.popover;
  if (tintToken === 'surfaceTranslucent') return colors.surfaceTranslucent;
  return colors.surfaceElevated;
}

function scaleColorAlpha(color: string, alphaScale: number): string {
  if (alphaScale === 1) return color;

  try {
    const parsed = parseColor(color);
    if (!parsed) return color;

    const currentAlpha = typeof parsed.alpha === 'number' ? parsed.alpha : 1;
    if (currentAlpha >= 1) return color;

    const nextColor = {
      ...parsed,
      alpha: Math.min(1, Math.max(0, currentAlpha * alphaScale)),
    };

    return formatRgb(nextColor);
  } catch {
    return color;
  }
}

function resolveBlurIntensity(
  visualTokens: VisualTokens,
  blurIntensity: number | undefined,
  preset: FrostedBlurPreset
): number {
  if (typeof blurIntensity === 'number' && Number.isFinite(blurIntensity)) {
    return Math.max(0, Math.round(blurIntensity));
  }

  if (preset === 'subtle') return visualTokens.blurIntensitySubtle;
  if (preset === 'strong') return visualTokens.blurIntensityStrong;
  return visualTokens.blurIntensityMedium;
}

function getInsetAbsoluteFillStyle(): ViewStyle {
  const inset = Math.max(0, StyleSheet.hairlineWidth);
  if (inset <= 0) {
    return StyleSheet.absoluteFill as ViewStyle;
  }
  return {
    position: 'absolute',
    top: inset,
    right: inset,
    bottom: inset,
    left: inset,
  };
}

/** How far the lit edge's sheen reaches into the surface, per unit of its height token. */
const SHEEN_REACH = 14;

/** Each edge, and the way its sheen fades in from it. */
const EDGES = [
  ['top', 'bottom'],
  ['right', 'left'],
  ['bottom', 'top'],
  ['left', 'right'],
] as const satisfies readonly (readonly [Edge, Edge])[];

/**
 * The lit edges of glass: a sheen on each edge that faces the theme's light, as strong as
 * the edge faces it, fading to nothing a little way in. With the default light, from
 * above, only the top is lit.
 *
 * The layer is square and reaches out over the border: every frosted surface clips its
 * children, so the clip gives it the surface's corners. A rounded layer of its own drew a
 * second curve beside the border's.
 */
function Highlight({
  color,
  height,
  inset,
  lightAngle,
}: {
  color: string;
  height: number;
  inset: number;
  lightAngle: number;
}) {
  const parsed = parseColor(color);
  // Fades to the same colour at no opacity, not to `transparent`, which some engines blend
  // through black and grey the sheen.
  const clear = parsed ? formatRgb({ ...parsed, alpha: 0 }) : 'transparent';
  const reach = height * SHEEN_REACH + inset;
  const sheens = EDGES.flatMap(([edge, inward]) => {
    const light = lightOnEdge(lightAngle, edge);
    if (light <= 0) return [];
    const start =
      light >= 1 || !parsed ? color : formatRgb({ ...parsed, alpha: (parsed.alpha ?? 1) * light });
    return [`linear-gradient(to ${inward}, ${start}, ${clear} ${reach}px)`];
  });
  if (!sheens.length) return null;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: -inset,
        right: -inset,
        bottom: -inset,
        left: -inset,
        backgroundImage: sheens.join(', '),
      }}
    />
  );
}

function FrostedOverlay({
  intensity,
  tintColor,
  highlightColor,
  saturationPct,
  highlightHeight,
  androidExperimentalBlurEnabled,
  borderWidth,
  lightAngle,
}: {
  intensity: number;
  tintColor: string;
  highlightColor: string;
  saturationPct: number;
  highlightHeight: number;
  androidExperimentalBlurEnabled: boolean;
  borderWidth: number;
  lightAngle: number;
}) {
  const { theme } = useUniwind();
  const BlurView = getBlurViewComponent();
  const blurTint: BlurTint = colorSchemeOf(theme);
  const blurProps =
    Platform.OS === 'android' && androidExperimentalBlurEnabled
      ? ({ experimentalBlurMethod: 'dimezisBlurView' } as const)
      : undefined;
  const blurFill = getInsetAbsoluteFillStyle();
  const tintFill = StyleSheet.absoluteFill as ViewStyle;
  // The tint is a layer of its own, which the surface's clip shapes. On the web's blur
  // layer it took the outer corner inside the border and left a sliver of the page at
  // each corner.
  const tint = <View pointerEvents="none" style={[tintFill, { backgroundColor: tintColor }]} />;
  const highlight =
    highlightHeight > 0 ? (
      <Highlight
        color={highlightColor}
        height={highlightHeight}
        inset={borderWidth}
        lightAngle={lightAngle}
      />
    ) : null;

  if (!BlurView && Platform.OS === 'web') {
    const webStyle = {
      backdropFilter: `blur(${intensity}px) saturate(${saturationPct}%)`,
      WebkitBackdropFilter: `blur(${intensity}px) saturate(${saturationPct}%)`,
      // A parent's rounded overflow does not clip a child's backdrop filter in Chromium,
      // so the blur takes the surface's own corners, or its square ones show past them.
      borderRadius: 'inherit',
    } as ViewStyle;
    return (
      <>
        <View pointerEvents="none" style={[tintFill, webStyle]} />
        {tint}
        {highlight}
      </>
    );
  }

  if (!BlurView) {
    return (
      <>
        {tint}
        {highlight}
      </>
    );
  }

  return (
    <>
      {/* eslint-disable-next-line react-hooks/static-components -- `getBlurViewComponent`
          returns a module-level cached component, so this identity is stable across
          renders. The rule cannot see through the cache. */}
      <BlurView
        pointerEvents="none"
        intensity={intensity}
        tint={blurTint}
        {...blurProps}
        style={blurFill}
      />
      {tint}
      {highlight}
    </>
  );
}

function FrostedBackdropOverlay({
  intensity,
  tintColor,
  saturationPct,
  androidExperimentalBlurEnabled,
}: {
  intensity: number;
  tintColor: string;
  saturationPct: number;
  androidExperimentalBlurEnabled: boolean;
}) {
  const { theme } = useUniwind();
  const BlurView = getBlurViewComponent();
  const blurTint: BlurTint = theme === 'dark' ? 'dark' : 'light';
  const blurProps =
    Platform.OS === 'android' && androidExperimentalBlurEnabled
      ? ({ experimentalBlurMethod: 'dimezisBlurView' } as const)
      : undefined;
  const blurFill = getInsetAbsoluteFillStyle();
  const tintFill = StyleSheet.absoluteFill as ViewStyle;

  if (!BlurView && Platform.OS === 'web') {
    const webStyle = {
      backdropFilter: `blur(${intensity}px) saturate(${saturationPct}%)`,
      WebkitBackdropFilter: `blur(${intensity}px) saturate(${saturationPct}%)`,
    } as ViewStyle;
    return (
      <View pointerEvents="none" style={[tintFill, webStyle, { backgroundColor: tintColor }]} />
    );
  }

  if (!BlurView) {
    return <View pointerEvents="none" style={[tintFill, { backgroundColor: tintColor }]} />;
  }

  return (
    <>
      {/* eslint-disable-next-line react-hooks/static-components -- `getBlurViewComponent`
          returns a module-level cached component, so this identity is stable across
          renders. The rule cannot see through the cache. */}
      <BlurView
        pointerEvents="none"
        intensity={intensity}
        tint={blurTint}
        {...blurProps}
        style={blurFill}
      />
      <View pointerEvents="none" style={[tintFill, { backgroundColor: tintColor }]} />
    </>
  );
}

/**
 * The glass a frosted surface draws, from the theme its component has already read: a
 * component reads its colours and visual tokens once and passes them to every recipe.
 */
export function getFrostedSurface(
  visualTokens: VisualTokens,
  colors: ThemeColors,
  {
    frosted = false,
    blurIntensity,
    blurTintToken,
    defaultTintToken,
    defaultBlurPreset = 'medium',
  }: FrostedSurfaceOptions
): FrostedSurfaceResult {
  if (!frosted) {
    return {
      frosted: false,
      overlay: null,
      surfaceStyle: undefined,
    };
  }

  const tintToken = blurTintToken ?? defaultTintToken;
  const tintColor = resolveTintColor(colors, tintToken);
  const resolvedTintColor =
    Platform.OS === 'android'
      ? scaleColorAlpha(tintColor, visualTokens.androidFrostedTintAlphaScale)
      : tintColor;
  const intensity = resolveBlurIntensity(visualTokens, blurIntensity, defaultBlurPreset);
  const highlightColor = colors.surfaceHighlight;
  const highlightHeight = visualTokens.frostedHighlightHeight;
  const saturationPct = visualTokens.blurSaturationPct;
  const androidExperimentalBlurEnabled = visualTokens.androidExperimentalBlurEnabled;

  return {
    frosted: true,
    overlay: (
      <FrostedOverlay
        intensity={intensity}
        tintColor={resolvedTintColor}
        highlightColor={highlightColor}
        highlightHeight={highlightHeight}
        saturationPct={saturationPct}
        androidExperimentalBlurEnabled={androidExperimentalBlurEnabled}
        borderWidth={visualTokens.borderWidthHairline}
        lightAngle={visualTokens.lightAngle}
      />
    ),
    surfaceStyle: {
      backgroundColor: 'transparent',
      borderColor: colors.surfaceBorder,
    },
  };
}

interface FrostedBackdropOptions {
  frosted?: boolean;
  blurIntensity?: number;
  tintColor?: string;
}

/** The blurred backdrop behind a frosted overlay, from the theme its component read. */
export function getFrostedBackdrop(
  visualTokens: VisualTokens,
  colors: ThemeColors,
  { frosted = false, blurIntensity, tintColor }: FrostedBackdropOptions
): React.ReactNode {
  if (!frosted) return null;

  const intensity =
    typeof blurIntensity === 'number' && Number.isFinite(blurIntensity)
      ? Math.max(0, Math.round(blurIntensity))
      : visualTokens.frostedBackdropBlurIntensity;
  const resolvedTintColor =
    Platform.OS === 'android'
      ? scaleColorAlpha(tintColor ?? colors.overlay, visualTokens.androidFrostedTintAlphaScale)
      : (tintColor ?? colors.overlay);

  return (
    <FrostedBackdropOverlay
      intensity={intensity}
      tintColor={resolvedTintColor}
      saturationPct={visualTokens.blurSaturationPct}
      androidExperimentalBlurEnabled={visualTokens.androidExperimentalBlurEnabled}
    />
  );
}
