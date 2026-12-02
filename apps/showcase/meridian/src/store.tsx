import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { DAYS, type Day, type Stop } from './data';
import { answer, OPENING, PROPOSALS, type ProposalId, type Turn } from './intents';

/**
 * The trip and the conversation. Which screen is showing is the router's job, not this
 * store's: it holds only what the screens share.
 */
interface Store {
  /** The day the trip page shows. */
  dayKey: string;
  setDayKey: (key: string) => void;
  days: Day[];
  stop: (id: string) => { stop: Stop; day: Day } | null;
  /**
   * Hold a table or book tickets at `time`. A place already on the plan is marked booked at
   * that time; one that is not joins `dayKey`.
   */
  hold: (stop: Stop, time: string, dayKey: string) => void;
  moveStop: (id: string, dayKey: string) => void;
  /** The proposals taken, so a card shows it is done wherever it appears. */
  applied: ProposalId[];
  apply: (id: ProposalId) => void;
  /** Scrolling down to read: floating controls shrink out of the way. */
  reading: boolean;
  setReading: (reading: boolean) => void;
  turns: Turn[];
  /** Put a question to the assistant; it answers a moment later. Ignored while it writes. */
  ask: (question: string) => void;
  /** The assistant is writing its answer. */
  writing: boolean;
}

const StoreContext = createContext<Store | null>(null);

const byTime = (a: Stop, b: Stop) => a.time.localeCompare(b.time);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [dayKey, setDayKey] = useState(DAYS[0]!.key);
  const [days, setDays] = useState(DAYS);
  const [turns, setTurns] = useState(OPENING);
  const [applied, setApplied] = useState<ProposalId[]>([]);
  const [reading, setReading] = useState(false);
  const [writing, setWriting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const pending = timer;
    return () => {
      if (pending.current) clearTimeout(pending.current);
    };
  }, []);

  const value = useMemo<Store>(
    () => ({
      dayKey,
      setDayKey,
      days,
      stop: (id) => {
        for (const day of days) {
          const stop = day.stops.find((item) => item.id === id);
          if (stop) return { stop, day };
        }
        return null;
      },
      hold: (place, time, target) =>
        setDays((list) => {
          const onPlan = list.some((day) => day.stops.some((stop) => stop.id === place.id));
          return list.map((day) => {
            if (onPlan) {
              if (!day.stops.some((stop) => stop.id === place.id)) return day;
              const stops = day.stops.map((stop) =>
                stop.id === place.id ? { ...stop, time, booked: true } : stop
              );
              return { ...day, stops: stops.sort(byTime) };
            }
            if (day.key !== target) return day;
            return {
              ...day,
              stops: [...day.stops, { ...place, time, booked: true }].sort(byTime),
            };
          });
        }),
      moveStop: (id, target) => {
        const found = days.flatMap((day) => day.stops).find((stop) => stop.id === id);
        if (!found) return;
        setDays((list) =>
          list.map((day) => {
            const rest = day.stops.filter((stop) => stop.id !== id);
            if (day.key !== target) return { ...day, stops: rest };
            return { ...day, stops: [...rest, found].sort(byTime) };
          })
        );
      },
      applied,
      apply: (id) => {
        setDays(PROPOSALS[id].change);
        setApplied((list) => (list.includes(id) ? list : [...list, id]));
      },
      reading,
      setReading,
      turns,
      writing,
      ask: (question) => {
        const text = question.trim();
        if (!text || writing) return;
        setTurns((list) => [...list, { id: `u${list.length}`, role: 'user', text }]);
        setWriting(true);
        timer.current = setTimeout(() => {
          const reply = answer(text, days, applied);
          setTurns((list) => [...list, { id: `a${list.length}`, role: 'assistant', ...reply }]);
          setWriting(false);
        }, 900);
      },
    }),
    [dayKey, days, turns, applied, reading, writing]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore needs StoreProvider');
  return store;
}
