import { useState } from 'react';
import { Platform } from 'react-native';
import { fireEvent, render, screen, userEvent, waitFor } from '../test/render';
import { runAgent } from '../test/agent';
import {
  agentQuery,
  agentRead,
  agentSnapshot,
  agentSubscribe,
  isAgentActing,
  type AgentChange,
} from '../core/agent-registry';
import { FormControl, FormField, FormLabel } from '../components/form-field';
import { Input } from '../components/input';
import { Textarea } from '../components/textarea';
import { DrawerMenu } from '../blocks/navigation/drawer-menu';
import { TabBar } from '../blocks/navigation/tab-bar';
import { Text } from '../components/text';
import { Label } from '../components/label';
import { Button, ButtonText } from '../components/button';
import { Sheet, SheetContent, SheetHeader } from '../blocks/layout/sheet';
import { SectionedList } from '../blocks/lists/sectioned-list';
import { ListItem } from '../blocks/lists/list-item';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from '../components/alert-dialog';
import { MotionProvider } from './motion-policy';
import { setAgentGuard } from '../core/agent-registry';
import { Checkbox } from '../components/checkbox';
import { Switch } from '../components/switch';
import { RadioGroup, RadioGroupItem } from '../components/radio-group';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/tabs';
import { ToggleGroup, ToggleGroupItem, ToggleGroupItemText } from '../components/toggle-group';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../components/accordion';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../components/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/dropdown-menu';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '../components/context-menu';
import { NumericInput } from '../components/numeric-input';
import { OTPInput } from '../components/otp-input';
import { SelectField } from '../components/select-field';
import { Pressable } from '../components/pressable';
import {
  AgentHidden,
  AgentSection,
  AgentText,
  agentPressEvent,
  parseAgentNumber,
} from './agent-control';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '../components/popover';
import {
  Menubar,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarTrigger,
} from '../components/menubar';
import { SearchField } from '../components/search-field';
import { Carousel } from '../components/carousel';
import { ConfirmActionSheet } from '../blocks/layout/confirm-action-sheet';
import { FAB } from '../components/fab';
import { LineChart } from '../charts/line-chart';
import { Sparkline } from '../charts/sparkline';
import { DatePickerModal } from '../blocks/datepicker/datepicker-modal';
import { TimePickerModal } from '../blocks/datepicker/time-picker-modal';
import { ToastContainer, ToastProvider, useToast } from '../components/toast';

const run = runAgent;

