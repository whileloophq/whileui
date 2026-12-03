import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { runAgent } from '../../test/agent';
import { agentQuery } from '../../core/agent-registry';
import { TokenInput, type TokenInputProps } from './token-input';

function Tags(props: Partial<TokenInputProps>) {
  const [tags, setTags] = useState<string[]>(['stoneware']);
  return (
    <TokenInput
      label="Tags"
      placeholder="Add a tag"
      value={tags}
      onValueChange={setTags}
      suggestions={['Celadon', 'Raku', 'Porcelain']}
      {...props}
    />
  );
}

const field = () => screen.getByRole('combobox', { name: 'Tags' });
const tokens = () => (agentQuery('tags')[0]!.state as { tokens: string[] }).tokens;

describe('TokenInput', () => {
  it('adds on Return and on a comma, once each, and says so', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    try {
      await render(<Tags />);
      await fireEvent.changeText(field(), 'wheel');
      await fireEvent(field(), 'submitEditing');
      await fireEvent.changeText(field(), 'glaze,');
      expect(tokens()).toEqual(['stoneware', 'wheel', 'glaze']);
      expect(field().props.value).toBe('');
      expect(announce).toHaveBeenLastCalledWith('Added glaze');

      await fireEvent.changeText(field(), 'Wheel');
      await fireEvent(field(), 'submitEditing');
      expect(tokens()).toEqual(['stoneware', 'wheel', 'glaze']);
      expect(announce).toHaveBeenLastCalledWith('Wheel is already added');
    } finally {
      announce.mockRestore();
    }
  });

  it('removes with a token’s button, or with Backspace in the empty field', async () => {
    await render(<Tags />);
    await fireEvent.changeText(field(), 'wheel');
    await fireEvent(field(), 'submitEditing');
    await fireEvent.press(screen.getByRole('button', { name: 'Remove stoneware' }));
    expect(tokens()).toEqual(['wheel']);
    await fireEvent(field(), 'keyPress', { nativeEvent: { key: 'Backspace' } });
    expect(tokens()).toEqual([]);
  });

  it('suggests what is not added yet, and takes only suggestions when asked', async () => {
    await render(<Tags allowCustom={false} />);
    await fireEvent.changeText(field(), 'r');
    expect(screen.getByRole('option', { name: 'Raku' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('option', { name: 'Raku' }));
    expect(tokens()).toEqual(['stoneware', 'Raku']);

    await fireEvent.changeText(field(), 'ra');
    expect(screen.queryByRole('option', { name: 'Raku' })).toBeNull();
    await fireEvent.changeText(field(), 'terracotta');
    await fireEvent(field(), 'submitEditing');
    expect(tokens()).toEqual(['stoneware', 'Raku']);
  });

  it('stops adding at maxTokens', async () => {
    await render(<Tags maxTokens={2} />);
    await fireEvent.changeText(field(), 'wheel,');
    await fireEvent.changeText(field(), 'glaze,');
    expect(tokens()).toEqual(['stoneware', 'wheel']);
  });

  it('stops taking text at maxTokens, says so, and still takes Backspace', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    try {
      await render(<Tags maxTokens={2} />);
      await fireEvent.changeText(field(), 'wheel');
      await fireEvent(field(), 'submitEditing');
      expect(announce).toHaveBeenLastCalledWith('Added wheel. The limit of 2 is reached');

      // Typing at the limit leaves the field empty: no text is held only to be dropped.
      expect(field().props.maxLength).toBe(0);
      await fireEvent.changeText(field(), 'g');
      expect(field().props.value).toBe('');
      expect(screen.queryByRole('option')).toBeNull();

      await fireEvent(field(), 'keyPress', { nativeEvent: { key: 'Backspace' } });
      expect(tokens()).toEqual(['stoneware']);
      expect(field().props.maxLength).toBeUndefined();
    } finally {
      announce.mockRestore();
    }
  });

  it('is set whole by an agent, and refuses what a person could not add', async () => {
    await render(<Tags allowCustom={false} maxTokens={3} />);
    expect((await runAgent([{ label: 'Tags', action: 'set', args: ['celadon', 'Raku'] }])).ok).toBe(
      true
    );
    expect(tokens()).toEqual(['Celadon', 'Raku']);
    const refused = await runAgent([{ label: 'Tags', action: 'set', args: ['Bisque'] }]);
    expect(refused.results[0]).toMatchObject({
      ok: false,
      error: '"Tags" takes only its suggestions: Celadon, Raku, Porcelain.',
    });
    expect(
      (await runAgent([{ label: 'Tags', action: 'set', args: ['Raku', 'raku'] }])).results[0]
    ).toMatchObject({ ok: false, error: 'Each token can be added once.' });
  });
});
