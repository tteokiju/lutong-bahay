import type {
  DishDef,
  DishId,
  FridgeMagnet,
  GarnishDef,
  IngredientId,
  IngredientRef,
  PlateStyleId,
  StampDef,
} from '../types'

export const DISHES: Record<DishId, DishDef> = {
  adobo: {
    id: 'adobo',
    name: 'Adobo',
    subtitle: 'Braised in toyo & suka',
    eatVerb: 'bite',
    eatActionLabel: 'Bite',
    totalBites: 5,
    biteSound: 'chew',
    biteToastMessages: ['Garlicky.', 'With hot rice.', 'Savory glaze.', 'Warm.', 'Ubos na.'],
    variants: [{ id: 'classic', label: 'Classic', swap: { raw: 'chicken-raw', cooked: 'chicken' } }],
    steps: [
      {
        id: 'chop-garlic',
        title: 'Chop aromatics',
        hint: 'Hover knife & click each',
        action: 'chop',
        config: { items: ['garlic', 'garlic', 'onion', 'garlic'], cuts: 1 },
      },
      {
        id: 'brown-meat',
        title: 'Sear chicken',
        hint: 'Tap pieces to flip',
        action: 'fry',
        config: { vessel: 'pan', items: ['chicken-raw', 'chicken-raw', 'chicken-raw'], liquid: '#e8c87a', level: 0.14 },
      },
      {
        id: 'pour-toyo-suka',
        title: 'Toyo & suka',
        hint: 'Drag bottle over pot',
        action: 'pour',
        config: {
          vessel: 'palayok',
          contents: ['chicken', 'chicken', 'garlic-chips'],
          pours: [
            { label: 'SILVER SWAN', color: '#421e0d', kind: 'bottle' },
            { label: 'DATU PUTI', color: '#efe5c8', kind: 'bottle' },
          ],
          liquidTo: '#552813',
          levelTo: 0.56,
        },
      },
      {
        id: 'drop-aromatics',
        title: 'Laurel & pepper',
        hint: 'Drag into pot',
        action: 'drop',
        config: {
          vessel: 'palayok',
          contents: ['chicken', 'chicken', 'chicken'],
          liquid: '#552813',
          level: 0.56,
          items: ['bay-leaf', 'bay-leaf', 'peppercorns', 'egg-half'],
        },
      },
      {
        id: 'simmer-adobo',
        title: 'Simmer glaze',
        hint: 'Drag dial right',
        action: 'heat',
        config: {
          vessel: 'palayok',
          contents: ['chicken', 'chicken', 'bay-leaf', 'egg-half'],
          liquid: '#5a2b14',
          toColor: '#3f1c0b',
          level: 0.55,
          heatMode: 'simmer',
        },
      },
    ],
    garnishes: [
      { id: 'rice', label: 'Rice', maxCount: 2, scale: 0.95 },
      { id: 'egg-half', label: 'Egg', maxCount: 3, scale: 0.9 },
      { id: 'garlic-chips', label: 'Garlic', maxCount: 4, scale: 0.85 },
      { id: 'scallions', label: 'Scallion', maxCount: 4, scale: 0.9 },
      { id: 'chili', label: 'Sili', maxCount: 3, scale: 0.85 },
      { id: 'bay-leaf', label: 'Laurel', maxCount: 2, scale: 0.9 },
      { id: 'calamansi', label: 'Calamansi', maxCount: 2, scale: 0.88 },
    ],
  },

  sinigang: {
    id: 'sinigang',
    name: 'Sinigang',
    subtitle: 'Tamarind soup',
    eatVerb: 'spoonful',
    eatActionLabel: 'Sip',
    totalBites: 5,
    biteSound: 'slurp',
    biteToastMessages: ['Sour & warm.', 'Cozy broth.', 'Crisp gulay.', 'One more.', 'Ubos na.'],
    variants: [{ id: 'classic', label: 'Classic', swap: { protein: 'pork-rib' } }],
    steps: [
      {
        id: 'chop-sinigang',
        title: 'Slice veggies',
        hint: 'Hover knife & click each',
        action: 'chop',
        config: { items: ['tomato', 'radish', 'onion', 'tomato', 'radish'], cuts: 1 },
      },
      {
        id: 'drop-pork-base',
        title: 'Boil pork & tomato',
        hint: 'Drag into pot',
        action: 'drop',
        config: {
          vessel: 'palayok',
          liquid: '#dfe7ec',
          level: 0.58,
          items: ['pork-rib', 'pork-rib', 'tomato-wedge', 'radish'],
        },
      },
      {
        id: 'sinigang-mix',
        title: 'Knorr Sinigang Mix',
        hint: 'Swipe top, then pour',
        action: 'packet',
        config: {
          vessel: 'palayok',
          contents: ['pork-rib', 'tomato-wedge', 'radish'],
          liquid: '#dfe7ec',
          liquidTo: '#d89b4b',
          level: 0.62,
        },
      },
      {
        id: 'drop-gulay',
        title: 'Add gulay',
        hint: 'Drag into pot',
        action: 'drop',
        config: {
          vessel: 'palayok',
          contents: ['pork-rib', 'tomato-wedge', 'radish'],
          liquid: '#d89b4b',
          level: 0.62,
          items: ['kangkong', 'okra', 'chili-green', 'shrimp'],
        },
      },
      {
        id: 'stir-sinigang',
        title: 'Simmer & stir',
        hint: 'Move ladle in 3 circles',
        action: 'stir',
        config: {
          vessel: 'palayok',
          contents: ['pork-rib', 'tomato-wedge', 'radish', 'kangkong', 'chili-green'],
          liquid: '#d89b4b',
          level: 0.65,
        },
      },
    ],
    garnishes: [
      { id: 'kangkong', label: 'Kangkong', maxCount: 3, scale: 0.95 },
      { id: 'shrimp', label: 'Hipon', maxCount: 3, scale: 0.92 },
      { id: 'tomato-wedge', label: 'Tomato', maxCount: 3, scale: 0.9 },
      { id: 'radish', label: 'Labanos', maxCount: 3, scale: 0.88 },
      { id: 'okra', label: 'Okra', maxCount: 3, scale: 0.9 },
      { id: 'chili-green', label: 'Siling haba', maxCount: 2, scale: 0.92 },
      { id: 'calamansi', label: 'Calamansi', maxCount: 2, scale: 0.86 },
      { id: 'rice', label: 'Rice', maxCount: 1, scale: 0.9 },
    ],
  },

  'leche-flan': {
    id: 'leche-flan',
    name: 'Leche Flan',
    subtitle: 'Caramel custard',
    eatVerb: 'bite',
    eatActionLabel: 'Bite',
    totalBites: 5,
    biteSound: 'soft',
    biteToastMessages: ['Silky.', 'Rich caramel.', 'Creamy.', 'Almost gone.', 'Ubos na.'],
    variants: [{ id: 'classic', label: 'Classic' }],
    steps: [
      {
        id: 'crack-eggs',
        title: 'Crack eggs',
        hint: 'Tap eggs to crack',
        action: 'crack',
        config: { vessel: 'bowl', count: 3 },
      },
      {
        id: 'pour-milk',
        title: 'Alaska milks',
        hint: 'Drag cans over bowl',
        action: 'pour',
        config: {
          vessel: 'bowl',
          contents: ['egg-yolk', 'egg-yolk', 'egg-yolk'],
          pours: [
            { label: 'ALASKA CONDENSADA', color: '#f7efd6', kind: 'can', thick: true },
            { label: 'ALASKA EVAP', color: '#fdfaf1', kind: 'can' },
          ],
          liquidTo: '#f5dc8a',
          levelTo: 0.66,
        },
      },
      {
        id: 'whisk-custard',
        title: 'Whisk gently',
        hint: 'Move whisk in 3 circles',
        action: 'whisk',
        config: {
          vessel: 'bowl',
          liquid: '#f5d263',
          level: 0.64,
        },
      },
      {
        id: 'caramelize',
        title: 'Melt sugar',
        hint: 'Drag dial right',
        action: 'heat',
        config: {
          vessel: 'llanera',
          liquid: '#f7f3ea',
          toColor: '#9b3a12',
          level: 0.25,
          heatMode: 'caramelize',
        },
      },
      {
        id: 'unmold-flan',
        title: 'Unmold',
        hint: 'Tap tin to lift',
        action: 'flip',
        config: { vessel: 'llanera' },
      },
    ],
    garnishes: [
      { id: 'caramel-drip', label: 'Caramel', maxCount: 3, scale: 0.92 },
      { id: 'langka', label: 'Langka', maxCount: 4, scale: 0.9 },
      { id: 'macapuno', label: 'Macapuno', maxCount: 4, scale: 0.88 },
      { id: 'ube', label: 'Ube', maxCount: 3, scale: 0.9 },
      { id: 'cherry', label: 'Cherry', maxCount: 2, scale: 0.85 },
      { id: 'mint', label: 'Pandan', maxCount: 3, scale: 0.88 },
    ],
  },

  'halo-halo': {
    id: 'halo-halo',
    name: 'Halo-Halo',
    subtitle: 'Shaved ice & sweets',
    eatVerb: 'spoonful',
    eatActionLabel: 'Scoop',
    totalBites: 5,
    biteSound: 'icy',
    biteToastMessages: ['So cold.', 'Sweet ube.', 'Creamy milk.', 'Mix it up.', 'Ubos na.'],
    variants: [{ id: 'classic', label: 'Classic' }],
    steps: [
      {
        id: 'layer-sweets',
        title: 'Layer sweets',
        hint: 'Drag into glass',
        action: 'drop',
        config: {
          vessel: 'glass',
          items: ['red-beans', 'nata', 'kaong', 'gulaman', 'banana'],
        },
      },
      {
        id: 'shave-ice',
        title: 'Shave ice',
        hint: 'Crank in 3 circles',
        action: 'shave',
        config: {
          vessel: 'glass',
          contents: ['red-beans', 'nata', 'kaong', 'gulaman', 'banana'],
        },
      },
      {
        id: 'pour-evap',
        title: 'Alaska Evap',
        hint: 'Drag can over glass',
        action: 'pour',
        config: {
          vessel: 'glass',
          contents: ['red-beans', 'nata', 'kaong', 'gulaman'],
          iced: true,
          pours: [{ label: 'ALASKA EVAP', color: '#fdfaf1', kind: 'can' }],
          liquidTo: '#f8f2e4',
          levelTo: 0.72,
        },
      },
      {
        id: 'top-halohalo',
        title: 'Toppings',
        hint: 'Drag onto ice',
        action: 'drop',
        config: {
          vessel: 'glass',
          contents: ['red-beans', 'nata', 'kaong', 'gulaman'],
          iced: true,
          onTop: true,
          items: ['ube', 'flan-slice', 'ice-cream', 'pinipig'],
        },
      },
    ],
    garnishes: [
      { id: 'ice-cream', label: 'Ube scoop', maxCount: 2, scale: 0.9 },
      { id: 'flan-slice', label: 'Flan', maxCount: 2, scale: 0.88 },
      { id: 'ube', label: 'Ube halaya', maxCount: 2, scale: 0.85 },
      { id: 'pinipig', label: 'Pinipig', maxCount: 3, scale: 0.85 },
      { id: 'langka', label: 'Langka', maxCount: 3, scale: 0.85 },
      { id: 'macapuno', label: 'Macapuno', maxCount: 3, scale: 0.85 },
      { id: 'cherry', label: 'Cherry', maxCount: 2, scale: 0.8 },
    ],
  },

  bulalo: {
    id: 'bulalo',
    name: 'Bulalo',
    subtitle: 'Beef marrow soup',
    eatVerb: 'spoonful',
    eatActionLabel: 'Sip',
    totalBites: 5,
    biteSound: 'slurp',
    biteToastMessages: ['Rich broth.', 'Soft marrow.', 'Sweet corn.', 'Warming.', 'Ubos na.'],
    variants: [{ id: 'classic', label: 'Classic' }],
    steps: [
      {
        id: 'drop-shank',
        title: 'Beef shank',
        hint: 'Drag into pot',
        action: 'drop',
        config: {
          vessel: 'stockpot',
          liquid: '#e5ecf0',
          level: 0.62,
          items: ['beef-shank', 'beef-shank', 'onion-half', 'peppercorns'],
        },
      },
      {
        id: 'skim-broth',
        title: 'Skim all foam',
        hint: 'Scoop every puff with ladle',
        action: 'skim',
        config: {
          vessel: 'stockpot',
          contents: ['beef-shank', 'beef-shank', 'onion-half'],
          liquid: '#e8d8b5',
          level: 0.66,
          count: 12,
        },
      },
      {
        id: 'drop-bulalo-veg',
        title: 'Corn & greens',
        hint: 'Drag into pot',
        action: 'drop',
        config: {
          vessel: 'stockpot',
          contents: ['beef-shank', 'beef-shank'],
          liquid: '#e5cd99',
          level: 0.66,
          items: ['corn', 'corn', 'cabbage', 'pechay'],
        },
      },
      {
        id: 'simmer-bulalo',
        title: 'Slow simmer',
        hint: 'Drag dial right',
        action: 'heat',
        config: {
          vessel: 'stockpot',
          contents: ['beef-shank', 'corn', 'cabbage', 'pechay'],
          liquid: '#e5cd99',
          toColor: '#d9b974',
          level: 0.68,
          heatMode: 'simmer',
        },
      },
    ],
    garnishes: [
      { id: 'corn', label: 'Corn', maxCount: 3, scale: 0.92 },
      { id: 'cabbage', label: 'Cabbage', maxCount: 2, scale: 0.92 },
      { id: 'pechay', label: 'Pechay', maxCount: 3, scale: 0.9 },
      { id: 'scallions', label: 'Scallion', maxCount: 3, scale: 0.88 },
      { id: 'chili', label: 'Sili', maxCount: 3, scale: 0.85 },
      { id: 'calamansi', label: 'Calamansi', maxCount: 2, scale: 0.85 },
      { id: 'garlic-chips', label: 'Garlic', maxCount: 3, scale: 0.84 },
    ],
  },

  'kare-kare': {
    id: 'kare-kare',
    name: 'Kare-Kare',
    subtitle: 'Peanut stew & bagoong',
    eatVerb: 'bite',
    eatActionLabel: 'Bite',
    totalBites: 5,
    biteSound: 'chew',
    biteToastMessages: ['Nutty & rich.', 'With bagoong.', 'Velvety.', 'Comfort food.', 'Ubos na.'],
    variants: [{ id: 'classic', label: 'Classic', swap: { meat: 'oxtail' } }],
    steps: [
      {
        id: 'drop-oxtail',
        title: 'Add oxtail',
        hint: 'Drag into palayok',
        action: 'drop',
        config: {
          vessel: 'palayok',
          liquid: '#e6d4b3',
          level: 0.45,
          items: ['oxtail', 'oxtail', 'oxtail', 'garlic-chips'],
        },
      },
      {
        id: 'pour-peanut',
        title: "Lily's & atsuete",
        hint: 'Drag over pot',
        action: 'pour',
        config: {
          vessel: 'palayok',
          contents: ['oxtail', 'oxtail'],
          liquid: '#e6d4b3',
          level: 0.45,
          pours: [
            { label: "LILY'S PEANUT", color: '#c4813c', kind: 'jar', thick: true },
            { label: 'ATSUETE', color: '#c94c1f', kind: 'bowl' },
          ],
          liquidTo: '#d47c2e',
          levelTo: 0.68,
        },
      },
      {
        id: 'stir-karekare',
        title: 'Stir thick',
        hint: 'Move spoon in 3 circles',
        action: 'stir',
        config: {
          vessel: 'palayok',
          contents: ['oxtail', 'oxtail'],
          liquid: '#d47c2e',
          level: 0.68,
        },
      },
      {
        id: 'drop-karekare-veg',
        title: 'Add veggies',
        hint: 'Drag into stew',
        action: 'drop',
        config: {
          vessel: 'palayok',
          contents: ['oxtail', 'oxtail'],
          liquid: '#d47c2e',
          level: 0.68,
          items: ['eggplant-slice', 'sitaw', 'pechay', 'peanuts'],
        },
      },
    ],
    garnishes: [
      { id: 'bagoong', label: 'Bagoong', maxCount: 2, scale: 0.92 },
      { id: 'pechay', label: 'Pechay', maxCount: 3, scale: 0.92 },
      { id: 'eggplant-slice', label: 'Talong', maxCount: 3, scale: 0.9 },
      { id: 'sitaw', label: 'Sitaw', maxCount: 3, scale: 0.9 },
      { id: 'peanuts', label: 'Peanuts', maxCount: 3, scale: 0.85 },
      { id: 'rice', label: 'Rice', maxCount: 2, scale: 0.9 },
      { id: 'chili', label: 'Sili', maxCount: 2, scale: 0.84 },
    ],
  },

  lumpia: {
    id: 'lumpia',
    name: 'Lumpia',
    subtitle: 'Crispy Shanghai rolls',
    eatVerb: 'bite',
    eatActionLabel: 'Crunch',
    totalBites: 5,
    biteSound: 'crunch',
    biteToastMessages: ['Crispy!', 'Dip in sauce.', 'So crunchy.', 'One more roll.', 'Ubos na.'],
    variants: [{ id: 'classic', label: 'Classic' }],
    steps: [
      {
        id: 'chop-lumpia',
        title: 'Mince filling',
        hint: 'Hover knife & click each',
        action: 'chop',
        config: { items: ['carrot', 'garlic', 'onion', 'carrot', 'garlic'], cuts: 1 },
      },
      {
        id: 'mix-lumpia',
        title: 'Mix bowl',
        hint: 'Drag into bowl',
        action: 'drop',
        config: {
          vessel: 'bowl',
          items: ['ground-pork', 'carrot-bits', 'scallions', 'egg-yolk'],
        },
      },
      {
        id: 'roll-lumpia',
        title: 'Roll wrapper',
        hint: 'Drag up to roll',
        action: 'roll',
        config: { count: 3 },
      },
      {
        id: 'fry-lumpia',
        title: 'Fry golden',
        hint: 'Tap rolls to turn',
        action: 'fry',
        config: {
          vessel: 'wok',
          liquid: '#ebd07c',
          level: 0.36,
          items: ['lumpia-raw', 'lumpia-raw', 'lumpia-raw'],
        },
      },
    ],
    garnishes: [
      { id: 'chili-sauce', label: 'Sweet chili', maxCount: 2, scale: 0.94 },
      { id: 'scallions', label: 'Scallion', maxCount: 3, scale: 0.88 },
      { id: 'chili', label: 'Sili', maxCount: 3, scale: 0.85 },
      { id: 'calamansi', label: 'Calamansi', maxCount: 2, scale: 0.86 },
      { id: 'cabbage', label: 'Shredded leaf', maxCount: 2, scale: 0.86 },
      { id: 'garlic-chips', label: 'Garlic', maxCount: 3, scale: 0.82 },
    ],
  },

  sisig: {
    id: 'sisig',
    name: 'Sisig',
    subtitle: 'Sizzling pork & egg',
    eatVerb: 'bite',
    eatActionLabel: 'Bite',
    totalBites: 5,
    biteSound: 'crunch',
    biteToastMessages: ['Sizzling!', 'Bright calamansi.', 'Crispy edges.', 'Creamy yolk.', 'Ubos na.'],
    variants: [{ id: 'classic', label: 'Classic' }],
    steps: [
      {
        id: 'grill-sisig',
        title: 'Grill pork',
        hint: 'Tap to flip',
        action: 'fry',
        config: { vessel: 'grill', items: ['pork-slab', 'pork-slab'] },
      },
      {
        id: 'chop-sisig',
        title: 'Chop sisig fine',
        hint: 'Hover knife & click each',
        action: 'chop',
        config: { items: ['pork-grilled', 'onion', 'chili', 'pork-grilled', 'onion'], cuts: 1 },
      },
      {
        id: 'crack-sisig',
        title: 'Top with egg',
        hint: 'Tap egg to crack',
        action: 'crack',
        config: {
          vessel: 'sizzling',
          contents: ['pork-bits', 'onion-slices', 'chili-rings'],
          count: 1,
        },
      },
      {
        id: 'squeeze-calamansi',
        title: 'Calamansi',
        hint: 'Tap to squeeze',
        action: 'squeeze',
        config: {
          vessel: 'sizzling',
          contents: ['pork-bits', 'onion-slices', 'chili-rings', 'egg-sunny'],
          count: 3,
        },
      },
    ],
    garnishes: [
      { id: 'calamansi', label: 'Calamansi', maxCount: 3, scale: 0.9 },
      { id: 'chili-rings', label: 'Chili', maxCount: 4, scale: 0.88 },
      { id: 'onion-slices', label: 'Red onion', maxCount: 3, scale: 0.88 },
      { id: 'scallions', label: 'Scallion', maxCount: 3, scale: 0.88 },
      { id: 'egg-sunny', label: 'Egg', maxCount: 1, scale: 0.92 },
      { id: 'garlic-chips', label: 'Garlic', maxCount: 3, scale: 0.84 },
      { id: 'rice', label: 'Rice', maxCount: 2, scale: 0.92 },
    ],
  },
}

