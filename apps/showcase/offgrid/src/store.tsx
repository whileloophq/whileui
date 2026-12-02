import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { PRODUCTS } from './data';

/** The bag, the saved list and the shop's filter. Where the visitor is lives in the router. */
export type Line = { productId: string; colour: string; size: string; qty: number };

type Store = {
  lines: Line[];
  count: number;
  add: (line: Omit<Line, 'qty'>) => void;
  setQty: (index: number, qty: number) => void;
  remove: (index: number) => void;
  clear: () => void;
  saved: string[];
  toggleSaved: (id: string) => void;
  category: string;
  setCategory: (c: string) => void;
};

const Ctx = createContext<Store | null>(null);

const START: Line[] = [
  { productId: '001', colour: 'SIGNAL', size: 'L', qty: 1 },
  { productId: '002', colour: 'VOID', size: 'M', qty: 1 },
];

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Line[]>(START);
  const [saved, setSaved] = useState<string[]>([]);
  const [category, setCategory] = useState('ALL');

  const add = useCallback((line: Omit<Line, 'qty'>) => {
    setLines((ls) => {
      const i = ls.findIndex(
        (l) => l.productId === line.productId && l.colour === line.colour && l.size === line.size
      );
      if (i < 0) return [...ls, { ...line, qty: 1 }];
      return ls.map((l, j) => (j === i ? { ...l, qty: Math.min(9, l.qty + 1) } : l));
    });
  }, []);
  const setQty = useCallback(
    (index: number, qty: number) =>
      setLines((ls) =>
        ls.map((l, j) => (j === index ? { ...l, qty: Math.max(1, Math.min(9, qty)) } : l))
      ),
    []
  );
  const remove = useCallback(
    (index: number) => setLines((ls) => ls.filter((_, j) => j !== index)),
    []
  );
  const clear = useCallback(() => setLines([]), []);
  const toggleSaved = useCallback(
    (id: string) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])),
    []
  );

  const value = useMemo<Store>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      add,
      setQty,
      remove,
      clear,
      saved,
      toggleSaved,
      category,
      setCategory,
    }),
    [lines, add, setQty, remove, clear, saved, toggleSaved, category]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}

export function priceOf(productId: string) {
  return PRODUCTS.find((p) => p.id === productId)?.price ?? 0;
}
