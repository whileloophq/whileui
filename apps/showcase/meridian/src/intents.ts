import { DRIER_DAY_3, type Day, type ImageKey, type Stop } from './data';

/**
 * The assistant's intent table: every offer its words make, and what taking the offer does.
 * A made-up app, so the answers are written, not generated; what this file guarantees is
 * that nothing the assistant says it can do is a dead end.
 *
 * | Offer in the copy                                  | Taking it                                                   |
 * | -------------------------------------------------- | ----------------------------------------------------------- |
 * | "I'd swap the morning round" (opening, and rain)   | `drier-day` card: Use this order rewrites Monday; See Monday opens the trip on Monday |
 * | "Find dinner near the hotel"                       | `dinner` card: each place opens a sheet to hold a table; O Pátio joins Sunday; a held one opens its page |
 * | "I can move it to 08:15" (Tram 28)                 | `tram-early` card: Move it to 08:15 rewrites Sunday; See Sunday opens the trip on Sunday |
 * | "Book tickets for the sights", "hold … tickets"    | `tickets` card: each timed sight opens its booking sheet; a booked one opens its page |
 * | "Hold O Pátio for three at 20:30"                  | `hold-patio` card: Meridian opens O Pátio and sets guests and time on screen, then leaves "Hold the table" to you |
 * | "What should I pack?"                              | An answer; it offers nothing                                |
 * | "Ask Meridian for ideas" (a free day on the trip)  | Asks for ideas and opens the conversation; an answer, no offer |
 * | Anything else                                      | Says what it can do, each item one of the rows above        |
 */

/** A change to the plan the assistant proposes, shown as a card with its new order. */
export type ProposalId = 'drier-day' | 'tram-early';

/** What a turn can carry under its words. */
export type CardKind = ProposalId | 'dinner' | 'tickets' | 'hold-patio';

/** A turn in the conversation: words, or words with a card the reader can act on. */
export interface Turn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  card?: CardKind;
}

export interface Proposal {
  /** The day it changes, which "See …" opens on the trip. */
  dayKey: string;
  eyebrow: string;
  title: string;
  image: ImageKey;
  alt: string;
  /** The day's new order, as the card lists it. */
  preview: { time: string; title: string }[];
  accept: string;
  see: string;
  toast: { title: string; description: string };
  /** The plan with the change made. Taking it twice changes nothing more. */
  change: (days: Day[]) => Day[];
}

const byTime = (a: Stop, b: Stop) => a.time.localeCompare(b.time);

/** A day's stops in time order, the last one with no leg after it. */
function ordered(stops: Stop[]): Stop[] {
  const sorted = [...stops].sort(byTime);
  return sorted.map((stop, i) => (i === sorted.length - 1 ? { ...stop, next: undefined } : stop));
}

export const PROPOSALS: Record<ProposalId, Proposal> = {
  'drier-day': {
    dayKey: 'd3',
    eyebrow: 'Monday 14 December',
    title: 'The coast, then Sintra',
    image: 'coast',
    alt: 'The cliffs at Cabo da Roca',
    preview: DRIER_DAY_3.map(({ time, title }) => ({ time, title })),
    accept: 'Use this order',
    see: 'See Monday',
    toast: {
      title: 'Monday is updated',
      description: 'The coast at 11:30, Pena Palace at 14:00.',
    },
    change: (days) =>
      days.map((day) =>
        day.key === 'd3'
          ? {
              ...day,
              title: 'The coast, then Sintra',
              stops: DRIER_DAY_3.map((planned) => ({
                ...planned,
                booked: day.stops.find((stop) => stop.id === planned.id)?.booked,
              })),
            }
          : day
      ),
  },
  'tram-early': {
    dayKey: 'd2',
    eyebrow: 'Sunday 13 December',
    title: 'Tram 28 first, before the crowds',
    image: 'tram',
    alt: 'A yellow tram climbing a narrow street',
    preview: [
      { time: '08:15', title: 'Tram 28 to Graça' },
      { time: '09:00', title: 'Pastelaria Alba' },
      { time: '10:30', title: 'National Tile Museum' },
    ],
    accept: 'Move it to 08:15',
    see: 'See Sunday',
    toast: {
      title: 'Sunday is updated',
      description: 'Tram 28 at 08:15, ending in Graça for breakfast.',
    },
    change: (days) =>
      days.map((day) =>
        day.stops.some((stop) => stop.id === 'tram')
          ? {
              ...day,
              stops: ordered(
                day.stops.map((stop) =>
                  stop.id === 'tram'
                    ? {
                        ...stop,
                        time: '08:15',
                        next: '5 min walk',
                        why: 'Board at Martim Moniz, the first stop, at a quarter past eight: the window seats are free and the line ends in Graça as the first tarts come out.',
                      }
                    : stop
                )
              ),
            }
          : day
      ),
  },
};

/** The sights on the plan that take a timed ticket. */
export function ticketed(days: Day[]): Stop[] {
  return days.flatMap((day) => day.stops).filter((s) => s.bookable && s.kind !== 'food');
}

