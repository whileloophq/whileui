import { View } from 'react-native';
import { cn, Text, useIconColors } from '@thewhileloop/whileui';
import { THEME_ART } from '../../themes/art';
import type { SectionProps } from '../../ui';
import { Wordmark } from '../brand';
import { categories, type ShowcaseCategory } from '../categories';
import { DisplayText } from '../display-text';
import { useLayout } from '../layout';
import { ChromeRow, IconButton, VeiledPicture } from './parts';
import type { ChromeAction, LookShell } from './types';

/**
 * Editorial: a magazine spread on linen. The terracotta wash opens the page like a
 * spread's photograph; a serif sets the titles, an italic the decks; sections run in two
 * columns on a wide screen, the heading in the margin like a running head. Sharp corners
 * and real shadows on the few things that float. The categories are a list, the active
 * one in terracotta with a rule beside it.
 */

const ITALIC = 'InstrumentSerif_400Regular_Italic';

function AtelierBackdrop() {
  return <VeiledPicture art={THEME_ART.atelier} opacity={0.75} veil={[0.05, 0.3, 0.46]} />;
}

function AtelierChrome({ wide, actions }: { wide: boolean; actions: ChromeAction[] }) {
  const colors = useIconColors();
  return (
    <ChromeRow
      className={wide ? 'h-20 px-10' : 'h-16 px-5'}
      wordmark={<Wordmark size="xl" version="plain" />}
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

function AtelierGroupLabel({ label }: { label: string }) {
  return (
    <Text className="mb-1 mt-6 px-2 text-xs uppercase tracking-widest text-muted-foreground">
      {label}
    </Text>
  );
}

function AtelierNavFrame({ rail, children }: { rail: boolean; children: React.ReactNode }) {
  return <View className={rail ? 'px-6 pt-4' : 'border-b border-border'}>{children}</View>;
}

/** Sentence case, as an editorial headline is set. */
const sentence = (text: string) => text.charAt(0) + text.slice(1).toLowerCase();

function AtelierCover({ category, wide }: { category: ShowcaseCategory; wide: boolean }) {
  return (
    <View className={cn('border-b border-border', wide ? 'pb-12 pt-16' : 'pb-10 pt-8')}>
      <Text className="mb-4 text-xs uppercase tracking-widest text-muted-foreground">
        {category.group} · No. {categories.indexOf(category) + 1}
      </Text>
      <DisplayText
        accessibilityRole="header"
        aria-level={1}
        className={cn('leading-tight text-foreground', wide ? 'text-7xl' : 'text-4xl')}
      >
        {sentence(category.label)}
      </DisplayText>
      <Text
        className={cn(
          'mt-4 max-w-[600px] leading-snug text-muted-foreground',
          wide ? 'text-2xl' : 'text-xl'
        )}
        style={{ fontFamily: ITALIC }}
      >
        {category.description}
      </Text>
    </View>
  );
}

/** A section as a spread: the heading in the margin column, the demo in the text column. */
function AtelierSection({ title, subtitle, children }: SectionProps) {
  const { wide } = useLayout();
  return (
    <View className={cn('border-b border-border py-10', wide && 'flex-row gap-10')}>
      <View className={cn('gap-2', wide ? 'w-44' : 'mb-6')}>
        <DisplayText
          accessibilityRole="header"
          aria-level={2}
          className="text-3xl leading-tight text-foreground"
        >
          {title}
        </DisplayText>
        {subtitle ? (
          <Text className="text-sm leading-relaxed text-muted-foreground">{subtitle}</Text>
        ) : null}
      </View>
      <View className="min-w-0 flex-1 gap-4">{children}</View>
    </View>
  );
}

export const atelierShell: LookShell = {
  Backdrop: AtelierBackdrop,
  Chrome: AtelierChrome,
  nav: {
    highlight: null,
    spring: null,
    chip: {
      horizontal: 'relative h-11 px-3',
      vertical: 'h-10 px-2',
      inactive: 'rounded-sm web:hover:bg-state-hover',
    },
    label: { active: 'font-medium text-primary', inactive: 'text-muted-foreground' },
    icon: null,
    marker: 'rule',
    gap: 0,
    GroupLabel: AtelierGroupLabel,
  },
  NavFrame: AtelierNavFrame,
  railClassName: '',
  Cover: AtelierCover,
  Section: AtelierSection,
};
