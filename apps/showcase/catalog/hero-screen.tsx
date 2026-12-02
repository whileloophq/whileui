import { useState } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import {
  Button,
  ButtonText,
  cn,
  DataRow,
  DataRowCenter,
  DataRowLabel,
  DataRowRight,
  DataRowValue,
  focusRing,
  HeroScrollView,
  Pressable,
  Sheet,
  SmartImage,
  Surface,
  Text,
  useThemeColors,
  useToast,
  useTypography,
} from '@thewhileloop/whileui';
import { useCatalogTheme } from './shell/theme';
import { THEME_ART, type LookArt } from './themes/art';
import type { ThemeKey } from './themes/palette';

const DETAILS = [
  ['Where', 'Print works, studio 4'],
  ['When', 'Sat and Sun, 10 – 6'],
  ['Entry', 'Free; book workshops'],
] as const;

/** A glass circle that floats over the picture and over the bar alike. */
function GlassButton({ label, onPress }: { label: string; onPress: () => void }) {
  const colors = useThemeColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={cn('rounded-full', focusRing)}
      // 44 points across: the slop takes it to 48.
      hitSlop={2}
    >
      <Surface
        frosted
        blurTintToken="surfaceTranslucent"
        padding="none"
        bordered={false}
        className="h-11 w-11 items-center justify-center overflow-hidden rounded-full"
      >
        <Feather name="x" size={19} color={colors.foreground} />
      </Surface>
    </Pressable>
  );
}

/**
 * A screen led by a picture: the current look's own artwork fills the top, the page rises
 * over it, and a compact bar takes over once it has gone. Paper draws its grid rather than
 * owning a picture, so it borrows Atelier's. It rises as a full-height sheet, so it is a
 * modal window with Escape and Android back, named by its title.
 */
export function HeroScreen({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { palette, scheme } = useCatalogTheme();
  const insets = useSafeAreaInsets();
  const { toast } = useToast();
  const display = useTypography('display');
  const [compact, setCompact] = useState(false);
  const art = (THEME_ART as Partial<Record<ThemeKey, LookArt>>)[palette.key] ?? THEME_ART.atelier;

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => (next ? undefined : onClose())}
      maxHeight="full"
      label="Open studio weekend"
    >
      {open ? (
        <StatusBar style={compact ? (scheme === 'dark' ? 'light' : 'dark') : 'light'} />
      ) : null}
      <HeroScrollView
        hero={
          <SmartImage
            source={art[scheme]}
            alt=""
            radius="none"
            skeleton={false}
            style={{ width: '100%', height: '100%' }}
          />
        }
        title="Open studio weekend"
        leading={<GlassButton label="Close" onPress={onClose} />}
        overlay={
          <View className="px-5">
            <Text variant="eyebrow" className="uppercase tracking-widest text-white/85">
              Print works · 6 and 7 December
            </Text>
            <Text
              accessibilityRole="header"
              className="mt-2 font-bold tracking-tight text-white"
              style={display}
            >
              Open studio weekend
            </Text>
          </View>
        }
        onCompactChange={setCompact}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
      >
        <View className="gap-6 px-5 pt-7">
          <Text variant="body" className="text-foreground">
            Twelve makers open their benches for two days: wheel throwing at eleven, glazing at two,
            and a firing you can watch from the yard on Sunday evening.
          </Text>
          <Text variant="body" className="text-muted-foreground">
            Bring nothing. Aprons, clay and tea are on the house; pieces you make are fired and
            ready to collect the following Saturday.
          </Text>
          <View className="overflow-hidden rounded-xl border border-border">
            {DETAILS.map(([label, value], i) => (
              <DataRow
                key={label}
                className={i < DETAILS.length - 1 ? 'border-b border-border px-4' : 'px-4'}
              >
                <DataRowCenter>
                  <DataRowLabel className="text-muted-foreground">{label}</DataRowLabel>
                </DataRowCenter>
                <DataRowRight>
                  <DataRowValue>{value}</DataRowValue>
                </DataRowRight>
              </DataRow>
            ))}
          </View>
          <Button
            size="lg"
            onPress={() => {
              onClose();
              toast({ title: 'A place is yours', description: 'Saturday, 11:00, wheel 3' });
            }}
          >
            <ButtonText>Book a workshop place</ButtonText>
          </Button>
        </View>
      </HeroScrollView>
    </Sheet>
  );
}
