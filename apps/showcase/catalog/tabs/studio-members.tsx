import { useState } from 'react';
import { View } from 'react-native';
import {
  Button,
  ButtonText,
  FormControl,
  FormField,
  FormHint,
  FormLabel,
  Input,
  SearchField,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  Text,
  Textarea,
  useFocusChain,
  useToast,
} from '@thewhileloop/whileui';

const MEMBERS = ['Ama Mensah', 'Ines Duarte', 'Kenji Mori', 'Noor Haddad'];

/**
 * Sheets that take typing: a half-height invite whose first field opens with the keyboard,
 * and a full-height firing log with a note that grows. Each footer stays above the
 * keyboard. The search beside them is the field focused behind a sheet: after the sheet
 * closes it is no longer focused, so nothing shows a caret without a keyboard.
 */
export function StudioMembers() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [logOpen, setLogOpen] = useState(false);
  const [kiln, setKiln] = useState('');
  const [cone, setCone] = useState('');
  const [notes, setNotes] = useState('');
  const query = search.trim().toLowerCase();
  const shown = MEMBERS.filter((member) => member.toLowerCase().includes(query));
  const canInvite = email.includes('@');

  const sendInvite = () => {
    if (!canInvite) return;
    setInviteOpen(false);
    toast({ title: 'Invite sent', description: `${name.trim() || email} can join the studio.` });
  };
  const inviteChain = useFocusChain(['email', 'name'], { onSubmit: sendInvite, submitKey: 'send' });
  const logChain = useFocusChain(['kiln', 'cone', 'notes']);

  return (
    <View className="gap-3">
      <View className="flex-row flex-wrap gap-2">
        <Button
          variant="outline"
          testID="open-invite"
          onPress={() => {
            setEmail('');
            setName('');
            setInviteOpen(true);
          }}
        >
          <ButtonText>Invite a member</ButtonText>
        </Button>
        <Button variant="outline" testID="open-firing-log" onPress={() => setLogOpen(true)}>
          <ButtonText>Log a firing</ButtonText>
        </Button>
      </View>

      <SearchField
        value={search}
        onChangeText={setSearch}
        placeholder="Search members"
        testID="members-search"
      />
      <Text variant="caption" testID="members-result">
        {shown.length ? shown.join(' · ') : 'Nobody by that name yet.'}
      </Text>

      {/* Invited mid-search, back to the search: the keyboard returns with it. */}
      <Sheet open={inviteOpen} onOpenChange={setInviteOpen} maxHeight="half" returnFocus>
        <SheetHeader
          title="Invite to the studio"
          description="An email invites them and lets them claim a shelf. A name alone holds one."
        />
        <SheetContent contentContainerClassName="gap-4">
          <FormField>
            <FormLabel>Email</FormLabel>
            <FormControl>
              <Input
                {...inviteChain.field('email')}
                testID="invite-email"
                value={email}
                onChangeText={setEmail}
                placeholder="name@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                autoFocus
              />
            </FormControl>
          </FormField>
          <FormField>
            <FormLabel>Name on the shelf</FormLabel>
            <FormControl>
              <Input
                {...inviteChain.field('name')}
                testID="invite-name"
                value={name}
                onChangeText={setName}
                placeholder="What the studio calls them"
              />
            </FormControl>
          </FormField>
        </SheetContent>
        <SheetFooter>
          <Button variant="outline" testID="invite-cancel" onPress={() => setInviteOpen(false)}>
            <ButtonText>Cancel</ButtonText>
          </Button>
          <Button testID="invite-send" disabled={!canInvite} onPress={sendInvite}>
            <ButtonText>Send invite</ButtonText>
          </Button>
        </SheetFooter>
      </Sheet>

      <Sheet open={logOpen} onOpenChange={setLogOpen} maxHeight="full">
        <SheetHeader title="Log a firing" description="Kiln 2 · Thursday's glaze load" />
        <SheetContent contentContainerClassName="gap-4">
          <FormField>
            <FormLabel>Kiln</FormLabel>
            <FormControl>
              <Input
                {...logChain.field('kiln')}
                testID="log-kiln"
                value={kiln}
                onChangeText={setKiln}
                placeholder="Kiln 2, the big electric"
              />
            </FormControl>
          </FormField>
          <FormField>
            <FormLabel>Cone</FormLabel>
            <FormControl>
              <Input
                {...logChain.field('cone')}
                testID="log-cone"
                value={cone}
                onChangeText={setCone}
                placeholder="Cone 6"
              />
            </FormControl>
          </FormField>
          <FormField>
            <FormLabel>What came out</FormLabel>
            <FormControl>
              <Textarea
                {...logChain.field('notes', { multiline: true })}
                testID="log-notes"
                value={notes}
                onChangeText={setNotes}
                placeholder="Crawling on the tenmoku, the celadon ran at the foot"
              />
            </FormControl>
            <FormHint>The next person loading the kiln reads this first.</FormHint>
          </FormField>
        </SheetContent>
        <SheetFooter>
          <Button variant="outline" testID="log-cancel" onPress={() => setLogOpen(false)}>
            <ButtonText>Cancel</ButtonText>
          </Button>
          <Button
            testID="log-save"
            onPress={() => {
              setLogOpen(false);
              toast({ title: 'Firing logged', description: kiln.trim() || 'Kiln 2' });
            }}
          >
            <ButtonText>Save log</ButtonText>
          </Button>
        </SheetFooter>
      </Sheet>
    </View>
  );
}
