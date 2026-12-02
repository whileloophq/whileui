import React, { useCallback, useMemo, useState } from 'react';
import {
  Platform,
  useWindowDimensions,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, usePathname } from 'expo-router';
import {
  Container,
  KeyboardAwareScrollView,
  Pressable,
  Text,
  View,
  useMotionPolicy,
} from '@thewhileloop/whileui';
import { COORDS } from './data';
import { DISPLAY_STEPS, type DisplayStep } from './fonts';
import { nav } from './nav';
import { usePanels } from './panels';
import { useStore } from './store';

export { C } from './palette';
import { C } from './palette';

const WIDE = 1024;
/**
 * The design's frame. The desktop composition is drawn for 1440 and scales its x with the
 * width below that; past it the frame stops growing and centres, so a wide monitor gets
 * margins rather than a headline running off the edge.
 */
const FRAME = 1440;

/** The width the screens lay out in: the window, up to the frame. */
export function useLayout() {
  const { width: window } = useWindowDimensions();
  const width = Math.min(window, FRAME);
  return { width, wide: width >= WIDE };
}

const web = Platform.OS === 'web';
const hidden = { 'aria-hidden': true } as const;

type TextBits = {
  children: React.ReactNode;
  className?: string;
  style?: StyleProp<TextStyle>;
} & Omit<
  React.ComponentProps<typeof Text>,
  'children' | 'style' | 'className' | 'size' | 'variant'
>;

/** A step of the theme's type scale (scripts/theme.ts), or its display size. */
export type MonoStep = NonNullable<React.ComponentProps<typeof Text>['size']> | 'display';

/** Space Mono, caps, wide tracking: the theme's type scale, tracking included. */
export function Mono({
  children,
  step = 'sm',
  bold,
  className = 'text-chalk',
  ...rest
}: TextBits & { step?: MonoStep; bold?: boolean }) {
  const classes = `${bold ? 'font-bold' : 'font-normal'} ${className}`;
  if (step === 'display') {
    return (
      <Text variant="display" className={classes} {...rest}>
        {children}
      </Text>
    );
  }
  return (
    <Text size={step} className={classes} {...rest}>
      {children}
    </Text>
  );
}

/**
 * Anton, the display face, on a step of its scale (`fonts.ts`), or `fit`: a size worked
 * out from the layout for a headline that fills a width. `line` is the line height as a
 * share of the size (0.885 puts the cap tops at the top of each line). `stretch` scales the
 * glyphs taller than Anton draws them, as the design's type is narrower; give `lines` so
 * the block keeps its height.
 */
export function Display({
  children,
  step = 'md',
  fit,
  line = 0.9,
  stretch = 1,
  lines = 1,
  className = 'text-chalk',
  style,
  boxStyle,
  ...rest
}: TextBits & {
  step?: DisplayStep;
  fit?: number;
  line?: number;
  stretch?: number;
  lines?: number;
  boxStyle?: StyleProp<ViewStyle>;
}) {
  const size = fit ?? DISPLAY_STEPS[step];
  const lh = Math.round(size * line);
  const text = (
    <Text
      className={`font-black ${className}`}
      style={[
        { fontSize: size, lineHeight: lh, letterSpacing: 0 },
        stretch !== 1 ? { transform: [{ scaleY: stretch }], transformOrigin: 'top left' } : null,
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
  if (stretch === 1 && !boxStyle) return text;
  return <View style={[{ height: Math.round(lh * lines * stretch) }, boxStyle]}>{text}</View>;
}

/** Anton's advance widths, in em, for fitting giant type to a width. */
const ANTON: Record<string, number> = {
  A: 0.485,
  B: 0.479,
  C: 0.474,
  D: 0.493,
  E: 0.412,
  F: 0.399,
  G: 0.485,
  H: 0.499,
  I: 0.227,
  J: 0.466,
  K: 0.472,
  L: 0.397,
  M: 0.746,
  N: 0.498,
  O: 0.486,
  P: 0.472,
  Q: 0.494,
  R: 0.477,
  S: 0.461,
  T: 0.396,
  U: 0.474,
  V: 0.469,
  W: 0.712,
  X: 0.484,
  Y: 0.446,
  Z: 0.41,
  '1': 0.331,
  '€': 0.525,
  '—': 0.563,
  '→': 0.682,
  ' ': 0.234,
  '/': 0.405,
};
const antonWidth = (t: string) => [...t].reduce((n, ch) => n + (ANTON[ch] ?? 0.494), 0);

/** One line of Anton sized to fill its container's width, stretched to a cap height. */
export function FitDisplay({
  text,
  cap,
  maxSize = 400,
  estimate = 0,
  className = 'text-chalk',
  ...rest
}: {
  text: string;
  cap: number;
  maxSize?: number;
  estimate?: number;
  className?: string;
} & Omit<TextBits, 'children'>) {
  const [w, setW] = useState(estimate);
  const size = w ? Math.min(maxSize, (w - 2) / antonWidth(text)) : 0;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: cap * 1.04 }}>
      {size ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: 0, width: 4000 }}>
          <Display
            fit={size}
            line={0.885}
            stretch={cap / (0.859 * size)}
            lines={1}
            className={className}
            {...rest}
          >
            {text}
          </Display>
        </View>
      ) : null}
    </View>
  );
}

