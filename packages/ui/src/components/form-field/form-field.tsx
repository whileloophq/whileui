import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from 'react';
import {
  AccessibilityInfo,
  Platform,
  View,
  type TextInputInstance,
  type TextInstance,
  type TextProps,
  type ViewInstance,
  type ViewProps,
} from 'react-native';
import { Text } from '../text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { tv, type VariantProps } from '../../lib/tv';
import { useInteractionTokens } from '../../lib/interaction-tokens';
import { useVisualTokens } from '../../lib/visual-tokens';
import { typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';

const formFieldVariants = tv({
  base: 'w-full',
  variants: {
    density: {
      default: 'gap-1.5',
      compact: 'gap-1',
    },
  },
  defaultVariants: {
    density: 'default',
  },
});

const formControlVariants = tv({
  base: 'justify-center',
  variants: {
    density: {
      default: '',
      compact: '',
    },
    invalid: {
      true: '',
      false: '',
    },
  },
  defaultVariants: {
    density: 'default',
    invalid: false,
  },
});

type FormFieldDensity = NonNullable<VariantProps<typeof formFieldVariants>['density']>;

export interface FormFieldState {
  density: FormFieldDensity;
  invalid: boolean;
  disabled: boolean;
  required: boolean;
  /** Set inside a FormField: `FormLabel` takes it as its id and controls point to it. */
  labelId?: string;
  /**
   * The `FormLabel`'s text, when it is plain text. A text field on iOS, which has no
   * labelled-by, takes it as its name; agents read it as the field's label.
   */
  labelText?: string;
  /** The ids of the `FormMessage` and `FormHint` shown, for the field's `aria-describedby`. */
  describedBy?: string;
  /** Their text, message first: the field's hint on iOS and Android, which have no described-by. */
  description?: string;
}

const FormFieldContext = createContext<FormFieldState>({
  density: 'default',
  invalid: false,
  disabled: false,
  required: false,
});

export function useFormFieldState(): FormFieldState {
  return useContext(FormFieldContext);
}

/**
 * How a FormLabel and the text field it names find each other. Neither is exported
 * publicly. The label writes its text; the field attaches what the label needs to know
 * about it: how to focus it, whether it is editable, and whether the caller named it.
 */
interface LabelTarget {
  focus: () => void;
  editable: boolean;
  /** The caller named the field, so the label is not its name. */
  named: boolean;
}

/** A hint or message shown under the field: its id, and its text when it is plain text. */
interface FieldNote {
  id: string;
  text?: string;
}

interface FormLabelLink {
  writeText: (text: string | undefined) => void;
  attach: (target: LabelTarget) => () => void;
  /** The `FormHint` or `FormMessage` shown, or `undefined` when there is none. */
  writeNote: (kind: 'hint' | 'message', note: FieldNote | undefined) => void;
}

const FormLabelLinkContext = createContext<FormLabelLink | undefined>(undefined);
const FormLabelTargetContext = createContext<LabelTarget | undefined>(undefined);

/** A FormField as a form around it sees it: whether it has an error, and how to focus it. */
interface FieldEntry {
  invalid: boolean;
  /** Set while the field has an editable text control beside its `FormLabel`. */
  focus?: () => void;
}

/** The FormFields inside a form, in the order they mounted. */
export type FormFields = Set<{ current: FieldEntry }>;

/** Provided by a form that moves focus to its first field with an error. Not public. */
export const FormFieldsContext = createContext<FormFields | undefined>(undefined);

/**
 * Focuses the first field with an error that can take focus. A screen reader then reads its
 * label and its message; one focus, where several announcements would cut each other off.
 */
export function focusFirstInvalid(fields: FormFields): void {
  for (const field of fields) {
    if (field.current.invalid && field.current.focus) {
      field.current.focus();
      return;
    }
  }
}

/**
 * Ties a text field to its FormLabel. Pressing the label focuses the field, as a label
 * does on the web, while it is editable; on iOS the field takes the label's text as its
 * name and VoiceOver skips the label, so the name is read once.
 */
export function useLabelledField(
  input: RefObject<TextInputInstance | null>,
  { editable, named }: { editable: boolean; named: boolean }
): void {
  const link = useContext(FormLabelLinkContext);
  useEffect(() => {
    if (!link) return;
    return link.attach({ focus: () => input.current?.focus(), editable, named });
  }, [link, editable, named, input]);
}

function plainText(children: React.ReactNode): string | undefined {
  if (typeof children === 'string' || typeof children === 'number') return String(children);
  if (Array.isArray(children) && children.every((child) => typeof child === 'string')) {
    return children.join('');
  }
  return undefined;
}

interface CallerNaming {
  accessibilityLabel?: string;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  accessibilityLabelledBy?: string | string[];
}

/** Whether the caller names or links a field any of the four ways React Native allows. */
export function isCallerNamed(props: CallerNaming): boolean {
  return Boolean(
    props.accessibilityLabel ??
    props['aria-label'] ??
    props['aria-labelledby'] ??
    props.accessibilityLabelledBy
  );
}

/**
 * Accessibility props that tie a text control to its FormField: named by the FormLabel
 * unless the caller names it, and required when the field is. Spread before the caller's
 * props. Android and the web follow the link to the label; iOS has no labelled-by, so
 * there the field carries the label's text and `useLabelledField` hides the label.
 */
export function fieldAccessibilityProps(field: FormFieldState, props: CallerNaming) {
  const named = isCallerNamed(props);
  return {
    'aria-labelledby': named ? undefined : field.labelId,
    accessibilityLabel: !named && Platform.OS === 'ios' ? field.labelText : undefined,
    'aria-required': field.required || undefined,
    ...fieldDescriptionProps(field),
  };
}

/**
 * Accessibility props that describe a control by its FormField's `FormMessage` and
 * `FormHint`, so a screen reader reads an error with the field it belongs to. The web
 * links them by id; iOS and Android, which have no described-by, read their text as the
 * control's hint. Spread before the caller's props.
 */
export function fieldDescriptionProps(field: FormFieldState) {
  return Platform.OS === 'web'
    ? { 'aria-describedby': field.describedBy }
    : { accessibilityHint: field.description };
}

export interface FormFieldProps extends ViewProps, VariantProps<typeof formFieldVariants> {
  invalid?: boolean;
  disabled?: boolean;
  required?: boolean;
}

export interface FormLabelProps extends TextProps {
  showRequiredIndicator?: boolean;
}

export interface FormControlProps extends ViewProps {}

export interface FormHintProps extends TextProps {}

/**
 * The field's error. It is announced as it appears or changes: on the web it is an alert;
 * VoiceOver and TalkBack say its plain text when it appears after the FormField mounts.
 */
export interface FormMessageProps extends TextProps {}

const FormField: ForwardRefComponent<ViewInstance, FormFieldProps> = React.forwardRef(
  (
    {
      className,
      density = 'default',
      invalid = false,
      disabled = false,
      required = false,
      style,
      children,
      ...props
    },
    ref
  ) => {
    const interaction = useInteractionTokens();
    const labelId = useId();
    // Each changes when the label, hint or message or the field's state does, never as
    // someone types.
    const [labelText, setLabelText] = useState<string | undefined>(undefined);
    const [target, setTarget] = useState<LabelTarget | undefined>(undefined);
    const [hint, setHint] = useState<FieldNote | undefined>(undefined);
    const [message, setMessage] = useState<FieldNote | undefined>(undefined);
    // iOS and Android are told of a message that appears or changes; the web reads the
    // message itself, an alert. One present when the field mounts is part of the screen.
    const mounted = useRef(false);
    const lastSaid = useRef<string | undefined>(undefined);
    const contextValue = useMemo(() => {
      const notes = [message, hint].filter((note) => note !== undefined);
      const texts = notes.map((note) => note.text).filter(Boolean);
      return {
        density,
        invalid,
        disabled,
        required,
        labelId,
        labelText,
        describedBy: notes.map((note) => note.id).join(' ') || undefined,
        description: texts.join('. ') || undefined,
      };
    }, [density, disabled, hint, invalid, labelId, labelText, message, required]);
    const attach = useCallback((next: LabelTarget) => {
      setTarget(next);
      return () => setTarget((current) => (current === next ? undefined : current));
    }, []);
    const writeNote = useCallback((kind: 'hint' | 'message', note: FieldNote | undefined) => {
      (kind === 'hint' ? setHint : setMessage)(note);
      if (kind === 'hint') return;
      const text = note?.text;
      if (Platform.OS !== 'web' && mounted.current && text && text !== lastSaid.current) {
        AccessibilityInfo.announceForAccessibility(text);
      }
      lastSaid.current = text;
    }, []);
    useEffect(() => {
      // Runs after the effects of the notes inside it, so their first writes are not news.
      mounted.current = true;
      return () => {
        mounted.current = false;
      };
    }, []);

    const fields = useContext(FormFieldsContext);
    const entry = useRef<FieldEntry>({ invalid });
    useLayoutEffect(() => {
      entry.current = { invalid, focus: target?.editable ? target.focus : undefined };
    });
    useEffect(() => {
      if (!fields) return;
      fields.add(entry);
      return () => {
        fields.delete(entry);
      };
    }, [fields]);
    const link = useMemo<FormLabelLink>(
      () => ({ writeText: setLabelText, attach, writeNote }),
      [attach, writeNote]
    );
    return (
      <FormFieldContext.Provider value={contextValue}>
        <FormLabelLinkContext.Provider value={link}>
          <FormLabelTargetContext.Provider value={target}>
            <View
              ref={ref}
              className={cn(formFieldVariants({ density }), className)}
              {...props}
              // The caller's style joins the disabled dimming instead of replacing it.
              style={[disabled ? { opacity: interaction.disabledOpacitySoft } : null, style]}
            >
              {children}
            </View>
          </FormLabelTargetContext.Provider>
        </FormLabelLinkContext.Provider>
      </FormFieldContext.Provider>
    );
  }
);

FormField.displayName = 'FormField';

const FormLabel: ForwardRefComponent<TextInstance, FormLabelProps> = React.forwardRef(
  ({ className, showRequiredIndicator = true, children, style, ...props }, ref) => {
    const { invalid, disabled, required, labelId } = useContext(FormFieldContext);
    const link = useContext(FormLabelLinkContext);
    const target = useContext(FormLabelTargetContext);
    const visual = useVisualTokens();
    const indicator = required && showRequiredIndicator;
    const text = plainText(children);
    useEffect(() => {
      link?.writeText(text);
    }, [link, text]);
    // On iOS the field beside it carries this text as its name, so VoiceOver reads it there.
    const namesField =
      Platform.OS === 'ios' && target !== undefined && !target.named && text !== undefined;

    return (
      <Text
        ref={ref}
        nativeID={labelId}
        // iOS reads nested Text as one string, so hiding the asterisk alone still says
        // "star"; a plain-text label names it once. The control announces "required".
        accessibilityLabel={indicator && typeof children === 'string' ? children : undefined}
        aria-hidden={namesField || undefined}
        // A label with no editable field beside it stays plain text: Android announces a
        // pressable one as something to activate.
        onPress={target?.editable ? target.focus : undefined}
        className={cn(
          'font-medium text-foreground',
          invalid && 'text-destructive',
          disabled && 'text-muted-foreground',
          className
        )}
        style={[withoutClassOverrides(typographyStyle(visual, 'label'), className), style]}
        {...props}
      >
        {children}
        {indicator ? (
          <Text aria-hidden className="text-destructive">
            {' *'}
          </Text>
        ) : null}
      </Text>
    );
  }
);

FormLabel.displayName = 'FormLabel';

const FormControl: ForwardRefComponent<ViewInstance, FormControlProps> = React.forwardRef(
  ({ className, style, ...props }, ref) => {
    const { density, invalid, disabled } = useContext(FormFieldContext);
    const interaction = useInteractionTokens();
    const visual = useVisualTokens();

    return (
      <View
        ref={ref}
        className={cn(
          formControlVariants({ density, invalid }),
          invalid && 'ring-1 ring-destructive-soft-border',
          className
        )}
        style={[
          withoutClassOverrides(
            {
              minHeight:
                density === 'compact' ? visual.controlHeightSm : visual.controlHeightDefault,
              ...(invalid ? { borderRadius: visual.radiusMd } : null),
            },
            className
          ),
          disabled ? { opacity: interaction.disabledOpacitySoft } : null,
          style,
        ]}
        {...props}
      />
    );
  }
);

FormControl.displayName = 'FormControl';

/** Tells the FormField a hint or message is shown, with its text, and returns its id. */
function useFieldNote(kind: 'hint' | 'message', children: React.ReactNode, shown: boolean) {
  const link = useContext(FormLabelLinkContext);
  const id = useId();
  const text = plainText(children);
  useEffect(() => {
    if (!link || !shown) return;
    link.writeNote(kind, { id, text });
    return () => link.writeNote(kind, undefined);
  }, [link, kind, id, text, shown]);
  return id;
}

const FormHint: ForwardRefComponent<TextInstance, FormHintProps> = React.forwardRef(
  ({ className, style, children, ...props }, ref) => {
    const { invalid } = useContext(FormFieldContext);
    const visual = useVisualTokens();
    const id = useFieldNote('hint', children, true);

    return (
      <Text
        ref={ref}
        nativeID={id}
        className={cn('text-muted-foreground', invalid && 'text-destructive', className)}
        style={[withoutClassOverrides(typographyStyle(visual, 'caption'), className), style]}
        {...props}
      >
        {children}
      </Text>
    );
  }
);

FormHint.displayName = 'FormHint';

const FormMessage: ForwardRefComponent<TextInstance, FormMessageProps> = React.forwardRef(
  ({ className, children, style, ...props }, ref) => {
    const visual = useVisualTokens();
    const shown = children !== undefined && children !== null && children !== false;
    const id = useFieldNote('message', children, shown);

    if (!shown) return null;

    return (
      <Text
        ref={ref}
        nativeID={id}
        // The field it describes reads it when focused. On the web an alert, which a browser
        // announces as it appears or changes; on iOS and Android its FormField announces it.
        role={Platform.OS === 'web' ? 'alert' : undefined}
        className={cn('font-medium text-destructive', className)}
        style={[withoutClassOverrides(typographyStyle(visual, 'caption'), className), style]}
        {...props}
      >
        {children}
      </Text>
    );
  }
);

FormMessage.displayName = 'FormMessage';

export {
  FormField,
  FormLabel,
  FormControl,
  FormHint,
  FormMessage,
  formFieldVariants,
  formControlVariants,
};
