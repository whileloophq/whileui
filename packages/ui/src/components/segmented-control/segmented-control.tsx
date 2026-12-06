import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  StyleSheet,
  useWindowDimensions,
  type LayoutChangeEvent,
  type TextProps,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { Text } from '../text';
import * as RadioGroupPrimitive from '@rn-primitives/radio-group';
import {
  AgentChoicesProvider,
  agentNameOf,
  useAgentChoice,
  useAgentChoiceGroup,
} from '../../lib/agent-control';
import { plainTextChildren } from '../../lib/node-text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { tv } from '../../lib/tv';
import { Pressable, type PressableProps } from '../pressable';
import { ScrollFade } from '../scroll-fade';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { useResolveFontFamily } from '../../lib/font-context';
import { controlHitSlop, typographyStyle } from '../../lib/recipes';

const segmentedControlVariants = tv({
  base: 'w-full flex-row items-center',
  variants: {
    variant: {
      default: '',
      pill: '',
    },
    wrap: {
      true: 'flex-wrap justify-center gap-1',
      false: 'flex-nowrap gap-1',
    },
    /** Sized to its segments inside a horizontal scroll view. */
    scroll: {
      true: 'w-auto',
      false: '',
    },
    size: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    wrap: true,
    scroll: false,
    size: 'default',
  },
});

const segmentedControlItemVariants = tv({
  base: 'min-w-0 flex-row items-center justify-center',
  variants: {
    variant: {
      default: '',
      pill: '',
    },
    selected: {
      true: '',
      false: '',
    },
    size: {
      default: '',
      compact: '',
    },
    disabled: {
      true: '',
      false: '',
    },
    wrap: {
      true: 'grow-0',
      false: 'flex-1',
    },
    /** As wide as its label, so segments overflow into the scroll view rather than shrink. */
    scroll: {
      true: 'flex-none',
      false: '',
    },
  },
  defaultVariants: {
    variant: 'default',
    selected: false,
    size: 'default',
    disabled: false,
    wrap: true,
    scroll: false,
  },
});

const segmentedControlItemTextVariants = tv({
  base: 'font-medium',
  variants: {
    selected: {
      true: 'text-foreground',
      false: 'text-muted-foreground',
    },
    size: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    selected: false,
    size: 'default',
  },
});

function getSegmentedContainerStyle(
  visual: ReturnType<typeof useVisualTokens>,
  colors: ReturnType<typeof useThemeColors>,
  variant: 'default' | 'pill'
) {
  const inset = Math.max(4, Math.round(visual.controlPaddingYSm * 0.5));
  return {
    borderRadius: variant === 'pill' ? 999 : visual.radiusXl,
    backgroundColor: colors.muted,
    padding: inset,
  };
}

function getSegmentedItemStyle(
  visual: ReturnType<typeof useVisualTokens>,
  colors: ReturnType<typeof useThemeColors>,
  size: 'default' | 'compact',
  variant: 'default' | 'pill',
  selected: boolean
) {
  const compact = size === 'compact';
  return {
    minHeight: compact ? visual.controlHeightSm : visual.controlHeightDefault,
    borderRadius: variant === 'pill' ? 999 : visual.radiusLg,
    paddingHorizontal: compact ? visual.controlPaddingXSm : visual.controlPaddingXDefault,
    paddingVertical: compact ? visual.controlPaddingYSm : visual.controlPaddingYDefault,
    borderWidth: selected ? visual.borderWidthHairline : 0,
    borderColor: selected ? colors.surfaceBorder : 'transparent',
    backgroundColor: selected ? colors.surfaceElevated : 'transparent',
  };
}

/** A host node whose box can be read during layout: an element on the web, and on the New Architecture. */
type Measurable = { getBoundingClientRect?: () => { x: number; width: number } };

/**
 * What `wrap="auto"` learned from one pass with every segment as wide as its label: the
 * width the control needs to show them in one row at equal widths. `key` names what the
 * labels were measured with, so new labels, type or size measure again.
 */
interface RowFit {
  key: string;
  needs: number;
}

interface SegmentedControlContextValue {
  value: string;
  variant: 'default' | 'pill';
  size: 'default' | 'compact';
  wrap: boolean;
  /** Each segment as wide as its label: under `wrap="scroll"`, and while `auto` measures. */
  scroll: boolean;
  disabled: boolean;
  /** Under `wrap="auto"`, each segment hands its node in to be measured. */
  measure?: (value: string, node: Measurable | null) => void;
}

const SegmentedControlContext = createContext<SegmentedControlContextValue>({
  value: '',
  variant: 'default',
  size: 'default',
  wrap: true,
  scroll: false,
  disabled: false,
});

/** The box of a host node, when the platform can read it while laying out. */
function boxOf(node: Measurable | null | undefined) {
  return typeof node?.getBoundingClientRect === 'function' ? node.getBoundingClientRect() : null;
}

