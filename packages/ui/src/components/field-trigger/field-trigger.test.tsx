import { StyleSheet } from 'react-native';
import { agentQuery } from '../../core/agent-registry';
import { useDisclosure } from '../../behavior/disclosure';
import { runAgent } from '../../test/agent';
import { fireEvent, render, screen } from '../../test/render';
import { FormField } from '../form-field/form-field';
import { Text } from '../text';
import { FieldTrigger } from './field-trigger';

function SplitMethod() {
  const split = useDisclosure({ label: 'Split' });
  return (
    <>
      <FieldTrigger
        {...split.getTriggerProps()}
        value="Equally"
        description="3 people · $14.17 each"
      />
      {split.open ? <Text>Split editor</Text> : null}
    </>
  );
}

// Three hand-built copies in a consuming app had drifted from the fields beside them:
// another radius, another fill, and opacity for a press.
describe('FieldTrigger', () => {
  it('is named by what it shows, and opens what it controls', async () => {
    await render(<SplitMethod />);
    await fireEvent.press(screen.getByRole('button', { name: /Equally/, expanded: false }));
    expect(screen.getByText('Split editor')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: /Equally/, expanded: true })).toBeOnTheScreen();
  });

  it('registers once with agents, as the disclosure', async () => {
    await render(<SplitMethod />);
    expect(agentQuery('split').map((control) => control.kind)).toEqual(['disclosure']);
    expect((await runAgent([{ label: 'Split', action: 'set', args: [true] }])).ok).toBe(true);
    expect(screen.getByText('Split editor')).toBeOnTheScreen();
  });

  it('draws the field: its radius and border, and the placeholder while empty', async () => {
    await render(<FieldTrigger onPress={() => {}} placeholder="Pick a group" />);
    const trigger = screen.getByRole('button', { name: 'Pick a group' });
    const style = StyleSheet.flatten(trigger.props.style);
    expect(style.borderRadius).toBeGreaterThan(0);
    expect(style.borderWidth).toBeGreaterThan(0);
    expect(trigger.props.className).toContain('active:bg-state-pressed');
  });

  it('takes disabled and invalid from its FormField', async () => {
    await render(
      <FormField disabled invalid>
        <FieldTrigger onPress={() => {}} value="Equally" />
      </FormField>
    );
    const trigger = screen.getByRole('button', { name: 'Equally' });
    expect(trigger.props['aria-disabled'] ?? trigger.props.accessibilityState?.disabled).toBe(true);
    expect(trigger.props.className).toContain('border-destructive');
  });
});
