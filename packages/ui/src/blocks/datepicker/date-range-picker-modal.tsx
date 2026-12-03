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
import { AgentPickerDraft, agentDateRange, useAgentPicker } from './agent-picker';
import { PickerSheet, PickerTrigger } from './picker-sheet';

type MarkedDates = Record<
  string,
  {
    startingDay?: boolean;
    endingDay?: boolean;
    color?: string;
    textColor?: string;
    today?: boolean;
  }
>;

export interface DateRange {
  start: string;
  end: string;
}

export interface DateRangePickerModalProps extends FrostedSurfaceProps {
  /** Controlled: selected range */
  value?: DateRange | null;
  /** Controlled: change handler */
  onValueChange?: (range: DateRange | null) => void;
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

function formatRangeDisplay(range: DateRange | null | undefined): string {
  if (!range) return 'Select date range';
  const start = new Date(range.start + 'T12:00:00');
  const end = new Date(range.end + 'T12:00:00');
  const fmt = (d: Date) =>
    d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  return `${fmt(start)} – ${fmt(end)}`;
}

function toLocalDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildMarkedDates(start: string, end: string, theme: CalendarTheme): MarkedDates {
  const color = theme.selectedDayBackgroundColor;
  const textColor = theme.selectedDayTextColor;
  const marked: MarkedDates = {};
  const [startY, startM, startD] = start.split('-').map(Number);
  const [endY, endM, endD] = end.split('-').map(Number);

  const curr = new Date(startY, startM - 1, startD);
  const e = new Date(endY, endM - 1, endD);

  while (curr.getTime() <= e.getTime()) {
    const key = toLocalDateString(curr);
    marked[key] = {
      startingDay: key === start,
      endingDay: key === end,
      color,
      textColor,
      today: false, // Prefer range style over "today" when end/start date is today
    };
    curr.setDate(curr.getDate() + 1);
  }
  return marked;
}

interface DateRangePickerSessionProps extends Omit<
  DateRangePickerModalProps,
  'trigger' | 'className' | 'title' | 'confirmLabel'
> {
  title: string;
  confirmLabel: string;
}

/** One opening of the sheet: its draft starts from the value each time it opens. */
function DateRangePickerModalSession({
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
}: DateRangePickerSessionProps) {
  const { theme } = useUniwind();
  const colors = useThemeColors();
  const visual = useVisualTokens();
  const calendarTheme = useCalendarThemeFrom(colors, customTheme);

  const [draftStart, setDraftStart] = useState<string | null>(value?.start ?? null);
  const [draftEnd, setDraftEnd] = useState<string | null>(value?.end ?? null);

  const markedDates = useMemo((): MarkedDates => {
    const color = calendarTheme.selectedDayBackgroundColor;
    const textColor = calendarTheme.selectedDayTextColor;
    if (!draftStart || !draftEnd) {
      if (draftStart) {
        return {
          [draftStart]: {
            startingDay: true,
            endingDay: true,
            color,
            textColor,
            today: false,
          },
        };
      }
      return {};
    }
    const [start, end] = draftStart <= draftEnd ? [draftStart, draftEnd] : [draftEnd, draftStart];
    return buildMarkedDates(start, end, calendarTheme);
  }, [draftStart, draftEnd, calendarTheme]);

  const handleDayPress = useCallback(
    (day: DateData) => {
      const d = day.dateString;
      if (!draftStart || draftEnd) {
        setDraftStart(d);
        setDraftEnd(null);
      } else {
        setDraftEnd(d);
      }
    },
    [draftStart, draftEnd]
  );

  const handleConfirm = useCallback(() => {
    if (draftStart) {
      const start = draftStart;
      const end = draftEnd ?? draftStart;
      onValueChange?.({
        start: start <= end ? start : end,
        end: start <= end ? end : start,
      });
    } else {
      onValueChange?.(null);
    }
    onOpenChange(false);
  }, [draftStart, draftEnd, onValueChange, onOpenChange]);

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
        kind="date-range-field"
        label={title}
        value={draftStart ? { start: draftStart, end: draftEnd ?? draftStart } : null}
        onValueChange={(range) => {
          setDraftStart(range?.start ?? null);
          setDraftEnd(range?.end ?? null);
        }}
        parse={([start, end]) => agentDateRange(start, end, title, minDate, maxDate)}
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
            current={draftStart ?? value?.start ?? undefined}
            onDayPress={handleDayPress}
            markedDates={markedDates}
            markingType="period"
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

export function DateRangePickerModal({
  trigger,
  className,
  title = 'Select date range',
  confirmLabel = 'Done',
  ...props
}: DateRangePickerModalProps) {
  useAgentPicker({
    kind: 'date-range-field',
    label: title,
    value: props.value,
    onValueChange: props.onValueChange,
    parse: ([start, end]) => agentDateRange(start, end, title, props.minDate, props.maxDate),
  });
  return (
    <>
      <PickerTrigger
        trigger={trigger}
        open={props.open}
        onOpenChange={props.onOpenChange}
        className={className}
      />
      {/* Remount per opening, so the draft starts from the value each time. Only the
          sheet: the trigger above keeps its place on the page, and its focus. */}
      <DateRangePickerModalSession
        key={props.open ? 'open' : 'closed'}
        title={title}
        confirmLabel={confirmLabel}
        {...props}
      />
    </>
  );
}

/** Compact trigger showing formatted range. Use as DateRangePickerModal's trigger prop. */
export function DateRangePickerTrigger({
  value,
  placeholder = 'Select date range',
  className,
}: {
  value?: DateRange | null;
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
      {value ? formatRangeDisplay(value) : placeholder}
    </Text>
  );
}

export { formatRangeDisplay };
