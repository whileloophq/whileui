import { useEffect, useRef, useState } from 'react';
import { View, type TextInputInstance } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Button,
  ButtonIcon,
  ButtonText,
  Chat,
  type ChatMessage,
  ChatMessageBubble,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Spinner,
  Text,
  useIconColors,
} from '@thewhileloop/whileui';
import { CodeBlock } from '@thewhileloop/whileui/code';
import { Markdown } from '@thewhileloop/whileui/markdown';
import { triggerHaptic } from '../ui';

/** What the assistant looked up before it answered, shown folded above the answer. */
interface Lookup {
  summary: string;
  query: string;
}

type Turn = ChatMessage & { lookup?: Lookup };

const SUGGESTIONS = [
  'Dinner from leeks and eggs',
  'Plan three weeknight meals',
  'Make it vegetarian',
  'Scale a recipe for six',
];

const ASK_FOR_MORE =
  'Tell me what is in the fridge and how long you have, and I will plan dinner around it.';

const REPLIES: Record<string, Omit<Turn, 'id' | 'role'>> = {
  'Dinner from leeks and eggs': {
    lookup: {
      summary: 'Searched your saved recipes · 2 found',
      query: '{ "have": ["leeks", "eggs", "feta"], "maxMinutes": 30 }',
    },
    content:
      'Two from your saved list fit in thirty minutes:\n\n1. **Leek and feta frittata**, 25 min. Soften the leeks, pour over eight beaten eggs, crumble the feta on top and finish under the grill.\n2. **Leek and egg galette**, 30 min with shop-bought pastry.\n\nThe frittata needs one pan. Want the shopping list for the galette?',
  },
  'Plan three weeknight meals': {
    lookup: {
      summary: 'Checked this week’s calendar · 3 free evenings',
      query: '{ "week": "2026-W49", "slot": "dinner", "maxMinutes": 40 }',
    },
    content:
      'Three that share their shopping:\n\n- **Monday**, leek and feta frittata\n- **Tuesday**, chickpea curry with the rest of the spinach\n- **Wednesday**, lemon pasta with peas\n\nOne bag of spinach and one lemon cover all three.',
  },
  'Make it vegetarian': {
    content:
      'Which recipe? Pick one from your saved list and I will swap the meat for something with the same bite.',
  },
  'Scale a recipe for six': {
    content: 'Which recipe? I will scale every quantity and say what changes in the cooking time.',
  },
};

/** The lookup folded to one line; open, it shows the query the assistant ran. */
function LookupStep({ lookup }: { lookup: Lookup }) {
  const colors = useIconColors();
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger
        className="flex-row items-center gap-2 self-start py-1 active:opacity-70"
        // A line of small text, 28 points tall: the slop reaches the 48-point touch minimum.
        hitSlop={{ top: 10, bottom: 10 }}
      >
        <Feather aria-hidden name="search" size={14} color={colors.muted} />
        <Text className="text-sm text-muted-foreground">{lookup.summary}</Text>
        <Feather
          aria-hidden
          name={open ? 'chevron-up' : 'chevron-down'}
          size={14}
          color={colors.muted}
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-2">
        <CodeBlock language="Query" code={lookup.query} />
      </CollapsibleContent>
    </Collapsible>
  );
}

/**
 * A cooking assistant: an empty conversation with suggestions, a question sent, a line
 * while it thinks, and an answer in Markdown with the lookup behind it folded away.
 */
export function ChatBlocksTab({ wide }: { wide: boolean }) {
  const colors = useIconColors();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [thinking, setThinking] = useState(false);
  const reply = useRef<ReturnType<typeof setTimeout> | null>(null);
  const composer = useRef<TextInputInstance>(null);

  useEffect(
    () => () => {
      if (reply.current) clearTimeout(reply.current);
    },
    []
  );

  const send = (text: string) => {
    const question = text.trim();
    if (!question || thinking) return;
    triggerHaptic('light');
    setTurns((prev) => [...prev, { id: `u-${prev.length}`, role: 'user', content: question }]);
    setDraft('');
    setThinking(true);
    reply.current = setTimeout(() => {
      const answer = REPLIES[question] ?? { content: ASK_FOR_MORE };
      setTurns((prev) => [...prev, { id: `a-${prev.length}`, role: 'assistant', ...answer }]);
      setThinking(false);
    }, 900);
  };

  const startOver = () => {
    if (reply.current) clearTimeout(reply.current);
    setTurns([]);
    setDraft('');
    setThinking(false);
    // The button goes with the conversation; focus lands where the next one starts.
    composer.current?.focus();
  };

  const renderMessage = (message: ChatMessage) => {
    if (message.role !== 'assistant') return <ChatMessageBubble message={message} />;
    const { lookup } = message as Turn;
    return (
      <View className="w-full gap-2 py-1">
        {lookup ? <LookupStep lookup={lookup} /> : null}
        <Markdown>{message.content}</Markdown>
      </View>
    );
  };

  return (
    <View className="flex-1">
      <View className="border-b border-border">
        <View
          className={
            wide
              ? 'w-full max-w-3xl flex-row items-center gap-3 self-center px-4 py-3'
              : 'flex-row items-center gap-3 px-5 py-3'
          }
        >
          <View className="flex-1">
            <Text
              accessibilityRole="header"
              aria-level={1}
              className="text-lg font-semibold text-foreground"
            >
              Pantry
            </Text>
            <Text className="text-sm text-muted-foreground">Your cooking assistant</Text>
          </View>
          {turns.length > 0 ? (
            <Button variant="outline" size="sm" onPress={startOver}>
              <ButtonIcon>
                <Feather name="edit-3" size={14} color={colors.foreground} />
              </ButtonIcon>
              <ButtonText>New chat</ButtonText>
            </Button>
          ) : null}
        </View>
      </View>
      <Chat
        messages={turns}
        value={draft}
        onChangeText={setDraft}
        onSend={() => send(draft)}
        placeholder="Ask about dinner"
        suggestions={SUGGESTIONS}
        onSuggestionPress={send}
        inputRef={composer}
        emptyTitle="What are we cooking?"
        emptyDescription="Ask about recipes, swaps and the week's shopping."
        renderMessage={renderMessage}
        loading={thinking}
        loadingIndicator={
          <View className="flex-row items-center gap-2">
            <Spinner size="sm" />
            <Text className="text-sm text-muted-foreground">Thinking…</Text>
          </View>
        }
      />
    </View>
  );
}
