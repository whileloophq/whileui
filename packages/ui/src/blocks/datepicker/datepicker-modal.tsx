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

function DatePickerModalSession({
  value,
  onValueChange,
  open,
  onOpenChange,
  minDate,
  maxDate,
  theme: customTheme,
  trigger,
  title = 'Select date',
  confirmLabel = 'Done',
  className,
  frosted = false,
  blurIntensity,
  blurTintToken,
}: DatePickerModalProps) {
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
    setDraftDate(null);
  }, [draftDate, onOpenChange, onValueChange]);

  const handleDismiss = useCallback(() => {
    onOpenChange(false);
    setDraftDate(null);
  }, [onOpenChange]);

  const handleOpen = useCallback(() => {
    setDraftDate(value ?? null);
    onOpenChange(true);
  }, [onOpenChange, value]);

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

      <OverlayHost open={open} label={title} animationType="slide" onRequestClose={handleDismiss}>
        <AgentPickerDraft
          kind="date-field"
          label={title}
          value={draftDate}
          onValueChange={setDraftDate}
          parse={([date]) => agentDate(date, title, minDate, maxDate)}
        />
        {/* Containers only. Pressable defaults to `accessible: true`, which on iOS
            collapses the calendar and its controls into one accessibility element. */}
        <View className="flex-1 justify-end" style={{ backgroundColor: colors.overlay }}>
          <OverlayBackdrop onDismiss={handleDismiss} />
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
          </View>
        </View>
      </OverlayHost>
    </>
  );
}

export function DatePickerModal(props: DatePickerModalProps) {
  const label = props.title ?? 'Select date';
  useAgentPicker({
    kind: 'date-field',
    label,
    value: props.value,
    onValueChange: props.onValueChange,
    parse: ([date]) => agentDate(date, label, props.minDate, props.maxDate),
  });
  const sessionKey = props.open ? 'open' : 'closed';
  return <DatePickerModalSession key={sessionKey} {...props} />;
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
