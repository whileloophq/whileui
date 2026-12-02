type ImageSourcePropType = number;

export type Category = 'OUTER' | 'KNIT' | 'BOTTOMS' | 'ACC';
export type Colourway = { name: string; image: ImageSourcePropType };
export type Product = {
  id: string;
  name: string;
  code: string;
  price: number;
  category: Category;
  line: string;
  colours: Colourway[];
  sizes: string[];
  soldOut: string[];
  isNew?: boolean;
  /** The card's panel in the grid. */
  panel: 'chalk' | 'concrete';
};

export const IMAGES = {
  parkaSignal: require('../assets/parka-signal.webp'),
  parkaAsphalt: require('../assets/parka-asphalt.webp'),
  parkaChalk: require('../assets/parka-chalk.webp'),
  hoodie: require('../assets/hoodie-void.webp'),
  cargo: require('../assets/cargo-grid.webp'),
  knit: require('../assets/knit-static.webp'),
  sling: require('../assets/sling-trace.webp'),
  cap: require('../assets/cap-loop.webp'),
  modelSignal: require('../assets/model-signal.webp'),
  modelVoid: require('../assets/model-void.webp'),
};

const APPAREL = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export const PRODUCTS: Product[] = [
  {
    id: '001',
    name: 'SHELL/07 PARKA',
    code: 'OG-07/PKA',
    price: 240,
    category: 'OUTER',
    line: 'TECHNICAL SHELL PARKA — 3L RIPSTOP',
    colours: [
      { name: 'SIGNAL', image: IMAGES.parkaSignal },
      { name: 'ASPHALT', image: IMAGES.parkaAsphalt },
      { name: 'CHALK', image: IMAGES.parkaChalk },
    ],
    sizes: APPAREL,
    soldOut: ['XXL'],
    isNew: true,
    panel: 'chalk',
  },
  {
    id: '002',
    name: 'VOID HOODIE',
    code: 'OG-07/HDY',
    price: 120,
    category: 'KNIT',
    line: 'HEAVYWEIGHT WASHED HOODIE — 480 GSM',
    colours: [{ name: 'VOID', image: IMAGES.hoodie }],
    sizes: APPAREL,
    soldOut: [],
    panel: 'concrete',
  },
  {
    id: '003',
    name: 'GRID CARGO',
    code: 'OG-07/CRG',
    price: 160,
    category: 'BOTTOMS',
    line: 'REFLECTIVE CARGO TROUSER',
    colours: [{ name: 'SILVER', image: IMAGES.cargo }],
    sizes: APPAREL,
    soldOut: ['XS'],
    panel: 'chalk',
  },
  {
    id: '004',
    name: 'TRACE SLING',
    code: 'OG-07/SLG',
    price: 85,
    category: 'ACC',
    line: 'UTILITY SLING BAG — 6L',
    colours: [{ name: 'ASPHALT', image: IMAGES.sling }],
    sizes: ['ONE SIZE'],
    soldOut: [],
    panel: 'concrete',
  },
  {
    id: '005',
    name: 'STATIC KNIT',
    code: 'OG-07/KNT',
    price: 180,
    category: 'KNIT',
    line: 'CHUNKY GLITCH-STRIPE KNIT',
    colours: [{ name: 'CHALK', image: IMAGES.knit }],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    soldOut: [],
    panel: 'chalk',
  },
  {
    id: '006',
    name: 'LOOP CAP',
    code: 'OG-07/CAP',
    price: 45,
    category: 'ACC',
    line: 'SIX-PANEL CAP',
    colours: [{ name: 'ASPHALT', image: IMAGES.cap }],
    sizes: ['ONE SIZE'],
    soldOut: [],
    panel: 'concrete',
  },
];

export const CATEGORIES = ['ALL', 'OUTER', 'KNIT', 'BOTTOMS', 'ACC'] as const;

export function productById(id: string): Product {
  return PRODUCTS.find((p) => p.id === id) ?? PRODUCTS[0];
}

/** Gallery: every colourway, then the model shot, for SHELL/07; one image otherwise. */
export function galleryOf(product: Product): { image: ImageSourcePropType; alt: string }[] {
  const shots = product.colours.map((c) => ({
    image: c.image,
    alt: `${product.name} in ${c.name.toLowerCase()}`,
  }));
  if (product.id === '001')
    shots.push({ image: IMAGES.modelSignal, alt: `Model wearing the ${product.name} in signal` });
  return shots;
}

export function firstAvailableSize(product: Product): string {
  if (product.id === '001') return 'L';
  return product.sizes.find((s) => !product.soldOut.includes(s)) ?? product.sizes[0];
}

export const DETAILS = (product: Product) => [
  {
    key: 'fabric',
    no: '01',
    title: 'FABRIC',
    text:
      product.id === '001'
        ? '3-layer recycled ripstop, 20K waterproof, taped seams.'
        : 'Recycled fibres, garment-dyed in small batches.',
  },
  { key: 'fit', no: '02', title: 'FIT', text: 'Oversized. Take your usual size.' },
  { key: 'care', no: '03', title: 'CARE', text: 'Cold wash, line dry, no tumble.' },
];

export const SIZE_GUIDE = [
  ['XS', 112, 70],
  ['S', 118, 72],
  ['M', 124, 74],
  ['L', 130, 76],
  ['XL', 136, 78],
  ['XXL', 142, 80],
] as const;

export const DELIVERY = [
  { key: 'standard', name: 'STANDARD', price: 0, note: '3–5 DAYS' },
  { key: 'express', name: 'EXPRESS', price: 12, note: 'NEXT DAY' },
  { key: 'pickup', name: 'PICKUP', price: 0, note: 'DROP POINT' },
] as const;

export const ORDER_NO = 'OG-0417';
export const COORDS = '51.5072N 0.1276W';
export const euro = (n: number) => `€${n}`;
export const two = (n: number) => String(n).padStart(2, '0');
