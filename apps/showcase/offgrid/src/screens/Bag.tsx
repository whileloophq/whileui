import React, { useState } from 'react';
import { Platform } from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import {
  FormField,
  FormLabel,
  Input,
  Pressable,
  SmartImage,
  ToggleGroup,
  ToggleGroupItem,
  View,
} from '@thewhileloop/whileui';
import { DELIVERY, ORDER_NO, euro, productById, two } from '../data';
import { nav } from '../nav';
import { priceOf, useStore, type Line } from '../store';
import {
  C,
  Display,
  Grid,
  Mono,
  type MonoStep,
  Screen,
  SiteBar,
  Slab,
  Sticker,
  TextButton,
  TopBar,
  VerticalText,
  useLayout,
} from '../ui';

const web = Platform.OS === 'web';
/** A web id for aria-describedby; React Native maps nativeID to the element id. */
const idProps = (id: string) => ({ nativeID: id, id }) as object;

function StepBox({
  label,
  name,
  onPress,
  disabled,
  w,
  h,
  step,
}: {
  label: string;
  name: string;
  onPress: () => void;
  disabled: boolean;
  w: number;
  h: number;
  step: MonoStep;
}) {
  return (
    <Pressable
      accessibilityLabel={name}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      disabledFeedback="none"
      className="items-center justify-center border border-chalk"
      style={{ width: w, height: h }}
    >
      <Mono step={step} className={disabled ? 'text-silver' : 'text-chalk'} aria-hidden>
        {label}
      </Mono>
    </Pressable>
  );
}

function Row({ line, index, desk }: { line: Line; index: number; desk: boolean }) {
  const { setQty, remove } = useStore();
  const p = productById(line.productId);
  const img = p.colours.find((c) => c.name === line.colour)?.image ?? p.colours[0].image;
  const sq = desk ? 204 : 136;
  const box = desk
    ? { w: 57, h: 49, step: 'display' as const }
    : { w: 38, h: 30, step: 'lg' as const };
  return (
    <View className="flex-row" style={{ gap: desk ? 24 : 8, paddingVertical: desk ? 12 : 10 }}>
      <View className="items-center justify-center bg-chalk" style={{ width: sq, height: sq }}>
        <SmartImage
          source={img}
          alt={`${p.name} in ${line.colour.toLowerCase()}`}
          objectFit="contain"
          radius="none"
          skeleton={false}
          style={{ width: sq * 0.86, height: sq * 0.9 }}
        />
      </View>
      <View className="flex-1" style={{ paddingTop: desk ? 6 : 4 }}>
        <Display step={desk ? 'xl' : 'sm'} stretch={desk ? 1.25 : 1.6} lines={1} numberOfLines={1}>
          {p.name}
        </Display>
        <Mono step={desk ? 'xl' : 'base'} style={{ marginTop: 6 }}>
          {`${line.colour} / ${line.size}`}
        </Mono>
        <View
          className="flex-row items-center"
          style={{ marginTop: desk ? 18 : 10, gap: desk ? 44 : 0 }}
        >
          <View className="flex-row">
            <StepBox
              label="−"
              name={`Decrease quantity, ${p.name}`}
              onPress={() => setQty(index, line.qty - 1)}
              disabled={line.qty <= 1}
              {...box}
            />
            <View
              className="items-center justify-center border-y border-chalk"
              style={{ width: box.w * (desk ? 1.2 : 1), height: box.h }}
            >
              <Mono step={desk ? '2xl' : 'base'} aria-label={`Quantity ${line.qty}`}>
                {two(line.qty)}
              </Mono>
            </View>
            <StepBox
              label="+"
              name={`Increase quantity, ${p.name}`}
              onPress={() => setQty(index, line.qty + 1)}
              disabled={line.qty >= 9}
              {...box}
            />
          </View>
          {desk ? null : <View className="flex-1" />}
          <Mono step={desk ? 'display' : 'xl'}>{euro(priceOf(line.productId) * line.qty)}</Mono>
          {desk ? (
            <View className="flex-1 items-end">
              <TextButton
                label="REMOVE ×"
                name={`Remove ${p.name}`}
                onPress={() => remove(index)}
                step="lg"
              />
            </View>
          ) : null}
        </View>
        {desk ? null : (
          <TextButton
            label="REMOVE ×"
            name={`Remove ${p.name}`}
            onPress={() => remove(index)}
            className="self-start"
            hitSlop={8}
            style={{ minHeight: 28, justifyContent: 'center', paddingHorizontal: 2, marginTop: 2 }}
          />
        )}
      </View>
    </View>
  );
}

