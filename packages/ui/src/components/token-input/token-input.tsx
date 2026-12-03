import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, View } from 'react-native';
import { AgentHidden, useAgentControl } from '../../lib/agent-control';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { cn } from '../../lib/cn';
import { useCombobox, type ComboboxOption } from '../../behavior/combobox';
import { focusFieldWrapper } from '../../lib/focus-ring';
import { touchHitSlop, typographyStyle } from '../../lib/recipes';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { useVisualTokens } from '../../lib/visual-tokens';
import { ComboboxSuggestions } from '../autocomplete/autocomplete';
import { Input } from '../input';
import { Pressable } from '../pressable';
import { Text } from '../text';

export interface TokenInputProps {
  /** Names the field for screen readers and agents. */
  label: string;
  /** The tokens, supplied by the caller. */
  value?: readonly string[];
  /** The tokens at first, in uncontrolled mode. @default [] */
  defaultValue?: readonly string[];
  /** Called with every token after one is added or removed. */
  onValueChange?: (tokens: string[]) => void;
  /** Offered under the field as the text narrows them; ones already added are left out. */
  suggestions?: readonly string[];
  /** Whether typed text that is not a suggestion becomes a token. @default true */
  allowCustom?: boolean;
  /**
   * The most tokens it takes. At the limit the field takes no more text and offers no
   * suggestions, and reaching it is announced; Backspace still removes the last token.
   */
  maxTokens?: number;
  /** Shown in the empty field. */
  placeholder?: string;
  /** Refuses typing, removing and agent steps. @default false */
  disabled?: boolean;
  className?: string;
}

const CHIP_REMOVE_SIZE = 24;

const same = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

/**
 * Experimental. A field that turns what is typed into tokens: tags, recipients, skills.
 * Return or a comma adds the text, Backspace in the empty field removes the last token,
 * and each token has its own remove button. With `suggestions`, matches show under the
 * field as in `Autocomplete`. Additions and removals are announced, and agents set the
 * whole list with `set(...tokens)`.
 */
export function TokenInput({
  label,
  value,
  defaultValue = [],
  onValueChange,
  suggestions = [],
  allowCustom = true,
  maxTokens,
  placeholder,
  disabled = false,
  className,
}: TokenInputProps) {
  const [internal, setInternal] = useState<readonly string[]>(defaultValue);
  const tokens = value ?? internal;
  const [text, setText] = useState('');
  // What the web's live region says; iOS and Android are told directly.
  const [said, setSaid] = useState('');
  const full = maxTokens !== undefined && tokens.length >= maxTokens;

  const latest = useRef({ tokens, onValueChange });
  useLayoutEffect(() => {
    latest.current = { tokens, onValueChange };
  });

  function say(message: string) {
    if (Platform.OS === 'web') setSaid(message);
    else AccessibilityInfo.announceForAccessibility(message);
  }

  function commit(next: string[], message: string) {
    if (value === undefined) setInternal(next);
    latest.current.onValueChange?.(next);
    say(message);
  }

  /** Adds `raw` when it is new and allowed; the text clears either way. */
  function add(raw: string) {
    const token = raw.trim();
    setText('');
    const current = latest.current.tokens;
    if (token === '' || disabled || full) return;
    if (current.some((existing) => same(existing, token))) return say(`${token} is already added`);
    // A suggestion keeps its own spelling, as typed "celadon" becomes "Celadon".
    const match = suggestions.find((entry) => same(entry, token));
    if (!allowCustom && !match) return;
    const next = [...current, match ?? token];
    const limit = maxTokens !== undefined && next.length >= maxTokens;
    commit(
      next,
      limit
        ? `Added ${match ?? token}. The limit of ${maxTokens} is reached`
        : `Added ${match ?? token}`
    );
  }

  function remove(token: string) {
    if (disabled) return;
    commit(
      latest.current.tokens.filter((existing) => existing !== token),
      `Removed ${token}`
    );
  }

  const offered = suggestions.filter((entry) => !tokens.some((token) => same(token, entry)));

  useEffect(() => {
    if (!said) return undefined;
    const timer = setTimeout(() => setSaid(''), 1500);
    return () => clearTimeout(timer);
  }, [said]);

  useAgentControl({
    kind: 'token-input',
    label,
    read: () => ({
      tokens: [...tokens],
      ...(suggestions.length ? { suggestions: offered } : null),
      ...(maxTokens !== undefined ? { maxTokens } : null),
      ...(disabled ? { disabled: true } : null),
    }),
    actions: {
      // The whole list, as the person wants it to end up.
      set: (...next) => {
        if (disabled) throw new Error(`"${label}" is disabled.`);
        const list = next.map((entry) => String(entry).trim());
        if (list.some((entry) => entry === '')) throw new Error('A token cannot be empty.');
        if (new Set(list.map((entry) => entry.toLocaleLowerCase())).size !== list.length) {
          throw new Error('Each token can be added once.');
        }
        if (maxTokens !== undefined && list.length > maxTokens) {
          throw new Error(`"${label}" takes at most ${maxTokens} tokens.`);
        }
        const unknown = list.filter((entry) => !suggestions.some((offer) => same(offer, entry)));
        if (!allowCustom && unknown.length) {
          throw new Error(`"${label}" takes only its suggestions: ${suggestions.join(', ')}.`);
        }
        const resolved = list.map(
          (entry) => suggestions.find((offer) => same(offer, entry)) ?? entry
        );
        commit(resolved, `${resolved.length} ${resolved.length === 1 ? 'token' : 'tokens'}`);
      },
    },
  });

  return (
    <View className="gap-1.5">
      {/* The token list is one control for agents; the field and its buttons stay out. */}
      <AgentHidden>
        <TokenField
          label={label}
          tokens={tokens}
          offered={offered}
          text={text}
          onTextChange={setText}
          onAdd={add}
          onRemove={remove}
          allowCustom={allowCustom}
          full={full}
          placeholder={placeholder}
          disabled={disabled}
          className={className}
        />
      </AgentHidden>
      {Platform.OS === 'web' ? (
        <Text aria-live="polite" className="web:sr-only">
          {said}
        </Text>
      ) : null}
    </View>
  );
}

