import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  CATEGORIES,
  SPENDING_CATEGORIES,
  TRANSACTIONS,
  type CategoryKey,
  type Transaction,
} from './data';

/** The brokerage's link: its sign-in has lapsed, as these connections do every few months. */
export type Connection = 'expired' | 'reconnecting' | 'live';

export interface CategorySpend {
  key: CategoryKey;
  spent: number;
  budget: number;
}

type Budgets = Record<CategoryKey, number>;

/** The month's limits as the app ships them; the reader changes them on Budgets. */
const STARTING_BUDGETS = Object.fromEntries(
  SPENDING_CATEGORIES.map((key) => [key, CATEGORIES[key].budget ?? 0])
) as Budgets;

interface Store {
  transactions: Transaction[];
  addTransaction: (transaction: Omit<Transaction, 'id'>) => void;
  updateTransaction: (id: string, change: Partial<Transaction>) => void;
  /** This month's spending per category, largest budget first. */
  spending: CategorySpend[];
  spent: number;
  budget: number;
  income: number;
  setBudget: (key: CategoryKey, amount: number) => void;
  /** Accounts have synced since launch; until then Home shows its own skeleton. */
  synced: boolean;
  brokerage: Connection;
  reconnect: () => void;
  /** The transaction open in the detail sheet. */
  openId: string | null;
  setOpenId: (id: string | null) => void;
  addOpen: boolean;
  setAddOpen: (open: boolean) => void;
  /** The category whose budget is open in the edit sheet. */
  editing: CategoryKey | null;
  setEditing: (key: CategoryKey | null) => void;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [transactions, setTransactions] = useState(TRANSACTIONS);
  const [budgets, setBudgets] = useState(STARTING_BUDGETS);
  const [openId, setOpenId] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryKey | null>(null);
  const [synced, setSynced] = useState(false);
  const [brokerage, setBrokerage] = useState<Connection>('expired');

  // A made-up app: the sync and the reconnect take as long as real ones would, no longer.
  useEffect(() => {
    const timer = setTimeout(() => setSynced(true), 900);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (brokerage !== 'reconnecting') return;
    const timer = setTimeout(() => setBrokerage('live'), 1400);
    return () => clearTimeout(timer);
  }, [brokerage]);

  const value = useMemo<Store>(() => {
    const spending = SPENDING_CATEGORIES.map((key) => ({
      key,
      budget: budgets[key],
      spent: transactions
        .filter((item) => item.category === key && item.amount < 0)
        .reduce((sum, item) => sum - item.amount, 0),
    }));
    return {
      transactions,
      addTransaction: (transaction) =>
        setTransactions((list) => [{ ...transaction, id: `new${list.length}` }, ...list]),
      updateTransaction: (id, change) =>
        setTransactions((list) =>
          list.map((item) => (item.id === id ? { ...item, ...change } : item))
        ),
      spending,
      spent: spending.reduce((sum, item) => sum + item.spent, 0),
      budget: spending.reduce((sum, item) => sum + item.budget, 0),
      income: transactions
        .filter((item) => item.amount > 0)
        .reduce((sum, item) => sum + item.amount, 0),
      setBudget: (key, amount) => setBudgets((current) => ({ ...current, [key]: amount })),
      synced,
      brokerage,
      reconnect: () => setBrokerage('reconnecting'),
      openId,
      setOpenId,
      addOpen,
      setAddOpen,
      editing,
      setEditing,
    };
  }, [transactions, budgets, openId, addOpen, editing, synced, brokerage]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore needs StoreProvider');
  return store;
}
