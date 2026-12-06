import React from 'react';
import { Platform, View, useWindowDimensions, type TextInputInstance } from 'react-native';
import { useComposedRefs } from '@rn-primitives/hooks';
import { Pressable } from '../../components/pressable';
import { ScrollFade } from '../../components/scroll-fade';
import { Text } from '../../components/text';
import { SmartInput } from '../layout/smart-input';
import { ChatConversation } from './chat-conversation';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { useVisualTokens } from '../../lib/visual-tokens';
import { controlHitSlop, typographyStyle, type TypographyRole } from '../../lib/recipes';
import { tv } from '../../lib/tv';
import { usePendingAction } from '../../lib/pending-action';
import { useReportBottomChrome } from '../../lib/bottom-chrome';
import { useKeyboardHeight } from '../../lib/keyboard-height';
import { useKeyboardAvoider, useKeyboardClearance } from '../../lib/keyboard-lift';
import Animated from 'react-native-reanimated';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  /** Secondary text (small, muted) — timestamps, meta. */
  secondary?: string;
  /** Main content size: sm (small), default, lg (big). */
  contentSize?: 'sm' | 'default' | 'lg';
  /** Reserved: attachments, tags. */
}

export interface ChatSuggestionsProps {
  /** Each chip's text, which is also what `onSelect` receives. */
  suggestions: string[];
  /** Called with a chip's text when it is pressed. */
  onSelect: (text: string) => void;
  /** Classes for the row, which scrolls sideways when the chips do not fit. */
  className?: string;
}

export interface ChatProps {
  /** Messages to show, each `{ id, role, content, secondary?, contentSize? }`. */
  messages: ChatMessage[];
  /** Input value. */
  value: string;
  /** Input change. */
  onChangeText: (text: string) => void;
  /**
   * Send handler; clear `value` here. A returned promise keeps the send button busy until
   * it settles, so a second tap cannot send twice; a rejection leaves it ready to send
   * again. Show why it failed yourself.
   */
  onSend: () => void | Promise<void>;
  placeholder?: string;
  /** Chips in one row above the composer until the first message. */
  suggestions?: string[];
  onSuggestionPress?: (text: string) => void;
  leftSlot?: React.ReactNode;
  rightSlot?: React.ReactNode;
  loading?: boolean;
  header?: React.ReactNode;
  /** Shown in the middle of the conversation until the first message. */
  emptyTitle?: string;
  emptyDescription?: string;
  /** Custom message renderer (markdown, code, images). Falls back to ChatMessageBubble. */
  renderMessage?: (message: ChatMessage) => React.ReactNode;
  /** Shown at bottom when loading (typing indicator). */
  loadingIndicator?: React.ReactNode;
  /** Passed to SmartInput. Use false when Chat is in a contained demo. */
  inputSafeArea?: boolean;
  /** The composer's text input, to focus it, as after starting a new conversation. */
  inputRef?: React.Ref<TextInputInstance>;
  /**
   * Extra height the composer rises by while the keyboard is up, for a bar of your own that
   * sits over Chat's bottom edge. Chat measures where it sits on screen, so a header above
   * it needs none. @default 0
   */
  keyboardVerticalOffset?: number;
  className?: string;
  messagesClassName?: string;
}

const CONTENT_SIZE_ROLE: Record<'sm' | 'default' | 'lg', TypographyRole> = {
  sm: 'label',
  default: 'body',
  lg: 'emphasis',
};

const chatMessageBubbleVariants = tv({
  base: '',
  variants: {
    role: {
      user: 'self-end bg-primary',
      assistant: 'self-start bg-muted',
      system: 'self-center bg-muted-soft',
    },
  },
  defaultVariants: { role: 'assistant' },
});

export interface ChatMessageBubbleProps {
  /** The message to render; its `role` decides alignment and colour. */
  message: ChatMessage;
  /** Classes for the bubble's content wrapper. */
  contentClassName?: string;
}

