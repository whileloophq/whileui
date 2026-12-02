import { fireEvent, render, screen } from '../../test/render';
import { runAgent } from '../../test/agent';
import { agentQuery, agentSnapshot } from '../../core/agent-registry';
import { Rating } from './rating';

const control = (name: string) => screen.getByLabelText(name);

describe('Rating', () => {
  it('is one adjustable control that says how many stars', async () => {
    await render(<Rating label="Rate this class" defaultValue={3} />);
    expect(control('Rate this class').props).toMatchObject({
      accessible: true,
      accessibilityRole: 'adjustable',
      'aria-valuenow': 3,
      'aria-valuetext': '3 of 5 stars',
    });
  });

  it('takes a tap on a star, and a reader’s swipes, within its bounds', async () => {
    const onValueChange = jest.fn();
    await render(<Rating label="Rate this class" onValueChange={onValueChange} />);
    expect(control('Rate this class').props['aria-valuetext']).toBe('Not rated');

    const stars = screen.getAllByText('★', { includeHiddenElements: true });
    await fireEvent.press(stars[3]!);
    expect(onValueChange).toHaveBeenLastCalledWith(4);

    const adjust = (actionName: string) =>
      fireEvent(control('Rate this class'), 'accessibilityAction', { nativeEvent: { actionName } });
    await adjust('increment');
    await adjust('increment');
    expect(control('Rate this class').props['aria-valuenow']).toBe(5);
    expect(onValueChange).toHaveBeenCalledTimes(2);
  });

  it('shows a read-only average as an image named by it', async () => {
    await render(<Rating label="Average rating" value={4.5} readOnly size="sm" />);
    expect(screen.getByLabelText('Average rating: 4.5 of 5 stars').props.accessibilityRole).toBe(
      'image'
    );
    expect(agentSnapshot()).toMatchObject([
      { kind: 'rating', actions: [], state: { value: 4.5, readOnly: true } },
    ]);
  });

  it('is rated by an agent with a whole number, and refuses anything else', async () => {
    const onValueChange = jest.fn();
    await render(<Rating label="Rate this class" onValueChange={onValueChange} />);
    expect(
      (await runAgent([{ label: 'Rate this class', action: 'set', args: [3.5] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Rate this class" takes a whole number from 0 to 5.' });
    await runAgent([{ label: 'Rate this class', action: 'set', args: [4] }]);
    expect(onValueChange).toHaveBeenCalledWith(4);
    expect(agentQuery('rate')[0]).toMatchObject({ state: { value: 4, max: 5 } });
  });

  it('refuses taps while disabled', async () => {
    const onValueChange = jest.fn();
    await render(<Rating label="Rate this class" disabled onValueChange={onValueChange} />);
    await fireEvent(control('Rate this class'), 'accessibilityAction', {
      nativeEvent: { actionName: 'increment' },
    });
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
