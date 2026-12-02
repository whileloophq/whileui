import { useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Button,
  ButtonText,
  CheckoutSummary,
  FeatureGate,
  MetricCard,
  PlanToggle,
  PricingCard,
  ProductCard,
  Row,
  ScrollFade,
  SmartImage,
  Stack,
  SubscriptionCard,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupItemText,
  UpgradeBanner,
  UsageBar,
  useThemeColors,
} from '@thewhileloop/whileui';
import {
  BarChart,
  DonutChart,
  LineChart,
  ProgressRing,
  Sparkline,
  useDonutColors,
} from '@thewhileloop/whileui/charts';
import { Section, Sections } from '../ui';
import { FeaturedClasses } from './featured-classes';
import { ClassReview } from './class-review';

const dollars = (value: number) => `$${Math.round(value).toLocaleString('en-US')}`;

/** The shop's takings a week at a time, from late summer into the gift season. */
const WEEKLY = [
  { label: 'Sep 1', value: 1840 },
  { label: 'Sep 8', value: 2120 },
  { label: 'Sep 15', value: 1960 },
  { label: 'Sep 22', value: 2410 },
  { label: 'Sep 29', value: 2280 },
  { label: 'Oct 6', value: 2740 },
  { label: 'Oct 13', value: 3105 },
  { label: 'Oct 20', value: 2890 },
  { label: 'Oct 27', value: 3380 },
  { label: 'Nov 3', value: 3920 },
];

const ORDERS = [
  { label: 'Mon', value: 9 },
  { label: 'Tue', value: 14 },
  { label: 'Wed', value: 11 },
  { label: 'Thu', value: 18 },
  { label: 'Fri', value: 23 },
  { label: 'Sat', value: 31 },
  { label: 'Sun', value: 16 },
];

const BY_GLAZE = [
  { label: 'Tenmoku', value: 1420 },
  { label: 'Celadon', value: 1180 },
  { label: 'Shino', value: 860 },
  { label: 'Ash', value: 460 },
];

/**
 * The shop's numbers: takings over ten weeks, orders by day, the split by glaze, the goal.
 * Its `Section` stays in the tab, where the catalog grid numbers and lays out sections.
 */
function SalesCharts() {
  const glazeColors = useDonutColors(BY_GLAZE);
  const week = BY_GLAZE.reduce((sum, glaze) => sum + glaze.value, 0);

  return (
    <Stack gap="lg">
      <View>
        <Text variant="caption">Takings, last ten weeks</Text>
        <Text variant="title" className="mt-1 text-foreground">
          {dollars(3920)}
        </Text>
        <LineChart
          data={WEEKLY}
          height={160}
          area
          smooth
          showLabels
          formatValue={dollars}
          className="mt-3"
        />
      </View>

      <View>
        <Text variant="caption">Orders this week; Saturday is market day</Text>
        <BarChart data={ORDERS} height={120} highlight={5} className="mt-3" />
      </View>

      <Row gap="lg" className="flex-wrap items-center">
        <DonutChart segments={BY_GLAZE} size={132} thickness={14} formatValue={dollars}>
          <Text variant="caption">This week</Text>
          <Text variant="subtitle" className="text-foreground">
            {dollars(week)}
          </Text>
        </DonutChart>
        <Stack gap="sm" className="min-w-40 max-w-xs flex-1">
          {BY_GLAZE.map((glaze, i) => (
            <Row key={glaze.label} gap="sm" className="items-center">
              <View
                aria-hidden
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: glazeColors[i] }}
              />
              <Text className="flex-1 text-foreground">{glaze.label}</Text>
              <Text className="text-muted-foreground">{dollars(glaze.value)}</Text>
            </Row>
          ))}
        </Stack>
      </Row>

      <Row gap="md" className="items-center">
        <ProgressRing value={0.78} size={64} accessibilityLabel="November sales goal">
          <Text variant="caption" className="text-foreground">
            78%
          </Text>
        </ProgressRing>
        <View className="flex-1">
          <Text variant="subtitle" className="text-foreground">
            November goal
          </Text>
          <Text variant="caption">
            {dollars(9360)} of {dollars(12000)}, with the holiday market still to come
          </Text>
        </View>
      </Row>

      <Row gap="md" className="items-center">
        <View className="flex-1">
          <Text variant="subtitle" className="text-foreground">
            Average order {dollars(64)}
          </Text>
          <Text variant="caption">Up in four of the last five weeks</Text>
        </View>
        <Sparkline
          data={[52, 55, 54, 58, 61, 64]}
          width={96}
          height={32}
          accessibilityLabel="Average order over six weeks, from $52 to $64"
        />
      </Row>
    </Stack>
  );
}