/** Text read bottom to top along an edge. `length` is its run, `thickness` its height. */
export function VerticalText({
  children,
  length,
  thickness,
  style,
}: {
  children: React.ReactNode;
  length: number;
  thickness: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[{ width: thickness, height: length }, style]}>
      <View
        style={{
          position: 'absolute',
          width: length,
          height: thickness,
          left: (thickness - length) / 2,
          top: (length - thickness) / 2,
          justifyContent: 'center',
          transform: [{ rotate: '-90deg' }],
        }}
      >
        {children}
      </View>
    </View>
  );
}

/** Orange tape. */
export function Sticker({
  children,
  rotate = -6,
  style,
  className = 'bg-signal',
  decorative,
}: {
  children: React.ReactNode;
  rotate?: number;
  style?: StyleProp<ViewStyle>;
  className?: string;
  decorative?: boolean;
}) {
  return (
    <View
      className={className}
      style={[{ transform: [{ rotate: `${rotate}deg` }], alignSelf: 'flex-start' }, style]}
      {...(decorative ? hidden : {})}
    >
      {children}
    </View>
  );
}

function Plus({ x, y }: { x: number; y: number }) {
  return (
    <View style={{ position: 'absolute', left: x - 5, top: y - 5, width: 11, height: 11 }}>
      <View
        style={{
          position: 'absolute',
          left: 5,
          top: 0,
          width: 1,
          height: 11,
          backgroundColor: C.rule,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 5,
          width: 11,
          height: 1,
          backgroundColor: C.rule,
        }}
      />
    </View>
  );
}

/** The hairline grid with registration marks, behind everything. Decorative. */
export function Grid({
  width,
  wide,
  rowH: rowHProp,
  offsetY = 0,
}: {
  width: number;
  wide: boolean;
  rowH?: number;
  offsetY?: number;
}) {
  const cols = wide ? 12 : 4;
  const colW = width / cols;
  const rowH = rowHProp ?? (wide ? 150 : Math.round(colW * 0.9));
  const rows = wide ? 32 : 48;
  const marks: React.ReactNode[] = [];
  for (let i = 1; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if ((i * 5 + j * 3) % (wide ? 4 : 3) === 0)
        marks.push(<Plus key={`${i}-${j}`} x={Math.round(i * colW)} y={offsetY + j * rowH} />);
    }
  }
  return (
    <View
      pointerEvents="none"
      {...hidden}
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden' }}
    >
      {Array.from({ length: cols - 1 }, (_, i) => (
        <View
          key={`v${i}`}
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: 1,
            left: Math.round((i + 1) * colW),
            backgroundColor: C.gridline,
          }}
        />
      ))}
      {Array.from({ length: rows }, (_, j) => (
        <View
          key={`h${j}`}
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            height: 1,
            top: offsetY + j * rowH,
            backgroundColor: C.gridline,
          }}
        />
      ))}
      {marks}
    </View>
  );
}

/* The plus is the grid's registration mark. */
const MARQUEE = 'NEW DROP + OFFGRID + FREE SHIPPING OVER €150 +';