type Reply = Omit<Turn, 'id' | 'role'>;

interface Intent {
  /** The chip under the conversation that asks it, if it has one. */
  suggestion?: string;
  /** Words in a question that call it, checked in table order. */
  words: string[];
  reply: (days: Day[], applied: ProposalId[]) => Reply;
}

const COUNT = ['No', 'One', 'Two', 'Three', 'Four'];

const INTENTS: Intent[] = [
  {
    suggestion: 'Hold O Pátio for three at 20:30',
    words: ['for me', 'for three', 'pátio', 'patio'],
    reply: (days) =>
      days.some((day) => day.stops.some((stop) => stop.id === 'patio' && stop.booked))
        ? { text: 'O Pátio is already held for Sunday. It is on your plan, under Sunday evening.' }
        : {
            text: 'I’ll fill it in here, on your screen, so you can watch. Holding the table is your tap.',
            card: 'hold-patio',
          },
  },
  {
    suggestion: 'Find dinner near the hotel',
    words: ['dinner', 'eat', 'restaurant', 'table', 'supper'],
    reply: () => ({
      text: 'Two within ten minutes of Casa do Largo. Taberna Lume is already your Saturday; O Pátio would make a good Sunday. Choose one to hold a table.',
      card: 'dinner',
    }),
  },
  {
    suggestion: 'Is Tram 28 worth it?',
    words: ['tram'],
    reply: (_days, applied) =>
      applied.includes('tram-early')
        ? {
            text: 'Yes, once, and early, which is how it sits on your plan: 08:15 on Sunday from Martim Moniz, with Pastelaria Alba at the end of the line.',
          }
        : {
            text: 'Yes, once, and early. Board at Martim Moniz before ten for a window seat; by midday it is standing room only. It is on your Sunday at 14:00, the busiest hour. I can move it to 08:15, so the line ends in Graça as Pastelaria Alba opens.',
            card: 'tram-early',
          },
  },
  {
    suggestion: 'Book tickets for the sights',
    words: ['ticket', 'book', 'entry', 'museum', 'palace'],
    reply: (days) => {
      const open = ticketed(days).filter((stop) => !stop.booked);
      if (open.length === 0) {
        return {
          text: 'Every sight on your plan that takes a timed ticket is booked. The confirmations are under Tickets and stays.',
          card: 'tickets',
        };
      }
      const count = COUNT[open.length] ?? String(open.length);
      return {
        text: `${count} ${open.length === 1 ? 'sight on your plan takes' : 'sights on your plan take'} a timed ticket, and December slots go early. Choose one to book.`,
        card: 'tickets',
      };
    },
  },
  {
    suggestion: 'What should I pack?',
    words: ['pack', 'wear', 'bring', 'clothes'],
    reply: () => ({
      text: 'Lisbon in December is mild by day and cool after dark: around 16° and 9°. Bring a light rain jacket for Sintra, a warm layer for the cliffs at sunset, and shoes with grip. The cobbles are polished limestone and slippery when wet.',
    }),
  },
  {
    words: ['rain', 'shower', 'weather', 'monday', 'sintra', 'order', 'swap'],
    reply: (_days, applied) =>
      applied.includes('drier-day')
        ? {
            text: 'Monday already runs coast first: Cabo da Roca at 11:30 while the showers clear inland, then Pena Palace at 14:00.',
          }
        : {
            text: 'Showers are forecast in Sintra on Monday until about eleven. I’d swap the morning round: the coast clears first, and Pena Palace is quieter after two.',
            card: 'drier-day',
          },
  },
  {
    words: ['idea', 'free day', 'nothing planned', 'empty'],
    reply: () => ({
      text: 'For a free day: Belém is twenty minutes west on tram 15, with the monastery cloisters in the morning light and the river walk to the tower after. Or stay close, and take the ferry across the Tejo to Cacilhas for grilled fish with the whole city in view.',
    }),
  },
];

/** The chips under the conversation, one per intent that has one. */
export const SUGGESTIONS = INTENTS.flatMap((intent) =>
  intent.suggestion ? [intent.suggestion] : []
);

/** What the assistant says back to a question. */
export function answer(question: string, days: Day[], applied: ProposalId[]): Reply {
  const q = question.toLowerCase();
  const intent = INTENTS.find((item) => item.words.some((word) => q.includes(word)));
  if (intent) return intent.reply(days, applied);
  return {
    text: 'I can change the order of a day, find dinner near Casa do Largo and hold a table, and book timed tickets for the sights on your plan. Try one of the suggestions below.',
  };
}

/** The question the trip's empty day asks on the reader's behalf. */
export const FREE_DAY_QUESTION = 'Ideas for a free day?';

export const OPENING: Turn[] = [
  {
    id: 'a1',
    role: 'assistant',
    text: 'Your Lisbon plan is set. One thing to look at: showers are forecast in Sintra on Monday until about eleven.',
  },
  {
    id: 'a2',
    role: 'assistant',
    text: 'I’d swap the morning round. The coast clears first, and Pena Palace is quieter after two.',
    card: 'drier-day',
  },
];
