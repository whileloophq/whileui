import { StyleSheet, Text } from 'react-native';
import { act, render, screen, userEvent } from '../../test/render';
import { agentQuery } from '../../core/agent-registry';
import { runAgent } from '../../test/agent';
import { MotionProvider } from '../../lib/motion-policy';
import { SmartInput } from './smart-input';

const EXAMPLES = ['log a workout', 'add a note'] as const;

describe('SmartInput', () => {
  it('renders an explicit placeholder as given', async () => {
    await render(<SmartInput placeholder="Ask anything" placeholderExamples={EXAMPLES} />);
    expect(screen.getByPlaceholderText('Ask anything')).toBeOnTheScreen();
  });

  it('renders its slots', async () => {
    await render(
      <SmartInput
        placeholder="Ask"
        leftSlot={<Text>left</Text>}
        centerSlot={<Text>center</Text>}
        rightSlot={<Text>right</Text>}
      />
    );
    expect(screen.getByText('left')).toBeOnTheScreen();
    expect(screen.getByText('center')).toBeOnTheScreen();
    expect(screen.getByText('right')).toBeOnTheScreen();
  });

  // The text starts just past the slot's glyph, with no doubled padding between them.
  it('starts a card’s text beside its slots, centred on them', async () => {
    await render(
      <SmartInput
        variant="card"
        placeholder="Ask"
        leftSlot={<Text>left</Text>}
        rightSlot={<Text>right</Text>}
      />
    );
    const style = StyleSheet.flatten(screen.getByPlaceholderText('Ask').props.style) as {
      paddingLeft: number;
      paddingRight: number;
      paddingVertical: number;
      lineHeight: number;
      minHeight: number;
    };

    expect(style.paddingLeft).toBeLessThanOrEqual(4);
    expect(style.paddingRight).toBeLessThanOrEqual(4);
    expect(style.lineHeight + 2 * style.paddingVertical).toBe(style.minHeight);
  });

  it('reports what is typed', async () => {
    const onChangeText = jest.fn();
    const user = userEvent.setup();
    await render(<SmartInput placeholder="Ask" onChangeText={onChangeText} />);

    await user.type(screen.getByPlaceholderText('Ask'), 'hi');

    expect(onChangeText).toHaveBeenLastCalledWith('hi');
  });

  it('lets the agent edit an uncontrolled draft and keeps later typing visible to the bridge', async () => {
    const user = userEvent.setup();
    await render(<SmartInput placeholder="Message" defaultValue="Hi" maxLength={8} />);
    expect(agentQuery('Message')[0]?.state?.value).toBe('Hi');

    const invalid = await runAgent([{ label: 'Message', action: 'set', args: ['Too much text'] }]);
    expect(invalid.ok).toBe(false);
    const edit = await runAgent([{ label: 'Message', action: 'set', args: ['Hello'] }]);
    expect(edit.ok).toBe(true);
    expect(screen.getByDisplayValue('Hello')).toBeOnTheScreen();

    await user.type(screen.getByPlaceholderText('Message'), '!');
    expect(agentQuery('Message')[0]?.state?.value).toBe('Hello!');
  });

  it('does not expose a secret or let the agent edit a read-only composer', async () => {
    await render(
      <SmartInput
        accessibilityLabel="Private draft"
        defaultValue="secret"
        readOnly
        secureTextEntry
      />
    );
    expect(agentQuery('Private draft')[0]?.state).toEqual({ secret: true, readOnly: true });
    const edit = await runAgent([{ label: 'Private draft', action: 'set', args: ['new'] }]);
    expect(edit.ok).toBe(false);
    expect(edit.results[0]).toMatchObject({ ok: false, error: expect.stringMatching(/read-only/) });
  });

  describe('rotating placeholder', () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('types an example out over time when no placeholder is given', async () => {
      await render(
        <MotionProvider mode="full">
          <SmartInput placeholderExamples={EXAMPLES} placeholderPrefix="Try: " />
        </MotionProvider>
      );

      // Nothing typed yet, so the field starts with the prefix only.
      expect(screen.getByPlaceholderText('Try: ')).toBeOnTheScreen();

      await act(async () => {
        jest.advanceTimersByTime(500);
      });

      expect(screen.getByPlaceholderText(/^Try: l/)).toBeOnTheScreen();
    });

    it('shows a complete example immediately when reduced motion is on', async () => {
      await render(
        <MotionProvider mode="reduced">
          <SmartInput placeholderExamples={EXAMPLES} placeholderPrefix="Try: " />
        </MotionProvider>
      );
      await act(async () => {});

      expect(screen.getByPlaceholderText('Try: log a workout')).toBeOnTheScreen();
    });

    it('stops its timer when unmounted', async () => {
      const setTimeoutSpy = jest.spyOn(global, 'setTimeout');
      const clearTimeoutSpy = jest.spyOn(global, 'clearTimeout');
      const { unmount } = await render(
        <MotionProvider mode="full">
          <SmartInput placeholderExamples={EXAMPLES} placeholderTypingInterval={65} />
        </MotionProvider>
      );
      const index = setTimeoutSpy.mock.calls.map((call) => call[1]).lastIndexOf(65);
      const timer = setTimeoutSpy.mock.results[index]!.value;

      await unmount();

      expect(clearTimeoutSpy).toHaveBeenCalledWith(timer);
      setTimeoutSpy.mockRestore();
      clearTimeoutSpy.mockRestore();
    });

    it('takes each step at its own delay, and waits out the pause without a timer firing', async () => {
      const setTimeoutSpy = jest.spyOn(global, 'setTimeout');
      await render(
        <MotionProvider mode="full">
          <SmartInput
            placeholderExamples={['run']}
            placeholderPrefix="Try: "
            placeholderTypingInterval={65}
            placeholderPauseDuration={2000}
            placeholderClearInterval={25}
          />
        </MotionProvider>
      );
      const advance = (ms: number) =>
        act(async () => {
          jest.advanceTimersByTime(ms);
        });

      await advance(65);
      expect(screen.getByPlaceholderText('Try: r')).toBeOnTheScreen();
      await advance(130);
      expect(screen.getByPlaceholderText('Try: run')).toBeOnTheScreen();

      const scheduled = setTimeoutSpy.mock.calls.length;
      await advance(1999);
      expect(setTimeoutSpy.mock.calls.length).toBe(scheduled);
      expect(screen.getByPlaceholderText('Try: run')).toBeOnTheScreen();

      await advance(1);
      expect(screen.getByPlaceholderText('Try: ru')).toBeOnTheScreen();
      await advance(50);
      expect(screen.getByPlaceholderText('Try: ')).toBeOnTheScreen();
      setTimeoutSpy.mockRestore();
    });
  });
});

// Uniwind applies inline style after `className`, so token values set inline would
// beat a caller's class.
describe('SmartInput class overrides', () => {
  it("lets the container's and the field's classes beat their token values", async () => {
    await render(
      <SmartInput
        variant="card"
        placeholder="Ask"
        className="rounded-[3px]"
        inputClassName="text-[17px]"
      />
    );
    const field = screen.getByPlaceholderText('Ask');
    const fieldStyle = StyleSheet.flatten(field.props.style);
    expect(fieldStyle).not.toHaveProperty('fontSize');
    expect(fieldStyle.minHeight).toEqual(expect.any(Number));

    const container = StyleSheet.flatten(field.parent!.props.style);
    expect(container).not.toHaveProperty('borderRadius');
    expect(container.borderWidth).toEqual(expect.any(Number));
  });
});
