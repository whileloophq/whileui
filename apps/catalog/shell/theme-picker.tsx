import { View } from 'react-native';
import * as Font from 'expo-font';
import {
  cn,
  Pressable,
  Sheet,
  SheetContent,
  SheetHeader,
  Spinner,
  Text,
} from '@thewhileloop/whileui';
import { THEME_FONTS } from '../themes/fonts';
import { PALETTES, type CatalogPalette } from '../themes/palette';
import { useCatalogTheme } from './theme';

/** Four dots: page, ink, brand and accent, as the look paints them in the scheme on screen. */
function Swatches({ palette }: { palette: CatalogPalette }) {
  const { scheme } = useCatalogTheme();
  const { background, foreground, primary, accent } = palette.preset[scheme];
  return (
    <View className="flex-row gap-1.5">
      {[background, foreground, primary, accent].map((color, index) => (
        <View
          key={index}
          className="h-5 w-5 rounded-full border border-border"
          style={{ backgroundColor: color }}
        />
      ))}
    </View>
  );
}

function LookCard({
  palette,
  active,
  loading,
  onChoose,
}: {
  palette: CatalogPalette;
  active: boolean;
  loading: boolean;
  onChoose: () => void;
}) {
  const display = THEME_FONTS[palette.key].display.bold;
  // Its own face once that face is loaded; the current look's face until then.
  const nameStyle = Font.isLoaded(display) ? { fontFamily: display } : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      // Named by its visible words (name, then tagline): a label with other punctuation
      // fails WCAG 2.5.3, where what is read must contain what is seen.
      aria-pressed={active}
      onPress={onChoose}
      feedback="default"
      className={cn(
        'gap-3 rounded-xl border bg-card p-4',
        active ? 'border-primary' : 'border-border'
      )}
      style={{ flexBasis: '47%', flexGrow: 1 }}
    >
      <View className="flex-row items-center justify-between">
        <Swatches palette={palette} />
        {loading ? <Spinner size="sm" /> : null}
      </View>
      <View className="gap-1">
        <Text className="text-lg font-semibold text-foreground" style={nameStyle}>
          {palette.name}
        </Text>
        <Text variant="caption" numberOfLines={2}>
          {palette.tagline}
        </Text>
      </View>
    </Pressable>
  );
}

/** Seven looks from one token contract. Choosing one restyles every component at once. */
export function ThemePicker({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { palette, chooseTheme, loading } = useCatalogTheme();
  return (
    <Sheet open={open} onOpenChange={onOpenChange} maxHeight="full">
      <SheetHeader
        title="Choose a look"
        description="Seven looks from one token contract. Nothing in the components changes."
      />
      <SheetContent>
        <View className="flex-row flex-wrap gap-3 pb-4">
          {PALETTES.map((candidate) => (
            <LookCard
              key={candidate.key}
              palette={candidate}
              active={candidate.key === palette.key}
              loading={loading === candidate.key}
              onChoose={() => {
                void chooseTheme(candidate.key).then(() => onOpenChange(false));
              }}
            />
          ))}
        </View>
      </SheetContent>
    </Sheet>
  );
}
