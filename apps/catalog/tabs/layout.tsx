import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  ActionBar,
  AppShell,
  BrandedSplash,
  Button,
  ButtonText,
  ConfirmActionSheet,
  Container,
  ContentSkeleton,
  EmptyState,
  Fact,
  ErrorBoundary,
  ErrorState,
  IconTile,
  LoadingScreen,
  LoadingState,
  MinimalSplash,
  PageSkeleton,
  PullToRefreshScrollView,
  Row,
  ScreenSkeleton,
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
  SmartInput,
  SplashScreen,
  Surface,
  Text,
  useIconColors,
  useToast,
} from '@thewhileloop/whileui';
import { HeroScreen } from '../hero-screen';
import { KeyboardFormSheet } from '../keyboard-form-sheet';
import { Section, Sections, SectionGroup, triggerHaptic } from '../ui';

/** A report whose file is damaged: opening it throws, and the guard around it catches. */
function DamagedReport() {
  const [opened, setOpened] = useState(false);
  if (opened) throw new Error('The October report could not be read.');
  return (
    <Button variant="outline" onPress={() => setOpened(true)}>
      <ButtonText>Open the October report</ButtonText>
    </Button>
  );
}

type Launch = 'animated' | 'minimal' | 'branded';

/** Three ways an app can open while it loads, each replayed on demand. */
function LaunchScreens() {
  const [kind, setKind] = useState<Launch>('branded');
  const [run, setRun] = useState(0);
  const colors = useIconColors();
  const logo = (
    <View aria-hidden className="h-16 w-16 items-center justify-center rounded-xl bg-primary">
      <Feather name="sunrise" size={30} color={colors.primaryForeground} />
    </View>
  );
  const props = { logo, appName: 'Tidewater' };
  const replay = `${kind}-${run}`;
  return (
    <View className="gap-3">
      <SegmentedControl
        value={kind}
        onValueChange={(next) => setKind(next as Launch)}
        wrap={false}
        accessibilityLabel="Launch screen"
      >
        <SegmentedControlItem value="animated">
          <SegmentedControlItemText>Animated</SegmentedControlItemText>
        </SegmentedControlItem>
        <SegmentedControlItem value="minimal">
          <SegmentedControlItemText>Minimal</SegmentedControlItemText>
        </SegmentedControlItem>
        <SegmentedControlItem value="branded">
          <SegmentedControlItemText>Branded</SegmentedControlItemText>
        </SegmentedControlItem>
      </SegmentedControl>
      <View className="h-72 overflow-hidden rounded-xl border border-border">
        {kind === 'animated' ? (
          <SplashScreen
            key={replay}
            {...props}
            variant="slide"
            tagline="Tide tables for the coast"
          />
        ) : kind === 'minimal' ? (
          <MinimalSplash key={replay} {...props} />
        ) : (
          <BrandedSplash key={replay} {...props} tagline="Tide tables for the coast" />
        )}
      </View>
      <Button variant="outline" className="self-start" onPress={() => setRun((n) => n + 1)}>
        <ButtonText>Replay</ButtonText>
      </Button>
    </View>
  );
}

