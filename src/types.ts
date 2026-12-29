export type DishCategory = 'mains' | 'soups' | 'merienda' | 'desserts'

export type DishId =
  | 'adobo'
  | 'sinigang'
  | 'leche-flan'
  | 'halo-halo'
  | 'bulalo'
  | 'kare-kare'
  | 'lumpia'
  | 'sisig'
  // 10 new Filipino classics!
  | 'tinola'
  | 'arroz-caldo'
  | 'bicol-express'
  | 'caldereta'
  | 'tapsilog'
  | 'tortang-talong'
  | 'pancit-canton'
  | 'palabok'
  | 'turon'
  | 'buko-pandan'

export type AppMode = 'hub' | 'cook' | 'plate' | 'letter' | 'share' | 'recipient' | 'fridge' | 'debug' | 'gallery'

export type StepActionType =
  | 'chop'
  | 'pour'
  | 'packet'
  | 'drop'
  | 'stir'
  | 'whisk'
  | 'heat'
  | 'flip'
  | 'fry'
  | 'crack'
  | 'skim'
  | 'shave'
  | 'roll'
  | 'squeeze'

export type PlateStyleId =
  | 'speckled-blue'
  | 'warm-cream'
  | 'terracotta'
  | 'matcha-sage'
  | 'midnight-slate'
  | 'blush-ceramic'

export type DrinkId =
  | 'iced-kape'
  | 'calamansi-juice'
  | 'sago-gulaman'
  | 'tsokolate'
  | 'buko-juice'

export type AccessoryId =
  | 'potted-plant'
  | 'scented-candle'
  | 'mini-vase'
  | 'cutlery-set'
  | 'linen-napkin'
  | 'ceramic-coaster'
  | 'woven-coaster'
  | 'salt-pepper'
  | 'soy-cruet'
  | 'vintage-radio'
  | 'polaroid-frame'

export type IngredientId =
  // sliceable / whole produce
  | 'garlic'
  | 'tomato'
  | 'onion'
  | 'carrot'
  | 'pork-grilled'
  | 'ginger'
  | 'papaya'
  | 'potato'
  | 'bell-pepper'
  | 'eggplant-whole'
  | 'saba-whole'
  // prepped
  | 'garlic-chips'
  | 'tomato-wedge'
  | 'onion-slices'
  | 'onion-half'
  | 'carrot-bits'
  | 'ginger-slices'
  | 'papaya-wedge'
  | 'potato-cube'
  | 'bell-pepper-strip'
  | 'eggplant-charred'
  | 'eggplant-omelet'
  // proteins
  | 'chicken-raw'
  | 'chicken'
  | 'pork-belly-raw'
  | 'pork-belly'
  | 'pork-rib'
  | 'shrimp'
  | 'beef-shank'
  | 'oxtail'
  | 'pork-slab'
  | 'pork-bits'
  | 'ground-pork'
  | 'beef-tapa-raw'
  | 'beef-tapa'
  | 'beef-cube-raw'
  | 'beef-cube'
  | 'chicharon'
  // eggs
  | 'egg'
  | 'egg-yolk'
  | 'egg-half'
  | 'egg-sunny'
  // aromatics & greens
  | 'bay-leaf'
  | 'peppercorns'
  | 'chili'
  | 'chili-green'
  | 'chili-rings'
  | 'calamansi'
  | 'scallions'
  | 'radish'
  | 'okra'
  | 'kangkong'
  | 'pechay'
  | 'cabbage'
  | 'malunggay'
  | 'corn'
  | 'eggplant-slice'
  | 'sitaw'
  | 'rice'
  | 'garlic-rice'
  // noodles & rolls
  | 'lumpia'
  | 'lumpia-raw'
  | 'turon-raw'
  | 'turon'
  | 'canton-noodles'
  | 'palabok-noodles'
  // halo-halo & desserts
  | 'ice'
  | 'red-beans'
  | 'nata'
  | 'kaong'
  | 'gulaman'
  | 'pandan-jelly'
  | 'buko-strips'
  | 'banana'
  | 'ube'
  | 'flan-slice'
  | 'ice-cream'
  | 'pinipig'
  | 'brown-sugar'
  | 'cheese-grated'
  // sides & sweets
  | 'peanuts'
  | 'bagoong'
  | 'chili-sauce'
  | 'caramel-drip'
  | 'langka'
  | 'macapuno'
  | 'cherry'
  | 'mint'
  // Plating drinks & cozy table accessories
  | DrinkId
  | AccessoryId

/** `$key` tokens resolve through the active variant's `swap` table. */
export type IngredientRef = IngredientId | `$${string}`

export type VesselKind =
  | 'palayok'
  | 'pot'
  | 'stockpot'
  | 'pan'
  | 'wok'
  | 'grill'
  | 'sizzling'
  | 'bowl'
  | 'glass'
  | 'llanera'
  | 'steamer'

