import { CargoDef, RouteDef, RouteGoal, ScooterTheme } from './scooterTypes';

export const SCOOTER_THEMES: ScooterTheme[] = [
  {
    id: 'mint',
    name: 'Mint Classic',
    body: '#38b2a6',
    trim: '#fff8ea',
    helmet: '#f2a922',
    scarf: '#e5483b',
    jacket: '#2d4b73',
    costCoins: 0,
    tag: 'Starter',
  },
  {
    id: 'rosso',
    name: 'Vespa Rosso',
    body: '#e5483b',
    trim: '#fff7e5',
    helmet: '#f8f2e4',
    scarf: '#26a69a',
    jacket: '#2a3748',
    costCoins: 100,
    tag: 'Speedy',
  },
  {
    id: 'lemon',
    name: 'Lemon Gelato',
    body: '#f2c14e',
    trim: '#fffdf5',
    helmet: '#26a69a',
    scarf: '#e5483b',
    jacket: '#4f5d75',
    costCoins: 220,
    tag: 'Sunny',
  },
  {
    id: 'capri',
    name: 'Capri Azure',
    body: '#2e86ab',
    trim: '#f4fbff',
    helmet: '#fff8ea',
    scarf: '#f2a922',
    jacket: '#1f3a52',
    costCoins: 360,
    tag: 'Coastal',
  },
  {
    id: 'peach',
    name: 'Sunset Peach',
    body: '#ee7b58',
    trim: '#fff5ee',
    helmet: '#5a3a2a',
    scarf: '#38b2a6',
    jacket: '#3d314a',
    costCoins: 520,
    tag: 'Festival',
  },
  {
    id: 'gold',
    name: 'Royal Gold',
    body: '#e0a82e',
    trim: '#fffbe6',
    helmet: '#b92b27',
    scarf: '#fff8ea',
    jacket: '#1f2933',
    costCoins: 750,
    unlockStars: 30,
    tag: 'Legend',
  },
];

export function getRouteGoal(route: RouteDef): RouteGoal {
  const pick = route.id % 5;
  if (pick === 0) {
    const target = Math.min(10, 5 + Math.floor(route.id / 10));
    return { kind: 'coins', target, label: `Grab ${target} coins` };
  }
  if (pick === 1) {
    return { kind: 'clean', target: 0, label: 'Keep every item' };
  }
  if (pick === 2) {
    const target = Math.min(3, 1 + Math.floor(route.birdCount / 3));
    return { kind: 'birds', target, label: `Shoo ${target} bird${target > 1 ? 's' : ''}` };
  }
  if (pick === 3) {
    const target = route.minStack + 2;
    return { kind: 'extra_stack', target, label: `Stack ${target}+ items` };
  }
  return { kind: 'boosts', target: 1, label: 'Hit a turbo pad' };
}