function Promo({
  desk,
  onApply,
  status,
}: {
  desk: boolean;
  onApply: (code: string) => void;
  status: 'none' | 'ok' | 'bad';
}) {
  const [code, setCode] = useState('');
  const step = desk ? '2xl' : 'lg';
  return (
    <View>
      <View className="flex-row items-center" style={{ gap: desk ? 22 : 14 }}>
        <View
          className={`flex-1 flex-row items-center ${desk ? 'border border-chalk' : ''}`}
          style={{ height: desk ? 64 : 42, paddingHorizontal: desk ? 22 : 4, gap: 10 }}
        >
          <Mono step={step} aria-hidden>
            [
          </Mono>
          <Input
            variant="plain"
            value={code}
            onChangeText={setCode}
            onSubmitEditing={() => onApply(code)}
            placeholder="ENTER CODE"
            autoCapitalize="characters"
            accessibilityLabel="Promo code"
            aria-invalid={status === 'bad'}
            {...({ 'aria-describedby': status !== 'none' ? 'promo-msg' : undefined } as object)}
            className="h-full flex-1 rounded-none border-0 bg-transparent px-0"
            inputClassName={`text-chalk ${desk ? 'text-2xl' : 'text-lg'}`}
            placeholderTextColor={C.chalk}
            style={{ borderBottomWidth: 2, borderColor: C.chalk, height: desk ? 38 : 28 }}
          />
          <Mono step={step} aria-hidden>
            ]
          </Mono>
        </View>
        <Pressable
          accessibilityLabel="Apply"
          hitSlop={4}
          onPress={() => onApply(code)}
          className="items-center justify-center bg-chalk"
          style={{ height: desk ? 70 : 42, width: desk ? 174 : 90 }}
        >
          {desk ? (
            <Display step="lg" stretch={1.15} lines={1} className="text-asphalt">
              APPLY
            </Display>
          ) : (
            <Mono step="base" bold className="text-asphalt">
              APPLY
            </Mono>
          )}
        </Pressable>
      </View>
      <View
        aria-live="polite"
        {...idProps('promo-msg')}
        style={{ minHeight: status === 'none' ? 0 : 26, justifyContent: 'center' }}
      >
        {status === 'ok' ? (
          <Mono bold className="text-signal" style={{ marginTop: 6 }}>
            CODE APPLIED
          </Mono>
        ) : status === 'bad' ? (
          <Mono bold className="text-signal" style={{ marginTop: 6 }}>
            CODE NOT RECOGNISED
          </Mono>
        ) : null}
      </View>
    </View>
  );
}

function Tickets({
  value,
  onChange,
  desk,
}: {
  value: string;
  onChange: (v: string) => void;
  desk: boolean;
}) {
  // Punched through to whatever the tickets sit on.
  const notch = desk ? 'bg-concrete' : 'bg-asphalt';
  return (
    <ToggleGroup
      type="single"
      value={value}
      onValueChange={(v) => typeof v === 'string' && v && onChange(v)}
      accessibilityLabel="Delivery"
      className="flex-row"
      style={{ gap: desk ? 11 : 7 }}
    >
      {DELIVERY.map((d) => {
        const on = d.key === value;
        const ink = 'text-asphalt';
        return (
          <ToggleGroupItem
            key={d.key}
            value={d.key}
            onFocus={() => onChange(d.key)}
            accessibilityLabel={`${d.name[0] + d.name.slice(1).toLowerCase()}, ${euro(d.price)}, ${d.note.toLowerCase()}`}
            className={`flex-1 items-center justify-center rounded-none ${on ? 'bg-signal' : 'bg-chalk'}`}
            style={{ height: desk ? 165 : 128, overflow: 'hidden', paddingHorizontal: 4 }}
          >
            {/* Punched notches. */}
            {desk ? (
              <>
                <View
                  aria-hidden
                  className={`absolute -top-2.5 left-1/2 -ml-2.5 size-5 rounded-full ${notch}`}
                />
                <View
                  aria-hidden
                  className={`absolute -bottom-2.5 left-1/2 -ml-2.5 size-5 rounded-full ${notch}`}
                />
              </>
            ) : (
              <>
                <View
                  aria-hidden
                  className={`absolute -left-2 top-1/2 -mt-2 size-4 rounded-full ${notch}`}
                />
                <View
                  aria-hidden
                  className={`absolute -right-2 top-1/2 -mt-2 size-4 rounded-full ${notch}`}
                />
              </>
            )}
            <Display
              step={desk ? 'md' : 'sm'}
              stretch={desk ? 1.25 : 1.38}
              lines={1}
              className={ink}
              numberOfLines={1}
              adjustsFontSizeToFit
            >
              {d.name}
            </Display>
            <Mono step={desk ? 'display' : '2xl'} bold className={ink} style={{ marginTop: 4 }}>
              {euro(d.price)}
            </Mono>
            <Mono step={desk ? 'lg' : 'sm'} className={ink} style={{ marginTop: desk ? 6 : 8 }}>
              {d.note}
            </Mono>
          </ToggleGroupItem>
        );
      })}
    </ToggleGroup>
  );
}

