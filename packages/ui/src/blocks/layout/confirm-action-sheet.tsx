import React, { useMemo, useState } from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { Button, ButtonText } from '../../components/button';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../../components/text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { OverlayBackdrop } from '../../parts/overlay-backdrop';
import { OverlayHost } from '../../parts/overlay-host';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { surfacePadding, surfaceRadius, typographyStyle } from '../../lib/recipes';
import { getFrostedSurface, type FrostedSurfaceProps } from '../../parts/frosted-surface';
import { usePendingAction } from '../../lib/pending-action';

export type ConfirmActionSheetActionVariant = 'default' | 'destructive' | 'cancel';

export interface ConfirmActionSheetAction {
  key: string;
  label: string;
  /**
   * Returning a promise keeps the sheet open until it settles: this button shows it is
   * busy and the others wait. A rejection, or a throw, stays open and shows the error's
   * message.
   */
  onPress?: () => void | Promise<void>;
  variant?: ConfirmActionSheetActionVariant;
  disabled?: boolean;
  closeOnPress?: boolean;
}

export interface ConfirmActionSheetProps extends Omit<ViewProps, 'children'>, FrostedSurfaceProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** What happens if they go ahead. A string is drawn as muted text; anything else as given. */
  description?: React.ReactNode;
  actions?: ConfirmActionSheetAction[];
  confirmLabel?: string;
  cancelLabel?: string;
  /** Returning a promise keeps the sheet open until it settles, as on an action. */
  onConfirm?: () => void | Promise<void>;
  onCancel?: () => void;
  destructive?: boolean;
}

export function ConfirmActionSheet({
  open,
  onOpenChange,
  title,
  description,
  actions,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  onConfirm,
  onCancel,
  destructive = true,
  className,
  style,
  frosted = false,
  blurIntensity,
  blurTintToken,
  ...props
}: ConfirmActionSheetProps) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  const visual = useVisualTokens();
  const frostedSurface = getFrostedSurface(visual, colors, {
    frosted,
    blurIntensity,
    blurTintToken,
    defaultTintToken: 'surfaceTranslucent',
    defaultBlurPreset: 'medium',
  });

  const resolvedActions = useMemo<ConfirmActionSheetAction[]>(() => {
    if (actions && actions.length > 0) {
      return actions;
    }

    return [
      {
        key: 'cancel',
        label: cancelLabel,
        variant: 'cancel',
        onPress: onCancel,
      },
      {
        key: 'confirm',
        label: confirmLabel,
        variant: destructive ? 'destructive' : 'default',
        onPress: onConfirm,
      },
    ];
  }, [actions, cancelLabel, confirmLabel, destructive, onCancel, onConfirm]);

  // The action still running, and why the last one failed. Both belong to one opening:
  // a confirm still running from an earlier one must not close or mark this one.
  const { pending, error, run, reset } = usePendingAction();
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    reset();
  }

  // Not while an action runs: closing would hide whether it worked.
  const handleClose = () => {
    if (pending === null) onOpenChange(false);
  };

  const handleActionPress = (action: ConfirmActionSheetAction) =>
    run(action.key, action.onPress, () => {
      if (action.closeOnPress ?? true) onOpenChange(false);
    });

  return (
    <OverlayHost
      open={open}
      label={title}
      animationType="fade"
      onRequestClose={pending === null ? handleClose : undefined}
    >
      <View className="flex-1 justify-end" style={{ backgroundColor: colors.overlay }}>
        {/* In the layout, above the panel: it is what holds the panel at the bottom. */}
        <OverlayBackdrop onDismiss={handleClose} className="relative flex-1" />
        <View
          className={cn(
            'border-border relative overflow-hidden',
            frosted ? 'bg-transparent' : 'bg-background',
            className
          )}
          style={[
            withoutClassOverrides(
              {
                borderTopLeftRadius: surfaceRadius(visual, 'xl'),
                borderTopRightRadius: surfaceRadius(visual, 'xl'),
                borderWidth: visual.borderWidthHairline,
                paddingHorizontal: surfacePadding(visual, 'sm'),
                paddingTop: surfacePadding(visual, 'sm'),
              } as ViewStyle,
              className
            ),
            // Outside the override: a padding class has no way to add the home indicator's inset.
            { paddingBottom: Math.max(insets.bottom, 12) },
            frostedSurface.surfaceStyle,
            style as StyleProp<ViewStyle>,
          ]}
          {...props}
        >
          {frostedSurface.overlay}
          <View className="mb-4 gap-1.5">
            <Text className="font-semibold text-foreground" style={typographyStyle(visual, 'body')}>
              {title}
            </Text>
            {typeof description === 'string' ? (
              <Text className="text-muted-foreground" style={typographyStyle(visual, 'label')}>
                {description}
              </Text>
            ) : (
              description
            )}
            {error ? (
              <Text
                role="alert"
                className="text-destructive"
                style={typographyStyle(visual, 'label')}
              >
                {error}
              </Text>
            ) : null}
          </View>

          <View className="gap-2">
            {resolvedActions.map((action) => {
              const isDestructive = action.variant === 'destructive';
              const isCancel = action.variant === 'cancel';

              return (
                <Button
                  key={action.key}
                  // Destructive is the solid fill: the theme contract checks its text against
                  // it, and has no pair for red text on the soft red, which falls below AA.
                  variant={isCancel ? 'outline' : isDestructive ? 'destructive' : 'secondary'}
                  className={cn(isCancel && 'border-border bg-muted')}
                  onPress={() => handleActionPress(action)}
                  disabled={action.disabled || (pending !== null && pending !== action.key)}
                  loading={pending === action.key}
                >
                  <ButtonText>{action.label}</ButtonText>
                </Button>
              );
            })}
          </View>
        </View>
      </View>
    </OverlayHost>
  );
}