export const CARGO_DEFS: CargoDef[] = [
  {
    kind: 'suitcase',
    name: 'Leather Suitcase',
    w: 88,
    h: 48,
    mass: 1.15,
    grip: 1.25,
    points: 100,
    quip: 'Packed for a month!',
    soundType: 'wood',
  },
  {
    kind: 'melons',
    name: 'Crate of Melons',
    w: 92,
    h: 46,
    mass: 1.3,
    grip: 1.15,
    points: 120,
    quip: 'Extra juicy ballast!',
    soundType: 'wood',
  },
  {
    kind: 'mattress',
    name: 'Spring Mattress',
    w: 102,
    h: 36,
    mass: 0.9,
    grip: 1.35,
    points: 130,
    quip: 'Comfy cushion base!',
    soundType: 'boing',
  },
  {
    kind: 'marco',
    name: 'Uncle Marco',
    w: 64,
    h: 72,
    mass: 1.15,
    grip: 1.0,
    points: 180,
    quip: '“Mama mia, go slow!”',
    soundType: 'voice',
    isPassenger: true,
  },
  {
    kind: 'pizza',
    name: 'Pizza Boxes',
    w: 84,
    h: 40,
    mass: 0.65,
    grip: 1.1,
    points: 140,
    quip: 'Still steaming hot!',
    soundType: 'wood',
  },
  {
    kind: 'grandma',
    name: 'Grandma Rosa',
    w: 68,
    h: 74,
    mass: 1.1,
    grip: 1.05,
    points: 200,
    quip: '“Mind my knitting!”',
    soundType: 'voice',
    isPassenger: true,
  },
  {
    kind: 'laundry',
    name: 'Laundry Tub',
    w: 82,
    h: 44,
    mass: 0.78,
    grip: 1.05,
    points: 130,
    quip: 'Freshly sun-dried!',
    soundType: 'boing',
  },
  {
    kind: 'pug',
    name: 'Pug in a Basket',
    w: 66,
    h: 50,
    mass: 0.72,
    grip: 1.12,
    points: 175,
    quip: 'Bork! Ears flapping!',
    soundType: 'bark',
    isPassenger: true,
  },
  {
    kind: 'chickens',
    name: 'Coop of Chickens',
    w: 86,
    h: 46,
    mass: 0.85,
    grip: 1.0,
    points: 165,
    quip: 'Bawk-bawk-bawk!',
    soundType: 'cluck',
  },
  {
    kind: 'monstera',
    name: 'Potted Monstera',
    w: 68,
    h: 64,
    mass: 0.95,
    grip: 0.95,
    points: 160,
    quip: 'Urban jungle vibes!',
    soundType: 'wood',
  },
  {
    kind: 'cake',
    name: 'Wedding Cake',
    w: 72,
    h: 68,
    mass: 0.75,
    grip: 0.85,
    points: 260,
    quip: 'DO NOT sneeze!',
    soundType: 'squish',
  },
  {
    kind: 'tuba',
    name: 'Brass Tuba',
    w: 68,
    h: 62,
    mass: 1.05,
    grip: 0.92,
    points: 210,
    quip: 'BWOMP!',
    soundType: 'honk',
  },
  {
    kind: 'guitar',
    name: 'Acoustic Guitar',
    w: 82,
    h: 40,
    mass: 0.62,
    grip: 1.05,
    points: 155,
    quip: 'Serenade included!',
    soundType: 'boing',
  },
  {
    kind: 'fridge',
    name: 'Retro Mini-Fridge',
    w: 76,
    h: 64,
    mass: 1.55,
    grip: 1.12,
    points: 240,
    quip: 'Heavy, cold & bold!',
    soundType: 'metal',
  },
];

export const ROUTE_REGIONS = ['Coast', 'Town', 'Grove', 'Cliffs', 'Alpine', 'Sunset'] as const;

interface RegionConfig {
  region: RouteDef['region'];
  skyTop: string;
  skyBottom: string;
  hillFar: string;
  hillNear: string;
  accent: string;
  isSunset?: boolean;
  routes: Array<{ name: string; subtitle: string; diff: RouteDef['difficulty'] }>;
}

