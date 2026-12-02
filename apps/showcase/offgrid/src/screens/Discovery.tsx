import React from 'react';
import {
  Pressable,
  SmartImage,
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupItemText,
  View,
} from '@thewhileloop/whileui';
import { CATEGORIES, COORDS, IMAGES, PRODUCTS, euro, type Product } from '../data';
import { nav } from '../nav';
import { usePanels } from '../panels';
import { useStore } from '../store';
import {
  BagButton,
  Display,
  Grid,
  Marquee,
  Mono,
  Screen,
  SiteBar,
  Sticker,
  VerticalText,
  Wordmark,
  useLayout,
  C,
} from '../ui';

type Slot = { x: number; y: number; w: number; h: number; big?: boolean };

/* Phone slots in 390-wide units. Above the NO SIGNAL block, then below it. */
const PHONE_A: Slot[] = [
  { x: 64, y: 28, w: 318, h: 232, big: true },
  { x: 6, y: 282, w: 186, h: 162 },
  { x: 190, y: 252, w: 191, h: 180 },
];
const PHONE_B: Slot[] = [
  { x: 0, y: 40, w: 326, h: 226, big: true },
  { x: 14, y: 292, w: 186, h: 170 },
  { x: 196, y: 266, w: 186, h: 184 },
];
/* Desktop slots in 1440-wide units (x scales with the window, y does not). */
const DESK: Slot[] = [
  { x: 11, y: 20, w: 401, h: 330, big: true },
  { x: 415, y: 41, w: 330, h: 310 },
  { x: 747, y: 0, w: 328, h: 300 },
  { x: 1078, y: 41, w: 347, h: 310 },
  { x: 150, y: 420, w: 430, h: 310, big: true },
  { x: 640, y: 392, w: 360, h: 320 },
];

function splitName(name: string) {
  const i = name.indexOf(' ');
  return `${name.slice(0, i)}\n${name.slice(i + 1)}`;
}

function Card({
  product,
  slot,
  sx,
  desk,
}: {
  product: Product;
  slot: Slot;
  sx: number;
  desk: boolean;
}) {
  const onChalk = product.panel === 'chalk';
  const ink = onChalk ? 'text-asphalt' : 'text-chalk';
  const s = desk ? 1 : sx;
  const w = slot.w * sx;
  const h = slot.h * s;
  // The name is poster type sized to its card, which scales with the window on a phone.
  const nameSize = desk ? 52 : (slot.big ? 36 : 27) * s;
  const stretch = desk ? 1.25 : slot.big ? 1.25 : 1.45;
  const square =
    product.colours[0].image === IMAGES.sling || product.colours[0].image === IMAGES.cap;
  const imgH = h * (desk ? (slot.big ? 0.8 : 0.86) : slot.big ? 0.94 : 0.95);
  const imgW = square ? Math.min(imgH, w * 0.55) : imgH * 0.8;
  const padX = (desk ? 24 : 12) * s;
  const padY = (desk ? 20 : 16) * s;
  const numStep = desk ? 'xl' : 'base';
  const numH = desk ? 27 : 20;
  return (
    <View style={{ position: 'absolute', left: slot.x * sx, top: slot.y * s, width: w, height: h }}>
      <Pressable
        accessibilityLabel={`${product.name}, ${euro(product.price)}`}
        onPress={() => nav.product(product.id)}
        className={onChalk ? 'bg-chalk' : 'bg-concrete'}
        style={{
          width: w,
          height: h,
          borderWidth: onChalk && !slot.big ? 2 : 0,
          borderColor: C.asphalt,
        }}
      >
        <SmartImage
          source={product.colours[0].image}
          alt={`${product.name} in ${product.colours[0].name.toLowerCase()}`}
          objectFit="contain"
          radius="none"
          skeleton={false}
          style={{
            position: 'absolute',
            width: imgW,
            height: imgH,
            right: slot.big ? w * 0.03 : 0,
            top: (h - imgH) / 2,
          }}
        />
        <View style={{ position: 'absolute', left: padX, top: padY + numH + 4 * s }}>
          <Display fit={nameSize} line={0.92} stretch={stretch} lines={2} className={ink}>
            {splitName(product.name)}
          </Display>
          <Mono
            step={desk ? 'display' : slot.big ? 'xl' : 'lg'}
            className={ink}
            style={{ marginTop: (desk ? 12 : 8) * s }}
          >
            {euro(product.price)}
          </Mono>
        </View>
      </Pressable>
      {/* The catalogue number and the NEW tape sit on the card, outside its name. */}
      <View pointerEvents="none" style={{ position: 'absolute', left: padX, top: padY }}>
        <Mono step={numStep} className={ink} aria-hidden>
          {product.id}
        </Mono>
      </View>
      {product.isNew ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: padX, top: desk ? 268 : 180 * s }}
        >
          <Sticker rotate={-8} style={{ paddingHorizontal: 12 * s, paddingVertical: 2 * s }}>
            <Display step="sm" line={1.15} className="text-asphalt">
              NEW
            </Display>
          </Sticker>
        </View>
      ) : null}
    </View>
  );
}

