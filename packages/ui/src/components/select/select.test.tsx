import { createRef, useEffect, useState, type Ref } from 'react';
import { Dimensions, StyleSheet, type MeasureOnSuccessCallback } from 'react-native';
import * as SelectPrimitive from '@rn-primitives/select';
import { act, render, screen, userEvent, within } from '../../test/render';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  type SelectOption,
  type SelectTriggerRef,
} from './select';

const FRUITS = ['Apple', 'Banana', 'Cherry'];
const REGIONS = Array.from({ length: 20 }, (_, index) => `Region ${index + 1}`);

function Fruits({
  initial,
  onValueChange,
  items = FRUITS,
  searchable,
}: {
  initial?: string;
  onValueChange?: (option: SelectOption | undefined) => void;
  items?: string[];
  searchable?: boolean;
}) {
  const [value, setValue] = useState<SelectOption | undefined>(
    initial ? { value: initial, label: initial } : undefined
  );
  return (
    <Select
      value={value}
      onValueChange={(option) => {
        setValue(option);
        onValueChange?.(option);
      }}
    >
      <SelectTrigger accessibilityLabel="Fruit">
        <SelectValue placeholder="Pick a fruit" />
      </SelectTrigger>
      <SelectContent searchable={searchable}>
        {items.map((item) => (
          <SelectItem key={item} label={item} value={item} />
        ))}
      </SelectContent>
    </Select>
  );
}

async function open() {
  await userEvent.setup().press(screen.getByLabelText('Fruit'));
}

describe('Select on a phone', () => {
  it('opens as a sheet from the bottom edge, not a popover at the trigger', async () => {
    await render(<Fruits />);
    await open();
    const sheet = screen.getByTestId('select-sheet');
    const style = StyleSheet.flatten(sheet.props.style);
    // Not placed against the trigger, as the popover is.
    expect(style.top).toBeUndefined();
    expect(style.left).toBeUndefined();
    // Clear of the home indicator.
    expect(style.paddingBottom).toBeGreaterThanOrEqual(34);
  });

  it('marks the chosen row with a check and a selected state', async () => {
    await render(<Fruits initial="Banana" />);
    await open();
    const chosen = screen.getByRole('option', { name: 'Banana' });
    expect(chosen).toBeSelected();
    expect(within(chosen).getByTestId('check-glyph', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Apple' })).not.toBeSelected();
  });

  it('keeps the chosen row at the weight of the others, so the list does not reflow', async () => {
    await render(<Fruits initial="Banana" />);
    await open();
    const label = (name: string) =>
      within(screen.getByRole('option', { name })).getByText(name).props.className;
    expect(label('Banana')).toBe(label('Apple'));
  });

  it('reports the choice and closes', async () => {
    const onValueChange = jest.fn();
    await render(<Fruits onValueChange={onValueChange} />);
    await open();
    await userEvent.setup().press(screen.getByRole('option', { name: 'Cherry' }));
    expect(onValueChange).toHaveBeenCalledWith(expect.objectContaining({ value: 'Cherry' }));
    expect(screen.queryByTestId('select-sheet')).toBeNull();
  });

  it('draws its chevron as a glyph', async () => {
    await render(<Fruits />);
    // Decorative, so hidden from screen readers; the query has to look at hidden elements.
    const chevron = screen.getByTestId('select-chevron', { includeHiddenElements: true });
    expect(
      within(chevron).getByTestId('chevron-glyph', { includeHiddenElements: true })
    ).toBeTruthy();
  });
});

describe('Select search', () => {
  it('offers search on a long list and filters it as you type', async () => {
    await render(<Fruits items={REGIONS} />);
    await open();
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Search'), 'Region 1');
    // Region 1 and Region 10 to 19.
    expect(screen.getAllByRole('option')).toHaveLength(11);
    await user.clear(screen.getByLabelText('Search'));
    await user.type(screen.getByLabelText('Search'), 'nothing like this');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
    expect(screen.getByText('No results')).toBeOnTheScreen();
  });

  it('leaves a short list without a search field', async () => {
    await render(<Fruits />);
    await open();
    expect(screen.queryByLabelText('Search')).toBeNull();
  });

  it('can be asked for search on a short list', async () => {
    await render(<Fruits searchable />);
    await open();
    expect(screen.getByLabelText('Search')).toBeOnTheScreen();
  });
});

describe('a class on SelectContent', () => {
  function Styled({ trigger }: { trigger?: Ref<SelectTriggerRef> }) {
    return (
      <Select>
        <SelectTrigger ref={trigger} accessibilityLabel="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent testID="panel" className="rounded-[3px] p-[13px]">
          <SelectItem label="Apple" value="Apple" />
        </SelectContent>
      </Select>
    );
  }
  const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

  it("beats the sheet's top corners and padding on a phone", async () => {
    await render(<Styled />);
    await open();
    const style = flat(screen.getByTestId('select-sheet').props.style);
    // The sheet rounds only its top corners, so `rounded-*` has to clear those too.
    expect(style.borderTopLeftRadius).toBeUndefined();
    expect(style.borderTopRightRadius).toBeUndefined();
    expect(style.paddingTop).toBeUndefined();
    expect(style.borderWidth).toBeGreaterThan(0);
  });

  it("beats the popover's radius on a tablet", async () => {
    const phone = Dimensions.get('window');
    const tablet = { ...phone, width: 1024, height: 1366 };
    Dimensions.set({ window: tablet, screen: tablet });
    try {
      const trigger = createRef<SelectTriggerRef>();
      await render(<Styled trigger={trigger} />);
      // The primitive places the list from the trigger's measured position, and the test
      // renderer's `measure` never calls back, so without this the list never renders.
      const node = trigger.current as {
        measure: (callback: MeasureOnSuccessCallback) => void;
      } | null;
      if (node) node.measure = (callback) => callback(0, 0, 200, 40, 0, 0);
      await open();
      const style = flat(screen.getByTestId('panel').props.style);
      expect(style.borderRadius).toBeUndefined();
      expect(style.borderWidth).toBeGreaterThan(0);
    } finally {
      await act(() => Dimensions.set({ window: phone, screen: phone }));
    }
  });
});

describe('Select value', () => {
  it('shows the placeholder, muted, when controlled with nothing chosen', async () => {
    await render(
      <Select value={null} onValueChange={jest.fn()}>
        <SelectTrigger accessibilityLabel="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem label="Apple" value="apple" />
        </SelectContent>
      </Select>
    );
    const value = screen.getByTestId('select-value');
    expect(value).toHaveTextContent('Pick a fruit');
    expect(value.props.className).toContain('text-muted-foreground');
  });

  it("reports the chosen item's label when the primitive reports the value as the label", async () => {
    // The web primitive calls back with `{ value, label: value }`; the root looks the label
    // up from the items, which this stands in for on native.
    const onValueChange = jest.fn();
    const probe: { root?: ReturnType<typeof SelectPrimitive.useRootContext> } = {};
    function Probe() {
      const root = SelectPrimitive.useRootContext();
      useEffect(() => {
        probe.root = root;
      });
      return null;
    }
    await render(
      <Select onValueChange={onValueChange}>
        <Probe />
        <SelectTrigger accessibilityLabel="Fruit">
          <SelectValue placeholder="Pick a fruit" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem label="Cherry" value="cherry" />
        </SelectContent>
      </Select>
    );
    await open();
    await act(() => probe.root?.onValueChange({ value: 'cherry', label: 'cherry' }));
    expect(onValueChange).toHaveBeenCalledWith({ value: 'cherry', label: 'Cherry' });
  });
});
