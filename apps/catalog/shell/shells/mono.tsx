import { View } from 'react-native';
import { cn, Text, useThemeColors } from '@thewhileloop/whileui';
import { THEME_ART } from '../../themes/art';
import type { SectionProps } from '../../ui';
import { Wordmark } from '../brand';
import { categories, type ShowcaseCategory } from '../categories';
import { DisplayText } from '../display-text';
import { ChromeRow, IconButton, pad, VeiledPicture } from './parts';
import type { ChromeAction, LookShell } from './types';
import { useCatalogTheme } from '../theme';

/**
 * Brutalist print: black, white, monospace, two-pixel rules, nothing rounded and nothing
 * moving. The chrome is a black band in both schemes; the categories are a plain list
 * whose active row inverts; the cover is type alone; sections are separated by heavy
 * rules with an inverted number tab. The stripe print sits faintly behind the top of the
 * page, swapped black for white at night.
 */

function MonoBackdrop() {
  return <VeiledPicture art={THEME_ART.mono} opacity={0.14} veil={[0.1, 0.35, 0.55]} />;
}

/**
 * Always black, so the band reads the same at noon and at night: the ink by day and the
 * page by night, which in this look are both black, with the other one for its words.
 */
function MonoChrome({ wide, actions }: { wide: boolean; actions: ChromeAction[] }) {
  const { scheme } = useCatalogTheme();
  const colors = useThemeColors();
  const night = scheme === 'dark';
  return (
    <ChromeRow
      className={cn(
        'border-b-2 border-foreground',
        night ? 'bg-background' : 'bg-foreground',
        wide ? 'h-16 px-6' : 'h-14 px-5'
      )}
      wordmark={
        <Wordmark
          size={wide ? 'lg' : 'default'}
          version="plain"
          className={night ? 'text-foreground' : 'text-background'}
          versionClassName={night ? 'text-foreground/70' : 'text-background/70'}
        />
      }
      actions={actions}
      renderAction={(action) => (
        <IconButton
          action={action}
          color={night ? colors.foreground : colors.background}
          className={cn('h-10 w-10 border-2', night ? 'border-foreground' : 'border-background')}
        />
      )}
    />
  );
}

function MonoGroupLabel({ label }: { label: string }) {
  return (
    <Text className="mb-1 mt-5 px-3 text-xs font-bold uppercase tracking-widest text-foreground">
      {label}
    </Text>
  );
}

function MonoNavFrame({ rail, children }: { rail: boolean; children: React.ReactNode }) {
  return (
    <View className={rail ? 'px-3 pt-1' : 'border-b-2 border-foreground bg-background py-2'}>
      {children}
    </View>
  );
}

/** Type alone: the index, the name set huge in capitals, one line, a heavy rule. */
function MonoCover({ category, wide }: { category: ShowcaseCategory; wide: boolean }) {
  return (
    <View className={cn('gap-4 border-b-2 border-foreground pb-8', wide ? 'pt-14' : 'pt-8')}>
      <Text className="text-xs font-bold uppercase tracking-widest text-foreground">
        Index {pad(categories.indexOf(category) + 1)} / {pad(categories.length)}
      </Text>
      <DisplayText
        accessibilityRole="header"
        aria-level={1}
        className={cn('uppercase leading-tight text-foreground', wide ? 'text-7xl' : 'text-4xl')}
      >
        {category.label}
      </DisplayText>
      <Text className="max-w-[560px] text-sm leading-relaxed text-foreground">
        {category.description}
      </Text>
    </View>
  );
}

/** A heavy rule, an inverted number tab beside the heading in capitals, then the demo. */
function MonoSection({ title, subtitle, ordinal, children }: SectionProps) {
  return (
    <View className="border-b-2 border-foreground pb-10 pt-6">
      {/* The number on the heading's line; the line below and the demo share its left edge. */}
      <View className="mb-6 gap-1.5">
        <View className="flex-row items-center gap-3">
          {ordinal ? (
            <View aria-hidden className="bg-foreground px-2 py-1">
              <Text className="text-xs font-bold text-background">{pad(ordinal)}</Text>
            </View>
          ) : null}
          <Text
            className="flex-1 text-sm font-bold uppercase tracking-wider text-foreground"
            accessibilityRole="header"
            aria-level={2}
          >
            {title}
          </Text>
        </View>
        {subtitle ? <Text className="text-xs text-muted-foreground">{subtitle}</Text> : null}
      </View>
      <View className="gap-4">{children}</View>
    </View>
  );
}

export const monoShell: LookShell = {
  Backdrop: MonoBackdrop,
  Chrome: MonoChrome,
  nav: {
    highlight: (colors) => ({ backgroundColor: colors.foreground }),
    spring: null,
    chip: {
      horizontal: 'h-10 px-4',
      vertical: 'h-10 px-3',
      inactive: 'web:hover:bg-muted',
    },
    label: {
      active: 'text-xs font-bold text-background',
      inactive: 'text-xs text-foreground',
      style: { letterSpacing: 0.8, textTransform: 'uppercase' },
    },
    icon: (colors, active) => (active ? colors.background : colors.foreground),
    gap: 0,
    GroupLabel: MonoGroupLabel,
  },
  NavFrame: MonoNavFrame,
  railClassName: 'border-r-2 border-foreground bg-background',
  Cover: MonoCover,
  Section: MonoSection,
};
