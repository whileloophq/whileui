import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  cn,
  colorWithOpacity,
  Container,
  focusRing,
  Pressable,
  Surface,
  Text,
  useMotionPolicy,
  useShadowStyle,
  useThemeColors,
} from '@thewhileloop/whileui';
import { useStore } from './store';

/**
 * The way into the conversation: a glass pill floating over the page. While you scroll down
 * to read it shrinks to its icon, and it opens again the moment you scroll back up.
 */
function AskButton() {
  const router = useRouter();
  const { reading } = useStore();
  const colors = useThemeColors();
  const motion = useMotionPolicy();
  // The library's shadow, so it follows the theme's depth like every other raised part.
  const shadow = useShadowStyle('lg');
  const layout = motion.animationsEnabled ? LinearTransition.duration(220) : undefined;
  return (
    <Animated.View layout={layout} className="rounded-full" style={shadow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ask Meridian"
        onPress={() => router.push('/assistant')}
        className={cn('rounded-full active:scale-95', focusRing)}
      >
        <Surface
          frosted
          blurIntensity={40}
          blurTintToken="surfaceTranslucent"
          padding="none"
          bordered={false}
          className={cn(
            'h-14 flex-row items-center justify-center gap-2.5 overflow-hidden rounded-full',
            reading ? 'w-14' : 'px-6'
          )}
        >
          <Feather name="feather" size={18} color={colors.primary} />
          {reading ? null : (
            <Animated.View
              entering={motion.animationsEnabled ? FadeIn.duration(160) : undefined}
              exiting={motion.animationsEnabled ? FadeOut.duration(100) : undefined}
            >
              <Text size="base" className="font-semibold text-ink">
                Ask Meridian
              </Text>
            </Animated.View>
          )}
        </Surface>
      </Pressable>
    </Animated.View>
  );
}

/**
 * The frame around the trip and a place: one reading column, the page fading out under the
 * floating "Ask Meridian" at the bottom.
 */
export function PlanFrame({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const colors = useThemeColors();
  return (
    <View className="flex-1 bg-paper">
      <Container size="sm" fill>
        {children}
      </Container>
      <LinearGradient
        pointerEvents="none"
        colors={[
          colorWithOpacity(colors.background, 0),
          colorWithOpacity(colors.background, 0.94),
          colors.background,
        ]}
        locations={[0, 0.5, 1]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: insets.bottom + 100 }}
      />
      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 items-center"
        style={{ bottom: Math.max(insets.bottom, 16) }}
      >
        <AskButton />
      </View>
    </View>
  );
}
