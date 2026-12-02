import type { ComponentProps } from 'react';
import type { ImageSourcePropType } from 'react-native';
import type { Feather } from '@expo/vector-icons';

export type IconName = ComponentProps<typeof Feather>['name'];

export const IMAGES = {
  alfama: require('../assets/alfama.webp'),
  tram: require('../assets/tram.webp'),
  cafe: require('../assets/cafe.webp'),
  sintra: require('../assets/sintra.webp'),
  coast: require('../assets/coast.webp'),
  hotel: require('../assets/hotel.webp'),
  dinner: require('../assets/dinner.webp'),
  tiles: require('../assets/tiles.webp'),
} satisfies Record<string, ImageSourcePropType>;

export type ImageKey = keyof typeof IMAGES;

export type Kind = 'stay' | 'walk' | 'food' | 'sight' | 'transit';

export const KINDS: Record<Kind, { label: string; icon: IconName }> = {
  stay: { label: 'Stay', icon: 'key' },
  walk: { label: 'Walk', icon: 'map' },
  food: { label: 'Food', icon: 'coffee' },
  sight: { label: 'Sight', icon: 'eye' },
  transit: { label: 'Getting there', icon: 'navigation' },
};

export interface Stop {
  id: string;
  time: string;
  title: string;
  kind: Kind;
  image?: ImageKey;
  /** How long it takes, as a reader says it. */
  length: string;
  area: string;
  /** Why it is on the plan, in the assistant's words. */
  why: string;
  hours?: string;
  price?: string;
  /** A table or a ticket can be booked from the app. */
  bookable?: boolean;
  booked?: boolean;
  /** How to get from here to the next stop. */
  next?: string;
}

export interface Day {
  key: string;
  /** "Sat 12" */
  short: string;
  date: string;
  title: string;
  /** The picture the trip page leads with while this day is chosen. */
  photo: ImageKey;
  weather: { icon: IconName; text: string };
  stops: Stop[];
}

export const TRIP = {
  title: 'Lisbon & Sintra',
  dates: '12 – 15 December',
  length: '4 days · 2 travellers',
  countdown: 'In 22 days',
};