describe('text fields', () => {
  it('drops a Textarea default once an agent writes to it', async () => {
    await render(<Textarea aria-label="Notes" defaultValue="Ring twice" />);

    await run([{ label: 'Notes', action: 'set', args: ['Leave at the door'] }]);

    // React DOM warns at a `value` and a `defaultValue` together.
    expect(screen.getByDisplayValue('Leave at the door').props.defaultValue).toBeUndefined();
  });

  it('names a field by its FormLabel and writes to an uncontrolled one', async () => {
    const onChangeText = jest.fn();
    await render(
      <FormField>
        <FormLabel>Display name</FormLabel>
        <FormControl>
          <Input defaultValue="Noor Haddad" onChangeText={onChangeText} />
        </FormControl>
      </FormField>
    );
    expect(agentQuery('display name')).toMatchObject([
      {
        kind: 'text-field',
        label: 'Display name',
        actions: ['set'],
        state: { value: 'Noor Haddad' },
      },
    ]);

    const outcome = await run([{ label: 'Display name', action: 'set', args: ['Ana Lima'] }]);
    expect(outcome.results[0]).toMatchObject({ ok: true, state: { value: 'Ana Lima' } });
    expect(onChangeText).toHaveBeenLastCalledWith('Ana Lima');
    // Holding the text, the field drops its default: React DOM warns at both together.
    expect(screen.getByDisplayValue('Ana Lima').props.defaultValue).toBeUndefined();

    // After an agent writes, the user's keystrokes still land.
    const user = userEvent.setup();
    await user.type(screen.getByDisplayValue('Ana Lima'), '!');
    expect(screen.getByDisplayValue('Ana Lima!')).toBeOnTheScreen();
    expect(agentSnapshot()[0].state).toEqual({ value: 'Ana Lima!' });
  });

  it('writes to a controlled field through its owner', async () => {
    function Email() {
      const [email, setEmail] = useState('');
      return (
        <>
          <Input aria-label="Work email" value={email} onChangeText={setEmail} />
          <Text>{email.includes('@') ? 'Looks right' : 'Needs an @'}</Text>
        </>
      );
    }
    await render(<Email />);

    const outcome = await run([{ label: 'work email', action: 'set', args: ['ana@example.com'] }]);
    expect(outcome.results[0]).toMatchObject({ ok: true, state: { value: 'ana@example.com' } });
    expect(screen.getByText('Looks right')).toBeOnTheScreen();
  });

  it('says so when the owner of a controlled field refuses the text', async () => {
    // Digits only: the owner keeps what it had when the text has anything else.
    function Pin() {
      const [pin, setPin] = useState('12');
      return (
        <Input aria-label="Pin" value={pin} onChangeText={(t) => /^\d*$/.test(t) && setPin(t)} />
      );
    }
    await render(<Pin />);

    const outcome = await run([{ label: 'Pin', action: 'set', args: ['12ab'] }]);
    expect(outcome.results[0]).toMatchObject({
      ok: false,
      error: expect.stringMatching(/^"set" left Pin as it was/),
    });
    expect(agentQuery('pin')[0].state).toEqual({ value: '12' });
    expect(screen.getByLabelText('Pin').props.value).toBe('12');
  });

  it('never reads a secret, and refuses what the field would refuse', async () => {
    await render(
      <>
        <Input aria-label="Password" secureTextEntry defaultValue="hunter2" />
        <Input aria-label="Code" maxLength={4} />
        <Input aria-label="Plan" value="Studio" />
        <Textarea aria-label="Notes" editable={false} />
      </>
    );
    expect(agentQuery('password')[0].state).toEqual({ secret: true });
    // Its state cannot show the change, so a write is not taken for one that did nothing.
    expect((await run([{ label: 'Password', action: 'set', args: ['correct horse'] }])).ok).toBe(
      true
    );

    expect(
      (await run([{ label: 'Code', action: 'set', args: ['12345'] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Code" takes at most 4 characters.' });
    expect((await run([{ label: 'Plan', action: 'set', args: ['Pro'] }])).results[0]).toMatchObject(
      {
        ok: false,
        error: '"Plan" has a value and no onChangeText, so it cannot change.',
      }
    );
    expect((await run([{ label: 'Notes', action: 'set', args: ['x'] }])).results[0]).toMatchObject({
      ok: false,
      error: '"Notes" is read-only.',
    });
  });
});

describe('navigation', () => {
  const sections = [
    {
      items: [
        { key: 'home', label: 'Home' },
        { key: 'forms', label: 'Forms' },
      ],
    },
  ];

  it('navigates through a closed drawer, then acts on what the new screen mounts', async () => {
    function App() {
      const [screenKey, setScreenKey] = useState('home');
      return (
        <>
          <DrawerMenu
            open={false}
            onOpenChange={() => {}}
            sections={sections}
            value={screenKey}
            onValueChange={setScreenKey}
          />
          {screenKey === 'forms' ? <Input aria-label="Work email" defaultValue="" /> : null}
        </>
      );
    }
    await render(<App />);
    expect(agentQuery('menu')).toMatchObject([
      {
        kind: 'navigation',
        actions: ['select'],
        state: { value: 'home', items: [{ id: 'home', selected: true }, { id: 'forms' }] },
      },
    ]);

    const outcome = await run([
      { label: 'Menu', action: 'select', args: ['forms'] },
      { label: 'Work email', action: 'set', args: ['ana@example.com'] },
    ]);
    expect(outcome.ok).toBe(true);
    expect(outcome.results[0]).toMatchObject({ state: { value: 'forms' } });
    expect(screen.getByDisplayValue('ana@example.com')).toBeOnTheScreen();

    expect(
      (await run([{ label: 'Menu', action: 'select', args: ['nope'] }])).results[0]
    ).toMatchObject({ ok: false, error: 'No item "nope". Items: home, forms.' });
  });

  it('names a tab bar, and refuses a label that matches two controls', async () => {
    const items = [
      { key: 'a', label: 'All' },
      { key: 'b', label: 'Booked' },
    ];
    await render(
      <>
        <TabBar aria-label="Tabs" items={items} value="a" onValueChange={() => {}} />
        <TabBar aria-label="Tabs" items={items} value="a" onValueChange={() => {}} />
      </>
    );
    const outcome = await run([{ label: 'Tabs', action: 'select', args: ['b'] }]);
    expect(outcome.results[0]).toMatchObject({ ok: false });
    expect(outcome.results[0]).toHaveProperty(
      'error',
      expect.stringMatching(
        /^"Tabs" names 2 controls: "Tabs" \(c\d+\), "Tabs" \(c\d+\)\. Use a ref\.$/
      )
    );
  });
});

describe('buttons', () => {
  it('presses a button named by its text, then fills the sheet it opens', async () => {
    const onSave = jest.fn();
    function App() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Button onPress={() => setOpen(true)}>
            <Text aria-hidden>+</Text>
            <ButtonText>Edit profile</ButtonText>
          </Button>
          {open ? (
            <>
              <Input aria-label="Display name" defaultValue="Noor" />
              <Button onPress={onSave}>
                <ButtonText>Save</ButtonText>
              </Button>
            </>
          ) : null}
          <Button>
            <ButtonText>No handler</ButtonText>
          </Button>
        </>
      );
    }
    await render(<App />);
    expect(agentSnapshot().map(({ kind, label }) => `${kind}:${label}`)).toEqual([
      'button:Edit profile',
    ]);

    const outcome = await run([
      { label: 'Edit profile', action: 'press' },
      { label: 'Display name', action: 'set', args: ['Ana'] },
      { label: 'Save', action: 'press' },
    ]);
    expect(outcome.ok).toBe(true);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByDisplayValue('Ana')).toBeOnTheScreen();
  });

  it('refuses a disabled or busy button', async () => {
    const onPress = jest.fn();
    await render(
      <>
        <Button disabled onPress={onPress}>
          <ButtonText>Delete</ButtonText>
        </Button>
        <Button loading onPress={onPress} aria-label="Pay">
          <ButtonText>Pay now</ButtonText>
        </Button>
      </>
    );
    expect((await run([{ label: 'Delete', action: 'press' }])).results[0]).toMatchObject({
      ok: false,
      error: '"Delete" is disabled.',
    });
    expect((await run([{ label: 'Pay', action: 'press' }])).results[0]).toMatchObject({
      ok: false,
      error: '"Pay" is busy.',
    });
    expect(onPress).not.toHaveBeenCalled();
  });
});

describe('overlays', () => {
  // A closing sheet stays mounted for its exit animation; a person cannot reach its
  // buttons in that time, so an agent must not either, or it can save twice.
  it('drops a sheet’s controls the moment it starts closing', async () => {
    function Editor({ open }: { open: boolean }) {
      // Motion on, so the sheet stays mounted through its exit as it does in an app.
      return (
        <MotionProvider mode="full">
          <Sheet open={open} onOpenChange={() => {}}>
            <SheetContent>
              <Button onPress={() => {}}>
                <ButtonText>Save</ButtonText>
              </Button>
            </SheetContent>
          </Sheet>
        </MotionProvider>
      );
    }
    const { rerender } = await render(<Editor open />);
    expect(agentQuery('save')).toHaveLength(1);

    await rerender(<Editor open={false} />);
    expect(screen.getByText('Save')).toBeOnTheScreen();
    expect(agentQuery('save')).toEqual([]);
  });

  // The screen behind a modal sheet is out of a person's reach, so out of an agent's.
  it('hides the screen behind an open sheet, and says why a step cannot reach it', async () => {
    function Screen() {
      const [open, setOpen] = useState(false);
      const { toast } = useToast();
      return (
        <>
          <Input aria-label="Work email" defaultValue="" />
          <Button onPress={() => setOpen(true)}>
            <ButtonText>Edit profile</ButtonText>
          </Button>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetContent>
              <Button
                onPress={() => {
                  setOpen(false);
                  toast({ title: 'Profile updated', variant: 'success' });
                }}
              >
                <ButtonText>Save</ButtonText>
              </Button>
            </SheetContent>
          </Sheet>
          <ToastContainer />
        </>
      );
    }
    await render(
      <ToastProvider>
        <Screen />
      </ToastProvider>
    );
    await run([{ label: 'Edit profile', action: 'press' }]);
    // The sheet itself, which an agent can dismiss as a person can, then what it holds. A
    // busy machine may take more than the frame a step waits to open it.
    await waitFor(() =>
      expect(agentSnapshot().map(({ kind, label }) => label ?? kind)).toEqual(['dialog', 'Save'])
    );
    const behind = await run([{ label: 'Work email', action: 'set', args: ['x'] }]);
    expect(behind.results[0]).toMatchObject({
      ok: false,
      error: '"Work email" is behind an open overlay; act on the overlay or close it first.',
    });

    // The save's toast is readable on any layer; the screen is reachable again.
    await run([{ label: 'Save', action: 'press' }]);
    expect(agentQuery('updated')).toMatchObject([
      { kind: 'status', label: 'Profile updated', state: { variant: 'success' } },
    ]);
    expect((await run([{ label: 'Work email', action: 'set', args: ['x'] }])).ok).toBe(true);
  });
});

describe('an open overlay', () => {
  // An agent reads what the overlay asks before it acts in it, and closes it the way a
  // person can: Android back or Escape.
  it('lists the sheet by its title and description, and dismisses it', async () => {
    const onOpenChange = jest.fn();
    function Screen() {
      const [open, setOpen] = useState(true);
      return (
        <Sheet
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next);
            setOpen(next);
          }}
        >
          <SheetContent>
            <SheetHeader title="Edit profile" description="What people see next to your name" />
            <Input aria-label="Display name" defaultValue="" />
          </SheetContent>
        </Sheet>
      );
    }
    await render(<Screen />);
    expect(agentSnapshot()[0]).toMatchObject({
      kind: 'dialog',
      label: 'Edit profile',
      actions: ['dismiss'],
      state: { description: 'What people see next to your name' },
    });
    expect((await run([{ label: 'Edit profile', action: 'dismiss' }])).ok).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(agentQuery('edit profile')).toEqual([]);
  });

  it('reads an alert dialog’s question; back and Escape close it, so dismiss does too', async () => {
    const onDelete = jest.fn();
    await render(
      <AlertDialog open onOpenChange={() => {}}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this firing log?</AlertDialogTitle>
          <AlertDialogDescription>The kiln notes go with it.</AlertDialogDescription>
          <AlertDialogAction onPress={onDelete} agentConfirm={false}>
            <ButtonText>Delete</ButtonText>
          </AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>
    );
    expect(agentQuery('firing log')).toMatchObject([
      {
        kind: 'dialog',
        label: 'Delete this firing log?',
        actions: ['dismiss'],
        state: { description: 'The kiln notes go with it.' },
      },
    ]);
  });

  // Overlays open in a window of their own, so the section they were opened from is not
  // part of their controls' names.
  it('starts its controls’ sections afresh', async () => {
    await render(
      <AgentSection label="Profile">
        <Sheet open onOpenChange={() => {}}>
          <SheetContent>
            <Button onPress={() => {}}>
              <ButtonText>Save</ButtonText>
            </Button>
          </SheetContent>
        </Sheet>
      </AgentSection>
    );
    expect(agentQuery('save')).toEqual([
      expect.not.objectContaining({ section: expect.anything() }),
    ]);
  });
});

