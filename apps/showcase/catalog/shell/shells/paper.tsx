import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, Pattern, Rect } from 'react-native-svg';
import { cn, Text, useIconColors, useThemeColors } from '@thewhileloop/whileui';
import type { SectionProps } from '../../ui';
import { Wordmark } from '../brand';
import { categories, type ShowcaseCategory } from '../categories';
import { DisplayText } from '../display-text';
import { ChromeRow, EyebrowGroupLabel, IconButton, pad } from './parts';
import type { ChromeAction, LookShell } from './types';

/**
 * Print: a Swiss specimen sheet. No picture: the page is graph paper, a faint dot grid.
 * Each category opens like a poster, a heavy ink rule over a giant poster-red numeral
 * set beside the title. Sections are numbered entries between hairlines; the active
 * category carries a red square. One ink, ultramarine for actions, red for signals only.
 * Nothing moves: a category change is a cut.
 */

/** The grid's pitch. */
const GRID = 24;

/**
 * Graph paper: a 24px dot grid in the ink colour, faint enough to read as texture rather
 * than pattern, and drawn, so it follows the scheme.
 */
function PaperBackdrop() {
  const { foreground } = useThemeColors();
  return (
    <View pointerEvents="none" aria-hidden style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="paper-grid" width={GRID} height={GRID} patternUnits="userSpaceOnUse">
            <Circle cx={GRID / 2} cy={GRID / 2} r={1} fill={foreground} fillOpacity={0.16} />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#paper-grid)" />
      </Svg>
    </View>
  );
}

function PaperChrome({ wide, actions }: { wide: boolean; actions: ChromeAction[] }) {
  const colors = useIconColors();
  return (
    <ChromeRow
      className={cn('border-b border-border bg-background', wide ? 'h-16 px-6' : 'h-14 px-5')}
      wordmark={<Wordmark size={wide ? 'lg' : 'default'} />}
      actions={actions}
      renderAction={(action) => (
        <IconButton
          action={action}
          color={colors.foreground}
          className="h-10 w-10 rounded-sm border border-border"
        />
      )}
    />
  );
}

function PaperNavFrame({ rail, children }: { rail: boolean; children: React.ReactNode }) {
  return (
    <View className={rail ? 'px-3 py-3' : 'border-b border-border bg-background py-2'}>
      {children}
    </View>
  );
}

/**
 * A poster opening: a heavy ink rule, then the numeral in red beside the title. On a phone
 * the giant numeral would fill half the first screen and repeat the line above the title,
 * so it shows only where there is room for it.
 */
function PaperCover({ category, wide }: { category: ShowcaseCategory; wide: boolean }) {
  const ordinal = pad(categories.indexOf(category) + 1);
  const numeral = (
    <DisplayText
      aria-hidden
      // Never a line box shorter than the type: iOS and Android clip the top of the
      // glyphs where the web lets them overflow; `leading-tight` clears this face's ascent.
      className="text-9xl leading-tight tracking-tighter text-accent"
    >
      {ordinal}
    </DisplayText>
  );
  return (
    <View className={wide ? 'pb-12 pt-12' : 'pb-6 pt-5'}>
      <View className={cn('h-[3px] bg-foreground', wide ? 'mb-6' : 'mb-5')} />
      <View className={cn(wide ? 'flex-row items-start gap-10' : 'gap-5')}>
        {wide ? numeral : null}
        <View className={cn('gap-3', wide && 'flex-1 pt-2')}>
          {/* Where this page sits is the nav's job; the eyebrow names the shelf. */}
          <Text variant="eyebrow" className="text-xs uppercase tracking-widest">
            {category.group}
          </Text>
          <DisplayText
            accessibilityRole="header"
            aria-level={1}
            className={cn(
              'leading-tight tracking-tighter text-foreground',
              wide ? 'text-6xl' : 'text-4xl'
            )}
          >
            {category.label}
          </DisplayText>
          <Text className="max-w-[520px] text-base leading-relaxed text-muted-foreground">
            {category.description}
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * One entry of the specimen sheet: a hairline, its number in red on the heading's line, the
 * demo. Number, heading, its line and the demo share one left edge.
 */
function PaperSection({ title, subtitle, ordinal, children }: SectionProps) {
  return (
    <View className="border-t border-foreground/20 pb-10 pt-5">
      <View className="mb-5 gap-1">
        <View className="flex-row items-baseline gap-2.5">
          {ordinal ? (
            <DisplayText aria-hidden weight="medium" className="text-sm text-accent">
              {pad(ordinal)}
            </DisplayText>
          ) : null}
          <Text variant="title" accessibilityRole="header" aria-level={2} className="flex-1">
            {title}
          </Text>
        </View>
        {subtitle ? <Text variant="caption">{subtitle}</Text> : null}
      </View>
      <View className="gap-4">{children}</View>
    </View>
  );
}

export const paperShell: LookShell = {
  Backdrop: PaperBackdrop,
  Chrome: PaperChrome,
  nav: {
    highlight: null,
    spring: null,
    chip: {
      horizontal: 'h-10 px-3',
      vertical: 'h-10 px-2',
      inactive: 'rounded-sm web:hover:bg-state-hover',
    },
    label: {
      active: 'font-semibold text-foreground',
      inactive: 'font-medium text-muted-foreground',
    },
    icon: (colors, active) => (active ? colors.foreground : colors.mutedForeground),
    marker: 'square',
    gap: 0,
    GroupLabel: EyebrowGroupLabel,
  },
  NavFrame: PaperNavFrame,
  railClassName: 'border-r border-border bg-background',
  Cover: PaperCover,
  Section: PaperSection,
};