const SHELVES = ['All', 'Cups', 'Bowls', 'Plates', 'Vases', 'Planters', 'Seconds'];

/** The shop's shelves, more than a phone shows across: the row scrolls and fades. */
function ShelfFilter() {
  const [shelf, setShelf] = useState('All');
  return (
    <ScrollFade>
      <ToggleGroup
        type="single"
        variant="outline"
        size="sm"
        value={shelf}
        onValueChange={(value) => {
          if (typeof value === 'string' && value) setShelf(value);
        }}
        accessibilityLabel="Shelf"
      >
        {SHELVES.map((name) => (
          <ToggleGroupItem key={name} value={name}>
            <ToggleGroupItemText>{name}</ToggleGroupItemText>
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </ScrollFade>
  );
}

export function CommerceBlocksTab() {
  const colors = useThemeColors();
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [showUpgradeBanner, setShowUpgradeBanner] = useState(true);

  return (
    <Sections>
      <Section title="Featured classes" subtitle="Swipe between them, or use the dots">
        <FeaturedClasses />
      </Section>

      <Section title="Reviews" subtitle="An average to read, and stars to give">
        <ClassReview />
      </Section>

      <Section title="Products" subtitle="A card standing up, and one lying down in a list">
        <ShelfFilter />
        <View className="flex-row gap-3">
          <View className="flex-1">
            <ProductCard
              image={require('../assets/products/tenmoku.webp')}
              title="Tenmoku tall cup"
              price="$34"
              originalPrice="$46"
              badge="–26%"
              rating={4.7}
              reviewCount={311}
            />
          </View>
          <View className="flex-1">
            <ProductCard
              image={require('../assets/products/celadon.webp')}
              title="Celadon rice bowl"
              price="$38"
              rating={4.9}
              reviewCount={218}
            />
          </View>
        </View>
        <ProductCard
          variant="horizontal"
          image={require('../assets/products/shino.webp')}
          title="Shino side plate"
          description="Wood-fired, each one marked differently"
          price="$42"
          rating={4.8}
          reviewCount={96}
        />
      </Section>

      <Section title="Loading" subtitle="Cards that hold their shape while they load">
        <View className="flex-row gap-3">
          <View className="flex-1">
            <ProductCard loading title="" price="" />
          </View>
          <View className="flex-1">
            <ProductCard loading title="" price="" />
          </View>
        </View>
        <ProductCard loading variant="horizontal" title="" price="" className="mt-3" />
        <Row gap="md" className="mt-3">
          <MetricCard loading label="" value="" className="flex-1" />
          <MetricCard loading label="" value="" className="flex-1" />
        </Row>
        <SubscriptionCard loading planName="" price="" className="mt-3" />
        <PricingCard loading name="" price="" features={[]} className="mt-3" />
      </Section>

      <Section title="Pricing" subtitle="A plan with what it includes, monthly or yearly">
        <PlanToggle
          value={billingCycle}
          onValueChange={setBillingCycle}
          annualDiscount="Save 20%"
          className="mb-3"
        />
        <PricingCard
          name="Pro"
          description="For studios with a full timetable"
          price={billingCycle === 'annual' ? '$24' : '$29'}
          period={billingCycle === 'annual' ? '/month billed yearly' : '/month'}
          badge="Most Popular"
          highlighted
          features={[
            { label: 'Unlimited bookings', included: true },
            { label: 'Priority support', included: true },
            { label: 'Card and wallet payments', included: true },
            { label: 'Your own colours and logo', included: true },
            { label: 'Several studios on one account', included: false },
          ]}
          onPress={() => {}}
        />
      </Section>

      <Section title="Your plan" subtitle="The current plan, as a settings screen shows it">
        <SubscriptionCard
          planName="Pro"
          price="$29"
          period="/month"
          expiresAt="April 18, 2026"
          onManage={() => {}}
          onUpgrade={() => {}}
        />
      </Section>

      {showUpgradeBanner ? (
        <Section title="Upgrade" subtitle="An offer in the flow of a screen, that can be dismissed">
          <UpgradeBanner
            message="Take deposits at booking and cut no-shows with Pro."
            actionLabel="See plans"
            onAction={() => {}}
            onDismiss={() => setShowUpgradeBanner(false)}
          />
        </Section>
      ) : (
        <Section title="Upgrade" subtitle="An offer in the flow of a screen, that can be dismissed">
          <Button variant="outline" onPress={() => setShowUpgradeBanner(true)}>
            <ButtonText>Show the offer again</ButtonText>
          </Button>
        </Section>
      )}

      <Section title="Usage" subtitle="Meters that warn near the limit and say when it is passed">
        <View className="gap-4">
          <UsageBar label="AI generations today" used={8} limit={20} />
          <UsageBar label="Background removals" used={18} limit={20} />
          <UsageBar label="Video exports" used={25} limit={20} />
        </View>
      </Section>

      <Section title="Checkout" subtitle="What you are paying for, and the total">
        <CheckoutSummary
          items={[
            { label: 'Tenmoku tall cup × 2', value: '$76.00' },
            { label: 'Celadon rice bowl × 1', value: '$42.00' },
          ]}
          subtotal="$118.00"
          shipping="$6.00"
          tax="$9.44"
          discount="$11.80"
          total="$121.64"
          onCheckout={() => {}}
        />
      </Section>

      <Section title="Metrics" subtitle="A figure with its trend, progress or split">
        <Stack gap="md">
          <MetricCard label="Revenue" value="$12,450" subtitle="75% of Q1 target" progress={75} />
          <Row gap="md">
            <MetricCard label="Progress" value="75%" progress={75} className="flex-1" />
            <MetricCard
              label="Distribution"
              value="100%"
              segments={[
                { value: 40, color: colors.success },
                { value: 30, color: colors.warning },
                { value: 30, color: colors.info },
              ]}
              className="flex-1"
            />
          </Row>
        </Stack>
      </Section>

      <Section title="Sales" subtitle="A line over time, bars side by side, parts of a whole">
        <SalesCharts />
      </Section>

      <Section title="Locked feature" subtitle="What upgrading unlocks, over the feature itself">
        <FeatureGate
          title="Waiting lists are on Pro"
          description="When a class fills, the next person in line is offered the place automatically."
          buttonLabel="Upgrade to Pro"
          onUpgrade={() => {}}
          icon={<Feather name="lock" size={20} color={colors.warning} />}
        >
          <View className="h-24 items-center justify-center bg-muted">
            <Text className="text-sm text-muted-foreground">Saturday wheel class · 4 waiting</Text>
          </View>
        </FeatureGate>
      </Section>

      <Section
        title="Images"
        subtitle="Held in shape while they load, with a fallback when one fails"
      >
        <View className="flex-row gap-3">
          <View className="h-28 w-28 overflow-hidden rounded-xl bg-muted">
            <SmartImage
              source={require('../assets/art/atelier.webp')}
              alt="A linen and terracotta still life"
              className="h-full w-full"
            />
          </View>
          <View className="h-28 w-28 overflow-hidden rounded-xl bg-muted">
            {/* The first source fails on purpose, so the fallback draws instead. */}
            <SmartImage
              source={{ uri: 'https://example.invalid/missing.webp' }}
              alt="A cut-paper garden"
              fallbackSource={require('../assets/art/bloom.webp')}
              className="h-full w-full"
            />
          </View>
        </View>
        <Text variant="caption">The second image could not load, so its fallback shows.</Text>
      </Section>
    </Sections>
  );
}
