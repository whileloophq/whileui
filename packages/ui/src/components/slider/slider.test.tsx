import { useState } from 'react';
import { fireEvent, render, screen } from '../../test/render';
import { runAgent } from '../../test/agent';
import { agentQuery } from '../../core/agent-registry';
import { RangeSlider, Slider } from './slider';

const thumb = (name: string) => screen.getByLabelText(name);
const adjust = (name: string, actionName: 'increment' | 'decrement') =>
  fireEvent(thumb(name), 'accessibilityAction', { nativeEvent: { actionName } });

describe('Slider', () => {
  it('is one adjustable control that says its value, as the formatter words it', async () => {
    await render(
      <Slider label="Volume" defaultValue={40} formatValue={(value) => `${value} percent`} />
    );
    expect(thumb('Volume').props).toMatchObject({
      accessible: true,
      accessibilityRole: 'adjustable',
      'aria-valuemin': 0,
      'aria-valuemax': 100,
      'aria-valuenow': 40,
      'aria-valuetext': '40 percent',
    });
  });

  it('steps with the screen reader’s actions and stops at its bounds', async () => {
    const onValueChange = jest.fn();
    const onValueCommit = jest.fn();
    await render(
      <Slider
        label="Radius"
        defaultValue={9}
        min={0}
        max={10}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
      />
    );
    await adjust('Radius', 'increment');
    expect(thumb('Radius').props['aria-valuenow']).toBe(10);
    await adjust('Radius', 'increment');
    expect(thumb('Radius').props['aria-valuenow']).toBe(10);
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(onValueCommit).toHaveBeenLastCalledWith(10);
  });

  it('snaps to a fractional step without floating-point drift', async () => {
    await render(<Slider label="Weight" defaultValue={0.3} min={0} max={1} step={0.1} />);
    await adjust('Weight', 'increment');
    expect(thumb('Weight').props['aria-valuenow']).toBe(0.4);
  });

  it('holds the owner’s value when controlled', async () => {
    function Owned() {
      const [value, setValue] = useState(20);
      return <Slider label="Budget" value={value} onValueChange={(next) => setValue(next * 2)} />;
    }
    await render(<Owned />);
    await adjust('Budget', 'increment');
    expect(thumb('Budget').props['aria-valuenow']).toBe(42);
  });

  it('refuses to move while disabled', async () => {
    const onValueChange = jest.fn();
    await render(<Slider label="Locked" disabled onValueChange={onValueChange} />);
    await adjust('Locked', 'increment');
    expect(onValueChange).not.toHaveBeenCalled();
    expect(thumb('Locked').props['aria-disabled']).toBe(true);
  });

  it('is set by an agent to a value on its grid, and refuses one off it', async () => {
    const onValueCommit = jest.fn();
    await render(<Slider label="Tip" min={0} max={30} step={5} onValueCommit={onValueCommit} />);
    expect(agentQuery('tip')[0]).toMatchObject({
      kind: 'slider',
      actions: ['set'],
      state: { value: 0, min: 0, max: 30, step: 5 },
    });
    expect(
      (await runAgent([{ label: 'Tip', action: 'set', args: [12] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Tip" takes a value from 0 to 30 in steps of 5.' });
    expect((await runAgent([{ label: 'Tip', action: 'set', args: [40] }])).ok).toBe(false);
    expect((await runAgent([{ label: 'Tip', action: 'set', args: [15] }])).ok).toBe(true);
    expect(onValueCommit).toHaveBeenCalledWith(15);
    expect(thumb('Tip').props['aria-valuenow']).toBe(15);
  });
});

describe('RangeSlider', () => {
  it('names both thumbs and keeps the low one from passing the high one', async () => {
    await render(<RangeSlider label="Price" defaultValue={[40, 41]} />);
    expect(thumb('Price, lowest').props['aria-valuenow']).toBe(40);
    await adjust('Price, lowest', 'increment');
    await adjust('Price, lowest', 'increment');
    expect(thumb('Price, lowest').props['aria-valuenow']).toBe(41);
    expect(thumb('Price, highest').props['aria-valuenow']).toBe(41);
  });

  it('takes both ends from an agent, lowest first', async () => {
    const onValueCommit = jest.fn();
    await render(<RangeSlider label="Hours" min={6} max={22} onValueCommit={onValueCommit} />);
    expect(
      (await runAgent([{ label: 'Hours', action: 'set', args: [18, 9] }])).results[0]
    ).toMatchObject({
      ok: false,
      error: '"Hours" takes 2 values from 6 to 22 in steps of 1, lowest first.',
    });
    await runAgent([{ label: 'Hours', action: 'set', args: [9, 18] }]);
    expect(onValueCommit).toHaveBeenCalledWith([9, 18]);
    expect(agentQuery('hours')[0]).toMatchObject({ state: { value: [9, 18], text: '9 – 18' } });
  });
});