function Slots({
  products,
  slots,
  sx,
  desk,
  height,
}: {
  products: Product[];
  slots: Slot[];
  sx: number;
  desk: boolean;
  height: number;
}) {
  if (!products.length) return null;
  const s = desk ? 1 : sx;
  const used = slots.slice(0, products.length);
  const bottom = Math.max(...used.map((u) => (u.y + u.h) * s));
  return (
    <View style={{ height: products.length === slots.length ? height * s : bottom + 24 * s }}>
      {products.map((p, i) => (
        <Card key={p.id} product={p} slot={slots[i]} sx={sx} desk={desk} />
      ))}
    </View>
  );
}

function Filter({ desk, narrow }: { desk: boolean; narrow?: boolean }) {
  const { category, setCategory } = useStore();
  return (
    <ToggleGroup
      type="single"
      value={category}
      onValueChange={(v) => typeof v === 'string' && v && setCategory(v)}
      accessibilityLabel="Category"
      className={desk ? 'flex-row items-center' : 'flex-row items-center justify-between'}
      style={desk ? { gap: 16 } : undefined}
    >
      {CATEGORIES.map((c) => {
        const on = category === c;
        return (
          <ToggleGroupItem
            key={c}
            value={c}
            onFocus={() => setCategory(c)}
            accessibilityLabel={c[0] + c.slice(1).toLowerCase()}
            className="rounded-none bg-transparent px-1"
            style={{ height: 44 }}
          >
            <View
              className={on ? 'bg-signal' : ''}
              style={{ paddingHorizontal: desk ? 14 : narrow ? 4 : 8 }}
            >
              <ToggleGroupItemText
                className={`font-normal ${desk ? 'text-xl' : narrow ? 'text-sm' : 'text-base'} ${on ? 'text-asphalt' : 'text-chalk'}`}
              >
                {c}
              </ToggleGroupItemText>
            </View>
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}

function BottomNav() {
  const panels = usePanels();
  return (
    <View
      role="navigation"
      aria-label="Main"
      className="flex-row items-center justify-between bg-black px-6"
      style={{ height: 64 }}
    >
      <Pressable
        accessibilityLabel="SHOP"
        aria-current="page"
        onPress={() => window?.scrollTo?.(0, 0)}
        style={{ height: 44, justifyContent: 'center', paddingHorizontal: 4 }}
      >
        <Mono step="base">SHOP</Mono>
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 4,
            height: 3,
            backgroundColor: C.signal,
          }}
        />
      </Pressable>
      <Pressable
        accessibilityLabel="SEARCH"
        onPress={() => panels.open('search')}
        style={{ height: 44, justifyContent: 'center', paddingHorizontal: 4 }}
      >
        <Mono step="base">SEARCH</Mono>
      </Pressable>
      <Pressable
        accessibilityLabel="SAVED"
        onPress={() => panels.open('saved')}
        style={{ height: 44, justifyContent: 'center', paddingHorizontal: 4 }}
      >
        <Mono step="base">SAVED</Mono>
      </Pressable>
      <BagButton step="base" />
    </View>
  );
}

function NoSignal({ s, desk }: { s: number; desk: boolean }) {
  const size = desk ? 150 : 71 * s;
  const stretch = desk ? 1.3 : 1.45;
  const knitH = desk ? 380 : 212 * s;
  return (
    <View style={{ height: desk ? 420 : 236 * s, overflow: 'hidden' }}>
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: desk ? 60 : 2 * s,
          top: desk ? 30 : 14 * s,
          width: 3000,
        }}
      >
        {desk ? (
          <Display fit={size} line={0.936} stretch={stretch} lines={1}>
            NO SIGNAL NO PROBLEM
          </Display>
        ) : (
          /* Two lines set to one width, as the design justifies them. */
          <View>
            <Display
              fit={69 * s}
              line={0.936}
              stretch={1.47}
              lines={1}
              boxStyle={{ height: 95 * s }}
            >
              NO SIGNAL
            </Display>
            <Display fit={55 * s} line={0.936} stretch={1.84} lines={1}>
              NO PROBLEM
            </Display>
          </View>
        )}
      </View>
      <SmartImage
        source={IMAGES.knit}
        alt="STATIC KNIT in chalk"
        objectFit="contain"
        radius="none"
        skeleton={false}
        style={{
          position: 'absolute',
          height: knitH,
          width: knitH * 0.8,
          left: desk ? 820 : 229 * s,
          top: desk ? 20 : 2 * s,
        }}
      />
    </View>
  );
}

export function Discovery() {
  const { width, wide } = useLayout();
  const { category } = useStore();
  const products = PRODUCTS.filter((p) => category === 'ALL' || p.category === category);

  if (wide) {
    const sx = width / 1440;
    return (
      <Screen>
        <Grid width={width} wide offsetY={66} />
        <SiteBar current="shop" coords navLeft={349 * sx} />
        <View style={{ height: 540 }}>
          <View style={{ position: 'absolute', left: 22, top: 40 }}>
            <VerticalText length={410} thickness={22}>
              <Mono step="lg">SS25 / COLLECTION 07 / SCROLL</Mono>
            </VerticalText>
          </View>
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: 80 * sx, top: 22, width: 4000 }}
          >
            <Display
              role="heading"
              aria-level={1}
              fit={248 * sx}
              line={0.885}
              stretch={1.48}
              lines={1}
            >
              LEAVE THE MAP
            </Display>
          </View>
          <SmartImage
            source={IMAGES.modelSignal}
            alt="Model walking in the signal orange SHELL/07 parka"
            objectFit="contain"
            radius="none"
            skeleton={false}
            style={{ position: 'absolute', left: 582 * sx, top: -14, height: 535, width: 357 }}
          />
          <SmartImage
            source={IMAGES.modelVoid}
            alt="Model crouching in the VOID hoodie and GRID cargo"
            objectFit="contain"
            radius="none"
            skeleton={false}
            style={{ position: 'absolute', left: 1035 * sx, top: 138, height: 384, width: 256 }}
          />
          <Sticker
            rotate={-5}
            style={{
              position: 'absolute',
              left: 78 * sx,
              top: 300,
              paddingHorizontal: 36,
              paddingVertical: 14,
            }}
          >
            <Mono step="display" bold className="text-asphalt">
              DROP 07 — 24 PIECES
            </Mono>
          </Sticker>
          <View style={{ position: 'absolute', left: 80, top: 434 }}>
            <Filter desk />
          </View>
        </View>
        <Marquee step="2xl" rotate={-1.6} height={64} style={{ marginTop: -10 }} />
        <View style={{ marginTop: 6 }}>
          <Slots products={products} slots={DESK} sx={sx} desk height={760} />
        </View>
        <NoSignal s={1} desk />
        <View style={{ height: 80 }} />
      </Screen>
    );
  }

  const s = width / 390;
  // The smallest phones take the next step down, so the bar and the filter still fit a line.
  const narrow = width < 360;
  const above = products.slice(0, 3);
  const below = products.slice(3);
  return (
    <Screen footer={<BottomNav />}>
      <Grid width={width} wide={false} offsetY={48} />
      <View
        className="flex-row items-center justify-between"
        style={{ height: 48, paddingLeft: 40, paddingRight: 6, zIndex: 10 }}
      >
        <Wordmark />
        {/* The coordinates are flavour; the smallest phones keep the bar to its two controls. */}
        {narrow ? null : <Mono step="sm">{COORDS}</Mono>}
        <BagButton />
      </View>
      <View style={{ height: 732 * s }}>
        <View style={{ position: 'absolute', left: 6, top: 12 * s }}>
          <VerticalText length={276 * s} thickness={18}>
            <Mono step="xs">SS25 / COLLECTION 07 / SCROLL</Mono>
          </VerticalText>
        </View>
        <View
          role="heading"
          aria-level={1}
          aria-label="LEAVE THE MAP"
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 14 * s, width: 2000 }}
        >
          {[
            ['LEAVE', 43],
            ['THE', 34],
            ['MAP', 9],
          ].map(([word, x]) => (
            <Display
              key={word}
              fit={160 * s}
              line={0.9}
              stretch={1.25}
              lines={1}
              boxStyle={{ marginLeft: (x as number) * s }}
              aria-hidden
            >
              {word}
            </Display>
          ))}
        </View>
        <SmartImage
          source={IMAGES.modelSignal}
          alt="Model walking in the signal orange SHELL/07 parka"
          objectFit="contain"
          radius="none"
          skeleton={false}
          style={{
            position: 'absolute',
            left: 91 * s,
            top: 47 * s,
            height: 560 * s,
            width: 373 * s,
          }}
        />
        <Sticker
          rotate={-6}
          style={{
            position: 'absolute',
            left: 82 * s,
            top: 468 * s,
            paddingHorizontal: 12 * s,
            paddingVertical: 12 * s,
          }}
        >
          <Mono step={narrow ? 'base' : 'xl'} bold className="text-asphalt">
            DROP 07 — 24 PIECES
          </Mono>
        </Sticker>
        <View style={{ position: 'absolute', left: 12, right: 6, top: 616 * s }}>
          <Filter desk={false} narrow={narrow} />
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, top: 672 * s }}>
          <Marquee height={36 * Math.min(s, 1.3)} />
        </View>
      </View>
      <Slots products={above} slots={PHONE_A} sx={s} desk={false} height={455} />
      <NoSignal s={s} desk={false} />
      <Slots products={below} slots={PHONE_B} sx={s} desk={false} height={480} />
    </Screen>
  );
}