interface SegmentedControlItemContextValue {
  selected: boolean;
  size: 'default' | 'compact';
}

const SegmentedControlItemContext = createContext<SegmentedControlItemContextValue>({
  selected: false,
  size: 'default',
});

export interface SegmentedControlProps extends ViewProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Pill = rounded-full items. */
  variant?: 'default' | 'pill';
  /**
   * `true` wraps segments onto more rows; `false` keeps one row and shares its width.
   * `'scroll'` keeps one row with each segment as wide as its label and scrolls
   * sideways when they do not fit, fading the edge with more past it (`ScrollFade`) —
   * for labels a phone cannot show in full.
   * `'auto'` keeps one row while every label fits its equal share of the width, and wraps
   * when one would not: it measures the labels before the first paint and decides again
   * when the control's width changes.
   * @default 'auto'
   */
  wrap?: boolean | 'auto' | 'scroll';
  size?: 'default' | 'compact';
  disabled?: boolean;
  className?: string;
}

export interface SegmentedControlItemProps extends Omit<PressableProps, 'children'> {
  value: string;
  children?: React.ReactNode;
  className?: string;
}

export interface SegmentedControlItemTextProps extends TextProps {
  className?: string;
}

function SegmentedControl({
  value: controlledValue,
  defaultValue = '',
  onValueChange,
  variant = 'default',
  wrap = 'auto',
  size = 'default',
  disabled = false,
  className,
  children,
  style: styleProp,
  ...props
}: SegmentedControlProps) {
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const [internalValue, setInternalValue] = useState(defaultValue);
  const value = controlledValue ?? internalValue;
  const items = useMemo(
    () =>
      React.Children.toArray(children).filter(
        (
          child
        ): child is React.ReactElement<{
          value?: string;
          children?: React.ReactNode;
          'aria-label'?: string;
          accessibilityLabel?: string;
        }> => React.isValidElement(child)
      ),
    [children]
  );
  const itemCount = items.length;

  // `auto`: one pass lays each segment out as wide as its label, reads the boxes before the
  // first paint, and settles on one row or wrapping. Anything that changes a label's width
  // (its words, the type, the text size setting, the control's size) is in the key, so it
  // measures again; a change of width alone decides again from what was measured.
  const auto = wrap === 'auto';
  const { fontScale } = useWindowDimensions();
  const labelFont = useResolveFontFamily('font-medium')?.style.fontFamily;
  const labelType = typographyStyle(visual, size === 'compact' ? 'caption' : 'label');
  const fitKey = auto
    ? JSON.stringify([
        items.map((item) => [item.props.value, agentNameOf(item.props)]),
        size,
        fontScale,
        labelFont,
        labelType,
        size === 'compact' ? visual.controlPaddingXSm : visual.controlPaddingXDefault,
      ])
    : '';
  const [fit, setFit] = useState<RowFit | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const needs = fit?.key === fitKey ? fit.needs : null;
  const measuring = auto && needs === null;
  const rootRef = useRef<Measurable>(null);
  const nodes = useRef(new Map<string, Measurable>());
  const measure = useCallback((itemValue: string, node: Measurable | null) => {
    if (node) nodes.current.set(itemValue, node);
    else nodes.current.delete(itemValue);
  }, []);

  useLayoutEffect(() => {
    if (!measuring) return;
    const root = boxOf(rootRef.current);
    const boxes = [...nodes.current.values()]
      .map(boxOf)
      .filter((box) => box !== null)
      .sort((a, b) => a.x - b.x);
    if (!root || boxes.length !== itemCount || itemCount === 0) {
      // Nothing to read layout from (a test renderer, or no segments): wrap above three
      // segments.
      setFit({ key: fitKey, needs: itemCount > 3 ? Number.POSITIVE_INFINITY : 0 });
      return;
    }
    const first = boxes[0]!;
    const last = boxes[boxes.length - 1]!;
    const widest = Math.max(...boxes.map((box) => box.width));
    const labels = boxes.reduce((sum, box) => sum + box.width, 0);
    const gaps = last.x + last.width - first.x - labels;
    const inset = first.x - root.x;
    setFit({ key: fitKey, needs: widest * itemCount + gaps + 2 * inset });
    setWidth(root.width);
  }, [fitKey, itemCount, measuring]);

  const { onLayout } = props;
  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      setWidth(event.nativeEvent.layout.width);
      onLayout?.(event);
    },
    [onLayout]
  );

  const scroll = wrap === 'scroll' || measuring;
  const shouldWrap = auto
    ? needs !== null &&
      (needs === Number.POSITIVE_INFINITY || (width !== null && width + 0.5 < needs))
    : wrap === true;

  const handleValueChange = useCallback(
    (nextValue: string) => {
      if (disabled || value === nextValue) {
        return;
      }
      setInternalValue(nextValue);
      onValueChange?.(nextValue);
    },
    [disabled, onValueChange, value]
  );
  const choices = useAgentChoiceGroup({
    kind: 'segmented-control',
    label: () => props['aria-label'] ?? props.accessibilityLabel,
    value,
    disabled,
    choose: handleValueChange,
  });

  const contextValue = useMemo(
    () => ({
      value,
      variant,
      size,
      wrap: shouldWrap,
      scroll,
      disabled,
      measure: auto ? measure : undefined,
    }),
    [auto, disabled, measure, scroll, shouldWrap, size, value, variant]
  );

  // One Tab stop, with the arrow keys moving the selection: the radio group pattern,
  // from `@rn-primitives/radio-group` (Radix on web).
  const group = (
    <RadioGroupPrimitive.Root
      value={value}
      onValueChange={handleValueChange}
      disabled={disabled}
      ref={rootRef as never}
      className={cn(
        // While measuring, the row keeps its full width so the box read is the one to fill.
        segmentedControlVariants({ variant, wrap: shouldWrap, scroll: wrap === 'scroll', size }),
        className
      )}
      // Flattened: on web the primitive's Radix root spreads this into an object, and a style
      // array becomes numeric keys the browser rejects.
      style={StyleSheet.flatten([
        withoutClassOverrides(getSegmentedContainerStyle(visual, colors, variant), className),
        styleProp,
      ])}
      {...props}
      onLayout={auto ? handleLayout : onLayout}
    >
      <AgentChoicesProvider value={choices}>{children}</AgentChoicesProvider>
    </RadioGroupPrimitive.Root>
  );

  return (
    <SegmentedControlContext.Provider value={contextValue}>
      {/* `auto` measures in place, its segments overflowing the row for that one pass
          before the paint. Measuring inside the scroll view and drawing without it changed
          the element above the group, which remounted the group and every segment. */}
      {wrap === 'scroll' ? <ScrollFade>{group}</ScrollFade> : group}
    </SegmentedControlContext.Provider>
  );
}

