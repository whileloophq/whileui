// The bottom sheet the date, range and time pickers open in, and the field that opens it.
// One copy, so the three cannot drift apart: the header's role, the panel's corners, the
// frosted glass.
// class-overrides: none -- the caller's class goes to FieldTrigger, which applies it itself; token styles sit only on the sheet's panel and header, which take no caller class
import React from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, ButtonText } from '../../components/button';
import { FieldTrigger } from '../../components/field-trigger';
import { Text } from '../../components/text';
import { AgentHidden } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { surfacePadding, surfaceRadius, typographyStyle } from '../../lib/recipes';
import type { ThemeColors } from '../../lib/theme-colors';
import type { VisualTokens } from '../../lib/visual-tokens';
import { getFrostedSurface, type FrostedSurfaceProps } from '../../parts/frosted-surface';
import { OverlayBackdrop } from '../../parts/overlay-backdrop';
import { OverlayHost } from '../../parts/overlay-host';

export interface PickerSheetProps extends FrostedSurfaceProps {
  open: boolean;
  /** Names the sheet and heads it. */
  title: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
  /** A tap on the backdrop, Escape, or Android back: closes without keeping the draft. */
  onDismiss: () => void;
  /** The picker's theme, read once by the picker and passed down. */
  visual: VisualTokens;
  colors: ThemeColors;
  children: React.ReactNode;
}

/**
 * A panel at the bottom of the screen, over a dim backdrop, headed by the title and the
 * confirm button. The picker's draft and its calendar or wheels go in `children`.
 */
export function PickerSheet({
  open,
  title,
  confirmLabel,
  onConfirm,
  onDismiss,
  visual,
  colors,
  frosted = false,
  blurIntensity,
  blurTintToken,
  children,
}: PickerSheetProps) {
  const insets = useSafeAreaInsets();
  const frostedSurface = getFrostedSurface(visual, colors, {
    frosted,
    blurIntensity,
    blurTintToken,
    defaultTintToken: 'surfaceTranslucent',
    defaultBlurPreset: 'medium',
  });

  return (
    <OverlayHost open={open} label={title} animationType="slide" onRequestClose={onDismiss}>
      {/* Containers only. Pressable defaults to `accessible: true`, which on iOS
          collapses the panel and its controls into one accessibility element. */}
      <View className="flex-1 justify-end" style={{ backgroundColor: colors.overlay }}>
        <OverlayBackdrop onDismiss={onDismiss} />
        <View
          className={cn(
            'border border-border relative overflow-hidden',
            frosted ? 'bg-transparent' : 'bg-background'
          )}
          style={
            [
              {
                borderTopLeftRadius: surfaceRadius(visual, 'xl'),
                borderTopRightRadius: surfaceRadius(visual, 'xl'),
                paddingBottom: Math.max(insets.bottom, surfacePadding(visual, 'sm')),
              } as ViewStyle,
              frostedSurface.surfaceStyle,
            ] as StyleProp<ViewStyle>
          }
        >
          {frostedSurface.overlay}
          <View
            className="flex-row items-center justify-between border-b border-border"
            style={{
              paddingHorizontal: surfacePadding(visual, 'sm'),
              paddingVertical: visual.controlPaddingYDefault,
            }}
          >
            <Text
              accessibilityRole="header"
              className="font-medium text-foreground"
              style={typographyStyle(visual, 'body')}
            >
              {title}
            </Text>
            <Button size="sm" onPress={() => void onConfirm()}>
              <ButtonText>{confirmLabel}</ButtonText>
            </Button>
          </View>
          {children}
        </View>
      </View>
    </OverlayHost>
  );
}

/**
 * The field that opens a picker. It lives outside the picker's per-opening session, so
 * the focused field stays on the page while the sheet opens, and the web's modal focus
 * trap hands focus back to it on close.
 */
export function PickerTrigger({
  trigger,
  open,
  onOpenChange,
  className,
}: {
  trigger: React.ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  className?: string;
}) {
  if (!trigger) return null;
  // The picker registers itself with agents as a field they set; the button that opens it
  // would be a second, nameless control for the same value.
  return (
    <AgentHidden>
      <FieldTrigger onPress={() => onOpenChange(true)} aria-expanded={open} className={className}>
        {trigger}
      </FieldTrigger>
    </AgentHidden>
  );
}
