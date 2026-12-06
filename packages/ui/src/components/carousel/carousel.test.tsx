import { fireEvent, render, screen, waitFor } from '../../test/render';
import { runAgent } from '../../test/agent';
import { agentQuery } from '../../core/agent-registry';
import { Text } from '../text';
import { Carousel } from './carousel';

const SLIDES = [
  { id: 'wheel', label: 'Saturday wheel workshop' },
  { id: 'glaze', label: 'Glaze chemistry evening' },
  { id: 'raku', label: 'Raku firing day' },
];

function setup(onIndexChange = jest.fn()) {
  return {
    onIndexChange,
    ui: (
      <Carousel
        label="Featured classes"
        slides={SLIDES}
        onIndexChange={onIndexChange}
        renderSlide={(slide) => <Text>{slide.label}</Text>}
      />
    ),
  };
}

const dot = (n: number, label: string) => screen.getByLabelText(`Slide ${n}, ${label}`);

describe('Carousel', () => {
  it('announces each slide by place, and its dots are tabs', async () => {
    const { ui } = setup();
    await render(ui);
    expect(screen.getByLabelText('2 of 3: Glaze chemistry evening')).toBeOnTheScreen();
    expect(dot(1, 'Saturday wheel workshop').props.accessibilityRole).toBe('tab');
    expect(dot(1, 'Saturday wheel workshop')).toBeSelected();
    expect(dot(3, 'Raku firing day')).not.toBeSelected();
  });

  it('moves to a slide when its dot is pressed', async () => {
    const { ui, onIndexChange } = setup();
    await render(ui);
    await fireEvent.press(dot(3, 'Raku firing day'));
    expect(onIndexChange).toHaveBeenLastCalledWith(2);
    expect(dot(3, 'Raku firing day')).toBeSelected();
  });

  it('follows a swipe: the slide it rests on becomes current', async () => {
    const { ui, onIndexChange } = setup();
    const view = await render(ui);
    const [pager] = view.root!.queryAll((node) => node.props.pagingEnabled === true);
    await fireEvent(pager!, 'layout', { nativeEvent: { layout: { width: 300, height: 200 } } });
    await fireEvent.scroll(pager!, { nativeEvent: { contentOffset: { x: 300, y: 0 } } });
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    expect(dot(2, 'Glaze chemistry evening')).toBeSelected();
  });

  it('is moved by an agent, and refuses an index it does not have', async () => {
    const { ui, onIndexChange } = setup();
    await render(ui);
    expect(agentQuery('featured')[0]).toMatchObject({
      kind: 'carousel',
      actions: ['go'],
      state: { index: 0, count: 3 },
    });
    expect(
      (await runAgent([{ label: 'Featured classes', action: 'go', args: [3] }])).results[0]
    ).toMatchObject({ ok: false, error: '"Featured classes" takes an index from 0 to 2.' });
    await runAgent([{ label: 'Featured classes', action: 'go', args: [1] }]);
    expect(onIndexChange).toHaveBeenLastCalledWith(1);
    // The slide showing: a no-op, said at once.
    onIndexChange.mockClear();
    expect(
      (await runAgent([{ label: 'Featured classes', action: 'go', args: [1] }])).results[0]
    ).toMatchObject({ ok: true, unchanged: true, state: { index: 1 } });
    expect(onIndexChange).not.toHaveBeenCalled();
  });

  it('draws the slides beside the current one, and keeps each it has drawn', async () => {
    const studio = [
      ...SLIDES,
      { id: 'kiln', label: 'Kiln loading basics' },
      { id: 'trim', label: 'Trimming and feet' },
    ];
    await render(
      <Carousel
        label="Featured classes"
        slides={studio}
        renderSlide={(slide) => <Text>{slide.label}</Text>}
      />
    );
    const drawn = () => studio.filter((slide) => screen.queryByText(slide.label)).map((s) => s.id);
    expect(drawn()).toEqual(['wheel', 'glaze']);
    // Every slide is still a page in the scroll view, announced by its place.
    expect(screen.getByLabelText('5 of 5: Trimming and feet')).toBeOnTheScreen();
    // The slide a dot jumps to is drawn at once; those beside it once the view rests.
    await fireEvent.press(dot(4, 'Kiln loading basics'));
    expect(drawn()).toEqual(['wheel', 'glaze', 'kiln']);
    await waitFor(() => expect(drawn()).toEqual(['wheel', 'glaze', 'raku', 'kiln', 'trim']));
  });
});
