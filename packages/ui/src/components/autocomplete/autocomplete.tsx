import { useRef } from 'react';
import type React from 'react';
import { Platform, View, type ViewInstance, type ViewProps } from 'react-native';
import { AgentHidden } from '../../lib/agent-control';
import { CheckGlyph } from '../../parts/check-glyph';
import { cn } from '../../lib/cn';
import { useCombobox, type Combobox, type UseComboboxProps } from '../../behavior/combobox';
import { useRevealAboveKeyboard } from '../../lib/keyboard-reveal';
import { surfaceRadius, typographyStyle } from '../../lib/recipes';
import { useVisualTokens } from '../../lib/visual-tokens';
import { Input, type InputProps } from '../input';
import { Pressable } from '../pressable';
import { Spinner } from '../spinner';
import { Text } from '../text';

// class-overrides: none -- the list's radius comes from the preset; `className` places the whole field

/** What the field types, for a combobox of emails, handles or codes. */
type AutocompleteFieldProps = Pick<
  InputProps,
  'autoCapitalize' | 'inputMode' | 'keyboardType' | 'textContentType'
>;

export interface AutocompleteProps extends UseComboboxProps, AutocompleteFieldProps {
  /** Shown in the empty field. */
  placeholder?: string;
  /** Shown before the text, such as a search or pin icon; mark an icon `aria-hidden`. */
  prefix?: React.ReactNode;
  /** Shown when nothing matches. @default 'No matches' */
  emptyText?: string;
  /** Shows a spinner in place of suggestions, while `options` are being fetched. @default false */
  loading?: boolean;
  className?: string;
}

/**
 * A text field with suggestions under it that narrow as the person types: a city, a
 * colleague, a tag. The list sits in the flow under the field, never in an overlay, so the
 * keyboard stays up and nothing clips it. Inside a plain `ScrollView`, set
 * `keyboardShouldPersistTaps="handled"`, as WhileUI's scroll views do, or the first tap on
 * a suggestion only closes the keyboard.
 */
export function Autocomplete({
  placeholder,
  prefix,
  emptyText = 'No matches',
  loading = false,
  className,
  autoCapitalize,
  inputMode,
  keyboardType,
  textContentType,
  ...behavior
}: AutocompleteProps) {
  const combobox = useCombobox(behavior);
  const field = { autoCapitalize, inputMode, keyboardType, textContentType };
  return (
    <View className={cn('gap-1.5', className)}>
      {/* The combobox registers the field with agents; the input inside would twice. */}
      <AgentHidden>
        <Input {...field} {...combobox.getInputProps()} placeholder={placeholder} prefix={prefix} />
      </AgentHidden>
      <ComboboxSuggestions combobox={combobox} loading={loading} emptyText={emptyText} />
    </View>
  );
}

/**
 * The suggestions under a combobox's field, shared by `Autocomplete` and `TokenInput`: the
 * list, kept above the keyboard, and on the web a live count of what it holds.
 */
export function ComboboxSuggestions({
  combobox,
  loading = false,
  emptyText,
}: {
  combobox: Combobox;
  loading?: boolean;
  /** Shown when nothing matches. */
  emptyText: string;
}) {
  const visual = useVisualTokens();
  const { open, suggestions, activeId, value } = combobox;
  // The OS lifts the focused field above the keyboard, not the list that opens under it.
  const list = useRef<ViewInstance>(null);
  const revealList = useRevealAboveKeyboard(list, open);
  const status = !open
    ? ''
    : loading
      ? 'Searching'
      : suggestions.length === 0
        ? emptyText
        : `${suggestions.length} ${suggestions.length === 1 ? 'suggestion' : 'suggestions'}`;

  return (
    <>
      {open ? (
        <View
          // `listbox` is missing from React Native's role type; the web passes it to the
          // DOM, where the combobox pattern needs it, and native reads it as a group.
          {...(combobox.getListProps() as unknown as ViewProps)}
          ref={list}
          onLayout={revealList}
          className="overflow-hidden border border-border bg-popover"
          style={{ borderRadius: surfaceRadius(visual, 'lg') }}
        >
          {loading ? (
            <View className="min-h-12 flex-row items-center gap-2 px-3">
              <Spinner size="sm" />
              <Text variant="caption">Searching…</Text>
            </View>
          ) : suggestions.length === 0 ? (
            <Text variant="caption" className="px-3 py-3">
              {emptyText}
            </Text>
          ) : (
            suggestions.map((option) => (
              <Pressable
                key={option.id}
                {...combobox.getOptionProps(option.id)}
                // Focus stays in the field, as the combobox pattern asks: rows are not
                // Tab stops, and the arrow keys mark the active one.
                tabIndex={-1}
                focusIndicator="inset"
                className={cn(
                  'min-h-12 flex-row items-center gap-3 px-3 py-2 active:bg-state-pressed',
                  option.id === activeId && 'bg-state-hover'
                )}
              >
                <View className="flex-1 gap-0.5">
                  <Text
                    className="text-popover-foreground"
                    style={typographyStyle(visual, 'label')}
                  >
                    {option.label}
                  </Text>
                  {option.description ? <Text variant="caption">{option.description}</Text> : null}
                </View>
                {option.id === value ? <CheckGlyph size={14} /> : null}
              </Pressable>
            ))
          )}
        </View>
      ) : null}
      {/* iOS and Android hear the count from the behavior; the web reads it here. */}
      {Platform.OS === 'web' ? (
        <Text aria-live="polite" className="web:sr-only">
          {status}
        </Text>
      ) : null}
    </>
  );
}
