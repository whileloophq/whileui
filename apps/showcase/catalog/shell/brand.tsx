import { View } from 'react-native';
import { cn, Text } from '@thewhileloop/whileui';
import { version } from '../../../../packages/ui/package.json';
import { DisplayText } from './display-text';

/** The installed library version, so the catalog never claims a number it is not. */
export const WHILEUI_VERSION = version;

/** An ink tile with the W: the catalog's mark, drawn, so it follows the theme. */
export function BrandMark() {
  return (
    <View aria-hidden className="h-10 w-10 items-center justify-center rounded-md bg-foreground">
      <DisplayText className="text-2xl leading-tight text-background">W</DisplayText>
    </View>
  );
}

/**
 * The name in the look's display face and the installed version. Each look's chrome
 * decides how the version shows: in a box, as plain text, or not at all.
 */
export function Wordmark({
  size = 'default',
  version: versionStyle = 'boxed',
  className,
  versionClassName,
}: {
  size?: 'default' | 'lg' | 'xl';
  version?: 'boxed' | 'plain' | 'none';
  /** Colour or face for the name; the foreground colour by default. */
  className?: string;
  versionClassName?: string;
}) {
  const sizeClass = size === 'xl' ? 'text-3xl' : size === 'lg' ? 'text-2xl' : 'text-xl';
  return (
    <View className="flex-row items-baseline gap-2">
      <DisplayText className={cn('text-foreground', sizeClass, className)}>WhileUI</DisplayText>
      {versionStyle === 'none' ? null : (
        <View
          className={cn(versionStyle === 'boxed' && 'rounded-md border border-border px-1.5 py-px')}
        >
          <Text className={cn('text-xs font-medium text-muted-foreground', versionClassName)}>
            {WHILEUI_VERSION}
          </Text>
        </View>
      )}
    </View>
  );
}