interface TokenFieldProps {
  label: string;
  tokens: readonly string[];
  /** The suggestions not added yet. */
  offered: readonly string[];
  text: string;
  onTextChange: (text: string) => void;
  onAdd: (text: string) => void;
  onRemove: (token: string) => void;
  allowCustom: boolean;
  full: boolean;
  placeholder?: string;
  disabled: boolean;
  className?: string;
}

/** The field a person types in: its chips, its text and its suggestions. */
function TokenField({
  label,
  tokens,
  offered,
  text,
  onTextChange,
  onAdd,
  onRemove,
  allowCustom,
  full,
  placeholder,
  disabled,
  className,
}: TokenFieldProps) {
  const visual = useVisualTokens();
  const interaction = useInteractionTokens();
  const [focused, setFocused] = useState(false);
  // At the limit nothing more can be added, so nothing is offered.
  const options: ComboboxOption[] = full
    ? []
    : offered.map((entry) => ({ id: entry, label: entry }));
  const combobox = useCombobox({
    options,
    label,
    value: null,
    onValueChange: (id) => {
      if (id !== null) onAdd(id);
    },
    inputValue: text,
    onInputValueChange: (next) => {
      // At the limit the field takes no more text, rather than holding text Return would
      // drop; text already there can still be deleted.
      if (full && next.length > text.length) return;
      // A comma ends a token, as in most mail and tag fields.
      if (next.endsWith(',')) onAdd(next.slice(0, -1));
      else onTextChange(next);
    },
    // Still editable at the limit, so Backspace can remove the last token; `maxLength`
    // stops the typing itself.
    disabled,
  });
  const input = combobox.getInputProps();

  const shell = withoutClassOverrides(
    {
      minHeight: visual.controlHeightDefault,
      borderWidth: visual.borderWidthControl,
      borderRadius: visual.radiusLg,
      paddingHorizontal: Math.max(6, Math.round(visual.controlPaddingXDefault * 0.5)),
      paddingVertical: Math.round(visual.controlPaddingYSm / 2),
    },
    className
  );

  return (
    <>
      <View
        className={cn(
          'flex-row flex-wrap items-center gap-1.5 border-border bg-muted',
          focused && focusFieldWrapper,
          className
        )}
        style={[shell, disabled ? { opacity: interaction.disabledOpacity } : undefined]}
      >
        {tokens.map((token) => (
          <View
            key={token}
            className="flex-row items-center rounded-full border border-border bg-background pl-3 pr-1"
            style={{ minHeight: CHIP_REMOVE_SIZE + 4 }}
          >
            <Text className="text-foreground" style={typographyStyle(visual, 'caption')}>
              {token}
            </Text>
            <Pressable
              aria-label={`Remove ${token}`}
              disabled={disabled}
              onPress={() => onRemove(token)}
              hitSlop={touchHitSlop(CHIP_REMOVE_SIZE, CHIP_REMOVE_SIZE)}
              className="ml-1 items-center justify-center rounded-full active:bg-state-pressed"
              style={{ width: CHIP_REMOVE_SIZE, height: CHIP_REMOVE_SIZE }}
            >
              <Text aria-hidden className="text-muted-foreground">
                ×
              </Text>
            </Pressable>
          </View>
        ))}
        <Input
          {...input}
          variant="plain"
          className="w-auto min-w-28 flex-1"
          placeholder={full ? undefined : placeholder}
          maxLength={full ? 0 : undefined}
          submitBehavior="submit"
          // React Native Web reads only the older `blurOnSubmit`, gone from React Native's
          // types; without it Return takes focus out of the field after each token.
          {...(Platform.OS === 'web' ? ({ blurOnSubmit: false } as object) : null)}
          onFocus={() => {
            setFocused(true);
            input.onFocus();
          }}
          onBlur={() => {
            setFocused(false);
            input.onBlur();
          }}
          onKeyPress={(event) => {
            if (event.nativeEvent.key === 'Backspace' && text === '' && tokens.length > 0) {
              onRemove(tokens[tokens.length - 1]!);
            } else input.onKeyPress(event);
          }}
          onSubmitEditing={() => {
            if (combobox.activeId) input.onSubmitEditing();
            else if (allowCustom) onAdd(text);
            else if (combobox.suggestions[0]) onAdd(combobox.suggestions[0].label);
          }}
        />
      </View>
      <ComboboxSuggestions
        combobox={combobox}
        emptyText={allowCustom ? `Return adds “${text.trim()}”` : 'No matches'}
      />
    </>
  );
}
