import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useState,
  type RefObject,
} from 'react';
import {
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

interface FormLabelLink {
  writeText: (text: string | undefined) => void;
  attach: (target: LabelTarget) => () => void;
}

const FormLabelLinkContext = createContext<FormLabelLink | undefined>(undefined);
const FormLabelTargetContext = createContext<LabelTarget | undefined>(undefined);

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
  };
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
      ...props
    },
    ref
  ) => {
    const interaction = useInteractionTokens();
    const labelId = useId();
    // Both change when the label's text or the field's state does, never as someone types.
    const [labelText, setLabelText] = useState<string | undefined>(undefined);
    const [target, setTarget] = useState<LabelTarget | undefined>(undefined);
    const contextValue = useMemo(
      () => ({ density, invalid, disabled, required, labelId, labelText }),
      [density, disabled, invalid, labelId, labelText, required]
    );
    const attach = useCallback((next: LabelTarget) => {
      setTarget(next);
      return () => setTarget((current) => (current === next ? undefined : current));
    }, []);
    const link = useMemo<FormLabelLink>(() => ({ writeText: setLabelText, attach }), [attach]);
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
            />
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

const FormHint: ForwardRefComponent<TextInstance, FormHintProps> = React.forwardRef(
  ({ className, style, ...props }, ref) => {
    const { invalid } = useContext(FormFieldContext);
    const visual = useVisualTokens();

    return (
      <Text
        ref={ref}
        className={cn('text-muted-foreground', invalid && 'text-destructive-muted', className)}
        style={[withoutClassOverrides(typographyStyle(visual, 'caption'), className), style]}
        {...props}
      />
    );
  }
);

FormHint.displayName = 'FormHint';

const FormMessage: ForwardRefComponent<TextInstance, FormMessageProps> = React.forwardRef(
  ({ className, children, style, ...props }, ref) => {
    const visual = useVisualTokens();

    if (children === undefined || children === null || children === false) {
      return null;
    }

    return (
      <Text
        ref={ref}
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