function SegmentedControlItem({
  value: itemValue,
  className,
  children,
  disabled: itemDisabled,
  style: styleProp,
  ...props
}: SegmentedControlItemProps) {
  const { value, variant, size, wrap, scroll, disabled, measure } =
    useContext(SegmentedControlContext);
  const selected = value === itemValue;
  const register = useCallback(
    (node: Measurable | null) => measure?.(itemValue, node),
    [itemValue, measure]
  );
  const finalDisabled = disabled || Boolean(itemDisabled);
  useAgentChoice({
    id: itemValue,
    label: agentNameOf({ ...props, children }),
    disabled: finalDisabled,
  });
  const visual = useVisualTokens();
  const colors = useThemeColors();
  const wrapBasisStyle: ViewStyle | undefined = wrap
    ? { flexBasis: `${visual.segmentedWrapBasisRatio * 100}%` }
    : undefined;
  const tokenStyle = withoutClassOverrides(
    getSegmentedItemStyle(visual, colors, size, variant, selected),
    className
  );
  const contextValue = useMemo(() => ({ selected, size }), [selected, size]);

  return (
    <SegmentedControlItemContext.Provider value={contextValue}>
      <RadioGroupPrimitive.Item value={itemValue} disabled={finalDisabled} asChild>
        <Pressable
          ref={measure ? (register as never) : undefined}
          className={cn(
            segmentedControlItemVariants({
              variant,
              selected,
              size,
              disabled: finalDisabled,
              wrap,
              scroll,
            }),
            className
          )}
          focusIndicator="inset"
          feedback="default"
          disabled={finalDisabled}
          // The caller's style comes last, so it can change the geometry and fill set here.
          style={(state) => [
            tokenStyle,
            wrapBasisStyle ?? null,
            typeof styleProp === 'function' ? styleProp(state) : styleProp,
          ]}
          hitSlop={controlHitSlop(visual, size === 'compact' ? 'sm' : 'default')}
          {...props}
        >
          {plainTextChildren(children) !== undefined ? (
            <SegmentedControlItemText>{children}</SegmentedControlItemText>
          ) : (
            children
          )}
        </Pressable>
      </RadioGroupPrimitive.Item>
    </SegmentedControlItemContext.Provider>
  );
}

function SegmentedControlItemText({ className, style, ...props }: SegmentedControlItemTextProps) {
  const { selected, size } = useContext(SegmentedControlItemContext);
  const visual = useVisualTokens();
  const typography = withoutClassOverrides(
    typographyStyle(visual, size === 'compact' ? 'caption' : 'label'),
    className
  );

  return (
    <Text
      className={cn(segmentedControlItemTextVariants({ selected, size }), className)}
      style={[typography, style]}
      numberOfLines={1}
      {...props}
    />
  );
}

SegmentedControl.displayName = 'SegmentedControl';
SegmentedControlItem.displayName = 'SegmentedControlItem';
SegmentedControlItemText.displayName = 'SegmentedControlItemText';

export {
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemText,
  segmentedControlVariants,
  segmentedControlItemVariants,
  segmentedControlItemTextVariants,
};
