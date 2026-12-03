import React, { useState } from 'react';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Pressable,
  SmartImage,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  View,
  useToast,
} from '@thewhileloop/whileui';
import { COORDS, DETAILS, euro, firstAvailableSize, galleryOf, two, type Product } from '../data';
import { nav } from '../nav';
import { usePanels } from '../panels';
import { useStore } from '../store';
import {
  C,
  Display,
  FitDisplay,
  Grid,
  Mono,
  Screen,
  SiteBar,
  Slab,
  Sticker,
  TextButton,
  TopBar,
  VerticalText,
  useLayout,
} from '../ui';

const SWATCH: Record<string, { bg: string; ink: string; border?: string }> = {
  SIGNAL: { bg: C.signal, ink: 'text-asphalt' },
  ASPHALT: { bg: C.asphalt, ink: 'text-chalk', border: C.chalk },
  CHALK: { bg: C.chalk, ink: 'text-asphalt' },
  VOID: { bg: C.void, ink: 'text-chalk', border: C.chalk },
  SILVER: { bg: C.silver, ink: 'text-asphalt' },
};

const cap = (s: string) => s[0] + s.slice(1).toLowerCase();

function Colours({
  product,
  colour,
  onChange,
  desk,
}: {
  product: Product;
  colour: string;
  onChange: (c: string) => void;
  desk: boolean;
}) {
  const h = desk ? 87 : 120;
  return (
    <ToggleGroup
      type="single"
      value={colour}
      onValueChange={(v) => typeof v === 'string' && v && onChange(v)}
      accessibilityLabel="Colour"
      className="flex-row"
      style={{ gap: 6 }}
    >
      {product.colours.map((c, i) => {
        const on = c.name === colour;
        const sw = SWATCH[c.name] ?? SWATCH.ASPHALT;
        return (
          <ToggleGroupItem
            key={c.name}
            value={c.name}
            onFocus={() => onChange(c.name)}
            accessibilityLabel={cap(c.name)}
            className="rounded-none"
            style={{
              height: h,
              width: on ? undefined : desk ? 75 : 56,
              flex: on ? 1 : undefined,
              backgroundColor: sw.bg,
              borderWidth: sw.border ? 1.5 : 0,
              borderColor: sw.border,
              alignItems: on ? 'flex-start' : 'center',
              justifyContent: 'center',
            }}
          >
            {on ? (
              <VerticalText
                length={h - 8}
                thickness={desk ? 30 : 40}
                style={{ marginLeft: desk ? 4 : 6 }}
              >
                <Display
                  step={desk ? 'sm' : 'md'}
                  stretch={desk ? 0.92 : 1.05}
                  lines={1}
                  numberOfLines={1}
                  className={sw.ink}
                >
                  {c.name}
                </Display>
              </VerticalText>
            ) : (
              <Mono step={desk ? 'xl' : 'lg'} className={sw.ink} aria-hidden>
                {two(i + 1)}
              </Mono>
            )}
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}

function Sizes({
  product,
  size,
  onChange,
  desk,
}: {
  product: Product;
  size: string;
  onChange: (s: string) => void;
  desk: boolean;
}) {
  const n = product.sizes.length;
  return (
    <View>
      {/* The ruler: a baseline with small ticks, drawn behind the size buttons. */}
      <View
        aria-hidden
        pointerEvents="none"
        style={{ position: 'absolute', left: 0, right: 0, top: 18, height: desk ? 26 : 34 }}
      >
        <View
          style={{
            position: 'absolute',
            left: `${50 / n}%`,
            right: `${50 / n}%`,
            bottom: 0,
            height: 1.5,
            backgroundColor: C.chalk,
          }}
        />
        {n > 1
          ? Array.from({ length: (n - 1) * 16 }, (_, i) =>
              i % 16 === 0 ? null : (
                <View
                  key={i}
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    width: 1,
                    height: i % 8 === 0 ? 13 : 7,
                    left: `${(50 + (i / 16) * 100) / n}%`,
                    backgroundColor: C.chalk,
                  }}
                />
              )
            )
          : null}
      </View>
      <ToggleGroup
        type="single"
        value={size}
        onValueChange={(v) => typeof v === 'string' && v && onChange(v)}
        accessibilityLabel="Size"
        className="flex-row"
      >
        {product.sizes.map((s) => {
          const sold = product.soldOut.includes(s);
          const on = s === size;
          return (
            <ToggleGroupItem
              key={s}
              value={s}
              disabled={sold}
              onFocus={() => !sold && onChange(s)}
              disabledFeedback="none"
              accessibilityLabel={sold ? `${s}, sold out` : s}
              className="flex-1 items-center rounded-none bg-transparent"
              style={{ height: desk ? 84 : 110, justifyContent: 'flex-start' }}
            >
              <View style={{ height: 18, justifyContent: 'flex-end' }}>
                {on ? (
                  <View
                    style={{
                      width: 0,
                      height: 0,
                      borderLeftWidth: 9,
                      borderRightWidth: 9,
                      borderTopWidth: 14,
                      borderLeftColor: 'transparent',
                      borderRightColor: 'transparent',
                      borderTopColor: C.signal,
                    }}
                  />
                ) : null}
              </View>
              <View style={{ width: 1.5, height: desk ? 26 : 34, backgroundColor: C.chalk }} />
              <View
                className={on ? 'bg-signal' : ''}
                style={{
                  marginTop: desk ? 2 : 12,
                  paddingHorizontal: 10,
                  paddingVertical: desk ? 3 : 6,
                }}
              >
                <Mono
                  step={desk ? 'xl' : 'lg'}
                  className={on ? 'text-asphalt' : sold ? 'text-silver' : 'text-chalk'}
                  style={
                    sold
                      ? { textDecorationLine: 'line-through', textDecorationColor: C.silver }
                      : undefined
                  }
                >
                  {s}
                </Mono>
              </View>
            </ToggleGroupItem>
          );
        })}
      </ToggleGroup>
    </View>
  );
}

function Details({ product, desk }: { product: Product; desk: boolean }) {
  // Accordion is uncontrolled and does not expose its state, which the − / + glyph needs:
  // one controlled Collapsible per row instead.
  const [open, setOpen] = useState<string[]>(['fabric']);
  const rule = desk ? C.chalk : C.rule;
  return (
    <View
      className={desk ? 'border border-chalk' : ''}
      style={desk ? undefined : { marginHorizontal: 10 }}
    >
      {DETAILS(product).map((d, i) => {
        const isOpen = open.includes(d.key);
        return (
          <Collapsible
            key={d.key}
            open={isOpen}
            onOpenChange={(o) =>
              setOpen((cur) => (o ? [...cur, d.key] : cur.filter((k) => k !== d.key)))
            }
            style={{
              borderTopWidth: desk && i === 0 ? 0 : 1,
              borderTopColor: !desk && i === 0 ? C.chalk : rule,
              borderBottomWidth: !desk && i === 2 ? 1 : 0,
              borderBottomColor: rule,
            }}
          >
            <View>
              <CollapsibleTrigger
                accessibilityLabel={cap(d.title)}
                aria-expanded={isOpen}
                className="flex-row items-center"
                style={{ minHeight: desk ? 45 : 70, paddingLeft: desk ? 76 : 75, paddingRight: 50 }}
              >
                {desk ? (
                  <Mono step="xl">{d.title}</Mono>
                ) : (
                  <Display step="md" stretch={1.2} lines={1}>
                    {d.title}
                  </Display>
                )}
              </CollapsibleTrigger>
              {/* Number and state glyph sit beside the trigger, so its name is its title. */}
              <View
                pointerEvents="none"
                aria-hidden
                style={{
                  position: 'absolute',
                  left: 20,
                  top: 0,
                  bottom: 0,
                  justifyContent: 'center',
                }}
              >
                <Mono step="xl">{d.no}</Mono>
              </View>
              <View
                pointerEvents="none"
                aria-hidden
                style={{
                  position: 'absolute',
                  right: 20,
                  top: 0,
                  bottom: 0,
                  justifyContent: 'center',
                }}
              >
                <Mono step={desk ? '2xl' : 'display'}>{isOpen ? '−' : '+'}</Mono>
              </View>
            </View>
            <CollapsibleContent className="px-5" style={{ paddingBottom: desk ? 12 : 16 }}>
              <Mono step={desk ? 'sm' : 'base'}>{d.text.toUpperCase()}</Mono>
            </CollapsibleContent>
          </Collapsible>
        );
      })}
    </View>
  );
}

function Arrow({
  dir,
  onPress,
  style,
}: {
  dir: 'prev' | 'next';
  onPress: () => void;
  style?: object;
}) {
  return (
    <Pressable
      accessibilityLabel={dir === 'prev' ? 'Previous image' : 'Next image'}
      onPress={onPress}
      className="h-12 w-12 items-center justify-center"
      style={[{ position: 'absolute' }, style]}
    >
      <Mono step="display" aria-hidden>
        {dir === 'prev' ? '←' : '→'}
      </Mono>
    </Pressable>
  );
}

export function ProductScreen({ product }: { product: Product }) {
  const { width, wide } = useLayout();
  const { add, saved, toggleSaved } = useStore();
  const panels = usePanels();
  const { toast } = useToast();
  const gallery = galleryOf(product);
  const [img, setImg] = useState(0);
  const [colour, setColour] = useState(product.colours[0].name);
  const [size, setSize] = useState(() => firstAvailableSize(product));
  const isSaved = saved.includes(product.id);
  const colourIndex = product.colours.findIndex((c) => c.name === colour);
  const first = product.name.split(' ')[0];

  const chooseColour = (c: string) => {
    setColour(c);
    setImg(product.colours.findIndex((x) => x.name === c));
  };
  const step = (d: number) => setImg((i) => (i + d + gallery.length) % gallery.length);
  const addToBag = () => {
    add({ productId: product.id, colour, size });
    toast({
      title: 'ADDED TO BAG',
      description: `${product.name} — ${colour} / ${size}`,
      duration: 2500,
    });
  };
  const imgLabel = `IMG ${two(img + 1)}/${two(gallery.length)}`;

  const save = (
    <Toggle
      pressed={isSaved}
      onPressedChange={() => toggleSaved(product.id)}
      accessibilityLabel="Save"
      className="rounded-none bg-transparent px-1"
      style={{ height: 44 }}
    >
      <Mono step={wide ? 'lg' : 'base'}>{isSaved ? 'SAVED −' : 'SAVE +'}</Mono>
    </Toggle>
  );

  const sizeHeader = (
    <>
      <Mono step="sm" style={{ flexShrink: 1 }} numberOfLines={wide ? undefined : 1}>
        SIZE — FITS OVERSIZED, TAKE YOUR USUAL
      </Mono>
      <View
        className="flex-row items-center"
        style={{ alignSelf: 'flex-start', borderBottomWidth: wide ? 0 : 1, borderColor: C.chalk }}
      >
        <Pressable
          accessibilityLabel="Size guide"
          hitSlop={8}
          onPress={() => panels.open('sizeguide')}
          style={{ minHeight: 30, justifyContent: 'center' }}
        >
          <Mono step="base">SIZE GUIDE</Mono>
        </Pressable>
        <Mono step="base" aria-hidden>
          {' →'}
        </Mono>
      </View>
    </>
  );

  if (wide) {
    const sx = width / 1440;
    const leftW = 823 * sx;
    return (
      <Screen>
        <Grid width={width} wide offsetY={66} />
        <SiteBar navLeft={514 * sx} />
        <View className="flex-row" style={{ minHeight: 894 }}>
          <View
            style={{
              width: leftW,
              height: 894,
              overflow: 'hidden',
              borderRightWidth: 1,
              borderColor: C.rule,
            }}
          >
            <View
              className="flex-row items-center"
              style={{ position: 'absolute', left: 30, top: 0, zIndex: 3, gap: 10 }}
            >
              <TextButton label="← BACK" name="Back" onPress={nav.back} step="lg" />
              <Mono step="lg">/</Mono>
              <Mono step="lg">{product.category}</Mono>
              <Mono step="lg">/</Mono>
              <Mono step="lg">{product.code}</Mono>
            </View>
            <View
              aria-hidden
              pointerEvents="none"
              style={{ position: 'absolute', left: -6, top: 36, width: 3000 }}
            >
              <Display fit={232 * sx} line={0.885} stretch={1.62} lines={1}>
                {first}
              </Display>
            </View>
            <SmartImage
              source={gallery[img].image}
              alt={gallery[img].alt}
              objectFit="contain"
              radius="none"
              skeleton={false}
              style={{
                position: 'absolute',
                left: 178 * sx,
                top: 92,
                width: 630 * sx,
                height: 760,
              }}
            />
            <View style={{ position: 'absolute', left: 35, top: 370, gap: 8 }}>
              {gallery.map((g, i) => (
                <Pressable
                  key={i}
                  accessibilityLabel={`Image ${i + 1} of ${gallery.length}`}
                  aria-pressed={i === img}
                  onPress={() => setImg(i)}
                  style={{
                    width: 110,
                    height: 116,
                    borderWidth: i === img ? 2 : 1,
                    borderColor: i === img ? C.signal : C.chalk,
                    padding: 6,
                  }}
                >
                  <SmartImage
                    source={g.image}
                    alt=""
                    objectFit="contain"
                    radius="none"
                    skeleton={false}
                    style={{ flex: 1 }}
                  />
                </Pressable>
              ))}
            </View>
            <View
              className="bg-chalk"
              style={{
                position: 'absolute',
                left: 176,
                top: 822,
                paddingHorizontal: 12,
                paddingVertical: 6,
              }}
            >
              <Mono step="xl" className="text-asphalt">
                {imgLabel}
              </Mono>
            </View>
          </View>
          <View style={{ width: 67 * sx, alignItems: 'center', paddingTop: 300 }}>
            <VerticalText length={250} thickness={26}>
              <Mono step="xl">{COORDS}</Mono>
            </VerticalText>
          </View>
          <View className="flex-1 border-l" style={{ borderColor: C.rule, paddingTop: 6 }}>
            <View style={{ paddingHorizontal: 24 }}>
              <View
                className="flex-row items-center justify-between"
                style={{ marginTop: -8, marginBottom: -8 }}
              >
                <Mono step="xl">{product.code}</Mono>
                {save}
              </View>
              <View style={{ marginTop: 12 }}>
                <FitDisplay
                  role="heading"
                  aria-level={1}
                  text={product.name}
                  cap={92}
                  maxSize={84}
                  estimate={width - 890 * sx - 49}
                />
              </View>
              <View className="flex-row items-center" style={{ marginTop: 2, gap: 60 }}>
                <Display step="xl" line={0.9}>
                  {euro(product.price)}
                </Display>
                {product.isNew ? (
                  <Sticker rotate={-10} style={{ paddingHorizontal: 24, paddingVertical: 4 }}>
                    <Display step="lg" line={1.1} className="text-asphalt">
                      NEW
                    </Display>
                  </Sticker>
                ) : null}
              </View>
              <Mono step="xl" style={{ marginTop: 4 }}>
                {product.line}
              </Mono>
            </View>
            <View
              className="border-t"
              style={{
                borderColor: C.rule,
                marginTop: 12,
                paddingHorizontal: 24,
                paddingTop: 6,
                paddingBottom: 10,
              }}
            >
              <Mono
                step="xl"
                style={{ marginBottom: 6 }}
              >{`COLOUR — ${two(colourIndex + 1)}/${two(product.colours.length)}`}</Mono>
              <Colours product={product} colour={colour} onChange={chooseColour} desk />
            </View>
            <View
              className="border-t"
              style={{ borderColor: C.rule, paddingHorizontal: 24, paddingTop: 8 }}
            >
              <View className="flex-row items-center justify-between">{sizeHeader}</View>
              <Sizes product={product} size={size} onChange={setSize} desk />
            </View>
            <View style={{ paddingHorizontal: 6, marginTop: 6 }}>
              <Details product={product} desk />
            </View>
            <View style={{ paddingHorizontal: 14, marginTop: 26 }}>
              <Slab
                label="ADD TO BAG"
                tail={` — ${euro(product.price)} →`}
                name="Add to bag"
                onPress={addToBag}
                cap={68}
                height={104}
                estimate={width - 890 * sx - 29}
              />
              <Mono step="xl" style={{ marginTop: 10 }}>
                SHIPS IN 48H / FREE RETURNS
              </Mono>
            </View>
          </View>
        </View>
      </Screen>
    );
  }

  const s = width / 390;
  return (
    <Screen>
      <Grid width={width} wide={false} offsetY={48} />
      <TopBar
        left={<TextButton label="← BACK" name="Back" onPress={nav.back} step="base" />}
        center={<Mono step="base">{product.code}</Mono>}
        right={save}
      />
      <View style={{ height: 420 * s }}>
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 10 * s, top: 12 * s, width: 2000 }}
        >
          <Display
            role="heading"
            aria-level={1}
            accessibilityLabel={product.name}
            fit={105 * s}
            line={0.885}
            stretch={1.9}
            lines={1}
          >
            {first}
          </Display>
        </View>
        <SmartImage
          source={gallery[img].image}
          alt={gallery[img].alt}
          objectFit="contain"
          radius="none"
          skeleton={false}
          style={{
            position: 'absolute',
            left: 48 * s,
            top: 47 * s,
            width: 294 * s,
            height: 365 * s,
          }}
        />
        <Arrow dir="prev" onPress={() => step(-1)} style={{ left: 2, top: 225 * s }} />
        <Arrow dir="next" onPress={() => step(1)} style={{ right: 2, top: 225 * s }} />
        <View
          className="bg-chalk"
          style={{
            position: 'absolute',
            left: 10 * s,
            top: 380 * s,
            paddingHorizontal: 8,
            paddingVertical: 4,
          }}
        >
          <Mono step="sm" className="text-asphalt">
            {imgLabel}
          </Mono>
        </View>
      </View>
      <View style={{ paddingHorizontal: 10 * s }}>
        <Display fit={150 * s} line={0.885} stretch={0.85} lines={1}>
          {euro(product.price)}
        </Display>
        <Mono step="base" style={{ marginTop: 4, marginLeft: 8 }} numberOfLines={1}>
          {product.line}
        </Mono>
        <Mono
          step="base"
          style={{ marginTop: 24, marginLeft: 8 }}
        >{`COLOUR — ${two(colourIndex + 1)}/${two(product.colours.length)}`}</Mono>
      </View>
      <View style={{ marginTop: 8, paddingHorizontal: 10 * s }}>
        <Colours product={product} colour={colour} onChange={chooseColour} desk={false} />
      </View>
      <View style={{ marginTop: 66, paddingHorizontal: 18 }}>{sizeHeader}</View>
      <View style={{ marginTop: 12, paddingHorizontal: 0 }}>
        <Sizes product={product} size={size} onChange={setSize} desk={false} />
      </View>
      <View style={{ marginTop: 34 }}>
        <Details product={product} desk={false} />
      </View>
      <Mono step="base" style={{ textAlign: 'center', marginTop: 50, marginBottom: 40 }}>
        SHIPS IN 48H / FREE RETURNS
      </Mono>
      <Slab
        label="ADD TO BAG"
        tail={` — ${euro(product.price)} →`}
        name="Add to bag"
        onPress={addToBag}
        cap={68 * s}
        height={118}
        estimate={width}
      />
    </Screen>
  );
}
