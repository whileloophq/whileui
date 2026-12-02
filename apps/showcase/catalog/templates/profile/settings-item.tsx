/**
 * SettingsItem — Copy-paste template
 * Copy this file into your app and customize. Uses @thewhileloop/whileui primitives.
 */
import React from 'react';
import { View } from 'react-native';
import { cn, focusRing, Pressable, type PressableProps, Switch, Text } from '@thewhileloop/whileui';

export interface SettingsItemProps extends Omit<PressableProps, 'children'> {
  icon?: React.ReactNode;
  label: string;
  description?: string;
  value?: string;
  type?: 'navigate' | 'toggle' | 'action';
  toggleValue?: boolean;
  onToggle?: (value: boolean) => void;
  destructive?: boolean;
  showBorder?: boolean;
}

export function SettingsItem({
  icon,
  label,
  description,
  value,
  type = 'navigate',
  toggleValue,
  onToggle,
  destructive = false,
  showBorder = true,
  className,
  ...props
}: SettingsItemProps) {
  const isToggle = type === 'toggle';
  // A toggle row's control is its Switch; any other row is a button only if it does
  // something. A Pressable is a Tab stop on web either way, so a row with no handler was
  // focusable with no role.
  const pressable = !isToggle && Boolean(props.onPress);

  return (
    <Pressable
      accessibilityRole={pressable ? 'button' : undefined}
      focusable={pressable}
      // React Native Web ignores `focusable` on a Pressable; only `tabIndex` removes the Tab stop.
      tabIndex={pressable ? 0 : -1}
      className={cn(
        'flex-row items-center px-4 py-3',
        showBorder && 'border-b border-border',
        pressable && 'active:bg-muted',
        pressable && focusRing,
        className
      )}
      disabled={isToggle}
      {...props}
    >
      {/* Hidden: an icon font draws a glyph, which would otherwise start the row's name. */}
      {icon && (
        <View
          aria-hidden
          className={cn('mr-3', destructive ? 'text-destructive' : 'text-muted-foreground')}
        >
          {icon}
        </View>
      )}

      <View className="flex-1">
        <Text className={cn('text-base', destructive ? 'text-destructive' : 'text-foreground')}>
          {label}
        </Text>
        {description && <Text className="text-sm text-muted-foreground">{description}</Text>}
      </View>

      {type === 'toggle' && onToggle && (
        <Switch
          checked={toggleValue || false}
          onCheckedChange={onToggle}
          // The row's label is a sibling Text, not something the switch owns.
          accessibilityLabel={label}
        />
      )}

      {type === 'navigate' && (
        <View className="flex-row items-center">
          {value && <Text className="mr-2 text-muted-foreground">{value}</Text>}
          <Text aria-hidden className="text-lg text-muted-foreground">
            ›
          </Text>
        </View>
      )}
    </Pressable>
  );
}
