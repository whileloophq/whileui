/**
 * ProfileHeader — Copy-paste template
 * Copy this file into your app and customize. Uses @thewhileloop/whileui primitives.
 */
import type { ImageProps } from 'expo-image';
import { View, type ViewProps } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  ButtonText,
  cn,
  Pressable,
  SmartImage,
  Text,
  useIconColors,
  useShadowStyle,
} from '@thewhileloop/whileui';

export interface ProfileStat {
  label: string;
  value: string | number;
  onPress?: () => void;
}

export interface ProfileHeaderProps extends ViewProps {
  name: string;
  username?: string;
  bio?: string;
  avatarUrl?: string;
  avatarFallback?: string;
  /** The banner: a URL (`{ uri }`) or a bundled image (`require(...)`). */
  cover?: ImageProps['source'];
  stats?: ProfileStat[];
  action?: {
    label: string;
    onPress: () => void;
    variant?: 'default' | 'outline' | 'secondary';
  };
  secondaryAction?: {
    label: string;
    onPress: () => void;
  };
  verified?: boolean;
}

export function ProfileHeader({
  name,
  username,
  bio,
  avatarUrl,
  avatarFallback,
  cover,
  stats,
  action,
  secondaryAction,
  verified,
  className,
  style,
  ...props
}: ProfileHeaderProps) {
  const resolvedStats = stats?.slice(0, 3) ?? [];
  const lift = useShadowStyle('md');
  const icons = useIconColors();

  return (
    <View
      className={cn(
        'overflow-hidden rounded-xl border border-border/80 bg-card/70 backdrop-blur-md',
        className
      )}
      style={[lift, style]}
      {...props}
    >
      <View className={cn('relative w-full bg-secondary/70', cover ? 'h-36' : 'h-28')}>
        {cover ? (
          <SmartImage source={cover} alt="" radius="none" className="absolute inset-0" />
        ) : null}
      </View>

      <View className={cn('px-4 -mt-10')}>
        <View className="flex-row items-end justify-between">
          <Avatar className="h-20 w-20 border-4 border-card">
            {avatarUrl && <AvatarImage src={avatarUrl} />}
            <AvatarFallback className="text-xl">
              {avatarFallback || name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>

          <View className="flex-row gap-2 pb-2">
            {secondaryAction && (
              <Button variant="secondary" size="sm" onPress={secondaryAction.onPress}>
                <ButtonText>{secondaryAction.label}</ButtonText>
              </Button>
            )}
            {action && (
              <Button
                variant={action.variant || 'default'}
                size="sm"
                className="rounded-full px-4"
                onPress={action.onPress}
              >
                <ButtonText>{action.label}</ButtonText>
              </Button>
            )}
          </View>
        </View>

        <View className="mt-3 flex-row items-center gap-2">
          <Text className="text-xl font-bold text-foreground">{name}</Text>
          {verified && (
            // An image named "Verified": a screen reader read the bare mark as "check mark".
            <View
              accessibilityRole="image"
              accessibilityLabel="Verified"
              className="rounded-full bg-primary/15 p-1"
            >
              <Feather aria-hidden name="check" size={12} color={icons.primary} />
            </View>
          )}
        </View>

        {username && <Text className="text-muted-foreground">@{username}</Text>}
        {bio && <Text className="mt-3 text-foreground/90 leading-relaxed">{bio}</Text>}

        {resolvedStats.length > 0 && (
          <View className="mt-5 mb-4 flex-row">
            {resolvedStats.map((stat) => (
              <Pressable
                key={stat.label}
                onPress={stat.onPress}
                disabled={!stat.onPress}
                className={cn(
                  'min-w-0 flex-1 items-center gap-0.5',
                  stat.onPress && 'active:opacity-70'
                )}
              >
                <Text className="text-lg font-bold text-foreground">{stat.value}</Text>
                <Text
                  className="text-xs uppercase tracking-wider text-muted-foreground"
                  numberOfLines={1}
                >
                  {stat.label}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