export const DISH_LIST: DishDef[] = [
  DISHES.adobo,
  DISHES.sinigang,
  DISHES['leche-flan'],
  DISHES['halo-halo'],
  DISHES.bulalo,
  DISHES['kare-kare'],
  DISHES.lumpia,
  DISHES.sisig,
]

export function resolveIngredient(ref: IngredientRef, dishId: DishId, variantId: string): IngredientId {
  if (!ref.startsWith('$')) return ref as IngredientId
  const key = ref.slice(1)
  const dish = DISHES[dishId]
  const variant = dish.variants.find((v) => v.id === variantId) || dish.variants[0]
  return variant.swap?.[key] || 'chicken'
}

export const STAMPS: StampDef[] = [
  { id: 'sampaguita', label: 'Sampaguita', color: '#e9f0f4', accent: '#3c6178', motif: 'sampaguita' },
  { id: 'sun', label: 'Pilipinas', color: '#f8ece0', accent: '#b36630', motif: 'sun' },
  { id: 'calamansi', label: 'Calamansi', color: '#edf2ea', accent: '#4e6f52', motif: 'calamansi' },
  { id: 'ube', label: 'Mayon', color: '#efecf4', accent: '#5e5678', motif: 'ube' },
  { id: 'heart', label: 'Sulat', color: '#f7eae7', accent: '#a45448', motif: 'heart' },
  { id: 'jeep', label: 'Jeepney', color: '#f6ede2', accent: '#3c6178', motif: 'jeep' },
]