export function ChatMessageBubble({ message, contentClassName }: ChatMessageBubbleProps) {
  const role = message.role === 'system' ? 'system' : message.role;
  const isUser = message.role === 'user';
  const contentRole = CONTENT_SIZE_ROLE[message.contentSize ?? 'default'];
  const visual = useVisualTokens();
  const { width: screenWidth } = useWindowDimensions();
  const ratio =
    role === 'system' ? visual.chatSystemBubbleMaxWidthRatio : visual.chatBubbleMaxWidthRatio;
  const maxWidth = screenWidth * ratio;

  return (
    <View
      accessible
      accessibilityRole="none"
      accessibilityLabel={
        isUser ? 'Your message' : message.role === 'system' ? 'System message' : 'Assistant message'
      }
      className={chatMessageBubbleVariants({ role })}
      style={{
        maxWidth,
        borderRadius: visual.radiusLg,
        paddingHorizontal: visual.controlPaddingXDefault,
        paddingVertical: visual.controlPaddingYDefault,
      }}
    >
      <Text
        className={cn(
          'leading-relaxed',
          isUser ? 'text-primary-foreground' : 'text-foreground',
          contentClassName
        )}
        style={withoutClassOverrides(typographyStyle(visual, contentRole), contentClassName)}
      >
        {message.content}
      </Text>
      {message.secondary && (
        <Text
          className={cn('mt-1', isUser ? 'text-primary-foreground' : 'text-muted-foreground')}
          style={typographyStyle(visual, 'caption')}
        >
          {message.secondary}
        </Text>
      )}
    </View>
  );
}

export function ChatSuggestions({ suggestions, onSelect, className }: ChatSuggestionsProps) {
  const visual = useVisualTokens();

  return (
    <ScrollFade className={className} keyboardShouldPersistTaps="handled">
      <View className="flex-row gap-2 px-4 py-2">
        {suggestions.map((text) => (
          <Pressable
            key={text}
            onPress={() => onSelect(text)}
            accessibilityRole="button"
            accessibilityLabel={`Suggestion: ${text}`}
            className="items-center justify-center rounded-full border-border bg-muted active:bg-state-pressed"
            // As tall as a small control, so the slop that reaches the touch minimum follows
            // from the preset.
            style={{
              minHeight: visual.controlHeightSm,
              borderWidth: visual.borderWidthHairline,
              paddingHorizontal: visual.controlPaddingXDefault,
              paddingVertical: visual.controlPaddingYSm,
            }}
            hitSlop={controlHitSlop(visual, 'sm')}
          >
            <Text className="text-foreground" style={typographyStyle(visual, 'label')}>
              {text}
            </Text>
          </Pressable>
        ))}
      </View>
    </ScrollFade>
  );
}

const EMPTY_SUGGESTIONS: string[] = [];

/** Web: whether focus came from the keyboard, as `:focus-visible` says. */
function focusIsVisible() {
  const { document } = globalThis as {
    document?: { activeElement: { matches(selector: string): boolean } | null };
  };
  return document?.activeElement?.matches(':focus-visible') ?? false;
}
/** The conversation's column (`ChatConversation`), so the composer lines up with it. */
const COLUMN = 'w-full max-w-3xl self-center';

