import { useState } from 'react';
import type React from 'react';
import { Platform, View } from 'react-native';
import { GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';
import { cn } from '../../lib/cn';
import {
  useReorder,
  useReorderRow,
  type ReorderItem,
  type ReorderList,
  type UseReorderProps,
} from '../../behavior/reorder';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { Text } from '../text';

// class-overrides: none -- the handle sizes from the preset; `className` styles the list

export interface ReorderableListProps<T extends ReorderItem> extends UseReorderProps {
  /** The items in their current order. */
  items: readonly T[];
  /** Draws a row's content; the handle is drawn beside it. Keep it presentational. */
  renderItem: (item: T) => React.ReactNode;
  className?: string;
}

/** Six dots in two columns: the grip people recognise as "drag me". */
function GripGlyph() {
  return (
    <View aria-hidden className="flex-row gap-1">
      {[0, 1].map((column) => (
        <View key={column} className="gap-1">
          {[0, 1, 2].map((dot) => (
            <View key={dot} className="h-1 w-1 rounded-full bg-muted-foreground" />
          ))}
        </View>
      ))}
    </View>
  );
}

function ReorderableRow({
  list,
  index,
  children,
}: {
  list: ReorderList;
  index: number;
  children: React.ReactNode;
}) {
  const row = useReorderRow(list, index);
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const size = Math.max(48, visual.touchTargetMinSize);
  // The handle is a view, so the drag owns its touches; it shows keyboard focus itself.
  const [focused, setFocused] = useState(false);
  return (
    <Animated.View
      onLayout={row.onLayout}
      style={row.style}
      className="flex-row items-center bg-background"
    >
      <View className="flex-1">{children}</View>
      <GestureDetector gesture={row.gesture}>
        <View
          {...row.handleProps}
          {...(Platform.OS === 'web'
            ? { onFocus: () => setFocused(true), onBlur: () => setFocused(false) }
            : null)}
          className="items-center justify-center rounded-md web:cursor-grab"
          style={[
            { width: size, height: size },
            focused
              ? {
                  outlineColor: colors.ring,
                  outlineStyle: 'solid',
                  outlineWidth: 2,
                  outlineOffset: -2,
                }
              : null,
          ]}
        >
          <GripGlyph />
        </View>
      </GestureDetector>
    </Animated.View>
  );
}

/**
 * Rows a person puts in order: a playlist, priorities, a kiln's loading order. Drag a row by
 * its grip; the rows it passes slide aside, and the order changes once, when it lands.
 * Screen readers move a row with its grip's Move up and Move down actions and hear its new
 * place, the web moves it with the arrow keys on its grip, and agents with
 * `move(id, index)`. Controlled: keep the order in state and set it in `onReorder`.
 */
export function ReorderableList<T extends ReorderItem>({
  items,
  onReorder,
  label,
  disabled,
  renderItem,
  className,
}: ReorderableListProps<T>) {
  const list = useReorder({ items, onReorder, label, disabled });
  return (
    <GestureHandlerRootView className={cn(className)}>
      {items.map((item, index) => (
        <ReorderableRow key={item.id} list={list} index={index}>
          {renderItem(item)}
        </ReorderableRow>
      ))}
      {Platform.OS === 'web' ? (
        <Text aria-live="polite" className="web:sr-only">
          {list.announcement}
        </Text>
      ) : null}
    </GestureHandlerRootView>
  );
}