export const DEFAULT_MAGNETS: FridgeMagnet[] = [
  { id: 'm1', iconId: 'calamansi', x: 14, y: 18, rot: -8 },
  { id: 'm2', iconId: 'rice', x: 74, y: 20, rot: 7 },
  { id: 'm3', iconId: 'ube', x: 18, y: 66, rot: 5 },
  { id: 'm4', iconId: 'chili', x: 70, y: 68, rot: -6 },
  { id: 'm5', iconId: 'shrimp', x: 45, y: 12, rot: 2 },
]

export const EXTRA_MAGNET_IDS: IngredientId[] = [
  'egg-half',
  'corn',
  'flan-slice',
  'lumpia',
  'garlic-chips',
  'kangkong',
  'ice-cream',
  'bagoong',
]

export const DEFAULT_LETTER_SUGGESTIONS: Record<DishId, string> = {
  adobo: 'Made you a warm plate of adobo. Kain tayo soon.',
  sinigang: 'Made warm sinigang for you. Take a slow spoonful.',
  'leche-flan': 'Flipped a fresh leche flan for your break.',
  'halo-halo': 'Shaved a cold tall halo-halo to cool your day.',
  bulalo: 'Simmered hot bulalo for you. Sip it while it steams.',
  'kare-kare': 'Cooked rich kare-kare with bagoong on the side.',
  lumpia: 'Rolled & fried fresh lumpia. Eat it while crispy.',
  sisig: 'Sizzling sisig with calamansi — dig in hot.',
}

