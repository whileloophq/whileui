import type React from 'react';
import { View } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { AgentHidden } from '../../lib/agent-control';
import { cn } from '../../lib/cn';
import { typographyStyle } from '../../lib/recipes';
import {
  useSwipeActions,
  type SwipeAction,
  type SwipeSide,
  type UseSwipeActionsProps,
} from '../../behavior/swipe-actions';
import { useVisualTokens } from '../../lib/visual-tokens';
import { Pressable } from '../pressable';
import { Text } from '../text';

// class-overrides: none -- the action buttons size from the preset; `className` styles the row's frame

export interface SwipeRowProps extends Omit<UseSwipeActionsProps, 'actionWidth'> {
  /** What the row shows. Its words name it for screen readers; keep them presentational. */
  children: React.ReactNode;
  /** The row's own press, such as opening the item. A press on an open row closes it. */
  onPress?: () => void;
  className?: string;
  /** Classes for the content's surface, which slides over the actions. */
  contentClassName?: string;
}

function ActionButtons({
  side,
  actions,
  width,
  row,
}: {
  side: SwipeSide;
  actions: readonly SwipeAction[];
  width: number;
  row: ReturnType<typeof useSwipeActions>;
}) {
  const visual = useVisualTokens();
  const hidden = row.hiddenFromReaders(side);
  return (
    <View
      className={cn('absolute bottom-0 top-0 flex-row', side === 'leading' ? 'left-0' : 'right-0')}
      accessibilityElementsHidden={hidden}
      importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
    >
      {actions.map((action) => (
        <Pressable
          key={action.id}
          {...row.getActionProps(action.id)}
          focusIndicator="inset"
          className={cn(
            'items-center justify-center px-2 active:opacity-70',
            action.destructive ? 'bg-destructive' : 'bg-primary'
          )}
          style={{ width }}
        >
          <Text
            className={
              action.destructive ? 'text-destructive-foreground' : 'text-primary-foreground'
            }
            style={typographyStyle(visual, 'label')}
            numberOfLines={1}
          >
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/**
 * A list row with actions behind it: swipe toward the start for the trailing ones, toward
 * the end for the leading ones. A short swipe springs back; a tap on an open row closes
 * it. Screen readers find every action in the row's actions menu, keyboards reach the
 * buttons, which slide the row open as they take focus, and agents run an action by its
 * `id`. A full swipe never fires an action, so a delete is always a deliberate press.
 */
export function SwipeRow({
  leading = [],
  trailing = [],
  label,
  disabled = false,
  onPress,
  children,
  className,
  contentClassName,
}: SwipeRowProps) {
  const visual = useVisualTokens();
  const width = Math.round(visual.controlHeightDefault * 1.75);
  const row = useSwipeActions({ leading, trailing, label, disabled, onPress, actionWidth: width });
  // A worklet copies what it closes over; `row` holds the gesture, which cannot be copied.
  const { offset } = row;
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: offset.get() }] }));

  return (
    <GestureHandlerRootView className={cn('overflow-hidden', className)}>
      {/* The content is first, for the Tab order, and on top, so it covers the buttons. */}
      <GestureDetector gesture={row.gesture}>
        <Animated.View style={[{ zIndex: 1 }, slide]}>
          <AgentHidden>
            <Pressable
              {...row.getContentProps()}
              accessible
              className={cn('bg-background', contentClassName)}
            >
              {children}
            </Pressable>
          </AgentHidden>
        </Animated.View>
      </GestureDetector>
      <AgentHidden>
        {leading.length > 0 ? (
          <ActionButtons side="leading" actions={leading} width={width} row={row} />
        ) : null}
        {trailing.length > 0 ? (
          <ActionButtons side="trailing" actions={trailing} width={width} row={row} />
        ) : null}
      </AgentHidden>
    </GestureHandlerRootView>
  );
}
