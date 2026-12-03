import { useEffect } from 'react';
import { Text } from 'react-native';
import { render, screen } from '../../test/render';
import { SectionedList } from './sectioned-list';

const ITEMS = [
  { id: 'a', month: 'November 2026', name: 'Ramen' },
  { id: 'b', month: 'November 2026', name: 'Train' },
  { id: 'c', month: 'October 2026', name: 'Hotel' },
];

function List({ items }: { items: typeof ITEMS }) {
  return (
    <SectionedList
      items={items}
      sectionOf={(item) => item.month}
      keyOf={(item) => item.id}
      renderItem={(item) => <Text>{item.name}</Text>}
    />
  );
}

describe('SectionedList', () => {
  it('heads each section, in order, with a header a screen reader can jump between', async () => {
    await render(<List items={ITEMS} />);

    const headings = screen.getAllByRole('header');
    expect(headings.map((heading) => heading.props.children)).toEqual([
      'November 2026',
      'October 2026',
    ]);
    for (const name of ['Ramen', 'Train', 'Hotel']) {
      expect(screen.getByText(name)).toBeOnTheScreen();
    }
  });

  it('draws no heading when every item is in one section', async () => {
    await render(<List items={ITEMS.slice(0, 2)} />);
    expect(screen.queryAllByRole('header')).toHaveLength(0);
  });

  it('makes each section a list of its rows', async () => {
    await render(<List items={ITEMS} />);
    // A list is a container, not an accessible element (that would merge its rows into
    // one on iOS), so the role is read off the rendered tree rather than queried.
    const roles: string[] = [];
    const walk = (node: unknown) => {
      if (!node || typeof node !== 'object') return;
      if (Array.isArray(node)) return node.forEach(walk);
      const { props, children } = node as { props?: { role?: string }; children?: unknown };
      if (props?.role) roles.push(props.role);
      walk(children);
    };
    walk(screen.toJSON());
    expect(roles).toEqual(['list', 'listitem', 'listitem', 'list', 'listitem']);
  });

  // Runs were keyed by their position, so a section added above moved every key and
  // remounted every row below it, losing its state.
  it('keeps the rows it already drew when a section is added above them', async () => {
    const mounts = jest.fn();
    function Row({ name }: { name: string }) {
      useEffect(() => mounts(name), [name]);
      return <Text>{name}</Text>;
    }
    const list = (items: typeof ITEMS) => (
      <SectionedList
        items={items}
        sectionOf={(item) => item.month}
        keyOf={(item) => item.id}
        renderItem={(item) => <Row name={item.name} />}
      />
    );
    const result = await render(list(ITEMS));
    expect(mounts).toHaveBeenCalledTimes(3);

    await result.rerender(list([{ id: 'd', month: 'December 2026', name: 'Flight' }, ...ITEMS]));
    expect(mounts).toHaveBeenCalledTimes(4);
    expect(mounts).toHaveBeenLastCalledWith('Flight');
  });
});
