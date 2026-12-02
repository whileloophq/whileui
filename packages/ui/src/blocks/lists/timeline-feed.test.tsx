import { render, screen } from '../../test/render';
import { TimelineFeed } from './timeline-feed';

describe('TimelineFeed', () => {
  it('is a list of its entries', async () => {
    await render(
      <TimelineFeed
        items={[
          { id: 'a', title: 'Kiln loaded' },
          { id: 'b', title: 'Firing started' },
        ]}
      />
    );
    // A list is a container, not an accessible element (that would merge its entries into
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
    expect(roles).toEqual(['list', 'listitem', 'listitem']);
    expect(screen.getByText('Firing started')).toBeOnTheScreen();
  });
});
