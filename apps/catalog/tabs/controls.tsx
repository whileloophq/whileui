import React, { useState } from 'react';
import { Platform, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import {
  Avatar,
  AvatarFallback,
  Button,
  ButtonText,
  Card,
  CardContent,
  cn,
  DataRow,
  DataRowCenter,
  DataRowDescription,
  DataRowLabel,
  DataRowLeft,
  DataRowRight,
  DataRowValue,
  FormField,
  FormLabel,
  OTPInput,
  RadioGroup,
  RadioGroupItem,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
  Spinner,
  Text,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupItemText,
  ToggleText,
  type SelectOption,
  useIconColors,
} from '@thewhileloop/whileui';
import { Section, Sections, triggerHaptic } from '../ui';
import { DigestPreferences } from './digest-preferences';
import { KilnBooking } from './kiln-booking';
import { StudioMembership } from './studio-membership';
import { ClassFilters } from './class-filters';

const COUNTRIES = [
  'Argentina',
  'Australia',
  'Austria',
  'Belgium',
  'Brazil',
  'Canada',
  'Chile',
  'Democratic Republic of the Congo',
  'Denmark',
  'Egypt',
  'Finland',
  'France',
  'Germany',
  'Ghana',
  'Greece',
  'India',
  'Indonesia',
  'Ireland',
  'Italy',
  'Japan',
  'Kenya',
  'Mexico',
  'Morocco',
  'Netherlands',
  'New Zealand',
  'Nigeria',
  'Norway',
  'Portugal',
  'Saint Vincent and the Grenadines',
  'Singapore',
  'South Africa',
  'Spain',
  'Sweden',
  'Switzerland',
  'Thailand',
  'United Kingdom',
  'United States',
  'Vietnam',
];
const LANGUAGES: { value: string; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'fr', label: 'Français' },
  { value: 'de', label: 'Deutsch' },
  { value: 'pt', label: 'Português' },
  { value: 'ja', label: '日本語' },
];
/** Time zones by region: a long list reads faster in groups with their own headings. */
const TIME_ZONES = [
  { region: 'Europe', zones: ['Lisbon', 'London', 'Berlin', 'Athens'] },
  { region: 'Americas', zones: ['New York', 'Mexico City', 'São Paulo'] },
  { region: 'Asia and Pacific', zones: ['Singapore', 'Tokyo', 'Auckland'] },
];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'INR', 'AUD', 'CAD', 'CHF', 'SGD'];
const ACCOUNT_TABS = ['Overview', 'Transactions', 'Recurring', 'Statements', 'Settings'];

/** A label above a control, as a settings form sets it. */
function Labelled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label" className="text-muted-foreground">
        {label}
      </Text>
      {children}
    </View>
  );
}

