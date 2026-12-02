import type { ReactNode } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  cn,
  focusRing,
  Pressable,
  SmartImage,
  Surface,
  Text,
  useThemeColors,
} from '@thewhileloop/whileui';
import { IMAGES, KINDS, type IconName, type ImageKey, type Kind } from './data';

/**
 * A photograph filling the screen's hero, edge to edge. Changing the image crossfades, so
 * switching days dissolves one place into the next.
 */
export function HeroPhoto({ image, alt }: { image: ImageKey; alt: string }) {
  return (
    <SmartImage
      source={IMAGES[image]}
      alt={alt}
      radius="none"
      transition={400}
      // No placeholder: the previous photograph stays up while the next one fades in.
      skeleton={false}
      className="h-full w-full"
    />
  );
}

/** A small photograph inside the page: a thumbnail in a list or a card. */
export function Print({
  image,
  alt,
  className,
  radius = 'xl',
}: {
  image: ImageKey;
  alt: string;
  className?: string;
  radius?: 'lg' | 'xl';
}) {
  return (
    <SmartImage
      source={IMAGES[image]}
      alt={alt}
      radius={radius}
      className={cn('bg-sand', className)}
    />
  );
}

/** A small square for a stop with no photograph: its kind's icon on sand. */
export function KindTile({ kind, size = 64 }: { kind: Kind; size?: number }) {
  const colors = useThemeColors();
  return (
    <View
      aria-hidden
      className="items-center justify-center rounded-lg bg-sand"
      style={{ width: size, height: size }}
    >
      <Feather name={KINDS[kind].icon} size={size * 0.32} color={colors.mutedForeground} />
    </View>
  );
}

/** A round button over the page's top corners. */
export function RoundButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
}) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={cn('rounded-full', focusRing)}
      // 44 points across: the slop takes it to 48.
      hitSlop={2}
    >
      {/* Glass: it floats over photographs and over the page alike. */}
      <Surface
        frosted
        blurIntensity={36}
        blurTintToken="surfaceTranslucent"
        padding="none"
        bordered={false}
        className="h-11 w-11 items-center justify-center overflow-hidden rounded-full"
      >
        <Feather name={icon} size={19} color={colors.foreground} />
      </Surface>
    </Pressable>
  );
}

/** A short fact with an icon: the weather, a time, a distance. */
export function Fact({ icon, children }: { icon: IconName; children: ReactNode }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row items-center gap-1.5">
      <Feather name={icon} size={13} color={colors.mutedForeground} />
      <Text size="sm" variant="caption">
        {children}
      </Text>
    </View>
  );
}

/**
 * Back, for a screen's own back button: the previous screen, or the trip when the screen
 * was opened from a link with nothing under it.
 */
export function useBack() {
  const router = useRouter();
  return () => (router.canGoBack() ? router.back() : router.replace('/'));
}