describe('sections', () => {
  it('names nested sections outermost first, and skips one without a label', async () => {
    await render(
      <AgentSection label="Settings">
        <AgentSection label={undefined}>
          <AgentSection label="Email">
            <Switch aria-label="Weekly summary" checked onCheckedChange={() => {}} />
          </AgentSection>
        </AgentSection>
      </AgentSection>
    );
    expect(agentSnapshot()).toMatchObject([
      { label: 'Weekly summary', section: 'Settings > Email' },
    ]);
  });

  it('takes a sectioned list’s headings and a row’s title as sections', async () => {
    const onMute = jest.fn();
    const people = [
      { id: 'a', month: 'November', name: 'Ama Mensah' },
      { id: 'b', month: 'October', name: 'Kenji Mori' },
    ];
    await render(
      <SectionedList
        items={people}
        sectionOf={(person) => person.month}
        keyOf={(person) => person.id}
        renderItem={(person) => (
          <ListItem
            title={person.name}
            action={
              <Button onPress={() => onMute(person.id)}>
                <ButtonText>Mute</ButtonText>
              </Button>
            }
          />
        )}
      />
    );
    expect(agentSnapshot().map(({ section, label }) => `${section} > ${label}`)).toEqual([
      'November > Ama Mensah > Mute',
      'October > Kenji Mori > Mute',
    ]);
    expect((await run([{ label: 'Kenji Mori > Mute', action: 'press' }])).ok).toBe(true);
    expect(onMute).toHaveBeenCalledWith('b');
  });
});