export function LayoutBlocksTab({ onOpenKeyboardScreen }: { onOpenKeyboardScreen: () => void }) {
  const [heroOpen, setHeroOpen] = useState(false);
  const [showLoading, setShowLoading] = useState(false);
  const [shellLoading, setShellLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [smartInputValue, setSmartInputValue] = useState('');
  const { toast } = useToast();
  const colors = useIconColors();

  return (
    <Sections>
      <Section
        title="Immersive header"
        subtitle="A screen led by a picture: the page rises over it as you scroll"
      >
        <Button className="self-start" onPress={() => setHeroOpen(true)}>
          <ButtonText>Open the studio weekend</ButtonText>
        </Button>
        <HeroScreen open={heroOpen} onClose={() => setHeroOpen(false)} />
      </Section>
      <Section
        title="Container"
        subtitle="Caps reading width on a wide screen; on a phone it is the full width"
      >
        {/* The dashed edge shows the cap; the browser suite measures it by these labels. */}
        <Container size="sm" className="rounded-xl border border-dashed border-border p-4">
          <Text className="font-semibold text-foreground">size="sm"</Text>
          <Text className="text-sm text-muted-foreground">
            Reset your password: one short column, easy to read.
          </Text>
        </Container>
        <Container size="lg" className="rounded-xl border border-dashed border-border p-4">
          <Text className="font-semibold text-foreground">size="lg"</Text>
          <Text className="text-sm text-muted-foreground">
            This week at Print works: twelve makers, four workshops and a Sunday firing.
          </Text>
        </Container>
      </Section>

      <SectionGroup label="Bars & Overlays" />
      <Section
        title="Action bar"
        subtitle="The actions a screen ends with, clear of the home indicator"
      >
        <ActionBar
          sticky={false}
          safeArea={false}
          className="relative inset-auto rounded-xl border border-border"
        >
          <Button
            variant="outline"
            className="flex-1"
            onPress={() => {
              triggerHaptic('light');
              toast({
                title: 'Changes discarded',
                description: 'The listing is as it was.',
              });
            }}
          >
            <ButtonText>Cancel</ButtonText>
          </Button>
          <Button
            className="flex-1"
            onPress={() => {
              triggerHaptic('medium');
              toast({
                title: 'Changes saved',
                description: 'The listing is live again.',
                variant: 'success',
              });
            }}
          >
            <ButtonText>Save Changes</ButtonText>
          </Button>
        </ActionBar>
      </Section>

      <Section
        title="Composer"
        subtitle="A message field docked above the keyboard, with example prompts"
      >
        <Text className="mb-3 text-sm text-muted-foreground">
          Write to the studio from a full screen, with the field kept above the keyboard.
        </Text>
        <Button
          variant="outline"
          accessibilityLabel="Open keyboard screen"
          testID="open-keyboard-screen"
          onPress={onOpenKeyboardScreen}
          className="mb-4 self-start"
        >
          <ButtonText>Open keyboard screen</ButtonText>
        </Button>
        <SmartInput
          variant="card"
          aria-label="Activity note"
          value={smartInputValue}
          onChangeText={setSmartInputValue}
          placeholderExamples={['Plan a morning walk', 'Log two glasses of water']}
          safeArea={false}
          leftSlot={
            <Button
              variant="ghost"
              size="icon"
              accessibilityLabel="Attach"
              onPress={() => triggerHaptic('light')}
            >
              <Feather name="plus" size={20} color={colors.foreground} />
            </Button>
          }
          rightSlot={
            <Button
              size="icon"
              accessibilityLabel="Send"
              onPress={() => {
                triggerHaptic('medium');
                toast({ title: 'Sent', description: smartInputValue || '(empty)' });
                setSmartInputValue('');
              }}
            >
              <Feather name="send" size={18} color={colors.primaryForeground} />
            </Button>
          }
        />
      </Section>

      <Section
        title="Forms and the keyboard"
        subtitle="The focused field stays above the keyboard, in a native sheet too"
      >
        <KeyboardFormSheet />
      </Section>

      <Section
        title="Confirm from a sheet"
        subtitle="A booking given up: what changes for whom, and the sheet waits for it"
      >
        <Surface level="raised" className="gap-4">
          <Row className="items-center gap-3">
            <IconTile size={44}>
              <Feather name="calendar" size={22} color={colors.foreground} />
            </IconTile>
            <View className="min-w-0 flex-1">
              <Text variant="label">Sunday raku firing</Text>
              <Text variant="caption">Booked by Mara Lindqvist</Text>
            </View>
          </Row>
          <Row className="flex-wrap gap-x-4 gap-y-3">
            <Fact className="min-w-[45%] flex-1" label="Kiln" value="Raku, yard" />
            <Fact className="min-w-[45%] flex-1" label="Shelf space" value="Half a shelf" />
            <Fact className="min-w-[45%] flex-1" label="Paid" value="€38.00, card" />
            <Fact className="min-w-[45%] flex-1" label="Note" value="None" muted />
          </Row>
          <Button variant="destructive" onPress={() => setActionSheetOpen(true)}>
            <ButtonText>Give up this booking</ButtonText>
          </Button>
        </Surface>
        <ConfirmActionSheet
          open={actionSheetOpen}
          onOpenChange={setActionSheetOpen}
          title="Give up Mara's booking?"
          description="Her half shelf goes back on the board and the €38.00 is refunded to her card."
          confirmLabel="Give up booking"
          cancelLabel="Keep it"
          destructive
          onConfirm={async () => {
            await new Promise((resolve) => setTimeout(resolve, 900));
            toast({ title: 'Booking given up', description: 'Mara is refunded €38.00.' });
          }}
        />
      </Section>

      <Section
        title="Sheet"
        subtitle="A header, a body that scrolls, and actions; pull it down to close"
      >
        <Button
          variant="outline"
          onPress={() => setSheetOpen(true)}
          className="w-full"
          testID="open-sheet-test"
        >
          <ButtonText>Open Sheet</ButtonText>
        </Button>
        <Sheet open={sheetOpen} onOpenChange={setSheetOpen} maxHeight="half">
          <SheetHeader title="Settings" description="What we keep for you, and how" />
          <SheetContent>
            <View className="gap-4">
              <Text className="text-sm text-muted-foreground">
                Each one opens its own page. Changes apply on every device you are signed in on.
              </Text>
              <View className="gap-3">
                <Text className="text-foreground">Account preferences</Text>
                <Text className="text-foreground">Notification preferences</Text>
                <Text className="text-foreground">Privacy preferences</Text>
                <Text className="text-foreground">Language preferences</Text>
                <Text className="text-foreground">Appearance preferences</Text>
                <Text className="text-foreground">Data preferences</Text>
                <Text className="text-foreground">Security preferences</Text>
                <Text className="text-foreground">End of sheet content</Text>
              </View>
            </View>
          </SheetContent>
          <SheetFooter>
            <Button variant="outline" onPress={() => setSheetOpen(false)} testID="close-sheet-test">
              <ButtonText>Cancel</ButtonText>
            </Button>
            <SheetClose asChild>
              <Button onPress={() => triggerHaptic('medium')}>
                <ButtonText>Save</ButtonText>
              </Button>
            </SheetClose>
          </SheetFooter>
        </Sheet>
      </Section>

      <SectionGroup label="Placeholders & Loading" />
      <Section title="Empty" subtitle="Nothing here yet, and what to do about it">
        <Surface padding="none" className="h-64 overflow-hidden">
          <EmptyState
            icon={<Feather name="inbox" size={48} color={colors.muted} />}
            title="No messages yet"
            description="When a client writes to you, the message lands here."
            action={{
              label: 'Compose',
              onPress: () => toast({ title: 'New message', description: 'Draft started' }),
            }}
          />
        </Surface>
      </Section>

      <Section title="Error" subtitle="What went wrong, a way to try again, and a way out">
        <Surface padding="none" className="min-h-64 overflow-hidden">
          <ErrorState
            icon={<Feather name="alert-triangle" size={48} color={colors.destructive} />}
            title="Connection lost"
            description="Check your internet connection and try again."
            onRetry={() => {
              toast({ title: 'Reconnecting…' });
            }}
            secondaryAction={{
              label: 'Work offline',
              onPress: () => toast({ title: 'Changes will sync when you reconnect' }),
            }}
          />
        </Surface>
      </Section>

      <Section title="Loading" subtitle="A section still fetching, in the flow of the page">
        <Surface padding="none" className="overflow-hidden">
          <LoadingState label="Loading activity" />
        </Surface>
      </Section>

      {placeholderSections()}

      <Section
        title="Screen loading"
        subtitle="The header and tab bar stay; only the content swaps for a placeholder"
      >
        <View className="gap-3">
          <Button variant="outline" onPress={() => setShellLoading((prev) => !prev)}>
            <ButtonText>{shellLoading ? 'Show Content' : 'Show Skeleton'}</ButtonText>
          </Button>
          <View className="h-80 rounded-xl border border-border overflow-hidden">
            <AppShell
              safeArea={false}
              header={
                <View className="px-4 py-3 border-b border-border bg-card">
                  <Text className="font-medium text-foreground">Settings</Text>
                </View>
              }
              loading={shellLoading}
              skeleton={<PageSkeleton variant="settings" count={5} />}
            >
              <ScrollView className="flex-1 p-4">
                <View className="gap-3">
                  {['Profile', 'Notifications', 'Privacy', 'Billing'].map((item) => (
                    <View key={item} className="rounded-lg border border-border bg-card px-3 py-4">
                      <Text className="text-foreground">{item}</Text>
                    </View>
                  ))}
                </View>
              </ScrollView>
            </AppShell>
          </View>
        </View>
      </Section>

      <Section title="Loading screen" subtitle="A whole screen waiting on its first data">
        <Button onPress={() => setShowLoading(!showLoading)}>
          <ButtonText>{showLoading ? 'Hide Loading' : 'Show Loading'}</ButtonText>
        </Button>
        {showLoading && (
          <View className="h-32 rounded-xl border border-border overflow-hidden">
            <LoadingScreen message="Fetching this week's bookings…" size="sm" />
          </View>
        )}
      </Section>

      <Section
        title="Launch screen"
        subtitle="What shows while the app gets its first data: animated, minimal or branded"
      >
        <LaunchScreens />
      </Section>

      <SectionGroup label="Infrastructure" />
      <Section
        title="Crash guard"
        subtitle="A part that throws shows an error instead of a blank screen"
      >
        <View className="h-48 rounded-xl border border-border overflow-hidden bg-background">
          <ErrorBoundary>
            <View className="flex-1 items-center justify-center p-4">
              <DamagedReport />
            </View>
          </ErrorBoundary>
        </View>
      </Section>

      <Section title="Pull to refresh" subtitle="Pull the list to fetch what is new">
        <View className="h-48 rounded-xl border border-border overflow-hidden">
          <PullToRefreshScrollView
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await new Promise((r) => setTimeout(r, 1000));
              setRefreshing(false);
            }}
            className="flex-1"
          >
            <View className="p-4 gap-2">
              <Text className="text-foreground">Inbox · 3 unread</Text>
              <Text className="text-sm text-muted-foreground">
                {refreshing ? 'Checking for new messages…' : 'Pull down to check for new messages.'}
              </Text>
            </View>
          </PullToRefreshScrollView>
        </View>
      </Section>
    </Sections>
  );
}