export function ControlsTab({ onOpenFabScreen }: { onOpenFabScreen: () => void }) {
  const [plan, setPlan] = useState('pro');
  const [weight, setWeight] = useState('kg');
  const [height, setHeight] = useState('cm');
  const [distance, setDistance] = useState('km');
  const [accountTab, setAccountTab] = useState(ACCOUNT_TABS[0]);
  const [language, setLanguage] = useState<SelectOption | undefined>(undefined);
  const [country, setCountry] = useState<SelectOption | undefined>(undefined);
  const [zone, setZone] = useState<SelectOption | undefined>({ value: 'Lisbon', label: 'Lisbon' });
  const colors = useIconColors();
  const insets = useSafeAreaInsets();
  const contentInsets = {
    top: insets.top,
    bottom: Platform.select({ ios: insets.bottom, android: insets.bottom + 24 }),
    left: 12,
    right: 12,
  };

  return (
    <Sections>
      <Section title="Units" subtitle="A short, exclusive choice: segmented controls">
        <Card>
          <CardContent className="gap-5">
            <Labelled label="Weight">
              <SegmentedControl
                value={weight}
                onValueChange={setWeight}
                wrap={false}
                accessibilityLabel="Weight"
              >
                <SegmentedControlItem value="kg">
                  <SegmentedControlItemText>kg</SegmentedControlItemText>
                </SegmentedControlItem>
                <SegmentedControlItem value="lbs">
                  <SegmentedControlItemText>lbs</SegmentedControlItemText>
                </SegmentedControlItem>
              </SegmentedControl>
            </Labelled>
            <Labelled label="Height">
              <SegmentedControl
                value={height}
                onValueChange={setHeight}
                wrap={false}
                accessibilityLabel="Height"
              >
                <SegmentedControlItem value="cm">
                  <SegmentedControlItemText>cm</SegmentedControlItemText>
                </SegmentedControlItem>
                <SegmentedControlItem value="in">
                  <SegmentedControlItemText>in</SegmentedControlItemText>
                </SegmentedControlItem>
                <SegmentedControlItem value="ft">
                  <SegmentedControlItemText>ft</SegmentedControlItemText>
                </SegmentedControlItem>
              </SegmentedControl>
            </Labelled>
            <Labelled label="Distance">
              <SegmentedControl
                variant="pill"
                accessibilityLabel="Distance"
                value={distance}
                onValueChange={setDistance}
                wrap={false}
              >
                <SegmentedControlItem value="km">
                  <SegmentedControlItemText>Kilometres</SegmentedControlItemText>
                </SegmentedControlItem>
                <SegmentedControlItem value="mi">
                  <SegmentedControlItemText>Miles</SegmentedControlItemText>
                </SegmentedControlItem>
              </SegmentedControl>
            </Labelled>
          </CardContent>
        </Card>
      </Section>

      <Section
        title="Language and country"
        subtitle="A long list opens as a sheet on a phone, with search past twelve options"
      >
        <Card>
          <CardContent className="gap-5">
            <FormField>
              <FormLabel>Language</FormLabel>
              <Select
                value={language}
                onValueChange={(option) => {
                  triggerHaptic('selection');
                  setLanguage(option);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a language" />
                </SelectTrigger>
                <SelectContent insets={contentInsets} className="w-full">
                  {LANGUAGES.map((item) => (
                    <SelectItem key={item.value} label={item.label} value={item.value} />
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField>
              <FormLabel>Country</FormLabel>
              <Select
                value={country}
                onValueChange={(option) => {
                  triggerHaptic('selection');
                  setCountry(option);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a country" />
                </SelectTrigger>
                <SelectContent className="w-full" label="Country">
                  {COUNTRIES.map((name) => (
                    <SelectItem key={name} label={name} value={name} />
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField>
              <FormLabel>Time zone</FormLabel>
              <Select value={zone} onValueChange={setZone}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose a time zone" />
                </SelectTrigger>
                <SelectContent className="w-full" label="Time zone">
                  {TIME_ZONES.map(({ region, zones }, index) => (
                    <React.Fragment key={region}>
                      {index > 0 ? <SelectSeparator /> : null}
                      <SelectGroup>
                        <SelectLabel>{region}</SelectLabel>
                        {zones.map((name) => (
                          <SelectItem key={name} label={name} value={name} />
                        ))}
                      </SelectGroup>
                    </React.Fragment>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
          </CardContent>
        </Card>
      </Section>

      <Section title="Plan" subtitle="One of several, each with a line of detail: a radio group">
        <Card>
          <CardContent>
            <RadioGroup value={plan} onValueChange={setPlan} accessibilityLabel="Plan">
              <RadioGroupItem value="free" label="Free" description="Up to three projects" />
              <RadioGroupItem
                value="pro"
                label="Pro"
                description="$8 a month, unlimited projects"
              />
              <RadioGroupItem value="team" label="Team" description="$24 a month for five seats" />
            </RadioGroup>
          </CardContent>
        </Card>
      </Section>

      <Section title="Account" subtitle="Tabs that scroll sideways when their labels do not fit">
        <SegmentedControl
          value={accountTab}
          onValueChange={setAccountTab}
          wrap="scroll"
          accessibilityLabel="Account sections"
        >
          {ACCOUNT_TABS.map((tab) => (
            <SegmentedControlItem key={tab} value={tab}>
              <SegmentedControlItemText>{tab}</SegmentedControlItemText>
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
      </Section>

      <Section title="Formatting" subtitle="A toggle, and a group where one choice is on">
        <View className="flex-row flex-wrap items-center gap-3">
          <Toggle accessibilityLabel="Bold">
            {({ color }) => <Feather name="bold" size={16} color={color} />}
          </Toggle>
          <Toggle variant="outline" defaultPressed>
            <ToggleText>Spell check</ToggleText>
          </Toggle>
          <ToggleGroup type="single" defaultValue="left" accessibilityLabel="Text alignment">
            {(
              [
                ['left', 'align-left', 'Align left'],
                ['center', 'align-center', 'Align centre'],
                ['right', 'align-right', 'Align right'],
              ] as const
            ).map(([value, icon, label]) => (
              <ToggleGroupItem key={value} value={value} accessibilityLabel={label}>
                {/* A function, so the icon turns light with the item's text on the accent. */}
                {({ color }) => <Feather name={icon} size={16} color={color} />}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </View>
      </Section>

      <Section title="Currency" subtitle="Chips that wrap: a single-choice group">
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          defaultValue="USD"
          accessibilityLabel="Currency"
          className="flex-wrap"
        >
          {CURRENCIES.map((code) => (
            <ToggleGroupItem key={code} value={code}>
              <ToggleGroupItemText>{code}</ToggleGroupItemText>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Section>

      <Section title="Team" subtitle="Rows with a leading mark, a label and a value">
        <Card>
          <CardContent className="gap-1">
            {/* With `onPress` the row is one button: role, pressed state and focus ring. */}
            <DataRow className="border-b border-border py-3" onPress={() => triggerHaptic('light')}>
              <DataRowLeft>
                <Avatar size="sm">
                  <AvatarFallback>AL</AvatarFallback>
                </Avatar>
              </DataRowLeft>
              <DataRowCenter>
                <DataRowLabel>Alex Lee</DataRowLabel>
                <DataRowDescription>Lead product designer</DataRowDescription>
              </DataRowCenter>
              <DataRowRight>
                <DataRowValue>Owner</DataRowValue>
              </DataRowRight>
            </DataRow>
            {/* `disabled` keeps it a button but stops it firing: a row whose action is busy. */}
            <DataRow className="border-b border-border py-3" onPress={() => {}} disabled>
              <DataRowLeft>
                {/* An icon font glyph is text: hidden, or the row's name starts with it. */}
                <Feather name="download" size={16} color={colors.muted} aria-hidden />
              </DataRowLeft>
              <DataRowCenter>
                <DataRowLabel>Export history</DataRowLabel>
                <DataRowDescription>Preparing the file…</DataRowDescription>
              </DataRowCenter>
              <DataRowRight>
                <Spinner size="sm" accessibilityLabel="Preparing the export" />
              </DataRowRight>
            </DataRow>
            <DataRow size="compact" className="py-3">
              <DataRowLeft>
                <Feather name="activity" size={16} color={colors.muted} />
              </DataRowLeft>
              <DataRowCenter>
                <DataRowLabel>Average session</DataRowLabel>
                <DataRowDescription>
                  Across web, phone and tablet sessions in the last thirty days
                </DataRowDescription>
              </DataRowCenter>
              <DataRowRight>
                <DataRowValue>12m 48s</DataRowValue>
              </DataRowRight>
            </DataRow>
          </CardContent>
        </Card>
      </Section>

      <Section title="Verification code" subtitle="Auto-advance, paste, and a masked PIN">
        <OTPInputDemo />
      </Section>

      <Section
        title="Floating action button"
        subtitle="It floats over a full screen, so it opens in one"
      >
        <Button onPress={onOpenFabScreen} className="self-start">
          <ButtonText>Open the full screen</ButtonText>
        </Button>
      </Section>

      <Section title="Studio digest" subtitle="Customize when it arrives and what you read.">
        <DigestPreferences />
      </Section>

      <Section
        title="Studio membership"
        subtitle="Choose a plan, how it renews, and what it covers."
      >
        <StudioMembership />
      </Section>

      <Section title="Class finder" subtitle="How far to travel, and what a class may cost.">
        <ClassFilters />
      </Section>

      <Section title="Kiln booking" subtitle="Reserve kiln shelves and step through firing prep.">
        <KilnBooking />
      </Section>
    </Sections>
  );
}

function OTPInputDemo() {
  const [otp, setOtp] = useState('');
  const [status, setStatus] = useState<'idle' | 'error' | 'success'>('idle');

  return (
    <View className="gap-4">
      <OTPInput
        value={otp}
        onValueChange={(v) => {
          setOtp(v);
          if (status !== 'idle') setStatus('idle');
        }}
        onComplete={(code) => {
          // Stays until the next edit. A timeout here races the native OTP flow.
          setStatus(code === '123456' ? 'success' : 'error');
        }}
        variant={status === 'error' ? 'error' : 'default'}
      />
      <Text
        className={cn(
          'text-center text-sm',
          status === 'error'
            ? 'text-destructive'
            : status === 'success'
              ? 'text-success'
              : 'text-muted-foreground'
        )}
      >
        {status === 'error'
          ? 'Invalid code — try 123456'
          : status === 'success'
            ? 'Code verified!'
            : 'Enter code (try 123456)'}
      </Text>
      <SecurePinDemo />
    </View>
  );
}

function SecurePinDemo() {
  const [pin, setPin] = useState('');
  const [pinOk, setPinOk] = useState(false);

  return (
    <View className="items-center gap-2">
      <Text className="text-xs text-muted-foreground">Secure (4-digit PIN — try 0000)</Text>
      <OTPInput
        length={4}
        secure
        size="compact"
        value={pin}
        onValueChange={(v) => {
          setPin(v);
          setPinOk(false);
        }}
        onComplete={(code) => {
          if (code === '0000') setPinOk(true);
        }}
      />
      {pinOk && <Text className="text-xs text-success">PIN accepted</Text>}
    </View>
  );
}