describe('the rest of the library', () => {
  it('sets on/off controls to a state, not a flip', async () => {
    const onCheckedChange = jest.fn();
    await render(
      <>
        <Checkbox label="Accept the terms" onCheckedChange={onCheckedChange} />
        <Switch aria-label="Reminders" defaultChecked disabled />
      </>
    );
    await run([{ label: 'Accept the terms', action: 'set', args: [true] }]);
    const second = await run([{ label: 'Accept the terms', action: 'set', args: [true] }]);
    expect(second.ok).toBe(true);
    expect(second.results[0]).toMatchObject({ ok: true, unchanged: true });
    expect(onCheckedChange).toHaveBeenCalledTimes(1);
    expect(agentQuery('accept')[0]).toMatchObject({ kind: 'checkbox', state: { checked: true } });
    expect(
      (await run([{ label: 'Reminders', action: 'set', args: [false] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Reminders" is disabled.' });
    expect(
      (await run([{ label: 'Accept the terms', action: 'set', args: ['yes'] }])).results[0]
    ).toMatchObject({ ok: false, error: 'set takes true or false.' });
  });

  it('chooses in groups whose items name themselves', async () => {
    function Screen() {
      const [plan, setPlan] = useState('monthly');
      const [tab, setTab] = useState('all');
      return (
        <>
          <RadioGroup aria-label="Plan" value={plan} onValueChange={setPlan}>
            <RadioGroupItem value="monthly" label="Monthly" />
            <RadioGroupItem value="yearly" label="Yearly" />
            <RadioGroupItem value="lifetime" label="Lifetime" disabled />
          </RadioGroup>
          <Tabs aria-label="Bookings" defaultValue="all" value={tab} onValueChange={setTab}>
            <TabsList>
              <TabsTrigger value="all">
                <Text>All</Text>
              </TabsTrigger>
              <TabsTrigger value="past">
                <Text>Past</Text>
              </TabsTrigger>
            </TabsList>
          </Tabs>
          <ToggleGroup type="multiple" aria-label="Days" defaultValue={['tue']}>
            <ToggleGroupItem value="tue">
              <ToggleGroupItemText>Tue</ToggleGroupItemText>
            </ToggleGroupItem>
            <ToggleGroupItem value="thu">
              <ToggleGroupItemText>Thu</ToggleGroupItemText>
            </ToggleGroupItem>
          </ToggleGroup>
        </>
      );
    }
    await render(<Screen />);
    expect(agentQuery('plan')[0]).toMatchObject({
      kind: 'radio-group',
      actions: ['select'],
      state: {
        value: 'monthly',
        items: [
          { id: 'monthly', label: 'Monthly', selected: true },
          { id: 'yearly', label: 'Yearly' },
          { id: 'lifetime', label: 'Lifetime', disabled: true },
        ],
      },
    });
    const outcome = await run([
      { label: 'Plan', action: 'select', args: ['yearly'] },
      { label: 'Bookings', action: 'select', args: ['past'] },
      { label: 'Days', action: 'toggle', args: ['thu'] },
    ]);
    expect(outcome.ok).toBe(true);
    expect(outcome.results.map((result) => result.ok && result.state.value)).toEqual([
      'yearly',
      'past',
      ['tue', 'thu'],
    ]);
    expect(
      (await run([{ label: 'Plan', action: 'select', args: ['lifetime'] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Lifetime" is disabled.' });
  });

  it('opens accordion sections and disclosures', async () => {
    await render(
      <>
        <Accordion aria-label="Questions">
          <AccordionItem value="refunds">
            <AccordionTrigger>
              <Text>Can I get a refund?</Text>
            </AccordionTrigger>
            <AccordionContent>
              <Text>Within 14 days.</Text>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <Collapsible>
          <CollapsibleTrigger>
            <Text>Show fees</Text>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Text>No fees on transfers.</Text>
          </CollapsibleContent>
        </Collapsible>
      </>
    );
    await run([
      { label: 'Questions', action: 'toggle', args: ['refunds'] },
      { label: 'Show fees', action: 'set', args: [true] },
    ]);
    expect(screen.getByText('Within 14 days.')).toBeOnTheScreen();
    expect(screen.getByText('No fees on transfers.')).toBeOnTheScreen();
    expect(agentQuery('show fees')[0]).toMatchObject({ kind: 'disclosure', state: { open: true } });
  });

  it('opens a menu and presses its item, as a person does', async () => {
    const onArchive = jest.fn();
    await render(
      <DropdownMenu>
        <DropdownMenuTrigger>
          <Text>Order actions</Text>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onPress={onArchive}>
            <Text>Archive</Text>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
    const outcome = await run([
      { label: 'Order actions', action: 'press' },
      { label: 'Archive', action: 'press' },
    ]);
    expect(outcome.ok).toBe(true);
    expect(onArchive).toHaveBeenCalledTimes(1);
    expect(agentQuery('order actions')[0]).toMatchObject({ state: { expanded: false } });
  });

  it('opens a select field and picks an option', async () => {
    function Field() {
      const [group, setGroup] = useState('');
      return (
        <SelectField
          label="Group"
          value={group}
          onValueChange={setGroup}
          options={[
            { value: 'flat', label: 'Flatmates' },
            { value: 'trip', label: 'Lisbon trip' },
          ]}
        />
      );
    }
    await render(<Field />);
    const outcome = await run([
      { label: 'Group', action: 'press' },
      { label: 'Lisbon trip', action: 'press' },
    ]);
    expect(outcome.ok).toBe(true);
    expect(agentQuery('group')[0]).toMatchObject({
      kind: 'select',
      state: { value: 'Lisbon trip', expanded: false },
    });
  });

  it('presses a context menu’s trigger as a tap does, and opens its menu', async () => {
    const onOpenThread = jest.fn();
    const onOpenNote = jest.fn();
    await render(
      <>
        <ContextMenu>
          <ContextMenuTrigger onPress={onOpenThread}>
            <Text>Thread with Ines</Text>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem onPress={() => {}}>
              <Text>Mute</Text>
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
        <ContextMenu>
          <ContextMenuTrigger asChild>
            <Pressable onPress={onOpenNote}>
              <Text>Note from Ola</Text>
            </Pressable>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem onPress={() => {}}>
              <Text>Pin</Text>
            </ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </>
    );
    expect(agentQuery('thread with ines')[0]).toMatchObject({
      kind: 'context-menu',
      actions: ['open', 'press'],
    });
    expect(agentQuery('note from ola')[0]).toMatchObject({ actions: ['open', 'press'] });
    await run([
      { label: 'Thread with Ines', action: 'press' },
      { label: 'Note from Ola', action: 'press' },
    ]);
    expect(onOpenThread).toHaveBeenCalledTimes(1);
    expect(onOpenNote).toHaveBeenCalledTimes(1);
  });

  it('sets numbers and codes within what the field takes', async () => {
    const onComplete = jest.fn();
    await render(
      <>
        <NumericInput aria-label="Budget" defaultValue={2500} min={0} max={5000} />
        <OTPInput length={4} onComplete={onComplete} />
      </>
    );
    expect(
      (await run([{ label: 'Budget', action: 'set', args: [9000] }])).results[0]
    ).toMatchObject({
      ok: false,
      error: '"Budget" takes 0 to 5000.',
    });
    await run([
      { label: 'Budget', action: 'set', args: [3200] },
      { label: '4-digit verification code', action: 'set', args: ['1234'] },
    ]);
    expect(agentQuery('budget')[0]).toMatchObject({ kind: 'number-field', state: { value: 3200 } });
    // The number it holds, written as text: a no-op, said at once.
    expect(
      (await run([{ label: 'Budget', action: 'set', args: ['3200'] }])).results[0]
    ).toMatchObject({ ok: true, unchanged: true, state: { value: 3200 } });
    expect(onComplete).toHaveBeenCalledWith('1234');
    expect(
      (await run([{ label: '4-digit verification code', action: 'set', args: ['12a'] }])).results[0]
    ).toMatchObject({ ok: false, error: '"4-digit verification code" takes up to 4 digits.' });
  });

  it('leaves out a checkbox drawn for show, as a button with no handler', async () => {
    await render(
      <>
        <Checkbox checked aria-label="Drawn" />
        <Checkbox checked aria-label="Ash" onCheckedChange={() => {}} />
      </>
    );
    expect(agentSnapshot().map(({ label }) => label)).toEqual(['Ash']);
  });

  it('registers any pressable with a handler, and leaves stateful ones to their owners', async () => {
    const onPress = jest.fn();
    await render(
      <>
        <Pressable accessibilityLabel="Open the order" onPress={onPress} />
        <Pressable aria-label="Starred" aria-checked onPress={() => {}} />
        <Pressable accessibilityLabel="Decoration" />
      </>
    );
    expect(agentSnapshot().map(({ kind, label }) => `${kind}:${label}`)).toEqual([
      'button:Open the order',
    ]);
    await run([{ label: 'Open the order', action: 'press' }]);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe('reach', () => {
  it('keeps what AgentHidden wraps out of the snapshot', async () => {
    await render(
      <>
        <Button onPress={() => {}}>
          <ButtonText>Continue</ButtonText>
        </Button>
        <AgentHidden>
          <Input aria-label="Card number" />
          <Button onPress={() => {}}>
            <ButtonText>Pay</ButtonText>
          </Button>
        </AgentHidden>
      </>
    );
    expect(agentSnapshot().map(({ label }) => label)).toEqual(['Continue']);
  });

  it('hides a screen while it is out of view, as a tab a navigator keeps mounted', async () => {
    function Screen({ focused, name }: { focused: boolean; name: string }) {
      return (
        <AgentHidden hidden={!focused}>
          <Button onPress={() => {}}>
            <ButtonText>{name}</ButtonText>
          </Button>
        </AgentHidden>
      );
    }
    const { rerender } = await render(
      <>
        <Screen focused name="Settle up" />
        <Screen focused={false} name="New group" />
        <AgentHidden>
          <Screen focused name="Pay" />
        </AgentHidden>
      </>
    );
    expect(agentSnapshot().map(({ label }) => label)).toEqual(['Settle up']);
    await rerender(
      <>
        <Screen focused={false} name="Settle up" />
        <Screen focused name="New group" />
        <AgentHidden>
          <Screen focused name="Pay" />
        </AgentHidden>
      </>
    );
    expect(agentSnapshot().map(({ label }) => label)).toEqual(['New group']);
  });

  it('reads a chart’s values, and leaves a decorative one out', async () => {
    await render(
      <>
        <LineChart
          accessibilityLabel="Weekly sales"
          data={[
            { label: 'Mon', value: 3 },
            { label: 'Tue', value: 5 },
          ]}
          width={200}
        />
        <Sparkline accessibilityLabel="" data={[1, 2, 3]} />
      </>
    );
    expect(agentSnapshot()).toMatchObject([
      {
        kind: 'chart',
        label: 'Weekly sales',
        actions: [],
        state: {
          values: [
            { label: 'Mon', value: 3, text: '3' },
            { label: 'Tue', value: 5, text: '5' },
          ],
        },
      },
    ]);
  });
});

describe('pickers', () => {
  it('sets a date and a time the way the picker would take them', async () => {
    const onDate = jest.fn();
    const onTime = jest.fn();
    function Booking() {
      const [date, setDate] = useState<string | null>(null);
      const [time, setTime] = useState<string | null>(null);
      return (
        <>
          <DatePickerModal
            title="Check-in"
            open={false}
            onOpenChange={() => {}}
            value={date}
            onValueChange={(next) => {
              onDate(next);
              setDate(next);
            }}
            minDate="2026-12-01"
          />
          <TimePickerModal
            title="Arrival"
            open={false}
            onOpenChange={() => {}}
            value={time}
            onValueChange={(next) => {
              onTime(next);
              setTime(next);
            }}
            minuteStep={15}
          />
        </>
      );
    }
    await render(<Booking />);
    expect(
      (await run([{ label: 'Check-in', action: 'set', args: ['2026-11-30'] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Check-in" takes 2026-12-01 to any date.' });
    expect(
      (await run([{ label: 'Check-in', action: 'set', args: ['2026-02-30'] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Check-in" takes a date as YYYY-MM-DD.' });
    expect(
      (await run([{ label: 'Arrival', action: 'set', args: ['09:10'] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Arrival" takes minutes in steps of 15.' });
    await run([
      { label: 'Check-in', action: 'set', args: ['2026-12-04'] },
      { label: 'Arrival', action: 'set', args: ['09:15'] },
    ]);
    expect(onDate).toHaveBeenCalledWith('2026-12-04');
    expect(onTime).toHaveBeenCalledWith('09:15');
  });
});

describe('a picker with a trigger', () => {
  it('is one control to an agent, the field, not also a nameless button', async () => {
    await render(
      <DatePickerModal
        title="Spent on"
        open={false}
        onOpenChange={() => {}}
        value="2026-11-30"
        onValueChange={() => {}}
        trigger={<Text>Mon, 30 Nov 2026</Text>}
      />
    );
    expect(agentSnapshot().map(({ kind, label }) => [kind, label])).toEqual([
      ['date-field', 'Spent on'],
    ]);
  });
});

describe('an open picker', () => {
  it('takes a date inside its sheet, kept by its confirm button', async () => {
    const onValueChange = jest.fn();
    await render(
      <DatePickerModal
        title="Check-in"
        open
        onOpenChange={() => {}}
        value={null}
        onValueChange={onValueChange}
      />
    );
    const outcome = await run([
      { label: 'Check-in', action: 'set', args: ['2026-12-04'] },
      { label: 'Done', action: 'press' },
    ]);
    expect(outcome.ok).toBe(true);
    expect(onValueChange).toHaveBeenCalledWith('2026-12-04');
  });
});

describe('a guard', () => {
  afterEach(() => setAgentGuard(undefined));

  it('refuses or allows each step before it runs', async () => {
    const onDelete = jest.fn();
    const onKeep = jest.fn();
    setAgentGuard(async ({ label }) =>
      label?.startsWith('Delete') ? 'Ask the person before deleting.' : true
    );
    await render(
      <>
        <Button onPress={onDelete}>
          <ButtonText>Delete account</ButtonText>
        </Button>
        <Button onPress={onKeep}>
          <ButtonText>Keep account</ButtonText>
        </Button>
      </>
    );
    expect((await run([{ label: 'Delete account', action: 'press' }])).results[0]).toMatchObject({
      ok: false,
      error: 'Ask the person before deleting.',
    });
    expect((await run([{ label: 'Keep account', action: 'press' }])).ok).toBe(true);
    expect(onDelete).not.toHaveBeenCalled();
    expect(onKeep).toHaveBeenCalledTimes(1);
  });

  it('holds a control that needs a person until a guard approves it', async () => {
    const onDelete = jest.fn();
    const onBuy = jest.fn();
    const onArchive = jest.fn();
    await render(
      <>
        <Button variant="destructive" onPress={onDelete}>
          <ButtonText>Delete project</ButtonText>
        </Button>
        <Button agentConfirm="Charges $20 to your card" onPress={onBuy}>
          <ButtonText>Buy credits</ButtonText>
        </Button>
        <Button variant="destructive" agentConfirm={false} onPress={onArchive}>
          <ButtonText>Archive</ButtonText>
        </Button>
      </>
    );
    expect(agentQuery('Buy credits')[0]).toMatchObject({ confirm: 'Charges $20 to your card' });
    expect(agentQuery('Archive')[0]).not.toHaveProperty('confirm');

    // No guard: a step that needs a person is refused, and the rest run.
    expect((await run([{ label: 'Delete project', action: 'press' }])).results[0]).toMatchObject({
      ok: false,
      error: 'Waits for a person to approve "Delete project", and no guard can ask them.',
    });
    expect((await run([{ label: 'Archive', action: 'press' }])).ok).toBe(true);

    // A guard sees what it is approving.
    setAgentGuard(({ confirm }) => confirm === undefined || confirm.startsWith('Charges'));
    expect((await run([{ label: 'Buy credits', action: 'press' }])).ok).toBe(true);
    expect((await run([{ label: 'Delete project', action: 'press' }])).ok).toBe(false);
    expect(onDelete).not.toHaveBeenCalled();
    expect(onBuy).toHaveBeenCalledTimes(1);
    expect(onArchive).toHaveBeenCalledTimes(1);
  });

  it('tells a handler an agent made the change, and not a person', async () => {
    const seen: boolean[] = [];
    await render(
      <Switch
        aria-label="Weekly digest"
        checked={false}
        onCheckedChange={() => seen.push(isAgentActing())}
      />
    );
    await run([{ label: 'Weekly digest', action: 'set', args: [true] }]);
    await userEvent.setup().press(screen.getByRole('switch'));
    expect(seen).toEqual([true, false]);
  });
});

describe('closed places', () => {
  // Settings in three tabs, a section inside one of them, and fees behind a disclosure.
  function Settings({ onTab = () => {} }: { onTab?: (tab: string) => void }) {
    const [tab, setTab] = useState('profile');
    return (
      <>
        <Tabs
          aria-label="Settings"
          defaultValue="profile"
          value={tab}
          onValueChange={(next) => {
            setTab(next);
            onTab(next);
          }}
        >
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="billing">Billing</TabsTrigger>
            <TabsTrigger value="team">Team</TabsTrigger>
          </TabsList>
          <TabsContent value="profile">
            <Input aria-label="Display name" />
          </TabsContent>
          <TabsContent value="billing">
            <Input aria-label="Card name" />
            <Accordion aria-label="Billing help">
              <AccordionItem value="invoices">
                <AccordionTrigger>
                  <Text>Invoices</Text>
                </AccordionTrigger>
                <AccordionContent>
                  <Input aria-label="Invoice email" />
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </TabsContent>
          <TabsContent value="team">
            <Input aria-label="Team name" />
            <Input aria-label="Seats" />
          </TabsContent>
        </Tabs>
        <Collapsible>
          <CollapsibleTrigger>
            <Text>Show fees</Text>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <Input aria-label="Fee note" />
          </CollapsibleContent>
        </Collapsible>
      </>
    );
  }
  const selected = () => agentQuery('settings')[0]!.state.value;

  it('opens the one closed tab that holds the control, and says so', async () => {
    await render(<Settings />);
    const outcome = await run([{ label: 'Card name', action: 'set', args: ['Ana Lima'] }]);
    expect(outcome.results[0]).toMatchObject({
      ok: true,
      state: { value: 'Ana Lima' },
      opened: ['Settings > Billing'],
    });
    expect(selected()).toBe('billing');
    expect(screen.getByLabelText('Card name').props.value).toBe('Ana Lima');
  });

  it('looks inside a section within a tab, and behind a disclosure', async () => {
    await render(<Settings />);
    const invoices = await run([{ label: 'Invoice email', action: 'set', args: ['a@b.co'] }]);
    expect(invoices.results[0]).toMatchObject({
      ok: true,
      opened: ['Settings > Billing', 'Settings > Billing > Billing help > Invoices'],
    });
    const fees = await run([{ label: 'Fee note', action: 'set', args: ['None'] }]);
    expect(fees.results[0]).toMatchObject({ ok: true, opened: ['Show fees'] });
  });

  it('puts every place back when none holds the control', async () => {
    const onTab = jest.fn();
    await render(<Settings onTab={onTab} />);
    const outcome = await run([{ label: 'Coupon', action: 'set', args: ['X'] }]);
    expect(outcome.results[0]).toMatchObject({
      ok: false,
      error: expect.stringMatching(
        /^No control is labelled "Coupon"\. Looked behind \d+ closed places\.$/
      ),
    });
    expect(selected()).toBe('profile');
    // Each tab it opened was put back, the last move landing on the tab the person had.
    expect(onTab).toHaveBeenLastCalledWith('profile');
    expect(agentQuery('show fees')[0]).toMatchObject({ state: { open: false } });
  });

  it('stops looking and keeps the tab a person chose while it looked', async () => {
    let tapped = false;
    const onTab = jest.fn((tab: string) => {
      if (tab !== 'billing' || tapped) return;
      tapped = true;
      // The person taps Team while the look has Billing open.
      setTimeout(() => void fireEvent.press(screen.getByText('Team')), 0);
    });
    await render(<Settings onTab={onTab} />);
    const outcome = await run([{ label: 'Coupon', action: 'set', args: ['X'] }]);
    expect(outcome.results[0]).toMatchObject({
      ok: false,
      error: expect.stringContaining('the screen changed while the step looked'),
    });
    expect(selected()).toBe('team');
    // Billing by the look, Team by the person, and nothing after.
    expect(onTab.mock.calls).toEqual([['billing'], ['team']]);
  });

  it('looks behind 24 places at most, then fails without the 25th', async () => {
    const pages = Array.from({ length: 26 }, (_, index) => `page-${index}`);
    await render(
      <Tabs aria-label="Pages" defaultValue="page-0">
        <TabsList>
          {pages.map((page) => (
            <TabsTrigger key={page} value={page}>
              {page}
            </TabsTrigger>
          ))}
        </TabsList>
        {pages.map((page, index) => (
          <TabsContent key={page} value={page}>
            {/* A control in each tab, so each look ends as soon as its tab has mounted. */}
            <Input aria-label={index === 25 ? 'Last field' : `Field ${index}`} />
          </TabsContent>
        ))}
      </Tabs>
    );

    // The registry's clock runs at a quarter speed here, so its 3-second budget cannot end
    // the look before the count does on a loaded machine. This test is about the count.
    const now = Date.now.bind(Date);
    const start = now();
    const clock = jest.spyOn(Date, 'now').mockImplementation(() => start + (now() - start) / 4);
    let outcome: Awaited<ReturnType<typeof run>>;
    try {
      outcome = await run([{ label: 'Last field', action: 'set', args: ['x'] }]);
    } finally {
      clock.mockRestore();
    }
    expect(outcome.results[0]).toMatchObject({
      ok: false,
      error: expect.stringContaining('Looked behind 24 closed places.'),
    });
    expect(agentQuery('pages')[0]!.state.value).toBe('page-0');
  }, 30_000);

  it('names every place when more than one holds the control, and opens none', async () => {
    function Twice() {
      return (
        <Tabs aria-label="Accounts" defaultValue="home">
          <TabsList>
            <TabsTrigger value="home">Home</TabsTrigger>
            <TabsTrigger value="work">Work</TabsTrigger>
            <TabsTrigger value="shared">Shared</TabsTrigger>
          </TabsList>
          <TabsContent value="home">
            <Text>Pick an account</Text>
          </TabsContent>
          <TabsContent value="work">
            <Input aria-label="Email" />
          </TabsContent>
          <TabsContent value="shared">
            <Input aria-label="Email" />
          </TabsContent>
        </Tabs>
      );
    }
    await render(<Twice />);
    const outcome = await run([{ label: 'Email', action: 'set', args: ['x'] }]);
    expect(outcome.results[0]).toMatchObject({
      ok: false,
      error:
        '"Email" is behind 2 closed places: "Accounts > Work", "Accounts > Shared". Open one first.',
    });
    expect(agentQuery('accounts')[0]!.state.value).toBe('home');
    // Naming the place picks one, closed as it is.
    const named = await run([{ label: 'Shared > Email', action: 'set', args: ['x'] }]);
    expect(named.results[0]).toMatchObject({ ok: true, opened: ['Accounts > Shared'] });
  });

  it('asks the guard before each opening, and keeps a refused place closed', async () => {
    const asked: string[] = [];
    setAgentGuard(({ action, args }) => {
      asked.push(`${action} ${String(args[0])}`);
      return !(action === 'select' && args[0] === 'billing');
    });
    try {
      await render(<Settings />);
      const outcome = await run([{ label: 'Card name', action: 'set', args: ['Ana'] }]);
      expect(outcome.ok).toBe(false);
      expect(asked).toContain('select billing');
      expect(selected()).toBe('profile');
    } finally {
      setAgentGuard(undefined);
    }
  });

  it('keeps the look from subscribers: they hear only the place it opened', async () => {
    await render(<Settings />);
    const heard: AgentChange[] = [];
    const stop = agentSubscribe((change) => heard.push(change));
    try {
      await run([{ label: 'Seats', action: 'set', args: ['4'] }]);
      await new Promise((resolve) => setTimeout(resolve, 100));
    } finally {
      stop();
    }
    const added = heard.flatMap((change) => change.added.map((control) => control.label));
    expect(added).not.toContain('Card name');
    expect(added).toEqual(expect.arrayContaining(['Team name', 'Seats']));
  });

  it('tells the guard which openings are looks, and asks again for the one that stays', async () => {
    const asked: string[] = [];
    setAgentGuard(({ action, args, look }) => {
      asked.push(`${action} ${String(args[0])}${look ? ' look' : ''}`);
      return look === true;
    });
    try {
      await render(<Settings />);
      const outcome = await run([{ label: 'Card name', action: 'set', args: ['Ana'] }]);
      expect(outcome.results[0]).toMatchObject({
        ok: false,
        error: '"Card name" is behind "Settings > Billing", which the guard kept closed.',
      });
      expect(asked).toContain('select billing look');
      expect(asked).toContain('select billing');
      expect(selected()).toBe('profile');
    } finally {
      setAgentGuard(undefined);
    }
  });

  it('never opens a place for an expect, which only reads', async () => {
    const onTab = jest.fn();
    await render(<Settings onTab={onTab} />);
    const outcome = await run([{ label: 'Card name', action: 'expect', args: [{ value: '' }] }]);
    expect(outcome.results[0]).toMatchObject({
      ok: false,
      error: expect.stringMatching(/^No control is labelled "Card name"\./),
    });
    expect(onTab).not.toHaveBeenCalled();
  });

  it('names what a closed place holds after it, and opens it for a step that does', async () => {
    await render(<Settings />);
    const outcome = await run([
      { label: 'Billing > Card name', action: 'set', args: ['Ana Lima'] },
      { label: 'Show fees > Fee note', action: 'set', args: ['None'] },
    ]);
    expect(outcome.results.map((result) => result.ok && result.opened)).toEqual([
      ['Settings > Billing'],
      ['Show fees'],
    ]);
    expect(agentQuery('card name')[0]).toMatchObject({ section: 'Settings > Billing' });
    expect(agentQuery('fee note')[0]).toMatchObject({ section: 'Show fees' });
    // The look for the fee note opened only the place its step names, so the Billing tab
    // never unmounted and kept what the first step typed. The sections given may skip one.
    const skipped = await run([
      { label: 'Settings > Card name', action: 'expect', args: [{ value: 'Ana Lima' }] },
    ]);
    expect(skipped.ok).toBe(true);
  });

  it('ends the snapshot with the closed places, and a query finds them', async () => {
    await render(<Settings />);
    expect(agentSnapshot().at(-1)).toEqual({
      ref: 'closed',
      kind: 'closed',
      label: 'Closed places',
      actions: [],
      state: { places: ['Settings > Billing', 'Settings > Team', 'Show fees'] },
    });
    await run([{ label: 'Settings', action: 'select', args: ['billing'] }]);
    await waitFor(() =>
      expect(agentQuery('billing').at(-1)).toMatchObject({
        kind: 'closed',
        state: { places: ['Settings > Billing > Billing help > Invoices'] },
      })
    );
  });

  it('says what is on screen when a step names nothing', async () => {
    await render(<Settings />);
    const outcome = await run([{ label: 'Profile > Name', action: 'set', args: ['Ana'] }]);
    expect(outcome.results[0]).toMatchObject({
      ok: false,
      error: expect.stringContaining('On screen: "Settings > Profile > Display name".'),
    });
  });

  it('puts back an accordion that always keeps one section open', async () => {
    await render(
      <Accordion aria-label="Help" type="single" collapsible={false} defaultValue="shipping">
        <AccordionItem value="shipping">
          <AccordionTrigger>
            <Text>Shipping</Text>
          </AccordionTrigger>
          <AccordionContent>
            <Input aria-label="Postcode" />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="returns">
          <AccordionTrigger>
            <Text>Returns</Text>
          </AccordionTrigger>
          <AccordionContent>
            <Input aria-label="Order number" />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    );
    const outcome = await run([{ label: 'Coupon', action: 'set', args: ['X'] }]);
    expect(outcome.ok).toBe(false);
    // Opening Returns closed Shipping; reopening Shipping is the way back.
    expect(agentQuery('help')[0]!.state.value).toEqual(['shipping']);
  });
});

describe('screen text', () => {
  const lines = () => agentRead().sections.flatMap((part) => part.lines.map((line) => line.text));

  it('reads what a person sees, by section, each sentence once', async () => {
    const pending = 3;
    await render(
      <>
        <Text variant="heading">Account</Text>
        <AgentSection label="Balance">
          <Text>
            You have <Text className="font-bold">{pending}</Text> payments waiting.
          </Text>
          <Text aria-hidden>•</Text>
          <Text>
            Synced <Text aria-hidden>✓</Text>
          </Text>
        </AgentSection>
        <AgentHidden>
          <Text>Card ending 4242</Text>
        </AgentHidden>
        <Label>Pay from</Label>
        <Button onPress={() => {}}>
          <ButtonText>Pay now</ButtonText>
        </Button>
      </>
    );
    // Every part that draws words is read: Text, a Label, a button's text.
    const balance = {
      section: 'Balance',
      lines: [{ text: 'You have 3 payments waiting.' }, { text: 'Synced' }],
    };
    expect(agentRead()).toEqual({
      sections: [
        { lines: [{ text: 'Account', heading: true }, { text: 'Pay from' }, { text: 'Pay now' }] },
        balance,
      ],
    });
    expect(agentRead({ section: 'balance' })).toEqual({ sections: [balance] });
  });

  it('reads the words of a component inside a text, which draws its own', async () => {
    function Price({ amount }: { amount: number }) {
      return <Text>{`$${amount}`}</Text>;
    }
    await render(
      <Text>
        Total: <Price amount={42} />
      </Text>
    );
    expect(lines()).toEqual(['Total:', '$42']);
  });

  it('reads the words AgentText gives for what draws its own, and not its texts twice', async () => {
    await render(
      <>
        <Text>Revenue</Text>
        <AgentText text="Revenue rose 12% this quarter.">
          <Text>Q3</Text>
        </AgentText>
        <Text>Costs</Text>
      </>
    );
    expect(lines()).toEqual(['Revenue', 'Revenue rose 12% this quarter.', 'Costs']);
  });

  it('keeps a text in its place when it is hidden and shown again', async () => {
    function Screen() {
      const [hidden, setHidden] = useState(false);
      return (
        <>
          <AgentHidden hidden={hidden}>
            <Text>Inbox</Text>
          </AgentHidden>
          <Text>3 unread</Text>
          <Switch aria-label="Hide inbox" checked={hidden} onCheckedChange={setHidden} />
        </>
      );
    }
    await render(<Screen />);
    await run([{ label: 'Hide inbox', action: 'set', args: [true] }]);
    await waitFor(() => expect(lines()).toEqual(['3 unread']));
    await run([{ label: 'Hide inbox', action: 'set', args: [false] }]);
    await waitFor(() => expect(lines()).toEqual(['Inbox', '3 unread']));
  });

  it('reads the open sheet alone, and the screen again once it closes', async () => {
    function Screen() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <Text>Bookings</Text>
          <Button onPress={() => setOpen(true)}>
            <ButtonText>Edit profile</ButtonText>
          </Button>
          <Sheet open={open} onOpenChange={setOpen} label="Profile">
            <SheetContent>
              <Text>Your name shows on every booking.</Text>
            </SheetContent>
          </Sheet>
        </>
      );
    }
    await render(<Screen />);
    await run([{ label: 'Edit profile', action: 'press' }]);
    await waitFor(() => expect(lines()).toEqual(['Your name shows on every booking.']));
    await run([{ label: 'Profile', action: 'dismiss' }]);
    await waitFor(() => expect(lines()).toEqual(['Bookings', 'Edit profile']));
  });

  it('stops at the first line that does not fit, and says how much it left out', async () => {
    const paragraph = 'A line of terms and conditions that goes on for a while. '.repeat(10);
    await render(
      <>
        {Array.from({ length: 12 }, (_, at) => (
          <Text key={at}>{`${at + 1}. ${at === 8 ? 'Short.' : paragraph}`}</Text>
        ))}
      </>
    );
    const { more } = agentRead();
    const kept = lines();
    expect(kept.reduce((size, line) => size + line.length, 0)).toBeLessThanOrEqual(4000);
    // The lines kept are the first ones, in order: a short line further down is not
    // picked out of the ones left behind.
    expect(kept.map((line) => line.split('.')[0])).toEqual(
      Array.from({ length: kept.length }, (_, at) => String(at + 1))
    );
    expect(kept).not.toContain('9. Short.');
    expect(kept.length + (more ?? 0)).toBe(12);
  });

  it('shortens a single line longer than the cap rather than return nothing', async () => {
    await render(<Text>{'word '.repeat(1200)}</Text>);
    const result = agentRead();
    const [only] = lines();
    expect(only).toHaveLength(4000);
    expect(only!.endsWith('…')).toBe(true);
    expect(result.more).toBeUndefined();
  });
});

describe('bridge hardening regressions', () => {
  it('gives agentPressEvent mouse-compatible fields and working preventDefault/stopPropagation', () => {
    const event = agentPressEvent() as unknown as {
      button: number;
      metaKey: boolean;
      altKey: boolean;
      ctrlKey: boolean;
      shiftKey: boolean;
      currentTarget: { target?: string };
      defaultPrevented: boolean;
      isDefaultPrevented: () => boolean;
      isPropagationStopped: () => boolean;
      preventDefault: () => void;
      stopPropagation: () => void;
    };
    expect(event.button).toBe(0);
    expect(event.metaKey).toBe(false);
    expect(event.altKey).toBe(false);
    expect(event.ctrlKey).toBe(false);
    expect(event.shiftKey).toBe(false);
    expect(event.currentTarget).toEqual({});
    expect(event.defaultPrevented).toBe(false);
    expect(event.isDefaultPrevented()).toBe(false);
    expect(event.isPropagationStopped()).toBe(false);
    event.preventDefault();
    event.stopPropagation();
    expect(event.defaultPrevented).toBe(true);
    expect(event.isDefaultPrevented()).toBe(true);
    expect(event.isPropagationStopped()).toBe(true);
  });

  it('activates web onClick links (like Expo Router Link asChild) without double-firing onPress', async () => {
    const originalOS = Platform.OS;
    Object.defineProperty(Platform, 'OS', { value: 'web', configurable: true });
    try {
      const navigated = jest.fn();
      const callerPress = jest.fn();
      // Mirrors Expo Router's BaseExpoRouterLink + useLinkToPathProps on web:
      // `...rest` overwrites `onPress` with callerPress while `onClick` runs callerPress + linkTo.
      const linkClick = (e: {
        defaultPrevented?: boolean;
        button?: number;
        metaKey?: boolean;
        altKey?: boolean;
        ctrlKey?: boolean;
        shiftKey?: boolean;
        currentTarget?: { target?: string };
        preventDefault: () => void;
      }) => {
        callerPress(e);
        if (
          !e.defaultPrevented &&
          'button' in e &&
          !e.metaKey &&
          !e.altKey &&
          !e.ctrlKey &&
          !e.shiftKey &&
          (e.button == null || e.button === 0) &&
          [undefined, null, '', 'self'].includes(e.currentTarget?.target)
        ) {
          e.preventDefault();
          navigated('/forgot-password');
        }
      };
      const WebPressable = Pressable as React.ComponentType<Record<string, unknown>>;
      await render(
        <>
          <WebPressable
            href="/forgot-password"
            role="link"
            onPress={callerPress}
            onClick={linkClick}
          >
            <Text>Forgot password?</Text>
          </WebPressable>
          <WebPressable role="link" onClick={linkClick}>
            <Text>Create an account</Text>
          </WebPressable>
        </>
      );
      expect((await run([{ label: 'Forgot password?', action: 'press' }])).ok).toBe(true);
      expect(callerPress).toHaveBeenCalledTimes(1);
      expect(navigated).toHaveBeenCalledTimes(1);
      expect(navigated).toHaveBeenCalledWith('/forgot-password');

      expect((await run([{ label: 'Create an account', action: 'press' }])).ok).toBe(true);
      expect(navigated).toHaveBeenCalledTimes(2);
    } finally {
      Object.defineProperty(Platform, 'OS', { value: originalOS, configurable: true });
    }
  });

  it('respects aria-disabled on Pressable', async () => {
    const onPress = jest.fn();
    await render(
      <Pressable aria-disabled onPress={onPress}>
        <Text>Locked</Text>
      </Pressable>
    );
    const outcome = await run([{ label: 'Locked', action: 'press' }]);
    expect(outcome.ok).toBe(false);
    expect(outcome.results[0]).toMatchObject({ ok: false, error: '"Locked" is disabled.' });
    expect(onPress).not.toHaveBeenCalled();
  });

  it('rejects empty, whitespace, and boolean inputs in parseAgentNumber', () => {
    expect(parseAgentNumber(42)).toBe(42);
    expect(parseAgentNumber('42')).toBe(42);
    expect(parseAgentNumber('0')).toBe(0);
    expect(Number.isNaN(parseAgentNumber(''))).toBe(true);
    expect(Number.isNaN(parseAgentNumber('   '))).toBe(true);
    expect(Number.isNaN(parseAgentNumber(false))).toBe(true);
    expect(Number.isNaN(parseAgentNumber(true))).toBe(true);
    expect(Number.isNaN(parseAgentNumber(null))).toBe(true);
  });

  it('refuses missing/nullish text field set args and treats coerced same value as unchanged', async () => {
    const onChangeText = jest.fn();
    await render(<Input aria-label="Code" value="42" onChangeText={onChangeText} />);
    expect((await run([{ label: 'Code', action: 'set', args: [] }])).ok).toBe(false);
    expect((await run([{ label: 'Code', action: 'set', args: [null] }])).ok).toBe(false);
    const same = await run([{ label: 'Code', action: 'set', args: [42] }]);
    expect(same.ok).toBe(true);
    expect(same.results[0]).toMatchObject({ ok: true, unchanged: true });
    expect(onChangeText).not.toHaveBeenCalled();
  });

  it('suspends OverlayHost layer when wrapped in AgentHidden', async () => {
    function Screen({ hidden }: { hidden: boolean }) {
      return (
        <>
          <AgentHidden hidden={hidden}>
            <Sheet open onOpenChange={() => {}} label="Old sheet">
              <SheetContent>
                <Button onPress={() => {}}>
                  <ButtonText>Sheet button</ButtonText>
                </Button>
              </SheetContent>
            </Sheet>
          </AgentHidden>
          <Button onPress={() => {}}>
            <ButtonText>Active route button</ButtonText>
          </Button>
        </>
      );
    }
    const { rerender } = await render(<Screen hidden={false} />);
    expect(agentSnapshot().map((c) => c.label)).not.toContain('Active route button');
    await rerender(<Screen hidden />);
    expect(agentSnapshot().map((c) => c.label)).toContain('Active route button');
  });

  it('registers PopoverTrigger (asChild and plain) and PopoverClose for agents', async () => {
    const onOpenChange = jest.fn();
    await render(
      <>
        <Popover onOpenChange={onOpenChange}>
          <PopoverTrigger asChild>
            <Button>
              <ButtonText>Info</ButtonText>
            </Button>
          </PopoverTrigger>
          <PopoverContent>
            <PopoverClose>
              <Text>Got it</Text>
            </PopoverClose>
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger>
            <Text>Plain trigger</Text>
          </PopoverTrigger>
          <PopoverContent>
            <Text>Body</Text>
          </PopoverContent>
        </Popover>
      </>
    );
    expect(agentSnapshot().map((c) => c.label)).toEqual(['Info', 'Plain trigger']);
    expect((await run([{ label: 'Info', action: 'press' }])).ok).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it('hides closed AlertDialogContent (native/overlay) and isolates open overlay AlertDialog', async () => {
    const onConfirm = jest.fn();
    function Screen({ open }: { open: boolean }) {
      return (
        <>
          <Button onPress={() => {}}>
            <ButtonText>Background action</ButtonText>
          </Button>
          <AlertDialog open={open} onOpenChange={() => {}}>
            <AlertDialogContent presentation="overlay">
              <AlertDialogTitle>Delete item?</AlertDialogTitle>
              <AlertDialogDescription>Cannot be undone.</AlertDialogDescription>
              <AlertDialogAction variant="destructive" asChild onPress={onConfirm}>
                <Button>
                  <ButtonText>Delete</ButtonText>
                </Button>
              </AlertDialogAction>
            </AlertDialogContent>
          </AlertDialog>
        </>
      );
    }
    const { rerender } = await render(<Screen open={false} />);
    expect(agentSnapshot().map((c) => c.label)).toEqual(['Background action']);
    await rerender(<Screen open />);
    const labels = agentSnapshot().map((c) => c.label);
    expect(labels).toContain('Delete');
    expect(labels).not.toContain('Background action');
    expect(agentSnapshot().find((c) => c.label === 'Delete')?.confirm).toBe('Delete');
  });

  it('hides closed CollapsibleContent with forceMount from agents', async () => {
    await render(
      <Collapsible defaultOpen={false}>
        <CollapsibleTrigger>
          <Text>More</Text>
        </CollapsibleTrigger>
        <CollapsibleContent forceMount>
          <Button onPress={() => {}}>
            <ButtonText>Hidden inner</ButtonText>
          </Button>
        </CollapsibleContent>
      </Collapsible>
    );
    expect(agentQuery('Hidden inner')).toEqual([]);
  });

  it('refuses disabled DropdownMenuTrigger, MenubarTrigger, and ContextMenuTrigger.open', async () => {
    await render(
      <>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button disabled>
              <ButtonText>Actions</ButtonText>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onPress={() => {}}>Edit</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger disabled>File</MenubarTrigger>
            <MenubarContent>
              <MenubarItem onPress={() => {}}>New</MenubarItem>
            </MenubarContent>
          </MenubarMenu>
        </Menubar>
        <ContextMenu>
          <ContextMenuTrigger disabled>
            <Text>Row</Text>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <ContextMenuItem onPress={() => {}}>Copy</ContextMenuItem>
          </ContextMenuContent>
        </ContextMenu>
      </>
    );
    expect((await run([{ label: 'Actions', action: 'press' }])).ok).toBe(false);
    expect((await run([{ label: 'File', action: 'press' }])).ok).toBe(false);
    expect((await run([{ label: 'Row', action: 'open' }])).ok).toBe(false);
  });

  it('respects readOnly on Input, Textarea, NumericInput, and SearchField', async () => {
    const onChange = jest.fn();
    await render(
      <>
        <Input aria-label="Readonly input" value="abc" readOnly onChangeText={onChange} />
        <Textarea aria-label="Readonly area" value="def" readOnly onChangeText={onChange} />
        <NumericInput aria-label="Readonly num" value={5} readOnly onValueChange={onChange} />
        <SearchField placeholder="Readonly search" value="q" readOnly onChangeText={onChange} />
      </>
    );
    expect((await run([{ label: 'Readonly input', action: 'set', args: ['x'] }])).ok).toBe(false);
    expect((await run([{ label: 'Readonly area', action: 'set', args: ['x'] }])).ok).toBe(false);
    expect((await run([{ label: 'Readonly num', action: 'set', args: [9] }])).ok).toBe(false);
    expect(agentQuery('Clear search')).toEqual([]);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('hides off-screen Carousel slides from agents', async () => {
    await render(
      <Carousel
        label="Featured"
        slides={[
          { id: 's1', label: 'Slide 1' },
          { id: 's2', label: 'Slide 2' },
        ]}
        renderSlide={(slide) => (
          <Button onPress={() => {}}>
            <ButtonText>{`Open ${slide.label}`}</ButtonText>
          </Button>
        )}
      />
    );
    expect(agentQuery('Open Slide 1')).toHaveLength(1);
    expect(agentQuery('Open Slide 2')).toEqual([]);
  });

  it('does not duplicate Toast action/dismiss buttons in the agent snapshot', async () => {
    function ShowToast() {
      const { toast } = useToast();
      return (
        <Button
          onPress={() =>
            toast({
              title: 'Saved',
              action: { label: 'Undo', onPress: () => {} },
            })
          }
        >
          <ButtonText>Trigger toast</ButtonText>
        </Button>
      );
    }
    await render(
      <ToastProvider>
        <ShowToast />
        <ToastContainer />
      </ToastProvider>
    );
    await run([{ label: 'Trigger toast', action: 'press' }]);
    await waitFor(() => expect(agentQuery('Saved')).toHaveLength(1));
    expect(agentQuery('Undo')).toEqual([]);
    expect(agentQuery('Dismiss')).toEqual([]);
  });

  it('hides TimePickerModal wheel buttons and refuses set(null) while picking', async () => {
    await render(<TimePickerModal open onOpenChange={() => {}} value="09:30" title="Reminder" />);
    const labels = agentSnapshot().map((c) => c.label);
    expect(labels).not.toContain('00');
    expect(labels).not.toContain('AM');
    const clear = await run([{ label: 'Reminder', action: 'set', args: [null] }]);
    expect(clear.ok).toBe(false);
    expect(clear.results[0]).toMatchObject({
      ok: false,
      error: '"Reminder" cannot be cleared while picking.',
    });
  });

  it('omits dismiss on ConfirmActionSheet while an async action is pending', async () => {
    let finish!: () => void;
    await render(
      <ConfirmActionSheet
        open
        onOpenChange={() => {}}
        title="Remove card"
        confirmLabel="Remove"
        destructive={false}
        onConfirm={() => new Promise<void>((resolve) => (finish = resolve))}
      />
    );
    expect(agentQuery('Remove card')[0]?.actions).toEqual(['dismiss']);
    const pending = run([{ label: 'Remove', action: 'press' }]);
    await waitFor(() => expect(agentQuery('Remove card')[0]?.actions).toEqual([]));
    finish();
    await pending;
  });

  it('marks destructive FAB with agentConfirm', async () => {
    await render(<FAB variant="destructive" label="Delete draft" onPress={() => {}} />);
    const outcome = await run([{ label: 'Delete draft', action: 'press' }]);
    expect(outcome.ok).toBe(false);
    expect(outcome.results[0]).toMatchObject({
      ok: false,
      error: expect.stringMatching(/approve "Delete draft"/),
    });
  });
});
