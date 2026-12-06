import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { act, fireEvent, render, screen } from '../../test/render';
import { runAgent } from '../../test/agent';
import { agentQuery, agentSnapshot } from '../../core/agent-registry';
import { Autocomplete } from './autocomplete';

const CITIES = [
  { id: 'lis', label: 'Lisbon', description: 'Portugal' },
  { id: 'lyo', label: 'Lyon', description: 'France' },
  { id: 'mal', label: 'Málaga', description: 'Spain' },
  { id: 'lju', label: 'Ljubljana', description: 'Slovenia', disabled: true },
  { id: 'lon', label: 'London' },
  { id: 'lug', label: 'Lugano' },
  { id: 'luc', label: 'Lucca' },
  { id: 'lux', label: 'Luxembourg' },
];

const field = () => screen.getByLabelText('City');

describe('Autocomplete', () => {
  it('narrows suggestions as the person types, ignoring case and accents', async () => {
    await render(<Autocomplete label="City" options={CITIES} />);
    expect(screen.queryByText('Lisbon')).toBeNull();

    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), 'MALA');
    expect(screen.getByText('Málaga')).toBeOnTheScreen();
    expect(screen.queryByText('Lisbon')).toBeNull();
    expect(field().props['aria-expanded']).toBe(true);
  });

  it('shows at most six suggestions, and says when nothing matches', async () => {
    await render(<Autocomplete label="City" options={CITIES} emptyText="No cities match" />);
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), 'l');
    expect(screen.getAllByRole('option')).toHaveLength(6);
    await fireEvent.changeText(field(), 'zzz');
    expect(screen.getByText('No cities match')).toBeOnTheScreen();
  });

  it('fills the field with a chosen option, and un-chooses it when the text changes', async () => {
    const onValueChange = jest.fn();
    await render(<Autocomplete label="City" options={CITIES} onValueChange={onValueChange} />);
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), 'lis');
    await fireEvent.press(screen.getByText('Lisbon'));

    expect(onValueChange).toHaveBeenLastCalledWith('lis');
    expect(field().props.value).toBe('Lisbon');
    expect(screen.queryByRole('option')).toBeNull();

    await fireEvent.changeText(field(), 'Lisbo');
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });

  it('will not choose a disabled option', async () => {
    const onValueChange = jest.fn();
    await render(<Autocomplete label="City" options={CITIES} onValueChange={onValueChange} />);
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), 'lju');
    await fireEvent.press(screen.getByText('Ljubljana'));
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('tells a screen reader how many suggestions there are', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    jest.useFakeTimers();
    try {
      await render(<Autocomplete label="City" options={CITIES} />);
      await fireEvent(field(), 'focus');
      await fireEvent.changeText(field(), 'ly');
      await act(() => jest.advanceTimersByTime(500));
      expect(announce).toHaveBeenLastCalledWith('1 suggestion');
    } finally {
      jest.useRealTimers();
      announce.mockRestore();
    }
  });

  // No timer: a press on a suggestion keeps the field focused, so a blur is the person
  // leaving the field, and the list closes with it.
  it('closes as the field loses focus', async () => {
    await render(<Autocomplete label="City" options={CITIES} />);
    await fireEvent(field(), 'focus');
    await fireEvent.changeText(field(), 'lu');
    expect(screen.getAllByRole('option').length).toBeGreaterThan(0);
    await fireEvent(field(), 'blur');
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('types as its field needs, such as an email with no capital', async () => {
    await render(
      <Autocomplete
        label="Who is this with?"
        options={[]}
        autoCapitalize="none"
        inputMode="email"
        maxLength={255}
      />
    );
    expect(screen.getByRole('combobox', { name: 'Who is this with?' }).props).toMatchObject({
      autoCapitalize: 'none',
      inputMode: 'email',
      maxLength: 255,
    });
  });

  it('refuses an agent the length the keyboard is held to', async () => {
    await render(<Autocomplete label="Code" options={[]} maxLength={4} />);
    expect(
      (await runAgent([{ label: 'Code', action: 'set', args: ['12345'] }])).results[0]
    ).toMatchObject({
      ok: false,
      error: '"Code" takes at most 4 characters.',
    });
  });

  it('registers once, as a combobox an agent types into and chooses from', async () => {
    const onValueChange = jest.fn();
    await render(<Autocomplete label="City" options={CITIES} onValueChange={onValueChange} />);
    expect(agentSnapshot().map(({ kind, label }) => `${kind}:${label}`)).toEqual(['combobox:City']);

    const typed = await runAgent([{ label: 'City', action: 'set', args: ['lu'] }]);
    expect(typed.results[0]).toMatchObject({
      ok: true,
      state: {
        text: 'lu',
        expanded: true,
        suggestions: [{ id: 'lug' }, { id: 'luc' }, { id: 'lux' }],
      },
    });

    expect(
      (await runAgent([{ label: 'City', action: 'select', args: ['lju'] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Ljubljana" is disabled.' });
    expect((await runAgent([{ label: 'City', action: 'select', args: ['par'] }])).ok).toBe(false);
    await runAgent([{ label: 'City', action: 'select', args: ['lon'] }]);
    expect(onValueChange).toHaveBeenLastCalledWith('lon');
    onValueChange.mockClear();
    expect(
      (await runAgent([{ label: 'City', action: 'select', args: ['lon'] }])).results[0]
    ).toMatchObject({ ok: true, unchanged: true });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(agentQuery('city')[0]).toMatchObject({
      state: { text: 'London', value: { id: 'lon', label: 'London' }, expanded: false },
    });
  });

  it('shows the option an owner sets from outside, and clears with it', async () => {
    const view = await render(<Autocomplete label="City" options={[]} value="lis" />);
    expect(field().props.value).toBe('');
    // The options arrive after the value, as from a request.
    await view.rerender(<Autocomplete label="City" options={CITIES} value="lis" />);
    expect(field().props.value).toBe('Lisbon');
    await view.rerender(<Autocomplete label="City" options={CITIES} value="lyo" />);
    expect(field().props.value).toBe('Lyon');
    await view.rerender(<Autocomplete label="City" options={CITIES} value={null} />);
    expect(field().props.value).toBe('');
  });

  it('keeps what the person typed when typing un-chooses the owner’s option', async () => {
    function Owned() {
      const [value, setValue] = useState<string | null>('lis');
      return <Autocomplete label="City" options={CITIES} value={value} onValueChange={setValue} />;
    }
    await render(<Owned />);
    await fireEvent.changeText(field(), 'Lisbo');
    expect(field().props.value).toBe('Lisbo');
  });
});