function Zigzag({ color }: { color: string }) {
  const teeth = 46;
  let d = 'M0 10';
  for (let i = 0; i < teeth; i++) d += ` L${i * 10 + 5} 0 L${i * 10 + 10} 10`;
  d += ' Z';
  return (
    <Svg
      width="100%"
      height={7}
      viewBox={`0 0 ${teeth * 10} 10`}
      preserveAspectRatio="none"
      aria-hidden
    >
      <Path d={d} fill={color} />
    </Svg>
  );
}

const BARS = [
  3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 2, 3, 1, 2, 2, 1, 4, 1, 1, 2, 1, 3, 1, 1, 2, 2, 1, 3, 1, 1, 4, 2,
  1, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 1, 4, 1, 1,
];
function Barcode({ w, h }: { w: number; h: number }) {
  let x = 0;
  const rects: React.ReactNode[] = [];
  BARS.forEach((b, i) => {
    if (i % 2 === 0)
      rects.push(
        <Rect key={i} transform={`translate(${x} 0)`} width={b} height={h} fill={C.asphalt} />
      );
    x += b + (i % 2 === 0 ? 0 : 1);
  });
  return (
    <Svg width={w} height={h} viewBox={`0 0 ${x} ${h}`} preserveAspectRatio="none" aria-hidden>
      {rects}
    </Svg>
  );
}

function Leader({
  label,
  value,
  big,
  desk,
}: {
  label: string;
  value: string;
  big?: boolean;
  desk: boolean;
}) {
  const step = desk ? '2xl' : 'xl';
  // The total: bold mono at the scale's display size on desktop, Anton on a phone.
  const text = (t: string) =>
    big && !desk ? (
      <Display step="md" stretch={1.2} lines={1} className="text-asphalt">
        {t}
      </Display>
    ) : (
      <Mono step={big ? 'display' : step} bold={big} className="text-asphalt">
        {t}
      </Mono>
    );
  return (
    <View className="flex-row items-center" style={{ gap: 10, marginTop: big ? 0 : desk ? 5 : 8 }}>
      {text(label)}
      <View className="flex-1 overflow-hidden" aria-hidden>
        {/* A dot leader: the tracking spaces the dots, it is not the type's. */}
        <Mono
          step={step}
          bold
          className="text-asphalt"
          numberOfLines={1}
          style={{ letterSpacing: desk ? 8 : 7 }}
        >
          {'.'.repeat(60)}
        </Mono>
      </View>
      {text(value)}
    </View>
  );
}

