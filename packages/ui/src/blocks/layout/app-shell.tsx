import React from 'react';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cn } from '../../lib/cn';

export interface AppShellProps extends ViewProps {
  /** Header slot. */
  header?: React.ReactNode;
  /** Footer slot. */
  footer?: React.ReactNode;
  /** Bottom navigation slot. */
  bottomNav?: React.ReactNode;
  /** Wrap in SafeAreaView. */
  safeArea?: boolean;
  /** Keep shell mounted while swapping content with skeleton. */
  loading?: boolean;
  /** Optional custom loading placeholder for the content area. */
  skeleton?: React.ReactNode;
}

export function AppShell({
  header,
  footer,
  bottomNav,
  safeArea = true,
  loading = false,
  skeleton,
  children,
  className,
  ...props
}: AppShellProps) {
  const content = (
    <>
      {header}
      <View className="flex-1">{loading ? (skeleton ?? null) : children}</View>
      {footer}
      {bottomNav}
    </>
  );

  // Paint the full shell; the bare safe-area view only insets its content.
  return (
    <View className={cn('flex-1 bg-background', className)} {...props}>
      {safeArea ? <SafeAreaView style={styles.fill}>{content}</SafeAreaView> : content}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
