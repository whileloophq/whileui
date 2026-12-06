import { View } from 'react-native';
import { cn, Text, useIconColors, useShadowStyle } from '@thewhileloop/whileui';
import { THEME_ART } from '../../themes/art';
import type { SectionProps } from '../../ui';
import { WHILEUI_VERSION } from '../brand';
import { categories, type ShowcaseCategory } from '../categories';
import { DisplayText } from '../display-text';
import { ChromeRow, IconButton, pad, VeiledPicture } from './parts';
import type { ChromeAction, LookShell } from './types';
import { useCatalogTheme } from '../theme';

/**
 * Hardware: an instrument panel. Graphite by night and brushed aluminium by day, with one
 * warm filament glow (the theme's shadow is amber), every label in monospace capitals on
 * a grid, demos in milled pockets, and one amber indicator beside the active category.
 * Constraint is the interface; nothing moves.
 */

const MONO = 'SpaceMono_400Regular';

/** A monospace label, tracked as a panel legend is; the size comes from a `text-` class. */
const LEGEND = { fontFamily: MONO, letterSpacing: 1.8, textTransform: 'uppercase' as const };

function TungstenBackdrop() {
  // The panel photograph is dark; by day it is a faint warmth behind aluminium.
  const { scheme } = useCatalogTheme();
  return (
    <VeiledPicture
      art={THEME_ART.tungsten}
      opacity={scheme === 'dark' ? 1 : 0.22}
      veil={[0.35, 0.72, 1]}
    />
  );
}

/** The lit filament: the primary, glowing in the theme's amber shadow. */
function Indicator() {
  const glow = useShadowStyle('md');
  return <View className="h-2 w-2 rounded-full bg-primary" style={glow} />;
}

function TungstenChrome({ wide, actions }: { wide: boolean; actions: ChromeAction[] }) {
  const colors = useIconColors();
  return (
    <ChromeRow
      className={cn('border-b border-border', wide ? 'h-16 px-6' : 'h-14 px-5')}
      wordmark={
        <View className="flex-row items-center gap-3">
          <DisplayText className="text-2xl text-foreground">WhileUI</DisplayText>
          <Text className="text-xs text-primary" style={LEGEND}>
            v{WHILEUI_VERSION}
          </Text>
        </View>
      }
      actions={actions}
      renderAction={(action) => (
        <IconButton
          action={action}
          color={colors.foreground}
          className="h-10 w-10 rounded-full border border-border"
        />
      )}
    />
  );
}

function TungstenGroupLabel({ label }: { label: string }) {
  return (
    <Text className="mb-2 mt-5 px-2 text-xs text-muted-foreground" style={LEGEND}>
      {`// ${label}`}
    </Text>
  );
}

function TungstenNavFrame({ rail, children }: { rail: boolean; children: React.ReactNode }) {
  return <View className={rail ? 'px-4 pt-2' : 'border-b border-border py-1'}>{children}</View>;
}

function TungstenCover({ category, wide }: { category: ShowcaseCategory; wide: boolean }) {
  return (
    <View className={cn('gap-4 pb-10', wide ? 'pt-14' : 'pt-8')}>
      <View className="flex-row items-center gap-2.5">
        <Indicator />
        <Text className="text-xs text-muted-foreground" style={LEGEND}>
          CH {pad(categories.indexOf(category) + 1)} — {category.group}
        </Text>
      </View>
      <DisplayText
        accessibilityRole="header"
        aria-level={1}
        className={cn(
          'leading-tight tracking-tight text-foreground',
          wide ? 'text-6xl' : 'text-4xl'
        )}
      >
        {category.label}
      </DisplayText>
      <Text className="max-w-[560px] text-base leading-relaxed text-muted-foreground">
        {category.description}
      </Text>
    </View>
  );
}

/** A demo in a milled pocket: a legend strip with its channel number, then the demo. */
function TungstenSection({ title, subtitle, ordinal, children }: SectionProps) {
  return (
    // Milled: a lit top edge and a shadowed bottom one, from the theme's own colours.
    <View className="mb-4 rounded-sm border border-border border-b-background border-t-foreground/10 bg-card">
      <View className="flex-row items-center gap-3 border-b border-border px-5 py-3">
        {ordinal ? (
          <Text aria-hidden className="text-xs text-primary" style={LEGEND}>
            {pad(ordinal)}
          </Text>
        ) : null}
        <Text
          accessibilityRole="header"
          aria-level={2}
          className="text-xs text-foreground"
          style={LEGEND}
        >
          {title}
        </Text>
      </View>
      <View className="gap-4 p-5">
        {subtitle ? <Text className="text-sm text-muted-foreground">{subtitle}</Text> : null}
        {children}
      </View>
    </View>
  );
}

export const tungstenShell: LookShell = {
  Backdrop: TungstenBackdrop,
  Chrome: TungstenChrome,
  nav: {
    highlight: null,
    spring: null,
    chip: {
      horizontal: 'h-10 px-3',
      vertical: 'h-9 px-2',
      inactive: 'rounded-sm web:hover:bg-state-hover',
    },
    label: {
      active: 'text-xs text-foreground',
      inactive: 'text-xs text-muted-foreground',
      style: LEGEND,
    },
    icon: null,
    marker: 'dot',
    gap: 2,
    GroupLabel: TungstenGroupLabel,
  },
  NavFrame: TungstenNavFrame,
  railClassName: 'border-r border-border',
  Cover: TungstenCover,
  Section: TungstenSection,
};