export function Chat({
  messages,
  value,
  onChangeText,
  onSend,
  placeholder = 'Message...',
  suggestions = EMPTY_SUGGESTIONS,
  onSuggestionPress,
  leftSlot,
  rightSlot,
  loading = false,
  header,
  emptyTitle,
  emptyDescription,
  renderMessage,
  loadingIndicator,
  inputSafeArea = true,
  inputRef,
  keyboardVerticalOffset = 0,
  className,
  messagesClassName,
}: ChatProps) {
  const visual = useVisualTokens();
  const emptyTitleTypography = typographyStyle(visual, 'emphasis');
  const emptyDescriptionTypography = typographyStyle(visual, 'label');
  const isEmpty = messages.length === 0;
  const showSuggestions = isEmpty && suggestions.length > 0;
  const { pending, run } = usePendingAction();
  // The composer rises by the part of the keyboard that covers Chat. Inside a Sheet or
  // Dialog the surface lifts it instead.
  const avoider = useKeyboardAvoider();
  const {
    ref: root,
    onLayout: measureRoot,
    style: clearance,
  } = useKeyboardClearance({ enabled: !avoider, extra: keyboardVerticalOffset });

  const keyboardHeight = useKeyboardHeight();
  const { ref: chromeRef, onLayout: reportComposer } = useReportBottomChrome(undefined, {
    composer: true,
    keyboardHeight,
  });
  const composer = React.useRef<TextInputInstance>(null);
  const composerRef = useComposedRefs(composer, inputRef);
  const chooseSuggestion = (text: string) => {
    // A chip chosen from the keyboard goes with its row, so focus moves to the composer. A
    // tap leaves focus alone, so no keyboard opens over the answer.
    const keyboard = Platform.OS === 'web' && focusIsVisible();
    onSuggestionPress?.(text);
    if (keyboard) composer.current?.focus();
  };

  const defaultRightSlot = rightSlot ?? (
    <ChatSendButton
      onPress={() => run('send', onSend)}
      disabled={loading || !value.trim()}
      busy={pending !== null}
    />
  );

  return (
    <Animated.View
      ref={root}
      onLayout={measureRoot}
      style={[{ flex: 1 }, clearance]}
      className={className}
    >
      {header}
      <ChatConversation
        className={cn('flex-1', messagesClassName)}
        contentContainerStyle={{
          paddingBottom: 8,
          justifyContent: isEmpty ? 'center' : 'flex-end',
        }}
      >
        {isEmpty ? (
          <View className="px-4">
            {emptyTitle && (
              <Text
                className="mb-1 text-center font-medium text-foreground"
                style={emptyTitleTypography}
              >
                {emptyTitle}
              </Text>
            )}
            {emptyDescription && (
              <Text
                className="text-center text-muted-foreground"
                style={emptyDescriptionTypography}
              >
                {emptyDescription}
              </Text>
            )}
          </View>
        ) : (
          <View className="gap-3 px-4 pt-4">
            {messages.map((msg) =>
              renderMessage ? (
                <React.Fragment key={msg.id}>{renderMessage(msg)}</React.Fragment>
              ) : (
                <ChatMessageBubble key={msg.id} message={msg} />
              )
            )}
            {loading ? loadingIndicator : null}
          </View>
        )}
      </ChatConversation>
      {showSuggestions ? (
        <ChatSuggestions suggestions={suggestions} onSelect={chooseSuggestion} className={COLUMN} />
      ) : null}
      <View ref={chromeRef} onLayout={reportComposer} collapsable={false}>
        <SmartInput
          ref={composerRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          leftSlot={leftSlot}
          rightSlot={defaultRightSlot}
          editable={!loading}
          safeArea={inputSafeArea}
          className={COLUMN}
        />
      </View>
    </Animated.View>
  );
}

function ChatSendButton({
  onPress,
  disabled,
  busy,
}: {
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
}) {
  const visual = useVisualTokens();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      loading={busy}
      accessibilityLabel="Send message"
      feedback="strong"
      disabledFeedback="none"
      style={{ height: visual.controlHeightDefault, width: visual.controlHeightDefault }}
      hitSlop={controlHitSlop(visual, 'icon')}
      className={cn(
        'items-center justify-center rounded-full',
        disabled || busy ? 'bg-muted' : 'bg-primary'
      )}
    >
      <Text
        className={disabled || busy ? 'text-muted-foreground' : 'text-primary-foreground'}
        style={typographyStyle(visual, 'emphasis')}
      >
        ↑
      </Text>
    </Pressable>
  );
}
