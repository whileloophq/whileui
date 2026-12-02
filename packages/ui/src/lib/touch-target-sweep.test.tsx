import type { ReactElement } from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, userEvent, within } from '../test/render';
import { Text } from '../components/text';
import { Button, ButtonText } from '../components/button/button';
import { Toggle, ToggleText } from '../components/toggle/toggle';
import { ToggleGroup, ToggleGroupItem, ToggleGroupItemText } from '../components/toggle-group';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/select/select';
import { Menubar, MenubarMenu, MenubarTrigger } from '../components/menubar/menubar';
import { SegmentedControl, SegmentedControlItem } from '../components/segmented-control';
import { Tabs, TabsList, TabsTrigger } from '../components/tabs/tabs';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogFooter,
  AlertDialogTitle,
} from '../components/alert-dialog/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/dropdown-menu/dropdown-menu';
import { NumericInput } from '../components/numeric-input/numeric-input';
import { DataRow, DataRowLabel } from '../components/data-row/data-row';
import { Pagination } from '../components/pagination/pagination';
import { Toast } from '../components/toast/toast';
import { Checkbox } from '../components/checkbox/checkbox';
import { RadioGroup, RadioGroupItem } from '../components/radio-group/radio-group';
import { Switch } from '../components/switch/switch';
import { PlanToggle } from '../blocks/commerce/plan-toggle';
import { Chat } from '../blocks/chat/chat';
import { DatePickerModal } from '../blocks/datepicker/datepicker-modal';
import { DateRangePickerModal } from '../blocks/datepicker/date-range-picker-modal';
import { TimePickerModal } from '../blocks/datepicker/time-picker-modal';
import { ConfirmActionSheet } from '../blocks/layout/confirm-action-sheet';
import { DrawerMenu } from '../blocks/navigation/drawer-menu';
import { Header, HeaderBackButton } from '../blocks/navigation/header';
import { TabBar } from '../blocks/navigation/tab-bar';
import { FloatingBottomNav } from '../blocks/navigation/floating-bottom-nav';
import { TOUCH_MINIMUM } from './recipes';

/**
 * Every pressable control whose height comes from a token, measured against the native
 * touch minimum in `docs/architecture.md` > Accessibility and input: 44pt on iOS, 48dp on
 * Android. A control keeps its visual height and reaches the minimum with `hitSlop`, from
 * `controlHitSlop` beside the control recipe or `touchHitSlop` beside any other token
 * height, so the effective height is its own height plus the slop above and below. A
 * control sized by what it holds (a checkbox around its box) counts its tallest child.
 * Controls that only render inside an open overlay are rendered open and measured there.
 *
 * Not measured here:
 * - Heights set only by classes, which Jest does not resolve: SearchField's clear button
 *   (`h-6` and 12 of slop), the Toast and Sheet close buttons (`h-11` and 2), the
 *   Accordion trigger (`py-4` around its text) and BottomNav's items (`py-2` around an
 *   icon and a label).
 * - ListItem, whose height is its padding around its text: a pressable row with only a
 *   title is about 36. Reaching 48 there means a minimum height, which is a design change.
 * - DialogClose, CollapsibleTrigger and Header's `leftAction`, which draw whatever the
 *   caller gives them.
 */
const MEASURED = [
  'Button sm',
  'Button default',
  'Button lg',
  'Button icon',
  'Toggle sm',
  'Toggle default',
  'Toggle lg',
  'ToggleGroup sm',
  'ToggleGroup default',
  'ToggleGroup lg',
  'SelectTrigger',
  'MenubarTrigger',
  'PlanToggle segment 1',
  'PlanToggle segment 2',
  'SegmentedControl item',
  'TabsTrigger',
  'AlertDialogAction',
  'AlertDialogCancel',
  'MenuSheetItem',
  'NumericInput stepper',
  'NumericInput compact stepper',
  'DataRow',
  'DataRow compact',
  'Pagination previous',
  'Pagination next',
  'Toast action',
  'Checkbox',
  'RadioGroupItem',
  'Switch',
  'Chat send',
  'Chat suggestion',
  'DatePickerModal trigger',
  'DatePickerModal confirm',
  'DateRangePickerModal trigger',
  'DateRangePickerModal confirm',
  'TimePickerModal trigger',
  'TimePickerModal confirm',
  'TimePickerModal wheel item',
  'ConfirmActionSheet confirm',
  'ConfirmActionSheet cancel',
  'DrawerMenu row',
  'Header action',
  'HeaderBackButton',
  'TabBar item',
  'FloatingBottomNav item',
  'SelectItem',
];