export interface PlateStyleDef {
  id: PlateStyleId
  label: string
  baseHex: string
  rimHex: string
  speckled?: boolean
}

export const PLATE_STYLES: PlateStyleDef[] = [
  { id: 'speckled-blue', label: 'Speckled Blue', baseHex: '#fbfaf7', rimHex: '#8ba8ba', speckled: true },
  { id: 'warm-cream', label: 'Butter Cream', baseHex: '#f8f0df', rimHex: '#d48d5d' },
  { id: 'terracotta', label: 'Terracotta', baseHex: '#d99066', rimHex: '#a55c38' },
  { id: 'matcha-sage', label: 'Matcha Sage', baseHex: '#dce6d8', rimHex: '#6c8d64' },
  { id: 'blush-ceramic', label: 'Peach Blush', baseHex: '#f4dfd7', rimHex: '#c87e6c' },
  { id: 'midnight-slate', label: 'Slate Studio', baseHex: '#3c4a58', rimHex: '#8ba8ba' },
]

export const PLATING_DRINKS: GarnishDef[] = [
  { id: 'iced-kape', label: 'Iced Kape', maxCount: 2, scale: 0.92, placement: 'table' },
  { id: 'calamansi-juice', label: 'Calamansi', maxCount: 2, scale: 0.92, placement: 'table' },
  { id: 'sago-gulaman', label: "Sago't Gulaman", maxCount: 2, scale: 0.92, placement: 'table' },
  { id: 'tsokolate', label: 'Tsokolate', maxCount: 2, scale: 0.94, placement: 'table' },
  { id: 'buko-juice', label: 'Buko Juice', maxCount: 2, scale: 0.9, placement: 'table' },
]

export const PLATING_ACCESSORIES: GarnishDef[] = [
  { id: 'potted-plant', label: 'Potted Plant', maxCount: 2, scale: 0.94, placement: 'table' },
  { id: 'scented-candle', label: 'Candle', maxCount: 2, scale: 0.94, placement: 'table' },
  { id: 'mini-vase', label: 'Bud Vase', maxCount: 2, scale: 0.94, placement: 'table' },
  { id: 'cutlery-set', label: 'Spoon & Fork', maxCount: 2, scale: 0.96, placement: 'table' },
  { id: 'linen-napkin', label: 'Linen Napkin', maxCount: 2, scale: 0.95, placement: 'table' },
  { id: 'ceramic-coaster', label: 'Coaster', maxCount: 2, scale: 0.95, placement: 'table' },
]

/** Ingredients that naturally float on top of broth/sauce; all others sink to the bottom! */
export const FLOATING_INGREDIENTS = new Set<IngredientId>([
  'bay-leaf',
  'kangkong',
  'pechay',
  'cabbage',
  'okra',
  'chili',
  'chili-green',
  'chili-rings',
  'sitaw',
  'scallions',
  'garlic-chips',
  'onion-half',
  'onion-slices',
  'peanuts',
  'pinipig',
  'mint',
])