const REGION_CONFIGS: RegionConfig[] = [
  {
    region: 'Coast',
    skyTop: '#6ec0e0',
    skyBottom: '#fbf2df',
    hillFar: '#9cc4bd',
    hillNear: '#6ea88e',
    accent: '#26a69a',
    routes: [
      { name: 'Harbor Boardwalk', subtitle: 'Gentle coastal breeze & flat seaside curves', diff: 'easy' },
      { name: 'Marina Quay', subtitle: 'Sunny bobbing boats & wide stone paths', diff: 'easy' },
      { name: 'Seafoam Cove', subtitle: 'Salt spray dips near the sandy bend', diff: 'easy' },
      { name: 'Lighthouse Point', subtitle: 'Sweeping headland view past the beacon', diff: 'easy' },
      { name: 'Pebble Beach', subtitle: 'Easy rolling strip beside colorful umbrellas', diff: 'easy' },
      { name: 'Seagull Steps', subtitle: 'Watch for cheeky gulls pinching snacks', diff: 'easy' },
      { name: 'Salt Pan Road', subtitle: 'Long straight causeway with fresh puddles', diff: 'easy' },
      { name: 'Driftwood Pier', subtitle: 'Lively boardwalk planks to finish the coast', diff: 'medium' },
    ],
  },
  {
    region: 'Town',
    skyTop: '#5cb2d9',
    skyBottom: '#fdecc8',
    hillFar: '#a6bab8',
    hillNear: '#7ca37a',
    accent: '#e59a28',
    routes: [
      { name: 'Bakery Hill', subtitle: 'Warm bread aroma along pastel terraces', diff: 'easy' },
      { name: 'Cobble Square', subtitle: 'Short speed bumps past café patios', diff: 'easy' },
      { name: 'Gelato Alley', subtitle: 'Tight turns where puddles catch the shade', diff: 'easy' },
      { name: 'Flower Market', subtitle: 'Bright awnings & curious town pigeons', diff: 'easy' },
      { name: 'Clocktower Loop', subtitle: 'Rolling downhill chime toward the plaza', diff: 'easy' },
      { name: 'Scooter Bazaar', subtitle: 'Bustling lane lined with honking neighbors', diff: 'medium' },
      { name: 'Tramway Terrace', subtitle: 'Steeper hill climb over smooth tracks', diff: 'medium' },
      { name: 'Bellini Bridge', subtitle: 'Twin-arch crossing with a lively bounce', diff: 'medium' },
    ],
  },
  {
    region: 'Grove',
    skyTop: '#4e9fc9',
    skyBottom: '#f7dec0',
    hillFar: '#8ca89f',
    hillNear: '#5d8a64',
    accent: '#d96b38',
    routes: [
      { name: 'Olive Grove Lane', subtitle: 'Dappled shade & gentle countryside humps', diff: 'easy' },
      { name: 'Lemon Orchard', subtitle: 'Fragrant citrus breeze & sunny straightaways', diff: 'easy' },
      { name: 'Cypress Ridge', subtitle: 'Tall swaying trees along rolling crests', diff: 'easy' },
      { name: 'Grape Harvest', subtitle: 'Bumpy barrel wagons near the vineyard', diff: 'medium' },
      { name: 'Windmill Rise', subtitle: 'Open hilltop sweep with gusty birds', diff: 'medium' },
      { name: 'Stone Wall Pass', subtitle: 'Twisting rural curve framed in limestone', diff: 'medium' },
      { name: 'Fig Tree Bend', subtitle: 'Rhythmic dips past sleepy farmhouses', diff: 'medium' },
      { name: 'Terracotta Switchback', subtitle: 'Classic hillside run with generous hills', diff: 'medium' },
    ],
  },
  {
    region: 'Cliffs',
    skyTop: '#5698c4',
    skyBottom: '#f2dac4',
    hillFar: '#999ea6',
    hillNear: '#7d8a78',
    accent: '#c95c38',
    routes: [
      { name: 'Sea Cliff Arch', subtitle: 'High ocean vista above calm waves', diff: 'easy' },
      { name: 'Quarry Overlook', subtitle: 'Wide sculpted ledges with steady bumps', diff: 'easy' },
      { name: 'Red Rock Strip', subtitle: 'Sun-baked sandstone hills & dry air', diff: 'medium' },
      { name: 'Goat Path Climb', subtitle: 'Cheeky wobbles up the winding ridge', diff: 'medium' },
      { name: 'Balcony Drive', subtitle: 'Dramatic coastal waves far below', diff: 'medium' },
      { name: 'Echo Tunnel Way', subtitle: 'Smooth glide punctuated by stone ridges', diff: 'medium' },
      { name: 'Azure Bluff', subtitle: 'Fast rolling drops beside turquoise water', diff: 'medium' },
      { name: 'Limestone Curve', subtitle: 'Tall cargo test over sweeping bluffs', diff: 'medium' },
    ],
  },
  {
    region: 'Alpine',
    skyTop: '#5fa4cf',
    skyBottom: '#e9f4f8',
    hillFar: '#8ca9ba',
    hillNear: '#4d7c6b',
    accent: '#2e86ab',
    routes: [
      { name: 'Pine Breeze', subtitle: 'Crisp forest air & smooth needles', diff: 'easy' },
      { name: 'Clover Valley', subtitle: 'Soft meadow undulations past wildflowers', diff: 'easy' },
      { name: 'Timber Bridge', subtitle: 'Quick plank bounce above a clear brook', diff: 'medium' },
      { name: 'Cowbell Trail', subtitle: 'Green hills dotted with sleepy barns', diff: 'medium' },
      { name: 'Creek Crossing', subtitle: 'Splashy puddles along the mountain bend', diff: 'medium' },
      { name: 'Birchwood Lane', subtitle: 'Fast rhythm through bright pale trunks', diff: 'medium' },
      { name: 'Mist Ridge', subtitle: 'Rolling crest glide with brisk breezes', diff: 'medium' },
      { name: 'Chalet Loop', subtitle: 'Cozy alpine finale with big scenery', diff: 'medium' },
    ],
  },
  {
    region: 'Sunset',
    skyTop: '#5b5b96',
    skyBottom: '#f7b279',
    hillFar: '#967794',
    hillNear: '#6d5e6b',
    accent: '#e5483b',
    isSunset: true,
    routes: [
      { name: 'Lantern Promenade', subtitle: 'Warm paper lanterns flickering overhead', diff: 'easy' },
      { name: 'Carnival Quay', subtitle: 'Festive music & cheerful dockside bumps', diff: 'medium' },
      { name: 'Golden Vista', subtitle: 'Glowing horizon across wide rolling dips', diff: 'medium' },
      { name: 'Harbor Fireworks', subtitle: 'Sparkling sky over lively festival traffic', diff: 'medium' },
      { name: 'Coral Dusk', subtitle: 'Deep rose clouds & breezy cliff bends', diff: 'medium' },
      { name: 'Starlight Causeway', subtitle: 'Long shimmering stretch above the tide', diff: 'medium' },
      { name: 'Fiesta Esplanade', subtitle: 'Confetti wind & cheeky gulls galore', diff: 'medium' },
      { name: 'Sunset Festival Pier', subtitle: 'Grand finale beneath glowing bunting', diff: 'medium' },
    ],
  },
];