type Host = ReturnType<typeof screen.getByRole>;

function ownHeight(node: Host) {
  const style = StyleSheet.flatten(node.props.style) ?? {};
  return Number(style.height ?? style.minHeight ?? 0);
}

function effectiveHeight(element: Host) {
  const children = element.children.filter((child): child is Host => typeof child !== 'string');
  const height = Math.max(ownHeight(element), ...children.map(ownHeight));
  const slop = element.props.hitSlop;
  const vertical = typeof slop === 'number' ? slop * 2 : (slop?.top ?? 0) + (slop?.bottom ?? 0);
  return height + vertical;
}

/** The pressable a piece of text sits in, for controls hidden from accessibility queries. */
function pressableAround(node: Host) {
  let current: Host | null = node;
  while (current && !current.props.onResponderRelease) current = current.parent as Host | null;
  if (!current) throw new Error('No pressable around this node');
  return current;
}

const SIZES = ['sm', 'default', 'lg'] as const;
const noop = () => {};

interface Scene {
  ui: ReactElement;
  /** Opens what needs opening and returns each control to measure by its sweep name. */
  collect: () => Promise<[string, Host][]> | [string, Host][];
}

const SCENES: Scene[] = [
  {
    ui: (
      <Select>
        <SelectTrigger accessibilityLabel="Country">
          <SelectValue placeholder="Pick a country" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem label="Portugal" value="pt" />
        </SelectContent>
      </Select>
    ),
    collect: async () => {
      await userEvent.setup().press(screen.getByLabelText('Country'));
      return [['SelectItem', screen.getByRole('option', { name: 'Portugal' })]];
    },
  },
  {
    ui: (
      <>
        {SIZES.map((size) => (
          <Button key={size} size={size} onPress={noop} testID={`Button ${size}`}>
            <ButtonText>{size}</ButtonText>
          </Button>
        ))}
        <Button size="icon" onPress={noop} accessibilityLabel="Add" testID="Button icon" />
        {SIZES.map((size) => (
          <Toggle key={size} size={size} accessibilityLabel="Bold" testID={`Toggle ${size}`}>
            <ToggleText>B</ToggleText>
          </Toggle>
        ))}
        {SIZES.map((size) => (
          <ToggleGroup key={size} type="single" size={size} value="a" onValueChange={noop}>
            <ToggleGroupItem value="a" testID={`ToggleGroup ${size}`}>
              <ToggleGroupItemText>A</ToggleGroupItemText>
            </ToggleGroupItem>
          </ToggleGroup>
        ))}
        <Select>
          <SelectTrigger accessibilityLabel="Fruit" testID="SelectTrigger">
            <SelectValue placeholder="Pick a fruit" />
          </SelectTrigger>
        </Select>
        <Menubar>
          <MenubarMenu>
            <MenubarTrigger testID="MenubarTrigger">File</MenubarTrigger>
          </MenubarMenu>
        </Menubar>
        <PlanToggle value="monthly" onValueChange={noop} testID="PlanToggle" />
        <SegmentedControl value="day" onValueChange={noop}>
          <SegmentedControlItem value="day" testID="SegmentedControl item">
            Day
          </SegmentedControlItem>
        </SegmentedControl>
      </>
    ),
    collect: () => [
      ...[
        ...SIZES.flatMap((size) => [`Button ${size}`, `Toggle ${size}`, `ToggleGroup ${size}`]),
        'Button icon',
        'SelectTrigger',
        'MenubarTrigger',
        'SegmentedControl item',
      ].map((id): [string, Host] => [id, screen.getByTestId(id)]),
      // PlanToggle's segments are its own; measure each one inside it.
      ...within(screen.getByTestId('PlanToggle'))
        .getAllByRole(/button|radio/)
        .map((segment, index): [string, Host] => [`PlanToggle segment ${index + 1}`, segment]),
    ],
  },
  {
    ui: (
      <>
        <Tabs defaultValue="week">
          <TabsList>
            <TabsTrigger value="week" testID="TabsTrigger">
              <Text>Week</Text>
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <NumericInput showSteppers defaultValue={2} accessibilityLabel="Guests" />
        <NumericInput showSteppers size="compact" defaultValue={2} accessibilityLabel="Rooms" />
        <DataRow onPress={noop} testID="DataRow">
          <DataRowLabel>Storage</DataRowLabel>
        </DataRow>
        <DataRow size="compact" onPress={noop} testID="DataRow compact">
          <DataRowLabel>Storage</DataRowLabel>
        </DataRow>
        <Pagination page={2} totalPages={4} onPageChange={noop} />
        <Toast
          toast={{
            id: 'archived',
            title: 'Archived',
            duration: 0,
            action: { label: 'Undo', onPress: noop },
          }}
          onDismiss={noop}
        />
        <Checkbox accessibilityLabel="Remember me" />
        <RadioGroup value="email" onValueChange={noop}>
          <RadioGroupItem value="email" accessibilityLabel="Email" />
        </RadioGroup>
        <Switch accessibilityLabel="Notifications" />
        <Header
          title="Inbox"
          leftAction={<HeaderBackButton onPress={noop} />}
          rightActions={[
            { key: 'search', icon: <Text>S</Text>, onPress: noop, accessibilityLabel: 'Search' },
          ]}
        />
        <TabBar items={[{ key: 'all', label: 'All' }]} value="all" onValueChange={noop} />
        <FloatingBottomNav
          items={[{ key: 'home', label: 'Home', icon: <Text>H</Text> }]}
          value="home"
          onValueChange={noop}
        />
      </>
    ),
    collect: () => {
      const [decrease] = screen.getAllByRole('button', { name: 'Decrease value' });
      const [, compactDecrease] = screen.getAllByRole('button', { name: 'Decrease value' });
      return [
        ['TabsTrigger', screen.getByTestId('TabsTrigger')],
        ['NumericInput stepper', decrease!],
        ['NumericInput compact stepper', compactDecrease!],
        ['DataRow', screen.getByTestId('DataRow')],
        ['DataRow compact', screen.getByTestId('DataRow compact')],
        ['Pagination previous', screen.getByRole('button', { name: 'Previous page' })],
        ['Pagination next', screen.getByRole('button', { name: 'Next page' })],
        ['Toast action', screen.getByRole('button', { name: 'Undo' })],
        ['Checkbox', screen.getByRole('checkbox', { name: 'Remember me' })],
        ['RadioGroupItem', screen.getByRole('radio', { name: 'Email' })],
        ['Switch', screen.getByRole('switch', { name: 'Notifications' })],
        ['Header action', screen.getByRole('button', { name: 'Search' })],
        ['HeaderBackButton', screen.getByRole('button', { name: 'Back' })],
        ['TabBar item', screen.getByRole('tab', { name: 'All' })],
        ['FloatingBottomNav item', screen.getByRole('tab', { name: 'Home' })],
      ];
    },
  },
  {
    ui: (
      <AlertDialog open onOpenChange={noop}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this item?</AlertDialogTitle>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep</AlertDialogCancel>
            <AlertDialogAction>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    ),
    collect: () => [
      ['AlertDialogAction', screen.getByRole('button', { name: 'Delete' })],
      ['AlertDialogCancel', screen.getByRole('button', { name: 'Keep' })],
    ],
  },
  {
    // DropdownMenu, ContextMenu and Menubar all draw their items with `MenuSheetItem`.
    ui: (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>
            <ButtonText>Menu</ButtonText>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem onPress={noop}>
            <Text>Settings</Text>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    collect: async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Menu' }));
      return [['MenuSheetItem', screen.getByRole('menuitem', { name: 'Settings' })]];
    },
  },
  {
    ui: (
      <Chat
        messages={[]}
        value="Hello"
        onChangeText={noop}
        onSend={noop}
        suggestions={['Plan a trip']}
      />
    ),
    collect: () => [
      ['Chat send', screen.getByRole('button', { name: 'Send message' })],
      ['Chat suggestion', screen.getByRole('button', { name: 'Suggestion: Plan a trip' })],
    ],
  },
  {
    ui: (
      <DatePickerModal
        open
        value="2026-01-15"
        onOpenChange={noop}
        onValueChange={noop}
        confirmLabel="Done"
        trigger={<Text>Choose a day</Text>}
      />
    ),
    collect: () => [
      ['DatePickerModal trigger', screen.getByRole('button', { name: 'Choose a day' })],
      ['DatePickerModal confirm', screen.getByRole('button', { name: 'Done' })],
    ],
  },
  {
    ui: (
      <DateRangePickerModal
        open
        value={{ start: '2026-01-15', end: '2026-01-18' }}
        onOpenChange={noop}
        onValueChange={noop}
        confirmLabel="Done"
        trigger={<Text>Choose dates</Text>}
      />
    ),
    collect: () => [
      ['DateRangePickerModal trigger', screen.getByRole('button', { name: 'Choose dates' })],
      ['DateRangePickerModal confirm', screen.getByRole('button', { name: 'Done' })],
    ],
  },
  {
    ui: (
      <TimePickerModal
        open
        value="09:05"
        hourCycle="h23"
        onOpenChange={noop}
        onValueChange={noop}
        confirmLabel="Done"
        trigger={<Text>Choose a time</Text>}
      />
    ),
    collect: () => [
      ['TimePickerModal trigger', screen.getByRole('button', { name: 'Choose a time' })],
      ['TimePickerModal confirm', screen.getByRole('button', { name: 'Done' })],
      // The wheels are hidden from assistive tech, which sets the time another way.
      [
        'TimePickerModal wheel item',
        pressableAround(screen.getAllByText('09', { includeHiddenElements: true })[0]!),
      ],
    ],
  },
  {
    ui: (
      <ConfirmActionSheet
        open
        onOpenChange={noop}
        title="Delete project?"
        confirmLabel="Delete"
        cancelLabel="Keep"
        onConfirm={noop}
      />
    ),
    collect: () => [
      ['ConfirmActionSheet confirm', screen.getByRole('button', { name: 'Delete' })],
      ['ConfirmActionSheet cancel', screen.getByRole('button', { name: 'Keep' })],
    ],
  },
  {
    ui: (
      <DrawerMenu
        open
        onOpenChange={noop}
        sections={[{ items: [{ key: 'history', label: 'History' }] }]}
      />
    ),
    collect: () => [['DrawerMenu row', screen.getByRole('button', { name: 'History' })]],
  },
];

describe('token-sized controls reach the touch minimum', () => {
  it('measures every control it renders', async () => {
    const measured: Record<string, number> = {};
    for (const scene of SCENES) {
      const view = await render(scene.ui);
      for (const [id, element] of await scene.collect()) measured[id] = effectiveHeight(element);
      await view.unmount();
    }

    expect(Object.keys(measured).sort()).toEqual([...MEASURED].sort());
    const short = Object.entries(measured)
      .filter(([, height]) => height < TOUCH_MINIMUM)
      .map(([id, height]) => `${id}: ${height}`);
    expect(short).toEqual([]);
  });
});