export const DAYS: Day[] = [
  {
    key: 'd1',
    short: 'Sat 12',
    date: 'Saturday 12 December',
    title: 'Arrival and Alfama',
    photo: 'alfama',
    weather: { icon: 'sun', text: '17° · clear' },
    stops: [
      {
        id: 'casa',
        time: '14:30',
        title: 'Casa do Largo',
        kind: 'stay',
        image: 'hotel',
        length: '3 nights',
        area: 'Alfama',
        why: 'Twelve rooms on a quiet square, ten minutes on foot from the river. Ask for a room on the top floor: the balconies face the water.',
        hours: 'Check-in from 14:00',
        price: '€186 a night',
        booked: true,
        next: '12 min walk',
      },
      {
        id: 'luzia',
        time: '16:30',
        title: 'Miradouro de Santa Luzia',
        kind: 'walk',
        image: 'alfama',
        length: '1 hour',
        area: 'Alfama',
        why: 'The light is best in the last hour before sunset, when the roofs turn copper. Walk up through the lanes behind the cathedral rather than taking the tram.',
        hours: 'Open all day',
        price: 'Free',
        next: '9 min walk',
      },
      {
        id: 'lume',
        time: '19:30',
        title: 'Taberna Lume',
        kind: 'food',
        image: 'dinner',
        length: '2 hours',
        area: 'Alfama',
        why: 'Eight tables, grilled sardines and a short list of wines from the Tejo. It fills by eight, so a booking matters on a Saturday.',
        hours: '19:00 – 23:30',
        price: '€€',
        bookable: true,
      },
    ],
  },
  {
    key: 'd2',
    short: 'Sun 13',
    date: 'Sunday 13 December',
    title: 'Tiles and trams',
    photo: 'tiles',
    weather: { icon: 'cloud', text: '16° · bright spells' },
    stops: [
      {
        id: 'nata',
        time: '09:00',
        title: 'Pastelaria Alba',
        kind: 'food',
        image: 'cafe',
        length: '45 min',
        area: 'Graça',
        why: 'Custard tarts out of the oven at nine. Eat them warm, with cinnamon, standing at the marble counter.',
        hours: '08:00 – 19:00',
        price: '€',
        next: '15 min by taxi',
      },
      {
        id: 'tiles',
        time: '10:30',
        title: 'National Tile Museum',
        kind: 'sight',
        image: 'tiles',
        length: '2 hours',
        area: 'Xabregas',
        why: 'Five centuries of azulejos in a former convent. The long panorama of Lisbon before the 1755 earthquake is on the second floor.',
        hours: '10:00 – 18:00, closed Mondays',
        price: '€8',
        bookable: true,
        next: '20 min by taxi',
      },
      {
        id: 'tram',
        time: '14:00',
        title: 'Tram 28 to Graça',
        kind: 'transit',
        image: 'tram',
        length: '40 min',
        area: 'Martim Moniz',
        why: 'Board at Martim Moniz, the first stop, to get a seat by the window. The climb through Graça is the best stretch.',
        hours: 'Every 10 minutes',
        price: '€3.10',
      },
    ],
  },
  {
    key: 'd3',
    short: 'Mon 14',
    date: 'Monday 14 December',
    title: 'Sintra and the coast',
    photo: 'sintra',
    weather: { icon: 'cloud-drizzle', text: '14° · showers till 11' },
    stops: [
      {
        id: 'train',
        time: '08:40',
        title: 'Train to Sintra',
        kind: 'transit',
        length: '40 min',
        area: 'Rossio station',
        why: 'Trains leave every 20 minutes. Sit on the left for the hills.',
        hours: 'Every 20 minutes',
        price: '€2.30',
        next: '10 min by bus',
      },
      {
        id: 'pena',
        time: '10:00',
        title: 'Pena Palace',
        kind: 'sight',
        image: 'sintra',
        length: '3 hours',
        area: 'Sintra hills',
        why: 'Painted yellow and red above the forest. Book the first slot of the day; by noon the terraces are full.',
        hours: '09:30 – 18:30',
        price: '€20',
        bookable: true,
        next: '35 min by taxi',
      },
      {
        id: 'roca',
        time: '16:30',
        title: 'Cabo da Roca',
        kind: 'sight',
        image: 'coast',
        length: '1 hour',
        area: 'Colares',
        why: 'The westernmost point of the mainland. Sunset is at 17:15 in December; bring a layer, the wind off the Atlantic is cold.',
        hours: 'Open all day',
        price: 'Free',
      },
    ],
  },
  {
    key: 'd4',
    short: 'Tue 15',
    date: 'Tuesday 15 December',
    title: 'A slow morning home',
    photo: 'cafe',
    weather: { icon: 'sun', text: '17° · clear' },
    stops: [
      {
        id: 'last',
        time: '09:30',
        title: 'Breakfast at Pastelaria Alba',
        kind: 'food',
        image: 'cafe',
        length: '1 hour',
        area: 'Graça',
        why: 'One more round before the airport. They will box a half dozen for the flight.',
        hours: '08:00 – 19:00',
        price: '€',
        next: '25 min by taxi',
      },
      {
        id: 'flight',
        time: '13:15',
        title: 'Flight home',
        kind: 'transit',
        length: '2 h 35 min',
        area: 'Lisbon airport, terminal 1',
        why: 'Bag drop closes 40 minutes before departure. Leave the hotel by 11:00.',
        hours: 'Boarding 12:35',
        booked: true,
      },
    ],
  },
];

/** Day 3 as the assistant proposes it when rain is forecast for the morning. */
export const DRIER_DAY_3: Stop[] = [
  { ...DAYS[2]!.stops[0]!, time: '10:10', next: '35 min by taxi' },
  {
    ...DAYS[2]!.stops[2]!,
    time: '11:30',
    why: 'The showers clear the coast first. Go while the cliffs are empty, then follow the light back inland.',
    next: '35 min by taxi',
  },
  {
    ...DAYS[2]!.stops[1]!,
    time: '14:00',
    why: 'By two the rain has passed and the morning crowds have left. The terraces stay open until half past six.',
    next: undefined,
  },
];

export const BOOKINGS = [
  {
    id: 'out',
    icon: 'send' as IconName,
    title: 'Flight to Lisbon',
    detail: 'Sat 12 Dec · 11:05 → 13:40',
    meta: 'Seats 14A, 14B',
  },
  {
    id: 'stay',
    icon: 'key' as IconName,
    title: 'Casa do Largo',
    detail: '12 – 15 Dec · 3 nights',
    meta: 'Room 7, top floor',
  },
  {
    id: 'home',
    icon: 'send' as IconName,
    title: 'Flight home',
    detail: 'Tue 15 Dec · 13:15 → 15:50',
    meta: 'Seats 9C, 9D',
  },
];

/**
 * A dinner the assistant suggests that is not on the plan yet. Holding a table adds it to
 * Sunday, the one evening with nothing booked.
 */
export const O_PATIO: Stop = {
  id: 'patio',
  time: '20:00',
  title: 'O Pátio',
  kind: 'food',
  image: 'tiles',
  length: '2 hours',
  area: 'Alfama',
  why: 'Seafood rice for two in a courtyard under tiled arches, six minutes from Casa do Largo. Quieter on a Sunday, and the kitchen stays open late.',
  hours: '19:00 – 23:00',
  price: '€€',
  bookable: true,
};
