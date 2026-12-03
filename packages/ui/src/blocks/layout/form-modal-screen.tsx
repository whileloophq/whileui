import React, { useState } from 'react';
import { StyleSheet, useWindowDimensions, View, type ViewProps } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { Button, ButtonText } from '../../components/button';
import { Text } from '../../components/text';
import { Spinner } from '../../components/spinner';
import { cn } from '../../lib/cn';
import { KeyboardAwareScrollView } from './keyboard-aware-scroll-view';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useOverlayDescription, useOverlayTitleId } from '../../parts/overlay-host';
import { ConfirmActionSheet } from './confirm-action-sheet';
import { usePendingAction } from '../../lib/pending-action';

export interface FormModalScreenProps extends Omit<ViewProps, 'className'> {
  className?: string;
  title: string;
  subtitle?: string;
  /** Replaces the Cancel button. */
  leftSlot?: React.ReactNode;
  /** Replaces the Save button. */
  rightSlot?: React.ReactNode;
  /** Draws a Cancel text button that calls this. */
  onClose?: () => void;
  /** @default 'Cancel' */
  closeLabel?: string;
  /**
   * The form holds input that Cancel would throw away: Cancel asks first. Under
   * expo-router, `FormModalRoute` also asks before a swipe down or Back leaves.
   * @default false
   */
  dirty?: boolean;
  /**
   * Draws a primary Save button that calls this. A returned promise holds the form as
   * `saving` does until it settles, so a second tap cannot save twice; a rejection leaves
   * the form as it was, to save again. Show why it failed yourself.
   */
  onSave?: () => void | Promise<void>;
  /** @default 'Save' */
  saveLabel?: string;
  /** Disable Save, for a form that is not ready to submit. */
  saveDisabled?: boolean;
  /** Draws a spinner in place of the form, while its data loads. */
  loading?: boolean;
  /** Save shows its spinner and is busy; Cancel and scrolling wait. */
  saving?: boolean;
  /** The loading spinner's colour, as hex: `ActivityIndicator` takes no OKLCH. */
  loadingSpinnerColor?: string;
  scrollEnabled?: boolean;
  children: React.ReactNode;
}

function FormModalScreen({
  className,
  title,
  subtitle,
  leftSlot,
  rightSlot,
  onClose,
  closeLabel = 'Cancel',
  dirty = false,
  onSave,
  saveLabel = 'Save',
  saveDisabled = false,
  loading = false,
  saving = false,
  loadingSpinnerColor,
  scrollEnabled = true,
  children,
  ...props
}: FormModalScreenProps) {
  const { height: screenHeight } = useWindowDimensions();
  const visual = useVisualTokens();
  // Inside a WhileUI overlay the title names it; outside one this is undefined.
  const titleId = useOverlayTitleId(title);
  useOverlayDescription(subtitle);
  const [asking, setAsking] = useState(false);
  const close = onClose ? () => (dirty ? setAsking(true) : onClose()) : undefined;
  // A save the screen runs itself counts as the caller's `saving`.
  const { pending, run } = usePendingAction();
  const busy = saving || pending !== null;

  // `className` is silently dropped on react-native-safe-area-context's `SafeAreaView`:
  // it is a native view, and Uniwind only wraps React Native's own components. The
  // background — and any `className` a caller passes — has to go on a child.
  const content = loading ? (
    <SafeAreaView style={styles.fill} edges={['top']}>
      <View style={styles.fill} className="bg-background items-center justify-center">
        <Spinner color={loadingSpinnerColor} />
      </View>
    </SafeAreaView>
  ) : (
    <SafeAreaView style={styles.fill} edges={['top']}>
      <View style={styles.fill} className={cn('bg-background', className)} {...props}>
        {/* Each side takes the width its button needs and never shrinks; the title takes
            the rest and truncates. A fixed 48px slot let a Save button spill into the
            title, and equal flexible sides let a long title push over both buttons. */}
        <View className="flex-row items-center gap-2 px-4 py-3 border-b border-border">
          <View className="shrink-0 items-start">
            {leftSlot ??
              (close ? (
                <Button variant="ghost" size="sm" onPress={close} disabled={busy}>
                  <ButtonText>{closeLabel}</ButtonText>
                </Button>
              ) : null)}
          </View>

          <View className="min-w-0 flex-1 items-center">
            <Text
              variant="title"
              accessibilityRole="header"
              nativeID={titleId}
              className="text-center"
              numberOfLines={1}
            >
              {title}
            </Text>
            {subtitle && (
              <Text
                variant="caption"
                className="text-center text-muted-foreground"
                numberOfLines={1}
              >
                {subtitle}
              </Text>
            )}
          </View>

          <View className="shrink-0 items-end">
            {rightSlot ??
              (onSave ? (
                <Button
                  size="sm"
                  onPress={() => run('save', onSave)}
                  disabled={saveDisabled || busy}
                  loading={busy}
                >
                  <ButtonText>{saveLabel}</ButtonText>
                </Button>
              ) : null)}
          </View>
        </View>

        {/* Busy shows on Save alone: a strip under the header moved the form down. */}
        <KeyboardAwareScrollView
          className="bg-transparent"
          contentContainerStyle={{
            padding: 16,
            minHeight: screenHeight * visual.formModalContentMinHeightRatio,
          }}
          scrollEnabled={!busy && scrollEnabled}
        >
          {children}
        </KeyboardAwareScrollView>
        {onClose ? (
          <DiscardChangesSheet open={asking} onOpenChange={setAsking} onDiscard={onClose} />
        ) : null}
      </View>
    </SafeAreaView>
  );

  return (
    <SafeAreaProvider style={{ flex: 1, minHeight: screenHeight }}>{content}</SafeAreaProvider>
  );
}

/** "Discard changes?", for a form leaving with input it has not saved. */
export function DiscardChangesSheet({
  open,
  onOpenChange,
  onDiscard,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDiscard: () => void;
}) {
  return (
    <ConfirmActionSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Discard changes?"
      description="What you entered here has not been saved."
      confirmLabel="Discard"
      cancelLabel="Keep editing"
      onConfirm={onDiscard}
    />
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });

export { FormModalScreen };
