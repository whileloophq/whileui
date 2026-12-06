import { useState } from 'react';
import { View } from 'react-native';
import { useUniwind } from 'uniwind';
import { Feather } from '@expo/vector-icons';
import {
  AccountCard,
  ProfileHeader,
  SettingsItem,
  SettingsSection,
} from '../../../templates/profile';
import {
  Button,
  ButtonText,
  type ChatMessage,
  ChatConversation,
  ChatMessageBubble,
  ChatSuggestions,
  colorSchemeOf,
  ConfirmActionSheet,
  DataRow,
  DataRowCenter,
  DataRowLabel,
  DataRowRight,
  DataRowValue,
  FormControl,
  FormField,
  FormHint,
  FormLabel,
  Input,
  RadioGroup,
  RadioGroupItem,
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  Textarea,
  useIconColors,
  useToast,
} from '@thewhileloop/whileui';
import { useCatalogTheme } from '../shell/theme';
import { THEME_ART, type LookArt } from '../themes/art';
import type { ThemeKey } from '../themes/palette';
import { Section, Sections, triggerHaptic } from '../ui';

const AUDIENCES = [
  { value: 'public', label: 'Everyone', description: 'Anyone can see your typefaces and bio' },
  { value: 'followers', label: 'Followers', description: 'Only people you have approved' },
  { value: 'private', label: 'Only me', description: 'Your profile is hidden from search' },
] as const;

type Audience = (typeof AUDIENCES)[number]['value'];
type ProfileSheet = 'edit' | 'plan' | 'privacy' | 'help' | 'sign-out' | null;

/** What support answers each quick question with. */
const ANSWERS: Record<string, string> = {
  'My payout is late':
    'Payouts leave on Mondays and take two working days. Yours for 18 November is on its way and should land by Wednesday.',
  'Change my plan':
    'You are on Pro, renewing 2 January. You can switch to Studio from Plan and billing, and the difference is prorated.',
  'Export my licences':
    'Done: a CSV of all 214 licences is on its way to noor@example.com. It usually arrives within five minutes.',
};

const FIRST_MESSAGE: ChatMessage = {
  id: 'welcome',
  role: 'assistant',
  content: 'Hi Noor. What can we help with today?',
  secondary: 'Support · usually replies in a few minutes',
};

