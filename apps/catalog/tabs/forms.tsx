import { useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Button,
  ButtonText,
  Card,
  CardContent,
  Checkbox,
  FormControl,
  FormField,
  FormHint,
  FormLabel,
  FormMessage,
  FormModalScreen,
  Input,
  LabeledField,
  LabeledFieldControl,
  NumericInput,
  Switch,
  Text,
  Textarea,
  TimePickerModal,
  TimePickerTrigger,
  useIconColors,
  useToast,
  SearchField,
  SelectField,
  Sheet,
  useDebouncedSearch,
  useFocusChain,
} from '@thewhileloop/whileui';
import {
  DatePickerInline,
  DatePickerModal,
  DatePickerTrigger,
  type DateRange,
  DateRangePickerModal,
  DateRangePickerTrigger,
} from '@thewhileloop/whileui/datepicker';
import { Section, Sections } from '../ui';
import { StudioCity } from './studio-city';
import { PieceGlazes } from './piece-glazes';
import { KilnShare } from './kiln-share';

interface Profile {
  name: string;
  email: string;
  bio: string;
}

const STARTING_PROFILE: Profile = {
  name: 'Noor Haddad',
  email: 'noor@example.com',
  bio: '',
};

export function FormsBlocksTab() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  // Return moves name, email, title; the last one closes the keyboard.
  const account = useFocusChain(['name', 'email', 'title']);
  const [weight, setWeight] = useState<number | null>(72.4);
  const [budget, setBudget] = useState<number | null>(2500);
  const [checkVal, setCheckVal] = useState(false);
  const [group, setGroup] = useState('');
  const [search, setSearch] = useState('');
  const query = useDebouncedSearch(search);
  const [switchVal, setSwitchVal] = useState(true);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [formSaving, setFormSaving] = useState(false);
  // The saved profile, and the copy the sheet edits: Save keeps the copy, Cancel drops it.
  const [profile, setProfile] = useState(STARTING_PROFILE);
  const [draft, setDraft] = useState(STARTING_PROFILE);
  const draftReady = draft.name.trim().length > 0 && draft.email.includes('@');
  const editProfile = useFocusChain(['name', 'email', 'bio']);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [timePickerOpen, setTimePickerOpen] = useState(false);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [dateRangePickerOpen, setDateRangePickerOpen] = useState(false);
  const [selectedRange, setSelectedRange] = useState<DateRange | null>(null);
  const { toast } = useToast();
  const colors = useIconColors();

  const emailInvalid = email.length > 0 && !email.includes('@');

  return (
    <Sections>
      <Section
        title="Account"
        subtitle="Fields Return moves through, a hint, and a message when one is wrong"
      >
        <Card>
          <CardContent className="gap-4">
            <FormField>
              <FormLabel>Full name</FormLabel>
              <FormControl>
                <Input
                  {...account.field('name')}
                  testID="account-name"
                  placeholder="Ama Mensah"
                  value={fullName}
                  onChangeText={setFullName}
                  autoComplete="name"
                  // A name is not a dictionary word: with checking on, iOS offers "Mensch" for
                  // "Mensah", and a tap beside it selects the word, so typing replaces it.
                  autoCorrect={false}
                  spellCheck={false}
                />
              </FormControl>
            </FormField>
            <FormField required invalid={emailInvalid}>
              <FormLabel>Work email</FormLabel>
              <FormControl>
                <Input
                  {...account.field('email')}
                  testID="account-email"
                  placeholder="you@company.com"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  variant={emailInvalid ? 'error' : 'default'}
                />
              </FormControl>
              {emailInvalid ? (
                <FormMessage>Enter an address with an @ in it.</FormMessage>
              ) : (
                <FormHint>Invoices and account alerts go here.</FormHint>
              )}
            </FormField>
            <FormField>
              <FormLabel>Job title</FormLabel>
              <FormControl>
                <Input
                  {...account.field('title')}
                  testID="account-title"
                  placeholder="Studio manager"
                  value={jobTitle}
                  onChangeText={setJobTitle}
                />
              </FormControl>
            </FormField>
          </CardContent>
        </Card>
      </Section>

      <Section title="Numbers" subtitle="Steppers, a unit, and a field with its own slots">
        <Card>
          <CardContent className="gap-4">
            <FormField density="compact">
              <FormLabel>Body weight</FormLabel>
              <FormControl>
                <NumericInput
                  size="compact"
                  value={weight}
                  min={0}
                  max={300}
                  step={0.1}
                  showSteppers
                  onValueChange={setWeight}
                  suffix={<Text className="text-xs text-muted-foreground">kg</Text>}
                />
              </FormControl>
              <FormHint>Used to estimate the calories a workout burns.</FormHint>
            </FormField>

            <LabeledField
              label="Monthly budget"
              hint="You get an alert at 80% of it"
              leftSlot={<Feather name="dollar-sign" size={16} color={colors.muted} />}
              rightSlot={<Text className="text-xs text-muted-foreground">USD</Text>}
            >
              <LabeledFieldControl>
                <NumericInput value={budget} onValueChange={setBudget} min={0} step={50} unstyled />
              </LabeledFieldControl>
            </LabeledField>
          </CardContent>
        </Card>
      </Section>

      <Section
        title="Kiln share"
        subtitle="The firing a fee pays for, the amount in its currency, and each share"
      >
        <Card>
          <CardContent>
            <KilnShare />
          </CardContent>
        </Card>
      </Section>

      <Section title="New expense" subtitle="Search, a labelled choice, and free text">
        <Card>
          <CardContent className="gap-4">
            <View className="gap-1">
              <SearchField value={search} onChangeText={setSearch} placeholder="Search groups" />
              <Text variant="caption">
                {query ? `Searching for “${query}”` : 'Results wait until you pause typing.'}
              </Text>
            </View>
            <SelectField
              label="Group"
              value={group}
              onValueChange={setGroup}
              hint="Nobody else sees an expense that is just for you."
              options={[
                { value: '', label: 'Just for me' },
                { value: 'kyoto', label: 'Weekend in Kyoto' },
                { value: 'flat', label: 'Flat 3B' },
              ]}
            />
            <FormField>
              <FormLabel>What was it for?</FormLabel>
              <FormControl>
                <Textarea placeholder="Dinner at Kikunoi, split four ways" />
              </FormControl>
            </FormField>
          </CardContent>
        </Card>
      </Section>

      <Section title="Home studio" subtitle="Suggestions that narrow as you type">
        <Card>
          <CardContent>
            <StudioCity />
          </CardContent>
        </Card>
      </Section>

      <Section title="Piece log" subtitle="Tags you type, pick or take back">
        <Card>
          <CardContent>
            <PieceGlazes />
          </CardContent>
        </Card>
      </Section>

      <Section title="Consent" subtitle="A checkbox and a switch, each one labelled row">
        <Card>
          <CardContent className="gap-4">
            <Checkbox
              checked={checkVal}
              onCheckedChange={setCheckVal}
              label="I agree to the terms and privacy policy"
              description="You can change this later in settings."
            />
            <Switch
              checked={switchVal}
              onCheckedChange={setSwitchVal}
              label="Email me about new comments"
            />
          </CardContent>
        </Card>
      </Section>

      <Section title="Pick a date" subtitle="A compact field that opens a calendar sheet">
        <DatePickerModal
          value={selectedDate}
          onValueChange={(d) => {
            setSelectedDate(d);
            if (d) toast({ title: 'Date selected', description: d });
          }}
          open={datePickerOpen}
          onOpenChange={setDatePickerOpen}
          trigger={<DatePickerTrigger value={selectedDate} placeholder="Pick a date" />}
          title="Choose a date"
        />
      </Section>

      <Section title="Pick a time" subtitle="Hour and minute wheels in the same sheet">
        <TimePickerModal
          value={selectedTime}
          onValueChange={(t) => {
            setSelectedTime(t);
            if (t) toast({ title: 'Time selected', description: t });
          }}
          open={timePickerOpen}
          onOpenChange={setTimePickerOpen}
          trigger={<TimePickerTrigger value={selectedTime} placeholder="Pick a time" />}
          title="Choose a time"
        />
      </Section>

      <Section title="Calendar" subtitle="A calendar set into the page">
        <DatePickerInline
          value={selectedDate}
          onValueChange={(d) => {
            setSelectedDate(d);
            if (d) toast({ title: 'Date selected', description: d });
          }}
        />
      </Section>

      <Section title="Trip dates" subtitle="A start and an end, with the days between marked">
        <DateRangePickerModal
          value={selectedRange}
          onValueChange={(r) => {
            setSelectedRange(r);
            if (r) toast({ title: 'Range selected', description: `${r.start} – ${r.end}` });
          }}
          open={dateRangePickerOpen}
          onOpenChange={setDateRangePickerOpen}
          trigger={<DateRangePickerTrigger value={selectedRange} placeholder="Pick date range" />}
          title="Choose your dates"
        />
      </Section>

      <Section
        title="Edit in a modal"
        subtitle="A form screen with its own header, and loading and saving states"
      >
        <Card>
          <CardContent className="flex-row items-center gap-4">
            <View className="flex-1 gap-1">
              <Text variant="label">{profile.name}</Text>
              <Text variant="caption">{profile.email}</Text>
              {profile.bio ? <Text variant="caption">{profile.bio}</Text> : null}
            </View>
            <Button
              variant="outline"
              onPress={() => {
                setDraft(profile);
                setFormModalOpen(true);
              }}
            >
              <ButtonText>Edit profile</ButtonText>
            </Button>
          </CardContent>
        </Card>
        {/* A full-height sheet: a modal window, named by the form's title. */}
        <Sheet open={formModalOpen} onOpenChange={setFormModalOpen} maxHeight="full">
          <FormModalScreen
            title="Edit profile"
            subtitle="What people see next to your name"
            onClose={() => setFormModalOpen(false)}
            onSave={() => {
              // What was in the sheet when Save was pressed, trimmed as a server would.
              const saved = {
                name: draft.name.trim(),
                email: draft.email.trim(),
                bio: draft.bio.trim(),
              };
              setFormSaving(true);
              // No toast: the card behind the sheet shows the saved profile.
              setTimeout(() => {
                setProfile(saved);
                setFormSaving(false);
                setFormModalOpen(false);
              }, 1500);
            }}
            saveDisabled={!draftReady}
            saving={formSaving}
            scrollEnabled
          >
            <View className="gap-4 pb-8">
              <FormField>
                <FormLabel>Display name</FormLabel>
                <FormControl>
                  <Input
                    {...editProfile.field('name')}
                    value={draft.name}
                    onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
                    autoComplete="name"
                  />
                </FormControl>
              </FormField>
              <FormField>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input
                    {...editProfile.field('email')}
                    value={draft.email}
                    onChangeText={(email) => setDraft((current) => ({ ...current, email }))}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                  />
                </FormControl>
              </FormField>
              <FormField>
                <FormLabel>Bio</FormLabel>
                <FormControl>
                  <Input
                    {...editProfile.field('bio')}
                    value={draft.bio}
                    onChangeText={(bio) => setDraft((current) => ({ ...current, bio }))}
                    placeholder="Type designer in Lisbon"
                  />
                </FormControl>
                <FormHint>Optional. Shown on your public profile.</FormHint>
              </FormField>
            </View>
          </FormModalScreen>
        </Sheet>
      </Section>
    </Sections>
  );
}
