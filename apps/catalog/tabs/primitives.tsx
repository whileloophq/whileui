import { useState } from 'react';
import { Platform, Alert as SystemAlert, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Badge,
  BadgeText,
  Button,
  ButtonIcon,
  ButtonText,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  type MotionMode,
  MotionProvider,
  Pressable,
  Progress,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
  Surface,
  Text,
  type ThemeMode,
  useIconColors,
  useMotionPolicy,
} from '@thewhileloop/whileui';
import { Section, Sections } from '../ui';

function MotionPolicyDetails() {
  const motion = useMotionPolicy();
  return (
    <Card padding="sm">
      <Text variant="label">
        {motion.animationsEnabled
          ? motion.reduceMotion
            ? 'Reduced motion'
            : 'Full motion'
          : 'No motion'}
      </Text>
      <Text variant="caption">
        Transitions take {motion.durations.fast}, {motion.durations.normal} or{' '}
        {motion.durations.slow} ms
      </Text>
    </Card>
  );
}

function MotionPolicyDemo() {
  const [mode, setMode] = useState<MotionMode>('system');
  return (
    <MotionProvider mode={mode}>
      <SegmentedControl
        value={mode}
        onValueChange={(next) => setMode(next as MotionMode)}
        wrap
        accessibilityLabel="Motion"
      >
        <SegmentedControlItem value="system">
          <SegmentedControlItemText>System</SegmentedControlItemText>
        </SegmentedControlItem>
        <SegmentedControlItem value="reduced">
          <SegmentedControlItemText>Reduced</SegmentedControlItemText>
        </SegmentedControlItem>
        <SegmentedControlItem value="full">
          <SegmentedControlItemText>Full</SegmentedControlItemText>
        </SegmentedControlItem>
        <SegmentedControlItem value="disabled">
          <SegmentedControlItemText>Disabled</SegmentedControlItemText>
        </SegmentedControlItem>
      </SegmentedControl>
      <MotionPolicyDetails />
    </MotionProvider>
  );
}

