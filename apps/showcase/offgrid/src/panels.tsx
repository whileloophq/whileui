import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { Platform } from 'react-native';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogTitle,
  Pressable,
  SearchField,
  Text,
  View,
} from '@thewhileloop/whileui';
import { PRODUCTS, SIZE_GUIDE, euro } from './data';
import { DISPLAY_STEPS } from './fonts';
import { nav } from './nav';
import { useStore } from './store';

type Kind = 'search' | 'saved' | 'soon' | 'sizeguide';
type Panels = { open: (kind: Kind) => void };
const Ctx = createContext<Panels>({ open: () => {} });
export const usePanels = () => useContext(Ctx);

const web = Platform.OS === 'web';

/* Kept local so this file does not import ui.tsx (which imports this one). */
function Mono({
  children,
  step = 'sm',
  bold,
  className = 'text-chalk',
}: {
  children: React.ReactNode;
  step?: React.ComponentProps<typeof Text>['size'];
  bold?: boolean;
  className?: string;
}) {
  return (
    <Text size={step} className={`${bold ? 'font-bold' : 'font-normal'} ${className}`}>
      {children}
    </Text>
  );
}

/** Anton on a display step: the size, set to its own line height, untracked. */
function anton(step: keyof typeof DISPLAY_STEPS) {
  const size = DISPLAY_STEPS[step];
  return { fontSize: size, lineHeight: Math.round(size * 1.05), letterSpacing: 0 };
}

function Title({ children }: { children: string }) {
  return (
    <DialogTitle className="font-black text-chalk" style={anton('lg')}>
      {children}
    </DialogTitle>
  );
}

function CloseButton() {
  return (
    <DialogClose
      accessibilityLabel="Close"
      className="min-h-11 justify-center self-start border border-chalk px-4"
    >
      <Mono bold>CLOSE ×</Mono>
    </DialogClose>
  );
}

function ProductLink({ id, onOpen }: { id: string; onOpen: (id: string) => void }) {
  const p = PRODUCTS.find((x) => x.id === id)!;
  return (
    <Pressable
      accessibilityLabel={`${p.name}, ${euro(p.price)}`}
      onPress={() => onOpen(id)}
      className="min-h-12 flex-row items-center justify-between border-b border-gridline py-2"
    >
      <View className="flex-row items-center" style={{ gap: 12 }}>
        <Text className="font-black text-chalk" style={anton('sm')}>
          {p.name}
        </Text>
      </View>
      <Mono>{euro(p.price)}</Mono>
    </Pressable>
  );
}

const CONTENT =
  'w-[92%] max-w-[520px] self-center rounded-none border border-chalk bg-asphalt p-6 shadow-none';

export function PanelsProvider({ children }: { children: React.ReactNode }) {
  const { saved } = useStore();
  const [kind, setKind] = useState<Kind | null>(null);
  const [query, setQuery] = useState('');
  const opener = useRef<HTMLElement | null>(null);

  const open = useCallback((k: Kind) => {
    if (web && typeof document !== 'undefined')
      opener.current = document.activeElement as HTMLElement | null;
    setQuery('');
    setKind(k);
  }, []);

  const close = useCallback((restore = true) => {
    setKind(null);
    const el = opener.current;
    opener.current = null;
    if (restore && web && el) setTimeout(() => el.isConnected && el.focus(), 30);
  }, []);

  const openProduct = (id: string) => {
    close(false);
    nav.product(id);
  };

  const results = PRODUCTS.filter((p) => p.name.toLowerCase().includes(query.trim().toLowerCase()));
  const value = useMemo(() => ({ open }), [open]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <Dialog open={kind !== null} onOpenChange={(o) => !o && close()}>
        <DialogContent className={CONTENT}>
          {kind === 'search' ? (
            <View style={{ gap: 16 }}>
              <DialogHeader>
                <Title>SEARCH</Title>
              </DialogHeader>
              <SearchField
                value={query}
                onChangeText={setQuery}
                placeholder="Search products"
                accessibilityLabel="Search products"
                className="rounded-none border border-chalk bg-asphalt"
                inputClassName="text-chalk"
              />
              <View>
                {results.length ? (
                  results.map((p) => <ProductLink key={p.id} id={p.id} onOpen={openProduct} />)
                ) : (
                  <View aria-live="polite">
                    <Mono bold>NO MATCHES</Mono>
                  </View>
                )}
              </View>
              <CloseButton />
            </View>
          ) : null}
          {kind === 'saved' ? (
            <View style={{ gap: 16 }}>
              <DialogHeader>
                <Title>SAVED</Title>
              </DialogHeader>
              <View>
                {saved.length ? (
                  saved.map((id) => <ProductLink key={id} id={id} onOpen={openProduct} />)
                ) : (
                  <Mono bold>NOTHING SAVED YET</Mono>
                )}
              </View>
              <CloseButton />
            </View>
          ) : null}
          {kind === 'soon' ? (
            <View style={{ gap: 16 }}>
              <DialogHeader>
                <Title>COMING SOON</Title>
              </DialogHeader>
              <Mono>DROPS AND THE ARCHIVE OPEN WITH COLLECTION 08.</Mono>
              <CloseButton />
            </View>
          ) : null}
          {kind === 'sizeguide' ? (
            <View style={{ gap: 16 }}>
              <DialogHeader>
                <Title>SIZE GUIDE</Title>
              </DialogHeader>
              <View role="table" aria-label="Size guide, chest and length in centimetres">
                <View role="row" className="flex-row border-b border-chalk py-2">
                  {['SIZE', 'CHEST CM', 'LENGTH CM'].map((h) => (
                    <View key={h} role="columnheader" className="flex-1">
                      <Mono step="xs" bold>
                        {h}
                      </Mono>
                    </View>
                  ))}
                </View>
                {SIZE_GUIDE.map(([s, chest, len]) => (
                  <View key={s} role="row" className="flex-row border-b border-gridline py-2">
                    {[s, String(chest), String(len)].map((c, i) => (
                      <View key={i} role={i === 0 ? 'rowheader' : 'cell'} className="flex-1">
                        <Mono step="base">{c}</Mono>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
              <CloseButton />
            </View>
          ) : null}
        </DialogContent>
      </Dialog>
    </Ctx.Provider>
  );
}
