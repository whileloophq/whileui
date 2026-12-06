import React from 'react';
import { View, type ViewStyle } from 'react-native';
import { Pressable, type PressableProps } from '../../components/pressable';
import { Text } from '../../components/text';
import { Skeleton, SkeletonGroup } from '../../components/skeleton/skeleton';
import { cn } from '../../lib/cn';
import { AgentSection } from '../../lib/agent-control';
import { useVisualTokens, type VisualTokens } from '../../lib/visual-tokens';
import { surfacePadding, typographyStyle } from '../../lib/recipes';
import { withoutClassOverrides } from '../../lib/class-overrides';

export interface ListItemProps extends Omit<PressableProps, 'children'> {
  icon?: React.ReactNode;
  title: string;
  subtitle?: string;
  description?: string;
  rightIcon?: React.ReactNode;
  rightText?: string;
  /** A control at the row's end, such as a `Switch`. Agents find it under the row's title. */
  action?: React.ReactNode;
  showBorder?: boolean;
  compact?: boolean;
  /** Show a skeleton placeholder instead of content. */
  loading?: boolean;
}

function listRowStyle(visual: VisualTokens, compact: boolean, showBorder: boolean): ViewStyle {
  return {
    paddingHorizontal: surfacePadding(visual, 'sm'),
    paddingVertical: compact ? visual.controlPaddingYSm : visual.controlPaddingYDefault,
    borderBottomWidth: showBorder ? visual.borderWidthHairline : 0,
  };
}

function ListItemSkeleton({
  showBorder = true,
  compact = false,
  className,
}: {
  showBorder?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const rowStyle = listRowStyle(useVisualTokens(), compact, showBorder);

  return (
    <SkeletonGroup
      className={cn('flex-row items-center bg-card', showBorder && 'border-border', className)}
      style={withoutClassOverrides(rowStyle, className)}
    >
      <Skeleton className="mr-3 h-8 w-8" />
      <View className="flex-1 gap-1.5">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/3" />
      </View>
      <Skeleton className="h-4 w-4" />
    </SkeletonGroup>
  );
}

export function ListItem({
  icon,
  title,
  subtitle,
  description,
  rightIcon,
  rightText,
  action,
  showBorder = true,
  compact = false,
  loading = false,
  className,
  style: styleProp,
  ...props
}: ListItemProps) {
  const visual = useVisualTokens();
  const rowStyle = listRowStyle(visual, compact, showBorder);

  if (loading) {
    return <ListItemSkeleton showBorder={showBorder} compact={compact} className={className} />;
  }

  const pressable = Boolean(props.onPress || props.onLongPress);

  return (
    <Pressable
      className={cn(
        'flex-row items-center bg-card',
        showBorder && 'border-border',
        pressable && 'active:bg-state-pressed',
        className
      )}
      style={(state) => {
        const callerStyle = typeof styleProp === 'function' ? styleProp(state) : styleProp;
        return [withoutClassOverrides(rowStyle, className), callerStyle];
      }}
      {...props}
    >
      {icon && (
        <View aria-hidden className="mr-3 text-muted-foreground">
          {icon}
        </View>
      )}

      <View className="flex-1">
        <Text className="text-foreground" style={typographyStyle(visual, 'body')}>
          {title}
        </Text>
        {subtitle && (
          <Text className="text-muted-foreground" style={typographyStyle(visual, 'label')}>
            {subtitle}
          </Text>
        )}
        {description && (
          <Text
            className="mt-1 text-muted-foreground"
            style={typographyStyle(visual, 'label')}
            numberOfLines={2}
          >
            {description}
          </Text>
        )}
      </View>

      {rightText && (
        <Text className="mr-2 text-muted-foreground" style={typographyStyle(visual, 'label')}>
          {rightText}
        </Text>
      )}
      {rightIcon && (
        <View aria-hidden className="text-muted-foreground">
          {rightIcon}
        </View>
      )}
      {/* A row's control is the row's: an agent tells two rows' `Mute` apart by title. */}
      {action ? <AgentSection label={title}>{action}</AgentSection> : null}
      {/* The chevron promises a tap, so only a pressable item draws one, and it is hidden
          from screen readers: inside a pressable its glyph would join the spoken label. */}
      {!action && !rightIcon && pressable && (
        <Text
          aria-hidden
          className="text-muted-foreground"
          style={typographyStyle(visual, 'emphasis')}
        >
          ›
        </Text>
      )}
    </Pressable>
  );
}
