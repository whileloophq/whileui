import React from 'react';
import { View, type ViewProps } from 'react-native';
import { Text } from '../../components/text';
import { Button, ButtonText } from '../../components/button';
import { cn } from '../../lib/cn';
import { usePendingAction } from '../../lib/pending-action';

export interface ErrorStateProps extends ViewProps {
  icon?: React.ReactNode;
  title?: string;
  description?: string;
  error?: Error | string;
  /**
   * Draws a "Try again" button that calls this. A returned promise keeps the button busy
   * until it settles; a rejection leaves it ready to retry. Show why it failed yourself.
   */
  onRetry?: () => void | Promise<void>;
  retryLabel?: string;
  /**
   * A way out, such as going back, for an error that retrying may not fix: a group that
   * was deleted, an invite that expired. A full-screen error should never leave someone
   * with only "Try again".
   */
  secondaryAction?: {
    label: string;
    onPress: () => void;
  };
}

export function ErrorState({
  icon,
  title = 'Something went wrong',
  description,
  error,
  onRetry,
  retryLabel = 'Try again',
  secondaryAction,
  className,
  ...props
}: ErrorStateProps) {
  const { pending, run } = usePendingAction();
  const errorMessage =
    description ||
    (error instanceof Error ? error.message : error) ||
    'An unexpected error occurred';

  return (
    <View className={cn('flex-1 items-center justify-center p-8', className)} {...props}>
      {icon && (
        <View aria-hidden className="mb-6 text-destructive">
          {icon}
        </View>
      )}

      <Text className="mb-2 text-center text-xl font-semibold text-foreground">{title}</Text>

      <Text className="mb-6 max-w-xs text-center text-muted-foreground">{errorMessage}</Text>

      {onRetry && (
        <Button onPress={() => run('retry', onRetry)} loading={pending !== null} className="mb-3">
          <ButtonText>{retryLabel}</ButtonText>
        </Button>
      )}
      {secondaryAction && (
        <Button variant="ghost" onPress={secondaryAction.onPress}>
          <ButtonText>{secondaryAction.label}</ButtonText>
        </Button>
      )}
    </View>
  );
}
