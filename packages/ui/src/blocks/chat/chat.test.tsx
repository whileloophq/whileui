import { createRef } from 'react';
import { StyleSheet, type TextInputInstance } from 'react-native';
import { fireEvent, render, screen } from '../../test/render';
import { nextTask, pendingCallback } from '../../test/async';
import { Chat, ChatMessageBubble, ChatSuggestions } from './chat';

const flat = (style: unknown) => StyleSheet.flatten(style as never) ?? {};

const SUGGESTIONS = [
  'Dinner from leeks and eggs',
  'Plan three weeknight meals',
  'Make it vegetarian',
  'Scale a recipe for six',
];

/** The nearest host scroll view around a node, horizontal or not. */
function scrollerAround(node: { parent: unknown } | null, horizontal: boolean) {
  let at = node?.parent as {
    type?: string;
    props?: { horizontal?: boolean };
    parent: unknown;
  } | null;
  while (at && !(at.type === 'RCTScrollView' && Boolean(at.props?.horizontal) === horizontal)) {
    at = at.parent as typeof at;
  }
  return at ?? undefined;
}

describe('ChatSuggestions', () => {
  it('keeps the chips in one row that scrolls sideways when they do not fit', async () => {
    await render(<ChatSuggestions suggestions={SUGGESTIONS} onSelect={jest.fn()} />);
    const row = scrollerAround(screen.getByRole('button', { name: /Scale a recipe/ }), true);
    expect(row?.type).toBe('RCTScrollView');
    expect(scrollerAround(screen.getByRole('button', { name: /Dinner from/ }), true)).toBe(row);
  });
});

describe('ChatMessageBubble', () => {
  it("lets a content class set the message's type size over the theme's", async () => {
    await render(
      <ChatMessageBubble
        message={{ id: '1', role: 'assistant', content: 'Hello there' }}
        contentClassName="text-[31px]"
      />
    );
    const style = flat(screen.getByText('Hello there').props.style);
    expect(style.fontSize).toBeUndefined();
    expect(style.letterSpacing).toBeDefined();
  });
});

describe('Chat', () => {
  it('offers its suggestions above the composer until the conversation starts', async () => {
    const pick = jest.fn();
    const chat = (messages: { id: string; role: 'user'; content: string }[]) => (
      <Chat
        messages={messages}
        value=""
        onChangeText={jest.fn()}
        onSend={jest.fn()}
        suggestions={SUGGESTIONS}
        onSuggestionPress={pick}
        emptyTitle="What are we cooking?"
        inputSafeArea={false}
      />
    );
    const result = await render(chat([]));
    const chip = screen.getByRole('button', { name: 'Suggestion: Make it vegetarian' });
    expect(scrollerAround(chip, false)).toBeUndefined();
    expect(screen.getByText('What are we cooking?')).toBeOnTheScreen();
    await fireEvent.press(chip);
    expect(pick).toHaveBeenCalledWith('Make it vegetarian');

    await result.rerender(chat([{ id: '1', role: 'user', content: 'Make it vegetarian' }]));
    expect(screen.queryByRole('button', { name: /^Suggestion:/ })).toBeNull();
    expect(screen.queryByText('What are we cooking?')).toBeNull();
  });

  it('hands its composer to inputRef, so an app can focus it', async () => {
    const input = createRef<TextInputInstance>();
    await render(
      <Chat
        messages={[]}
        value=""
        onChangeText={jest.fn()}
        onSend={jest.fn()}
        placeholder="Ask about dinner"
        inputRef={input}
        inputSafeArea={false}
      />
    );
    expect(input.current?.focus).toEqual(expect.any(Function));
  });

  it('uses the muted foreground on the disabled Send button', async () => {
    await render(<Chat messages={[]} value="" onChangeText={jest.fn()} onSend={jest.fn()} />);
    const send = screen.getByRole('button', { name: 'Send message' });
    expect(send).toBeDisabled();
    expect(flat(send.props.style).opacity).toBe(1);
    expect(screen.getByText('↑')).toHaveProp(
      'className',
      expect.stringContaining('text-muted-foreground')
    );
  });

  it('holds Send while a send runs, and can send again after one fails', async () => {
    const send = pendingCallback();
    await render(
      <Chat
        messages={[]}
        value="Is the kiln free on Friday?"
        onChangeText={jest.fn()}
        onSend={send.callback}
        inputSafeArea={false}
      />
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
    expect(screen.getByRole('button', { name: 'Send message' })).toBeBusy();
    await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
    expect(send.callback).toHaveBeenCalledTimes(1);

    await send.fail();
    await nextTask();
    expect(screen.getByRole('button', { name: 'Send message' })).toBeEnabled();
    await fireEvent.press(screen.getByRole('button', { name: 'Send message' }));
    expect(send.callback).toHaveBeenCalledTimes(2);
  });
});
