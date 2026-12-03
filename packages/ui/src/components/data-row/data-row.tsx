import React, { createContext, useContext, useMemo } from 'react';
import {
  View,
  type GestureResponderEvent,
  type TextInstance,
  type TextProps,
  type ViewInstance,
  type ViewProps,
} from 'react-native';
import { Text } from '../text';
import { cn } from '../../lib/cn';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { Pressable } from '../pressable';
import { tv } from '../../lib/tv';
import { useVisualTokens } from '../../lib/visual-tokens';
import { touchHitSlop, typographyStyle } from '../../lib/recipes';
import type { ForwardRefComponent } from '../../lib/ref-types';

const dataRowVariants = tv({
  base: 'w-full flex-row items-center gap-3',
  variants: {
    size: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

function getDataRowStyle(visual: ReturnType<typeof useVisualTokens>, size: 'default' | 'compact') {
  if (size === 'compact') {
    return {
      minHeight: Math.round((visual.controlHeightSm + visual.controlHeightDefault) / 2),
      paddingVertical: Math.max(4, Math.round(visual.controlPaddingYSm * 0.75)),
    };
  }
  return {
    minHeight: visual.controlHeightDefault,
    paddingVertical: visual.controlPaddingYSm,
  };
}

const dataRowLabelVariants = tv({
  base: 'font-medium text-foreground',
  variants: {
    size: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

const dataRowDescriptionVariants = tv({
  base: 'text-muted-foreground',
  variants: {
    size: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

const dataRowValueVariants = tv({
  base: 'font-medium text-foreground text-right',
  variants: {
    size: {
      default: '',
      compact: '',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

interface DataRowContextValue {
  size: 'default' | 'compact';
}

const DataRowContext = createContext<DataRowContextValue>({
  size: 'default',
});

export interface DataRowProps extends ViewProps {
  /** `compact` tightens the height and text for dense lists. */
  size?: 'default' | 'compact';
  className?: string;
  /**
   * Make the whole row one button: role, pressed background and focus ring included.
   * Without it the row is plain content, so a row that does nothing never looks disabled.
   */
  onPress?: (event: GestureResponderEvent) => void;
  /** Long-press handler; only used together with `onPress`. */
  onLongPress?: (event: GestureResponderEvent) => void;
  /**
   * Keep the row a button but stop it firing, dimmed and announced as disabled — for a
   * row whose action is busy. Only used together with `onPress`.
   */
  disabled?: boolean;
}

export interface DataRowLeftProps extends ViewProps {
  className?: string;
}

export interface DataRowCenterProps extends ViewProps {
  className?: string;
}

export interface DataRowRightProps extends ViewProps {
  className?: string;
}

export interface DataRowLabelProps extends TextProps {
  className?: string;
}

export interface DataRowDescriptionProps extends TextProps {
  className?: string;
}

export interface DataRowValueProps extends TextProps {
  className?: string;
}

const DataRow: ForwardRefComponent<ViewInstance, DataRowProps> = React.forwardRef(
  ({ className, size = 'default', style, onPress, onLongPress, disabled, ...props }, ref) => {
    const visual = useVisualTokens();
    const contextValue = useMemo(() => ({ size }), [size]);
    const tokenStyle = getDataRowStyle(visual, size);
    const rowStyle = [withoutClassOverrides(tokenStyle, className), style];
    return (
      <DataRowContext.Provider value={contextValue}>
        {onPress ? (
          <Pressable
            ref={ref}
            focusIndicator="inset"
            onPress={onPress}
            onLongPress={onLongPress}
            disabled={disabled}
            className={cn(
              dataRowVariants({ size }),
              !disabled && 'active:bg-state-pressed',
              className
            )}
            style={rowStyle}
            hitSlop={touchHitSlop(tokenStyle.minHeight)}
            {...props}
          />
        ) : (
          <View
            ref={ref}
            className={cn(dataRowVariants({ size }), className)}
            style={rowStyle}
            {...props}
          />
        )}
      </DataRowContext.Provider>
    );
  }
);

DataRow.displayName = 'DataRow';

const DataRowLeft: ForwardRefComponent<ViewInstance, DataRowLeftProps> = React.forwardRef(
  ({ className, ...props }, ref) => {
    return (
      <View
        ref={ref}
        className={cn('shrink-0 items-center justify-center', className)}
        {...props}
      />
    );
  }
);

DataRowLeft.displayName = 'DataRowLeft';

const DataRowCenter: ForwardRefComponent<ViewInstance, DataRowCenterProps> = React.forwardRef(
  ({ className, ...props }, ref) => {
    return <View ref={ref} className={cn('min-w-0 flex-1 gap-0.5', className)} {...props} />;
  }
);

DataRowCenter.displayName = 'DataRowCenter';

const DataRowRight: ForwardRefComponent<ViewInstance, DataRowRightProps> = React.forwardRef(
  ({ className, style, ...props }, ref) => {
    const visual = useVisualTokens();
    return (
      <View
        ref={ref}
        className={cn('ml-2 shrink-0 items-end justify-center', className)}
        style={[{ maxWidth: `${visual.dataRowRightMaxWidthRatio * 100}%` }, style]}
        {...props}
      />
    );
  }
);

DataRowRight.displayName = 'DataRowRight';

const DataRowLabel: ForwardRefComponent<TextInstance, DataRowLabelProps> = React.forwardRef(
  ({ className, style, ...props }, ref) => {
    const { size } = useContext(DataRowContext);
    const visual = useVisualTokens();

    return (
      <Text
        ref={ref}
        className={cn(dataRowLabelVariants({ size }), className)}
        style={[
          withoutClassOverrides(
            typographyStyle(visual, size === 'compact' ? 'caption' : 'label'),
            className
          ),
          style,
        ]}
        numberOfLines={1}
        {...props}
      />
    );
  }
);

DataRowLabel.displayName = 'DataRowLabel';

const DataRowDescription: ForwardRefComponent<TextInstance, DataRowDescriptionProps> =
  React.forwardRef(({ className, style, ...props }, ref) => {
    const { size } = useContext(DataRowContext);
    const visual = useVisualTokens();

    return (
      <Text
        ref={ref}
        className={cn(dataRowDescriptionVariants({ size }), className)}
        style={
          size === 'compact'
            ? [{ fontSize: visual.dataRowCompactDescriptionSize }, style]
            : [withoutClassOverrides(typographyStyle(visual, 'caption'), className), style]
        }
        numberOfLines={2}
        {...props}
      />
    );
  });

DataRowDescription.displayName = 'DataRowDescription';

const DataRowValue: ForwardRefComponent<TextInstance, DataRowValueProps> = React.forwardRef(
  ({ className, style, ...props }, ref) => {
    const { size } = useContext(DataRowContext);
    const visual = useVisualTokens();

    return (
      <Text
        ref={ref}
        className={cn(dataRowValueVariants({ size }), className)}
        style={[
          withoutClassOverrides(
            typographyStyle(visual, size === 'compact' ? 'caption' : 'label'),
            className
          ),
          style,
        ]}
        numberOfLines={1}
        {...props}
      />
    );
  }
);

DataRowValue.displayName = 'DataRowValue';

export {
  DataRow,
  DataRowLeft,
  DataRowCenter,
  DataRowRight,
  DataRowLabel,
  DataRowDescription,
  DataRowValue,
  dataRowVariants,
};
