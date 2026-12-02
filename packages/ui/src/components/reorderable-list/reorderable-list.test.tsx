import { useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { runAgent } from '../../test/agent';
import { agentQuery } from '../../core/agent-registry';
import { Text } from '../text';
import { ReorderableList } from './reorderable-list';

const SHELF = [
  { id: 'bowl', label: 'Bowl' },
  { id: 'mug', label: 'Mug' },
  { id: 'vase', label: 'Vase' },
];

function Shelf({ disabled = false }: { disabled?: boolean }) {
  const [items, setItems] = useState(SHELF);
  return (
    <ReorderableList
      label="Kiln order"
      items={items}
      disabled={disabled}
      onReorder={(order) => setItems(order.map((id) => SHELF.find((item) => item.id === id)!))}
      renderItem={(item) => <Text>{item.label}</Text>}
    />
  );
}

const grip = (label: string) => screen.getByLabelText(`Reorder ${label}`);
const order = () => screen.getAllByText(/^(Bowl|Mug|Vase)$/).map((node) => node.props.children);

describe('ReorderableList', () => {
  it('names each grip and offers only the moves a row can make', async () => {
    await render(<Shelf />);
    expect(grip('Bowl').props).toMatchObject({
      accessibilityRole: 'button',
      accessibilityHint: 'Position 1 of 3. Drag, or use the move actions.',
      accessibilityActions: [{ name: 'moveDown', label: 'Move down' }],
    });
    expect(grip('Mug').props.accessibilityActions).toHaveLength(2);
    expect(grip('Vase').props.accessibilityActions).toEqual([{ name: 'moveUp', label: 'Move up' }]);
  });

  it('moves a row with the reader’s actions and says where it landed', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    try {
      await render(<Shelf />);
      await fireEvent(grip('Bowl'), 'accessibilityAction', {
        nativeEvent: { actionName: 'moveDown' },
      });
      expect(order()).toEqual(['Mug', 'Bowl', 'Vase']);
      expect(announce).toHaveBeenLastCalledWith('Bowl, position 2 of 3');
      expect(grip('Bowl').props.accessibilityHint).toMatch(/^Position 2 of 3/);
    } finally {
      announce.mockRestore();
    }
  });

  it('is moved by an agent to an index, and refuses one out of range', async () => {
    await render(<Shelf />);
    expect(agentQuery('kiln')[0]).toMatchObject({
      kind: 'reorderable-list',
      actions: ['move'],
      state: { order: [{ id: 'bowl' }, { id: 'mug' }, { id: 'vase' }] },
    });
    expect(
      (await runAgent([{ label: 'Kiln order', action: 'move', args: ['vase', 3] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Kiln order" takes an index from 0 to 2.' });
    await runAgent([{ label: 'Kiln order', action: 'move', args: ['vase', 0] }]);
    expect(order()).toEqual(['Vase', 'Bowl', 'Mug']);
  });

  it('stays put while disabled', async () => {
    await render(<Shelf disabled />);
    await fireEvent(grip('Bowl'), 'accessibilityAction', {
      nativeEvent: { actionName: 'moveDown' },
    });
    expect(order()).toEqual(['Bowl', 'Mug', 'Vase']);
    expect(agentQuery('kiln')[0]).toMatchObject({ actions: [], state: { disabled: true } });
  });
});
