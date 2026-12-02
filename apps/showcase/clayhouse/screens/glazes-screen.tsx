import React, { useState } from 'react';
import { View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import {
  Badge,
  BadgeText,
  Button,
  ButtonText,
  cn,
  focusRing,
  Pressable,
  SearchField,
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SmartImage,
  Text,
  ToggleGroup,
  ToggleGroupItem,
  ToggleGroupItemText,
  UsageBar,
  useIconColors,
  useToast,
} from '@thewhileloop/whileui';
import { GLAZES, images, type Glaze, type GlazeFamily } from '../data';
import { mono } from '../fonts';
import { GUTTER, Reveal, Scrim, ScreenHeader, TabScreen } from '../ui';

type Filter = 'all' | GlazeFamily;

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'celadon', label: 'Celadon' },
  { value: 'iron', label: 'Iron' },
  { value: 'shino', label: 'Shino' },
];

const LOW_STOCK = 20;

function BucketLevel({ stock }: { stock: number }) {
  const low = stock < LOW_STOCK;
  return (
    <View className="mt-2 flex-row items-center gap-2">
      <View className="h-1 flex-1 overflow-hidden rounded-full bg-foreground/10">
        <View
          className={cn('h-full rounded-full', low ? 'bg-warning' : 'bg-accent')}
          style={{ width: `${stock}%` }}
        />
      </View>
      <Text
        size="xs"
        className={cn('', low ? 'text-warning' : 'text-muted-foreground')}
        style={mono}
      >
        {stock}% left
      </Text>
    </View>
  );
}

function FeaturedGlaze({ glaze, onPress }: { glaze: Glaze; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn('h-96 overflow-hidden rounded-xl active:opacity-90', focusRing)}
    >
      <SmartImage
        source={images[glaze.image]}
        alt=""
        radius="none"
        className="absolute inset-0 h-full w-full"
      />
      <Scrim edge="bottom" height={180} tone="shade" />
      <View className="flex-1 justify-between p-5">
        <View className="self-start rounded-md bg-background/90 px-2.5 py-1">
          <Text
            variant="eyebrow"
            size="xs"
            className="uppercase tracking-widest text-foreground"
            style={mono}
          >
            Glaze of the week
          </Text>
        </View>
        <View>
          <Text variant="display" className="font-bold text-white">
            {glaze.name}
          </Text>
          <Text size="base" className="mt-1 text-white/85">
            {glaze.note}
          </Text>
          <Text size="xs" className="mt-3 text-white/70" style={mono}>
            {`${glaze.cone} · ${glaze.atmosphere} · ${glaze.price} / pint`.toUpperCase()}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

function GlazeTile({ glaze, onPress }: { glaze: Glaze; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn('w-[48%] rounded-xl active:opacity-80', focusRing)}
    >
      <SmartImage source={images[glaze.image]} alt="" radius="xl" className="h-48 w-full" />
      <View className="mt-3 flex-row items-baseline justify-between">
        <Text size="xl" className="font-bold text-foreground">
          {glaze.name}
        </Text>
        <Text size="sm" className="text-muted-foreground">
          {glaze.price}
        </Text>
      </View>
      <Text size="sm" className="text-muted-foreground">
        {glaze.cone}
      </Text>
      <BucketLevel stock={glaze.stock} />
    </Pressable>
  );
}

function GlazeSheet({ glaze, onClose }: { glaze: Glaze | null; onClose: () => void }) {
  const { toast } = useToast();
  return (
    <Sheet open={glaze !== null} onOpenChange={(open) => !open && onClose()}>
      {glaze ? (
        <>
          <SheetHeader title={glaze.name} description={`${glaze.cone} · ${glaze.atmosphere}`} />
          <SheetContent>
            <SmartImage
              source={images[glaze.image]}
              alt={`${glaze.name} on a test piece`}
              radius="lg"
              className="h-48 w-full"
            />
            <Text size="lg" className="mt-4 text-foreground">
              {glaze.note}
            </Text>
            <View className="mt-3 flex-row gap-2">
              <Badge variant="outline">
                <BadgeText>{glaze.cone}</BadgeText>
              </Badge>
              <Badge variant="outline">
                <BadgeText>{glaze.atmosphere}</BadgeText>
              </Badge>
            </View>
            <UsageBar
              className="mt-5"
              label="Bucket level"
              used={glaze.stock}
              limit={100}
              variant={glaze.stock < LOW_STOCK ? 'warning' : 'default'}
            />
          </SheetContent>
          <SheetFooter>
            <Button
              onPress={() => {
                onClose();
                toast({ title: `${glaze.name} reserved`, description: 'A pint is on your shelf.' });
              }}
            >
              <ButtonText>Reserve a pint · {glaze.price}</ButtonText>
            </Button>
          </SheetFooter>
        </>
      ) : null}
    </Sheet>
  );
}

export function GlazesScreen() {
  const colors = useIconColors();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<Glaze | null>(null);

  const needle = query.trim().toLowerCase();
  const [featured, ...rest] = GLAZES.filter(
    (g) => (filter === 'all' || g.family === filter) && g.name.toLowerCase().includes(needle)
  );

  return (
    <TabScreen>
      <ScreenHeader title="Glazes" subtitle="The shared buckets, and how full they are." />

      <Reveal order={0}>
        <View className="mt-6 gap-3" style={{ paddingHorizontal: GUTTER }}>
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search glazes"
            icon={<Feather name="search" size={16} color={colors.muted} />}
          />
          <ToggleGroup
            type="single"
            variant="outline"
            size="sm"
            value={filter}
            onValueChange={(next) => setFilter((next || 'all') as Filter)}
          >
            {FILTERS.map((f) => (
              <ToggleGroupItem key={f.value} value={f.value}>
                <ToggleGroupItemText>{f.label}</ToggleGroupItemText>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </View>
      </Reveal>

      <Reveal order={1}>
        <View className="mt-6 gap-6" style={{ paddingHorizontal: GUTTER }}>
          {featured ? (
            <FeaturedGlaze glaze={featured} onPress={() => setSelected(featured)} />
          ) : (
            <Text size="sm" className="text-muted-foreground">
              Nothing matches “{query}”.
            </Text>
          )}
          {rest.length > 0 ? (
            <View className="flex-row flex-wrap justify-between gap-y-6">
              {rest.map((g) => (
                <GlazeTile key={g.id} glaze={g} onPress={() => setSelected(g)} />
              ))}
            </View>
          ) : null}
        </View>
      </Reveal>

      <Reveal order={2}>
        <View className="mt-12" style={{ paddingHorizontal: GUTTER }}>
          <SmartImage
            source={images.glazeBuckets}
            alt="Glaze buckets lined up on the mixing bench"
            radius="xl"
            className="h-44 w-full"
          />
          <Text variant="eyebrow" size="xs" className="mt-4 uppercase tracking-widest" style={mono}>
            Mix day · Saturday 10:00
          </Text>
          <Text size="2xl" className="mt-1 font-bold text-foreground">
            New buckets, weighed together
          </Text>
          <Text size="base" className="mt-1 text-muted-foreground">
            Bring a test tile. Whatever runs low this week gets mixed first.
          </Text>
        </View>
      </Reveal>

      <GlazeSheet glaze={selected} onClose={() => setSelected(null)} />
    </TabScreen>
  );
}