export function Marquee({
  step = 'sm',
  rotate = -3,
  height = 40,
  style,
}: {
  step?: MonoStep;
  rotate?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { reduceMotion } = useMotionPolicy();
  const { width } = useLayout();
  const [segW, setSegW] = useState(0);
  // One copy's width to the left, on a loop, off the JavaScript thread.
  const slide = useMemo(
    () => ({
      from: { transform: [{ translateX: 0 }] },
      to: { transform: [{ translateX: -segW }] },
    }),
    [segW]
  );
  const moving = !reduceMotion && segW > 0;

  const copies = segW ? Math.ceil((width + 200) / segW) + 1 : 4;
  return (
    <View
      className="bg-signal"
      style={[
        {
          height,
          marginHorizontal: -60,
          justifyContent: 'center',
          overflow: 'hidden',
          transform: [{ rotate: `${rotate}deg` }],
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          { flexDirection: 'row' },
          moving && {
            animationName: slide,
            animationDuration: segW * 45,
            animationIterationCount: 'infinite',
            animationTimingFunction: 'linear',
          },
        ]}
      >
        {Array.from({ length: copies }, (_, i) => (
          <View
            key={i}
            onLayout={i === 0 ? (e) => setSegW(e.nativeEvent.layout.width) : undefined}
            {...(i > 0 ? hidden : {})}
          >
            <Mono step={step} bold className="pr-3 text-asphalt" numberOfLines={1}>
              {MARQUEE}
            </Mono>
          </View>
        ))}
      </Animated.View>
    </View>
  );
}

export function BagButton({ block, step = 'sm' }: { block?: boolean; step?: MonoStep }) {
  const { count } = useStore();
  const here = usePathname() === '/bag';
  return (
    <Pressable
      accessibilityLabel={`Bag, ${count} items`}
      aria-current={here ? 'page' : undefined}
      onPress={() => !here && nav.bag()}
      className={block ? 'bg-signal' : ''}
      style={{
        height: block ? 48 : 44,
        justifyContent: 'center',
        paddingHorizontal: block ? 20 : 4,
      }}
    >
      <Mono step={step} className={block ? 'text-asphalt' : 'text-chalk'}>{`BAG (${count})`}</Mono>
    </Pressable>
  );
}

/** A plain text button: a glyph and a word. */
export function TextButton({
  label,
  name,
  onPress,
  step = 'sm',
  className = '',
  textClass = 'text-chalk',
  ...rest
}: {
  label: string;
  name: string;
  onPress: () => void;
  step?: MonoStep;
  className?: string;
  textClass?: string;
} & Omit<React.ComponentProps<typeof Pressable>, 'onPress' | 'children' | 'className'>) {
  return (
    <Pressable
      accessibilityLabel={name}
      onPress={onPress}
      className={className}
      style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 4 }}
      {...rest}
    >
      <Mono step={step} className={textClass}>
        {label}
      </Mono>
    </Pressable>
  );
}

/** Phone top bar: left control, centred text, right control. */
export function TopBar({
  left,
  center,
  right,
}: {
  left: React.ReactNode;
  center: React.ReactNode;
  right: React.ReactNode;
}) {
  return (
    <View className="h-12 flex-row items-center justify-between px-3" style={{ zIndex: 5 }}>
      <View className="flex-1 flex-row items-center">{left}</View>
      <View className="items-center">{center}</View>
      <View className="flex-1 flex-row items-center justify-end">{right}</View>
    </View>
  );
}

export function Wordmark({ step = 'sm' }: { step?: DisplayStep }) {
  return (
    <Display step={step} line={0.9} stretch={1.2} lines={1}>
      OFFGRID
    </Display>
  );
}

