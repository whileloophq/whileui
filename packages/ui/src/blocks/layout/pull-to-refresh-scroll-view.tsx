import { RefreshControl, type ScrollViewProps } from 'react-native';
import { useThemeColors } from '../../lib/theme-colors';
import { cn } from '../../lib/cn';
import { KeyboardAwareScrollView } from './keyboard-aware-scroll-view';
import { settle } from '../../lib/pending-action';

const REFRESH_ACTION = 'refresh';

export interface PullToRefreshScrollViewProps extends Omit<ScrollViewProps, 'refreshControl'> {
  /** Whether refresh is in progress. */
  refreshing: boolean;
  /**
   * Called on a pull, or the Refresh accessibility action. The spinner follows
   * `refreshing`, which you control. A rejection is caught; show why it failed yourself.
   */
  onRefresh: () => void | Promise<void>;
  /** Override tint/colors. Defaults to theme primary. */
  refreshColor?: string;
  /**
   * iOS only. Inset the content by whatever the keyboard covers and scroll a focused
   * field above it, so a search box or an inline form in the list stays reachable. Inside
   * a `Sheet` or `Dialog`, which lift themselves above the keyboard, the default is false,
   * as for `KeyboardAwareScrollView`.
   * @default true, false inside a Sheet or Dialog
   */
  automaticallyAdjustKeyboardInsets?: boolean;
}

export function PullToRefreshScrollView({
  refreshing,
  onRefresh,
  refreshColor,
  className,
  children,
  alwaysBounceVertical = true,
  // Left undefined unless set, so KeyboardAwareScrollView picks its own default: false
  // inside a surface that lifts itself, where the keyboard would otherwise count twice.
  automaticallyAdjustKeyboardInsets,
  accessibilityActions,
  onAccessibilityAction,
  ...props
}: PullToRefreshScrollViewProps) {
  const colors = useThemeColors();
  const tintColor = refreshColor ?? colors.primary;

  // Pulling is a drag, and a screen reader user cannot drag. The same refresh is
  // offered as a named accessibility action, alongside any the caller supplies.
  const actions = [
    ...(accessibilityActions ?? []).filter((action) => action.name !== REFRESH_ACTION),
    { name: REFRESH_ACTION, label: 'Refresh' },
  ];
  const handleAccessibilityAction: ScrollViewProps['onAccessibilityAction'] = (event) => {
    if (event.nativeEvent.actionName === REFRESH_ACTION) {
      if (!refreshing) settle(onRefresh);
      return;
    }
    onAccessibilityAction?.(event);
  };

  return (
    <KeyboardAwareScrollView
      className={cn('bg-transparent', className)}
      alwaysBounceVertical={alwaysBounceVertical}
      automaticallyAdjustKeyboardInsets={automaticallyAdjustKeyboardInsets}
      accessibilityActions={actions}
      onAccessibilityAction={handleAccessibilityAction}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => settle(onRefresh)}
          tintColor={tintColor}
          colors={[tintColor]}
        />
      }
      {...props}
    >
      {children}
    </KeyboardAwareScrollView>
  );
}
