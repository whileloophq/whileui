import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import { useUniwind } from 'uniwind';
import { Calendar, type DateData } from 'react-native-calendars';
import { Text } from '../../components/text';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { cn } from '../../lib/cn';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { surfacePadding, surfaceRadius, typographyStyle } from '../../lib/recipes';
import type { FrostedSurfaceProps } from '../../parts/frosted-surface';
import { CalendarHeader } from './calendar-header';
import { useCalendarThemeFrom, type CalendarTheme } from './use-calendar-theme';
import { AgentPickerDraft, agentDate, useAgentPicker } from './agent-picker';
import { PickerSheet, PickerTrigger } from './picker-sheet';

export interface DatePickerModalProps extends FrostedSurfaceProps {
  /** Controlled: selected date in YYYY-MM-DD */
  value?: string | null;
  /** Controlled: change handler */
  onValueChange?: (date: string | null) => void;
  /** Modal open state */
  open: boolean;
  /** Modal open change handler */
  onOpenChange: (open: boolean) => void;
  /** Minimum selectable date YYYY-MM-DD */
  minDate?: string;
  /** Maximum selectable date YYYY-MM-DD */
  maxDate?: string;
  /** Calendar colours to use in place of the theme's, as React Native colour strings. */
  theme?: CalendarTheme;
  /** Trigger element. If not provided, no trigger is rendered. */
  trigger?: React.ReactNode;
  /** Title shown in modal header */
  title?: string;
  /** Button label for confirm */
  confirmLabel?: string;
  className?: string;
}

function formatDisplayDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Select date';
  const d = new Date(dateString + 'T12:00:00');
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

interface DatePickerSessionProps extends Omit<
  DatePickerModalProps,
  'trigger' | 'className' | 'title' | 'confirmLabel'
> {
  title: string;
  confirmLabel: string;
}

/** One opening of the sheet: its draft starts from the value each time it opens. */
function DatePickerModalSession({
  value,
  onValueChange,
  open,
  onOpenChange,
  minDate,
  maxDate,
  theme: customTheme,
  title,
  confirmLabel,
  ...frosted
}: DatePickerSessionProps) {
  const { theme } = useUniwind();
  const colors = useThemeColors();
  const visual = useVisualTokens();
  const calendarTheme = useCalendarThemeFrom(colors, customTheme);
  const [draftDate, setDraftDate] = useState<string | null>(value ?? null);

  const markedDates = useMemo(() => {
    if (!draftDate) return undefined;
    return {
      [draftDate]: {
        selected: true,
        disableTouchEvent: false,
        today: false,
      },
    };
  }, [draftDate]);

  const handleDayPress = useCallback((day: DateData) => {
    setDraftDate(day.dateString);
  }, []);

  const handleConfirm = useCallback(() => {
    onValueChange?.(draftDate ?? null);
    onOpenChange(false);
  }, [draftDate, onOpenChange, onValueChange]);

  const handleDismiss = useCallback(() => onOpenChange(false), [onOpenChange]);

  return (
    <PickerSheet
      open={open}
      title={title}
      confirmLabel={confirmLabel}
      onConfirm={handleConfirm}
      onDismiss={handleDismiss}
      visual={visual}
      colors={colors}
      {...frosted}
    >
      <AgentPickerDraft
        kind="date-field"
        label={title}
        value={draftDate}
        onValueChange={setDraftDate}
        parse={([date]) => agentDate(date, title, minDate, maxDate)}
      />
      <View style={{ padding: surfacePadding(visual, 'sm') }}>
        <View
          className="border-border overflow-hidden"
          style={{
            borderRadius: surfaceRadius(visual, 'lg'),
            borderWidth: visual.borderWidthHairline,
          }}
        >
          <Calendar
            key={theme}
            current={draftDate ?? value ?? undefined}
            onDayPress={handleDayPress}
            markedDates={markedDates}
            minDate={minDate}
            maxDate={maxDate}
            theme={calendarTheme as Record<string, unknown>}
            customHeader={CalendarHeader}
            enableSwipeMonths
            // Days from the next month were disabled yet still Tab stops, with no role.
            hideExtraDays
          />
        </View>
      </View>
    </PickerSheet>
  );
}

export function DatePickerModal({
  trigger,
  className,
  title = 'Select date',
  confirmLabel = 'Done',
  ...props
}: DatePickerModalProps) {
  useAgentPicker({
    kind: 'date-field',
    label: title,
    value: props.value,
    onValueChange: props.onValueChange,
    parse: ([date]) => agentDate(date, title, props.minDate, props.maxDate),
  });
  return (
    <>
      <PickerTrigger
        trigger={trigger}
        open={props.open}
        onOpenChange={props.onOpenChange}
        className={className}
      />
      {/* Remount per opening, so the draft starts from the value each time; a draft that
          outlived a cancel would reopen on the abandoned pick. Only the sheet: the trigger
          above keeps its place on the page, and its focus. */}
      <DatePickerModalSession
        key={props.open ? 'open' : 'closed'}
        title={title}
        confirmLabel={confirmLabel}
        {...props}
      />
    </>
  );
}

/** Compact trigger showing formatted date. Use as DatePickerModal's trigger prop. */
export function DatePickerTrigger({
  value,
  placeholder = 'Select date',
  className,
}: {
  value?: string | null;
  placeholder?: string;
  className?: string;
}) {
  const visual = useVisualTokens();
  return (
    <Text
      className={cn(value ? 'text-foreground' : 'text-muted-foreground', className)}
      style={withoutClassOverrides(typographyStyle(visual, 'body'), className)}
      numberOfLines={1}
    >
      {value ? formatDisplayDate(value) : placeholder}
    </Text>
  );
}

export { formatDisplayDate };