function Receipt({
  subtotal,
  delivery,
  discount,
  total,
  desk,
}: {
  subtotal: number;
  delivery: number;
  discount: number;
  total: number;
  desk: boolean;
}) {
  return (
    <View>
      <Zigzag color={C.chalk} />
      <View
        className="bg-chalk"
        style={{
          paddingHorizontal: desk ? 34 : 20,
          paddingTop: desk ? 22 : 12,
          paddingBottom: desk ? 18 : 12,
        }}
      >
        <Leader label="SUBTOTAL" value={euro(subtotal)} desk={desk} />
        <Leader label="DELIVERY" value={euro(delivery)} desk={desk} />
        <Leader label="DISCOUNT" value={`−${euro(discount)}`} desk={desk} />
        <View className="bg-asphalt" style={{ height: 2, marginVertical: desk ? 14 : 20 }} />
        <Leader label="TOTAL" value={euro(total)} big desk={desk} />
        <View className="items-center" style={{ marginTop: desk ? 26 : 22 }}>
          <Barcode w={desk ? 356 : 205} h={desk ? 56 : 58} />
          <Mono step={desk ? 'xl' : 'base'} className="text-asphalt" style={{ marginTop: 6 }}>
            {ORDER_NO}
          </Mono>
        </View>
      </View>
      {desk ? null : (
        <View style={{ transform: [{ scaleY: -1 }] }}>
          <Zigzag color={C.chalk} />
        </View>
      )}
    </View>
  );
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function BagScreen() {
  const { width, wide } = useLayout();
  const { lines, count, clear } = useStore();
  const [delivery, setDelivery] = useState('express');
  const [promo, setPromo] = useState<'none' | 'ok' | 'bad'>('none');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState(false);
  const [paid, setPaid] = useState<number | null>(null);

  const subtotal = lines.reduce((n, l) => n + priceOf(l.productId) * l.qty, 0);
  const deliveryCost = DELIVERY.find((d) => d.key === delivery)?.price ?? 0;
  const discount = promo === 'ok' ? Math.round(subtotal * 0.1) : 0;
  const total = subtotal + deliveryCost - discount;

  const apply = (code: string) =>
    setPromo(code.trim().toUpperCase() === 'OFFGRID10' ? 'ok' : 'bad');
  const place = () => {
    if (!EMAIL_RE.test(email.trim())) {
      setEmailError(true);
      return;
    }
    setEmailError(false);
    setPaid(total);
    clear();
    if (web && typeof window !== 'undefined') window.scrollTo(0, 0);
  };

  const desk = wide;
  const s = width / 390;

  const emailField = (
    <FormField invalid={emailError}>
      <FormLabel className={`font-normal text-chalk ${desk ? 'text-xl' : 'text-base'}`}>
        EMAIL FOR RECEIPT
      </FormLabel>
      <Input
        variant="plain"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (emailError && EMAIL_RE.test(t.trim())) setEmailError(false);
        }}
        placeholder="you@example.com"
        placeholderTextColor={desk ? C.silver : C.chalk}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        accessibilityLabel="Email for receipt"
        aria-invalid={emailError}
        {...({ 'aria-describedby': emailError ? 'email-msg' : undefined } as object)}
        className="rounded-none border-0 bg-transparent px-1"
        inputClassName={`text-chalk ${desk ? 'text-2xl' : 'text-lg'}`}
        style={{
          borderBottomWidth: 2,
          borderColor: C.chalk,
          height: desk ? 50 : 44,
        }}
      />
      <View aria-live="polite" {...idProps('email-msg')}>
        {emailError ? (
          <Mono bold className="text-signal">
            ENTER A VALID EMAIL
          </Mono>
        ) : null}
      </View>
    </FormField>
  );

  const checkout = (
    <>
      <Mono step={desk ? '2xl' : 'base'}>DELIVERY — 01/03</Mono>
      <View style={{ marginTop: desk ? 20 : 22 }}>
        <Tickets value={delivery} onChange={setDelivery} desk={desk} />
      </View>
      <View style={{ marginTop: desk ? 24 : 20, paddingHorizontal: desk ? 0 : 10 }}>
        {emailField}
      </View>
      <View style={{ marginTop: desk ? 22 : 34, paddingHorizontal: desk ? 0 : 12 }}>
        <Receipt
          subtotal={subtotal}
          delivery={deliveryCost}
          discount={discount}
          total={total}
          desk={desk}
        />
      </View>
    </>
  );

  const placeButton = (
    <Slab
      label="PLACE ORDER"
      tail={` — ${euro(total)} →`}
      name="Place order"
      onPress={place}
      cap={desk ? 70 : 56 * s}
      height={desk ? 109 : 88}
      estimate={desk ? width - 876 * (width / 1440) - 40 : width}
    />
  );

  const backToShop = (
    <Pressable
      accessibilityLabel="Back to shop"
      onPress={nav.home}
      className="min-h-12 items-center justify-center self-start bg-chalk px-6"
    >
      <Mono step={desk ? 'xl' : 'base'} bold className="text-asphalt">
        BACK TO SHOP
      </Mono>
    </Pressable>
  );

  if (paid !== null) {
    return (
      <Screen>
        <Grid width={width} wide={desk} offsetY={desk ? 66 : 48} />
        {desk ? (
          <SiteBar navLeft={453 * (width / 1440)} />
        ) : (
          <TopBar
            left={<TextButton label="← SHOP" name="Shop" onPress={nav.home} />}
            center={<Mono>BAG</Mono>}
            right={<Mono>00 ITEMS</Mono>}
          />
        )}
        <View style={{ padding: desk ? 70 : 18, gap: 24, minHeight: 600 }}>
          <Display
            role="heading"
            aria-level={1}
            fit={desk ? 140 : 72 * s}
            line={0.92}
            stretch={1.25}
            lines={desk ? 2 : 3}
          >
            {desk ? `ORDER ${ORDER_NO}\nCONFIRMED` : `ORDER\n${ORDER_NO}\nCONFIRMED`}
          </Display>
          <Mono step={desk ? '2xl' : 'base'}>{`TOTAL PAID — ${euro(paid)}`}</Mono>
          {backToShop}
        </View>
      </Screen>
    );
  }

  const empty = lines.length === 0;
  const rows = empty ? (
    <View style={{ gap: 20, paddingVertical: 30 }}>
      <Mono step={desk ? '2xl' : 'base'} bold>
        YOUR BAG IS EMPTY
      </Mono>
      {backToShop}
    </View>
  ) : (
    lines.map((l, i) => (
      <View
        key={`${l.productId}-${l.colour}-${l.size}`}
        style={desk ? { borderBottomWidth: 1, borderColor: C.rule } : undefined}
      >
        <Row line={l} index={i} desk={desk} />
      </View>
    ))
  );

  if (desk) {
    const sx = width / 1440;
    return (
      <Screen>
        <Grid width={width} wide offsetY={66} />
        <SiteBar navLeft={453 * sx} />
        <View className="flex-row">
          <View style={{ width: 876 * sx, paddingBottom: 40 }}>
            <View style={{ position: 'absolute', left: 22, top: 252 }}>
              <VerticalText length={330} thickness={24}>
                <Mono step="xl">SS25 / COLLECTION 07</Mono>
              </VerticalText>
            </View>
            <View style={{ height: 316, overflow: 'hidden' }}>
              <View
                pointerEvents="none"
                style={{ position: 'absolute', left: 69 * sx, top: 18, width: 3000 }}
              >
                <Display
                  role="heading"
                  aria-level={1}
                  fit={229 * sx}
                  line={0.885}
                  stretch={1.41}
                  lines={1}
                >
                  YOUR BAG
                </Display>
              </View>
              <Sticker
                decorative
                rotate={-10}
                style={{
                  position: 'absolute',
                  left: 708 * sx,
                  top: 170,
                  width: 118,
                  height: 118,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Display step="xl" stretch={1.15} lines={1} className="text-asphalt">
                  {two(count)}
                </Display>
              </Sticker>
            </View>
            <View style={{ marginLeft: 87 * sx, marginRight: 26 }}>
              <View style={{ borderTopWidth: 1, borderColor: C.rule }}>{rows}</View>
              {empty ? null : (
                <View style={{ marginTop: 24 }}>
                  <Promo desk onApply={apply} status={promo} />
                </View>
              )}
            </View>
          </View>
          <View
            className="flex-1 bg-concrete"
            style={{ padding: 20, paddingTop: 22, minHeight: 894 }}
          >
            {empty ? null : (
              <>
                {checkout}
                <View style={{ marginTop: 26 }}>{placeButton}</View>
              </>
            )}
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Grid width={width} wide={false} offsetY={48} />
      <TopBar
        left={<TextButton label="← SHOP" name="Shop" onPress={nav.home} step="base" />}
        center={<Mono step="base">BAG</Mono>}
        right={<Mono step="base">{`${two(count)} ITEMS`}</Mono>}
      />
      <View style={{ height: 330 * s, overflow: 'hidden' }}>
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 16 * s, top: 8 * s, width: 2000 }}
        >
          <Display
            role="heading"
            aria-level={1}
            fit={200 * s}
            line={0.945}
            stretch={0.81}
            lines={2}
          >
            {'YOUR\nBAG'}
          </Display>
        </View>
        <Sticker
          decorative
          rotate={-8}
          style={{
            position: 'absolute',
            left: 266 * s,
            top: 192 * s,
            width: 108 * s,
            height: 108 * s,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Display fit={66 * s} stretch={1.15} lines={1} className="text-asphalt">
            {two(count)}
          </Display>
        </Sticker>
      </View>
      <View style={{ paddingHorizontal: 10 }}>
        <View style={{ borderTopWidth: 0 }}>{rows}</View>
        {empty ? null : (
          <View style={{ marginTop: 6, paddingHorizontal: 4 }}>
            <Promo desk={false} onApply={apply} status={promo} />
          </View>
        )}
      </View>
      {empty ? null : (
        <>
          <View style={{ marginTop: 34, paddingHorizontal: 10 }}>{checkout}</View>
          <View style={{ marginTop: 34 }}>{placeButton}</View>
        </>
      )}
    </Screen>
  );
}