export type ApparatusId =
  | 'kawali'
  | 'kaldero'
  | 'palayok'
  | 'llanera'
  | 'steamer'
  | 'sizzling-plate'
  | 'pan'
  | 'grill'
  | 'bowl'
  | 'glass'
  | 'cutting-board'
  | 'knife'
  | 'ladle'
  | 'whisk'
  | 'tongs'
  | 'strainer'
  | 'ice-shaver'

export type StepIllustrationKind =
  | 'chop'
  | 'sear'
  | 'pour'
  | 'pot'
  | 'simmer'
  | 'stir'
  | 'whisk'
  | 'caramel'
  | 'steam'
  | 'grill'
  | 'sizzle'
  | 'shave'
  | 'roll'
  | 'chill'
  | 'plate'

export interface RecipeIngredientItem {
  id?: IngredientId
  englishName: string
  filipinoName?: string
  amount: string
  metric: string
  category: 'protein' | 'produce' | 'pantry' | 'dairy' | 'grain' | 'sweet'
  prepRequired?: boolean
}

export interface BookletStepItem {
  title: string
  instruction: string
  illustration: StepIllustrationKind
}

export interface BiteProfile {
  minBites: number
  maxBites: number
  /** For multi-piece dishes (e.g., 3 lumpia × 2 bites = 6) */
  pieces?: number
  bitesPerPiece?: number
}

export interface PourDef {
  label: string
  color: string
  kind: 'bottle' | 'can' | 'jar' | 'bowl'
  thick?: boolean
}

export interface StepConfig {
  vessel?: VesselKind
  contents?: IngredientRef[]
  liquid?: string | null
  liquidOpacity?: number
  level?: number
  items?: IngredientRef[]
  cuts?: number
  pours?: PourDef[]
  liquidTo?: string
  levelTo?: number
  fromColor?: string
  toColor?: string
  swirl?: string
  heatMode?: 'simmer' | 'boil' | 'caramelize' | 'steam'
  duration?: number
  count?: number
  iced?: boolean
  onTop?: boolean
}

export interface CookingStepDef {
  id: string
  title: string
  hint: string
  action: StepActionType
  config: StepConfig
}

export interface DishVariant {
  id: string
  label: string
  swap?: Record<string, IngredientId>
}

export type ItemPlacement = 'dish' | 'table' | 'coaster'

export interface GarnishDef {
  id: IngredientId
  label: string
  maxCount: number
  scale: number
  placement?: ItemPlacement
}

export interface PlacedGarnish {
  uid: string
  garnishId: IngredientId
  x: number
  z: number
  rotY: number
  scale: number
  placement?: ItemPlacement
}

export interface StampDef {
  id: string
  label: string
  color: string
  accent: string
  motif: 'sampaguita' | 'sun' | 'calamansi' | 'ube' | 'heart' | 'jeep'
}

export type BiteSound = 'crunch' | 'soft' | 'slurp' | 'chew' | 'icy'

export interface DishDef {
  id: DishId
  name: string
  category: DishCategory
  subtitle: string
  eatVerb: string
  eatActionLabel: string
  totalBites: number
  biteSound: BiteSound
  biteToastMessages: string[]
  variants: DishVariant[]
  steps: CookingStepDef[]
  garnishes: GarnishDef[]
  servingYield?: string
  servingNote?: string
  bookletIngredients?: RecipeIngredientItem[]
  bookletSteps?: BookletStepItem[]
  requiredApparatus?: ApparatusId[]
  biteProfile?: BiteProfile
}

export interface DoodleStroke {
  points: Array<[number, number]>
}

export interface GiftPayload {
  v: 1
  shareId?: string
  creatorUserId?: string
  creatorClientId?: string
  dishId: DishId
  variantId: string
  plateStyle?: PlateStyleId
  garnishes: PlacedGarnish[]
  senderName: string
  recipientName: string
  letterText: string
  doodle: DoodleStroke[]
  stampId: string
  sentAt: string
}

export interface FridgeEntry {
  id: string
  kind: 'saved' | 'sent' | 'received'
  payload: GiftPayload
  thumbnail?: string
  savedAt: string
  bitesTaken: number
}

export interface CorkboardNote {
  id: string
  dishId: DishId
  senderName: string
  recipientName: string
  letterText: string
  doodle: DoodleStroke[]
  stampId: string
  createdAt: string
}

export interface UserAccount {
  id: string
  email: string
  name: string
  username: string
}

export interface FridgeMagnet {
  id: string
  iconId: IngredientId
  x: number
  y: number
  rot: number
}

export interface AppSettings {
  muted: boolean
  volume: number
  musicEnabled: boolean
  showAssist: boolean
  reducedMotion: boolean
  graphicsQuality: 'high' | 'medium'
}
