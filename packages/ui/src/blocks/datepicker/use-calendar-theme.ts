import { useCSSVariable } from 'uniwind';
import type { ThemeColors } from '../../lib/theme-colors';
import { useThemeColors } from '../../lib/theme-colors';

/** Theme object for react-native-calendars. Pass to Calendar's theme prop. */
export interface CalendarTheme {
  backgroundColor?: string;
  calendarBackground?: string;
  textSectionTitleColor?: string;
  textSectionTitleDisabledColor?: string;
  selectedDayBackgroundColor?: string;
  selectedDayTextColor?: string;
  todayTextColor?: string;
  todayBackgroundColor?: string;
  dayTextColor?: string;
  textDisabledColor?: string;
  dotColor?: string;
  selectedDotColor?: string;
  arrowColor?: string;
  disabledArrowColor?: string;
  monthTextColor?: string;
  indicatorColor?: string;
  textDayFontFamily?: string;
  textMonthFontFamily?: string;
  textDayHeaderFontFamily?: string;
  textDayFontWeight?: string;
  textMonthFontWeight?: string;
  textDayHeaderFontWeight?: string;
  textDayFontSize?: number;
  textMonthFontSize?: number;
  textDayHeaderFontSize?: number;
  todayButtonFontFamily?: string;
  todayButtonFontWeight?: string;
  todayButtonFontSize?: number;
}

function buildCalendarTheme(c: ThemeColors, fontFamily?: string): CalendarTheme {
  return {
    backgroundColor: c.surfaceTranslucent,
    calendarBackground: c.surfaceTranslucent,
    textSectionTitleColor: c.mutedForeground,
    selectedDayBackgroundColor: c.primary,
    selectedDayTextColor: c.primaryForeground,
    todayTextColor: c.foreground,
    todayBackgroundColor: c.muted,
    dayTextColor: c.foreground,
    textDisabledColor: c.border,
    disabledArrowColor: c.border,
    dotColor: c.accent,
    selectedDotColor: c.primaryForeground,
    arrowColor: c.foreground,
    monthTextColor: c.foreground,
    ...(fontFamily && {
      textDayFontFamily: fontFamily,
      textMonthFontFamily: fontFamily,
      textDayHeaderFontFamily: fontFamily,
    }),
  };
}

/**
 * The react-native-calendars theme for the current Uniwind theme. Each key `customTheme`
 * defines replaces the base value; undefined keys keep it.
 */
export function useCalendarTheme(customTheme?: CalendarTheme): CalendarTheme {
  return useCalendarThemeFrom(useThemeColors(), customTheme);
}

/** `useCalendarTheme` for a component that has already read the theme's colours. */
export function useCalendarThemeFrom(c: ThemeColors, customTheme?: CalendarTheme): CalendarTheme {
  const [fontSans] = useCSSVariable(['--font-sans']);
  const fontFamily = typeof fontSans === 'string' && fontSans ? fontSans : undefined;
  const base = buildCalendarTheme(c, fontFamily);
  if (!customTheme) return base;
  const merged = { ...base };
  for (const [k, v] of Object.entries(customTheme)) {
    if (v !== undefined) merged[k as keyof CalendarTheme] = v;
  }
  return merged;
}