export function PrimitivesTab({
  themeMode,
  onThemeModeChange,
}: {
  themeMode: ThemeMode;
  onThemeModeChange: (mode: ThemeMode) => void;
}) {
  const [buttonPressCount, setButtonPressCount] = useState(0);
  const [orderOpened, setOrderOpened] = useState(0);
  const colors = useIconColors();

  return (
    <Sections>
      <Section
        title="Typography"
        subtitle="Text roles from the theme, so a heading is a heading in every look"
      >
        <Card>
          <CardContent className="gap-3">
            <Text variant="eyebrow">Available balance</Text>
            <Text variant="display">$12,480</Text>
            <Text variant="heading">Saving for the{'\n'}studio kiln</Text>
            <Text variant="body" className="leading-relaxed text-muted-foreground">
              You are <Text className="font-semibold text-foreground">$1,520</Text> short of the new
              kiln. At this month&apos;s pace you get there in early March.
            </Text>
            <View className="mt-1 flex-row flex-wrap gap-2">
              <Badge variant="success">
                <BadgeText>+4.2% this month</BadgeText>
              </Badge>
              <Badge variant="outline">
                <BadgeText>Updated 2 min ago</BadgeText>
              </Badge>
            </View>
          </CardContent>
        </Card>
      </Section>

      <Section
        title="Buttons"
        subtitle="Six variants, four sizes, icons, and busy or disabled states"
      >
        <Card>
          <CardHeader>
            <CardTitle>Spring collection</CardTitle>
            <CardDescription>Draft · last edited by Maya at 9:41</CardDescription>
          </CardHeader>
          <CardContent className="gap-3">
            <View className="flex-row flex-wrap gap-2">
              <Button>
                <ButtonText>Publish</ButtonText>
              </Button>
              <Button variant="secondary">
                <ButtonText>Save draft</ButtonText>
              </Button>
              <Button variant="outline">
                <ButtonText>Preview</ButtonText>
              </Button>
            </View>
            <View className="flex-row flex-wrap items-center gap-2">
              <Button variant="destructive">
                <ButtonText>Delete</ButtonText>
              </Button>
              <Button variant="ghost">
                <ButtonText>Cancel</ButtonText>
              </Button>
              <Button variant="link">
                <ButtonText>Version history</ButtonText>
              </Button>
            </View>
          </CardContent>
        </Card>
        <View className="flex-row flex-wrap items-center gap-2">
          <Button size="sm" variant="outline">
            <ButtonText>Small</ButtonText>
          </Button>
          <Button size="default" variant="outline">
            <ButtonText>Default</ButtonText>
          </Button>
          <Button size="lg" variant="outline">
            <ButtonText>Large</ButtonText>
          </Button>
          <Button size="icon" variant="outline" accessibilityLabel="Add to favourites">
            <Feather name="heart" size={18} color={colors.foreground} />
          </Button>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Button>
            <ButtonIcon>
              <Feather name="download" size={16} color={colors.primaryForeground} />
            </ButtonIcon>
            <ButtonText>Download</ButtonText>
          </Button>
          <Button variant="secondary">
            <ButtonText>Continue</ButtonText>
            <ButtonIcon>
              <Feather name="arrow-right" size={16} color={colors.foreground} />
            </ButtonIcon>
          </Button>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <Button disabled>
            <ButtonText>Sold out</ButtonText>
          </Button>
          <Button loading>
            <ButtonText>Saving changes</ButtonText>
          </Button>
          <Button
            variant="outline"
            testID="press-feedback-test"
            onPress={() => {
              setButtonPressCount((count) => count + 1);
              if (Platform.OS !== 'web') SystemAlert.alert('Button pressed');
            }}
            accessibilityLabel={`Press test: ${buttonPressCount}`}
          >
            <ButtonText>Press test: {buttonPressCount}</ButtonText>
          </Button>
        </View>
      </Section>

      <Section
        title="Pressable"
        subtitle="What every control renders through: a handler is what makes it one"
      >
        <View className="gap-3">
          <Pressable
            onPress={() => setOrderOpened((count) => count + 1)}
            feedback="default"
            className="flex-row items-center gap-3 rounded-xl border border-border bg-card p-4"
          >
            {/* Icon font glyphs are text: hidden, or the press reads them as its name. */}
            <Feather name="package" size={20} color={colors.foreground} aria-hidden />
            <View className="flex-1">
              <Text variant="label">Order 4821 · arriving Thursday</Text>
              <Text variant="caption">
                {orderOpened > 0
                  ? `Opened ${orderOpened}×`
                  : 'Two items from Print works · tap to track'}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={colors.muted} aria-hidden />
          </Pressable>
          <Pressable className="flex-row items-center gap-3 rounded-xl border border-border bg-card p-4">
            <Feather name="file-text" size={20} color={colors.muted} />
            <View className="flex-1">
              <Text variant="label">Receipt · $84.20</Text>
              <Text variant="caption">Paid 12 November with the card ending 4417</Text>
            </View>
          </Pressable>
        </View>
      </Section>

      <Section
        title="Appearance"
        subtitle="The look's light or dark scheme; system follows the device"
      >
        <SegmentedControl
          value={themeMode}
          onValueChange={(next) => onThemeModeChange(next as ThemeMode)}
          wrap={false}
          accessibilityLabel="Appearance"
        >
          <SegmentedControlItem value="light">
            <SegmentedControlItemText>Light</SegmentedControlItemText>
          </SegmentedControlItem>
          <SegmentedControlItem value="dark">
            <SegmentedControlItemText>Dark</SegmentedControlItemText>
          </SegmentedControlItem>
          <SegmentedControlItem value="system">
            <SegmentedControlItemText>System</SegmentedControlItemText>
          </SegmentedControlItem>
        </SegmentedControl>
      </Section>

      <Section
        title="Motion"
        subtitle="Follows the device's reduce-motion setting, or a mode you choose"
      >
        <MotionPolicyDemo />
      </Section>

      <Section
        title="Surfaces and cards"
        subtitle="Three elevations, and cards from dense to roomy"
      >
        <View className="flex-row gap-3">
          <Surface level="base" padding="sm" className="flex-1">
            <Text variant="label">Clay</Text>
            <Text variant="caption">40 kg in stock</Text>
          </Surface>
          <Surface level="raised" padding="sm" className="flex-1">
            <Text variant="label">Glaze</Text>
            <Text variant="caption">6 colours low</Text>
          </Surface>
          <Surface level="overlay" padding="sm" className="flex-1">
            <Text variant="label">Kiln</Text>
            <Text variant="caption">Firing at 4 pm</Text>
          </Surface>
        </View>
        <Card>
          <CardHeader>
            <View className="flex-row items-center justify-between">
              <CardTitle>Team activity</CardTitle>
              <Badge variant="success">
                <BadgeText>Live</BadgeText>
              </Badge>
            </View>
            <CardDescription>24 of 32 tasks done this week</CardDescription>
          </CardHeader>
          <CardContent>
            <Progress value={75} accessibilityLabel="Tasks done this week" />
          </CardContent>
          <CardFooter>
            <Button variant="secondary" className="w-full">
              <ButtonText>Open the board</ButtonText>
            </Button>
          </CardFooter>
        </Card>
        <View className="flex-row gap-3">
          <Card padding="sm" className="flex-1">
            <Text variant="label">Storage</Text>
            <Text variant="caption">18 GB of 50 GB</Text>
          </Card>
          <Card padding="lg" className="flex-1">
            <Text variant="label">Welcome back</Text>
            <Text variant="caption">Your first workshop is on Saturday</Text>
          </Card>
        </View>
      </Section>

      <Section title="Badges" subtitle="A word of status, in seven tones">
        <View className="flex-row flex-wrap gap-2">
          <Badge>
            <BadgeText>New</BadgeText>
          </Badge>
          <Badge variant="secondary">
            <BadgeText>Draft</BadgeText>
          </Badge>
          <Badge variant="success">
            <BadgeText>Paid</BadgeText>
          </Badge>
          <Badge variant="warning">
            <BadgeText>Pending</BadgeText>
          </Badge>
          <Badge variant="destructive">
            <BadgeText>Overdue</BadgeText>
          </Badge>
          <Badge variant="info">
            <BadgeText>Beta</BadgeText>
          </Badge>
          <Badge variant="outline">
            <BadgeText>Archived</BadgeText>
          </Badge>
        </View>
      </Section>
    </Sections>
  );
}