/** What each placeholder stands in for, in the product. */
const PLACEHOLDER_NAMES = {
  list: 'Recent bookings',
  card: 'Featured workshop',
  generic: 'Studio notes',
} as const;
const PAGE_NAMES = {
  dashboard: 'Takings',
  list: 'Clients',
  settings: 'Settings',
  card: 'Workshops',
  generic: 'About the studio',
} as const;

/** A plain function, not a component: `Sections` must see the `Section`s it returns. */
function placeholderSections() {
  return (
    <>
      <Section
        title="Placeholders"
        subtitle="The shape of content on its way, instead of a spinner"
      >
        <View className="gap-6">
          <View>
            <Text className="mb-2 text-sm text-muted-foreground">Inbox, loading</Text>
            <View className="min-h-[320px] rounded-xl border border-border overflow-hidden bg-background">
              <ContentSkeleton variant="list" rows={5} className="flex-1" />
            </View>
          </View>
          <View>
            <Text className="mb-2 text-sm text-muted-foreground">Elsewhere on the page</Text>
            <View className="gap-4">
              {(['list', 'card', 'generic'] as const).map((variant) => (
                <View key={variant}>
                  <Text className="mb-1 text-xs text-muted-foreground">
                    {PLACEHOLDER_NAMES[variant]}
                  </Text>
                  <View className="rounded-xl border border-border overflow-hidden bg-background">
                    <ContentSkeleton variant={variant} rows={variant === 'list' ? 2 : undefined} />
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </Section>
      <Section
        title="Page placeholders"
        subtitle="Whole pages on their way: a dashboard, a list, settings"
      >
        <View className="gap-4">
          {(['dashboard', 'list', 'settings', 'card', 'generic'] as const).map((variant) => (
            <View key={variant}>
              <Text className="mb-1 text-xs text-muted-foreground">{PAGE_NAMES[variant]}</Text>
              <View className="rounded-xl border border-border overflow-hidden bg-background">
                <PageSkeleton
                  variant={variant}
                  count={variant === 'list' ? 5 : variant === 'settings' ? 6 : undefined}
                />
              </View>
            </View>
          ))}
        </View>
      </Section>
      <Section
        title="Screen placeholders"
        subtitle="A page placeholder with a header, real or stand-in"
      >
        <View className="gap-4">
          <View className="rounded-xl border border-border overflow-hidden bg-background">
            <ScreenSkeleton variant="list" count={4} headerPlaceholder />
          </View>
          <View className="rounded-xl border border-border overflow-hidden bg-background">
            <ScreenSkeleton
              variant="dashboard"
              header={
                <View className="px-4 pt-4 pb-2 border-b border-border">
                  <Text className="text-base font-medium text-foreground">Overview</Text>
                </View>
              }
            />
          </View>
        </View>
      </Section>
    </>
  );
}