export const ROUTES: RouteDef[] = REGION_CONFIGS.flatMap((cfg, regIdx) =>
  cfg.routes.map((entry, idx) => {
    const id = regIdx * 8 + idx;
    const progress = id / 47; // 0..1 across all 48 routes
    const isMedium = entry.diff === 'medium';
    return {
      id,
      name: entry.name,
      subtitle: entry.subtitle,
      region: cfg.region,
      difficulty: entry.diff,
      minStack: isMedium ? Math.min(6, 4 + Math.floor(regIdx / 2)) : Math.min(5, 3 + Math.floor(regIdx / 3)),
      targetStack: isMedium ? Math.min(8, 5 + Math.floor((regIdx + idx / 2) / 2)) : Math.min(7, 4 + Math.floor((regIdx + 1) / 2)),
      distance: 185 + Math.round(progress * 235) + (idx % 3) * 12,
      hillAmp: Math.round((isMedium ? 22 : 12) + progress * 14),
      bumpCount: (isMedium ? 5 : 3) + Math.floor(progress * 6),
      puddleCount: (isMedium ? 3 : 2) + Math.floor(progress * 4),
      birdCount: (isMedium ? 3 : 2) + Math.floor(progress * 5),
      skyTop: cfg.skyTop,
      skyBottom: cfg.skyBottom,
      hillFar: cfg.hillFar,
      hillNear: cfg.hillNear,
      accent: cfg.accent,
      isSunset: cfg.isSunset,
    };
  })
);

// Build a well-paced, funny sequence where sturdy bases tend to come early!
export function createCargoQueue(routeIndex: number, count: number): CargoDef[] {
  const bases = CARGO_DEFS.filter((c) => ['suitcase', 'melons', 'mattress', 'pizza'].includes(c.kind));
  const mids = CARGO_DEFS.filter((c) => !['cake', 'tuba', 'monstera'].includes(c.kind));
  const wild = CARGO_DEFS;
  const result: CargoDef[] = [];
  const usedRecently: string[] = [];

  for (let i = 0; i < count; i++) {
    const pool = i < 2 ? bases : i < 4 ? mids : wild;
    let candidate = pool[Math.floor(Math.random() * pool.length)];
    let tries = 0;
    while (usedRecently.includes(candidate.kind) && tries < 8) {
      candidate = pool[Math.floor(Math.random() * pool.length)];
      tries++;
    }
    // Guarantee at least one funny passenger in the first 3–4 items!
    if (i === 2 && !result.some((r) => r.isPassenger)) {
      const passengers = CARGO_DEFS.filter((c) => c.isPassenger);
      candidate = passengers[(routeIndex + Math.floor(Math.random() * passengers.length)) % passengers.length];
    }
    result.push(candidate);
    usedRecently.push(candidate.kind);
    if (usedRecently.length > 3) usedRecently.shift();
  }
  return result;
}