/** The desktop site bar. */
export function SiteBar({
  current,
  coords,
  navLeft,
}: {
  current?: 'shop';
  coords?: boolean;
  navLeft: number;
}) {
  const pathname = usePathname();
  const panels = usePanels();
  const items: { key: string; label: string; onPress: () => void }[] = [
    { key: 'shop', label: 'SHOP', onPress: () => pathname !== '/' && nav.home() },
    { key: 'drops', label: 'DROPS', onPress: () => panels.open('soon') },
    { key: 'archive', label: 'ARCHIVE', onPress: () => panels.open('soon') },
    { key: 'search', label: 'SEARCH', onPress: () => panels.open('search') },
  ];
  return (
    <View
      className="h-[66px] flex-row items-center border-b border-gridline bg-asphalt pl-[64px] pr-4"
      style={{ zIndex: 5 }}
    >
      <View style={{ width: navLeft - 64 }}>
        <Wordmark step="lg" />
      </View>
      <View role="navigation" className="flex-row items-center" style={{ gap: 36 }}>
        {items.map((it) => (
          <Pressable
            key={it.key}
            accessibilityLabel={it.label}
            aria-current={current === it.key ? 'page' : undefined}
            onPress={it.onPress}
            style={{ height: 50, justifyContent: 'center', paddingHorizontal: 2 }}
          >
            <Mono step="xl">{it.label}</Mono>
            {current === it.key ? (
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 2,
                  height: 4,
                  backgroundColor: C.signal,
                }}
              />
            ) : null}
          </Pressable>
        ))}
      </View>
      <View className="flex-1 flex-row items-center justify-end" style={{ gap: 30 }}>
        <Pressable
          accessibilityLabel="SAVED"
          onPress={() => panels.open('saved')}
          style={{ height: 50, justifyContent: 'center', paddingHorizontal: 2 }}
        >
          <Mono step="xl">SAVED</Mono>
        </Pressable>
        {coords ? (
          <>
            <Mono step="xl">{COORDS}</Mono>
            <View className="h-8 w-px bg-gridline" />
          </>
        ) : null}
        <BagButton step={pathname === '/bag' ? '2xl' : 'xl'} block={pathname === '/bag'} />
      </View>
    </View>
  );
}

/**
 * The page, in the design's frame. On the web the document scrolls (so the browser's own
 * scroll, find and screenshots see the whole page) and the frame is a `Container`; on iOS
 * and Android a keyboard-aware scroll view carries the frame as its content column, so the
 * scroll bar stays at the window's edge.
 */
export function Screen({
  children,
  footer,
}: {
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  // Each screen opens at its top, as a page does, whichever way it was reached.
  useFocusEffect(
    useCallback(() => {
      if (web && typeof window !== 'undefined') window.scrollTo(0, 0);
    }, [])
  );
  if (web) {
    return (
      <View
        className="bg-asphalt"
        style={{ minHeight: '100vh' as unknown as number, overflow: 'hidden' }}
      >
        <Container size="full" style={{ maxWidth: FRAME }}>
          {children}
          {footer}
        </Container>
      </View>
    );
  }
  return (
    <View className="flex-1 bg-asphalt" style={{ paddingTop: insets.top }}>
      <KeyboardAwareScrollView
        className="bg-asphalt"
        contentContainerClassName="w-full self-center overflow-hidden"
        contentContainerStyle={{ maxWidth: FRAME, paddingBottom: insets.bottom }}
      >
        {children}
        {footer}
      </KeyboardAwareScrollView>
    </View>
  );
}

/**
 * A full-width orange slab button with giant type fitted to its width. The tail (the price
 * and arrow) is drawn over the slab but outside the button, so the button's name stays its
 * visible label.
 */
export function Slab({
  label,
  tail,
  name,
  onPress,
  cap,
  height,
  estimate,
}: {
  label: string;
  tail: string;
  name: string;
  onPress: () => void;
  cap: number;
  height: number;
  estimate: number;
}) {
  const [w, setW] = useState(estimate);
  const pad = 14;
  const size = w ? (w - pad * 2 - 2) / antonWidth(label + tail) : 0;
  const stretch = size ? cap / (0.859 * size) : 1;
  const top = (height - cap) / 2 - (size * 0.885 * 0.5 - 0.4355 * size) * stretch;
  const word = (text: string) => (
    <Display
      fit={size}
      line={0.885}
      stretch={stretch}
      lines={1}
      className="text-asphalt"
      numberOfLines={1}
    >
      {text}
    </Display>
  );
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      <Pressable
        accessibilityLabel={name}
        onPress={onPress}
        className="bg-signal"
        style={{ height }}
      >
        {size ? (
          <View pointerEvents="none" style={{ position: 'absolute', left: pad, top, width: 3000 }}>
            {word(label)}
          </View>
        ) : null}
      </Pressable>
      {size ? (
        <View
          pointerEvents="none"
          aria-hidden
          style={{ position: 'absolute', left: pad + size * antonWidth(label), top, width: 3000 }}
        >
          {word(tail.replace(/ /g, '\u00A0'))}
        </View>
      ) : null}
    </View>
  );
}
