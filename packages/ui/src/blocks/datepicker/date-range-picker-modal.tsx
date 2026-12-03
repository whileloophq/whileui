import React, { useCallback, useMemo, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { FieldTrigger } from '../../components/field-trigger';
import { OverlayBackdrop } from '../../parts/overlay-backdrop';
import { OverlayHost } from '../../parts/overlay-host';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUniwind } from 'uniwind';
import { Calendar, type DateData } from 'react-native-calendars';
import { Text } from '../../components/text';
import { Button, ButtonText } from '../../components/button';
import { withoutClassOverrides } from '../../lib/class-overrides';
import { cn } from '../../lib/cn';
import { useThemeColors } from '../../lib/theme-colors';
import { useVisualTokens } from '../../lib/visual-tokens';
import { surfacePadding, surfaceRadius, typographyStyle } from '../../lib/recipes';
import { getFrostedSurface, type FrostedSurfaceProps } from '../../parts/frosted-surface';
import { CalendarHeader } from './calendar-header';
import { useCalendarThemeFrom, type CalendarTheme } from './use-calendar-theme';
import { AgentHidden } from '../../lib/agent-control';
import { AgentPickerDraft, agentDate, useAgentPicker } from './agent-picker';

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

function DateRangePickerModalSession({
  value,
  onValueChange,
  open,
  onOpenChange,
  minDate,
  maxDate,
  theme: customTheme,
  trigger,
  title = 'Select date range',
  confirmLabel = 'Done',
  className,
  frosted = false,
  blurIntensity,
  blurTintToken,
}: DateRangePickerModalProps) {
  const insets = useSafeAreaInsets();
  const { theme } = useUniwind();
  const colors = useThemeColors();
  const visual = useVisualTokens();
  const frostedSurface = getFrostedSurface(visual, colors, {
    frosted,
    blurIntensity,
    blurTintToken,
    defaultTintToken: 'surfaceTranslucent',
    defaultBlurPreset: 'medium',
  });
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
    setDraftStart(null);
    setDraftEnd(null);
  }, [draftStart, draftEnd, onValueChange, onOpenChange]);

  const handleOpen = useCallback(() => {
    setDraftStart(value?.start ?? null);
    setDraftEnd(value?.end ?? null);
    onOpenChange(true);
  }, [value, onOpenChange]);

  const handleBackdropPress = useCallback(() => {
    onOpenChange(false);
    setDraftStart(null);
    setDraftEnd(null);
  }, [onOpenChange]);

  return (
    <>
      {trigger ? (
        // The picker registers itself with agents as a field they set; the button that opens
        // it would be a second, nameless control for the same value.
        <AgentHidden>
          <FieldTrigger onPress={handleOpen} aria-expanded={open} className={className}>
            {trigger}
          </FieldTrigger>
        </AgentHidden>
      ) : null}

      <OverlayHost
        open={open}
        label={title}
        animationType="slide"
        onRequestClose={handleBackdropPress}
      >
        <AgentPickerDraft
          kind="date-range-field"
          label={title}
          value={draftStart ? { start: draftStart, end: draftEnd ?? draftStart } : null}
          onValueChange={(range) => {
            setDraftStart(range?.start ?? null);
            setDraftEnd(range?.end ?? null);
          }}
          parse={([start, end]) => {
            const range = {
              start: agentDate(start, title, minDate, maxDate),
              end: agentDate(end, title, minDate, maxDate),
            };
            if (range.end < range.start) throw new Error(`"${title}" ends before it starts.`);
            return range;
          }}
        />
        <View className="flex-1 justify-end" style={{ backgroundColor: colors.overlay }}>
          <OverlayBackdrop onDismiss={handleBackdropPress} />
          <View
            className={cn(
              'border border-border relative overflow-hidden',
              frosted ? 'bg-transparent' : 'bg-background'
            )}
            style={
              [
                {
                  borderTopLeftRadius: surfaceRadius(visual, 'xl'),
                  borderTopRightRadius: surfaceRadius(visual, 'xl'),
                  paddingBottom: Math.max(insets.bottom, surfacePadding(visual, 'sm')),
                } as ViewStyle,
                frostedSurface.surfaceStyle,
              ] as StyleProp<ViewStyle>
            }
          >
            {frostedSurface.overlay}
            <View
              className="flex-row items-center justify-between border-b border-border"
              style={{
                paddingHorizontal: surfacePadding(visual, 'sm'),
                paddingVertical: visual.controlPaddingYDefault,
              }}
            >
              <Text className="font-medium text-foreground" style={typographyStyle(visual, 'body')}>
                {title}
              </Text>
              <Button size="sm" onPress={handleConfirm}>
                <ButtonText>{confirmLabel}</ButtonText>
              </Button>
            </View>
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
          </View>
        </View>
      </OverlayHost>
    </>
  );
}

export function DateRangePickerModal(props: DateRangePickerModalProps) {
  const label = props.title ?? 'Select date range';
  useAgentPicker({
    kind: 'date-range-field',
    label,
    value: props.value,
    onValueChange: props.onValueChange,
    parse: ([start, end]) => {
      const range = {
        start: agentDate(start, label, props.minDate, props.maxDate),
        end: agentDate(end, label, props.minDate, props.maxDate),
      };
      if (range.end < range.start) throw new Error(`"${label}" ends before it starts.`);
      return range;
    },
  });
  const sessionKey = props.open ? 'open' : 'closed';
  return <DateRangePickerModalSession key={sessionKey} {...props} />;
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