export function ProfileBlocksTab() {
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [open, setOpen] = useState<ProfileSheet>(null);
  const [audience, setAudience] = useState<Audience>('public');
  const [thread, setThread] = useState<ChatMessage[]>([FIRST_MESSAGE]);
  const colors = useIconColors();
  const { toast } = useToast();
  const { palette, scheme, setMode } = useCatalogTheme();
  // The switch shows what Uniwind has on screen, and changes it.
  const { theme } = useUniwind();
  const dark = colorSchemeOf(theme) === 'dark';
  const sheet = (name: Exclude<ProfileSheet, null>) => ({
    open: open === name,
    onOpenChange: (next: boolean) => setOpen(next ? name : null),
  });
  const asked = thread.filter((message) => message.role === 'user').map((m) => m.content);

  const ask = (question: string) => {
    triggerHaptic('light');
    setThread((messages) => [
      ...messages,
      { id: `q-${messages.length}`, role: 'user', content: question },
      {
        id: `a-${messages.length}`,
        role: 'assistant',
        content: ANSWERS[question],
        secondary: 'Support',
      },
    ]);
  };

  return (
    <Sections>
      <Section title="Profile" subtitle="A person, their numbers, and one action">
        <ProfileHeader
          name="Noor Haddad"
          username="noorhaddad"
          bio="Type designer in Lisbon. Draws display faces for magazines, and the odd wine label."
          avatarFallback="NH"
          // The current look's own artwork; Paper draws its grid instead, so it has none.
          cover={(THEME_ART as Partial<Record<ThemeKey, LookArt>>)[palette.key]?.[scheme]}
          stats={[
            { label: 'Typefaces', value: 14 },
            { label: 'Followers', value: '3.4K' },
            { label: 'Following', value: 182 },
          ]}
          action={{ label: 'Edit profile', onPress: () => setOpen('edit') }}
          verified
        />
      </Section>

      <Section title="Account" subtitle="Who is signed in, compactly">
        <AccountCard
          name="Noor Haddad"
          email="noor@example.com"
          avatarFallback="NH"
          badge="Pro"
          onPress={() => setOpen('plan')}
        />
      </Section>

      <Section title="Settings" subtitle="Grouped rows, with switches and links">
        <SettingsSection title="Preferences">
          <SettingsItem
            icon={<Feather name="bell" size={20} color={colors.muted} />}
            label="Push notifications"
            type="toggle"
            toggleValue={notificationsEnabled}
            onToggle={setNotificationsEnabled}
          />
          <SettingsItem
            icon={<Feather name="moon" size={20} color={colors.muted} />}
            label="Dark mode"
            type="toggle"
            toggleValue={dark}
            onToggle={(on) => setMode(on ? 'dark' : 'light')}
          />
          <SettingsItem
            icon={<Feather name="lock" size={20} color={colors.muted} />}
            label="Privacy"
            value={AUDIENCES.find((item) => item.value === audience)?.label}
            onPress={() => setOpen('privacy')}
          />
          <SettingsItem
            icon={<Feather name="life-buoy" size={20} color={colors.muted} />}
            label="Help"
            onPress={() => setOpen('help')}
          />
          <SettingsItem
            icon={<Feather name="log-out" size={20} color={colors.muted} />}
            label="Sign out"
            type="action"
            onPress={() => setOpen('sign-out')}
            destructive
            showBorder={false}
          />
        </SettingsSection>
      </Section>

      <Sheet {...sheet('edit')} maxHeight="half">
        <SheetHeader title="Edit profile" description="What people see next to your name" />
        <SheetContent>
          <View className="gap-4">
            <FormField>
              <FormLabel>Display name</FormLabel>
              <FormControl>
                <Input defaultValue="Noor Haddad" />
              </FormControl>
            </FormField>
            <FormField>
              <FormLabel>Bio</FormLabel>
              <FormControl>
                <Textarea defaultValue="Type designer in Lisbon. Draws display faces for magazines, and the odd wine label." />
              </FormControl>
              <FormHint>Up to 160 characters.</FormHint>
            </FormField>
          </View>
        </SheetContent>
        <SheetFooter>
          <SheetClose asChild>
            <Button onPress={() => toast({ title: 'Profile saved', variant: 'success' })}>
              <ButtonText>Save</ButtonText>
            </Button>
          </SheetClose>
        </SheetFooter>
      </Sheet>

      <Sheet {...sheet('plan')} maxHeight="half">
        <SheetHeader title="Pro plan" description="$12 a month, billed monthly" />
        <SheetContent>
          {[
            ['Renews', '2 January'],
            ['Card', 'Visa ending 4417'],
            ['Licences sold this year', '214'],
          ].map(([label, value]) => (
            <DataRow key={label} className="border-b border-border py-3">
              <DataRowCenter>
                <DataRowLabel>{label}</DataRowLabel>
              </DataRowCenter>
              <DataRowRight>
                <DataRowValue>{value}</DataRowValue>
              </DataRowRight>
            </DataRow>
          ))}
        </SheetContent>
        <SheetFooter>
          <SheetClose asChild>
            <Button
              variant="outline"
              onPress={() => toast({ title: 'Receipts sent', description: 'noor@example.com' })}
            >
              <ButtonText>Email my receipts</ButtonText>
            </Button>
          </SheetClose>
        </SheetFooter>
      </Sheet>

      <Sheet {...sheet('privacy')} maxHeight="half">
        <SheetHeader title="Who can see your profile" />
        <SheetContent>
          <RadioGroup
            value={audience}
            onValueChange={(next) => setAudience(next as Audience)}
            accessibilityLabel="Who can see your profile"
          >
            {AUDIENCES.map((item) => (
              <RadioGroupItem
                key={item.value}
                value={item.value}
                label={item.label}
                description={item.description}
              />
            ))}
          </RadioGroup>
        </SheetContent>
      </Sheet>

      {/* Support as a short thread: tap a question, read the answer. */}
      <Sheet {...sheet('help')} maxHeight="full">
        <SheetHeader title="Help" description="Support for Pro members" />
        <ChatConversation contentContainerClassName="gap-3 px-4 py-4">
          {thread.map((message) => (
            <ChatMessageBubble key={message.id} message={message} />
          ))}
        </ChatConversation>
        <ChatSuggestions
          suggestions={Object.keys(ANSWERS).filter((question) => !asked.includes(question))}
          onSelect={ask}
          className="py-4"
        />
      </Sheet>

      <ConfirmActionSheet
        {...sheet('sign-out')}
        title="Sign out?"
        description="Drafts you have not synced stay on this phone until you sign in again."
        confirmLabel="Sign out"
        onConfirm={() => {
          toast({ title: 'Signed out', description: 'See you soon, Noor.' });
        }}
      />
    </Sections>
  );
}
