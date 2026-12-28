export type DishId =
  | 'adobo'
  | 'sinigang'
  | 'leche-flan'
  | 'halo-halo'
  | 'bulalo'
  | 'kare-kare'
  | 'lumpia'
  | 'sisig'

export type AppMode = 'hub' | 'cook' | 'plate' | 'letter' | 'share' | 'recipient' | 'fridge'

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

export type IngredientId =
  // sliceable / whole produce
  | 'garlic'
  | 'tomato'
  | 'onion'
  | 'carrot'
  | 'pork-grilled'
  // prepped
  | 'garlic-chips'
  | 'tomato-wedge'
  | 'onion-slices'
  | 'onion-half'
  | 'carrot-bits'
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
  | 'corn'
  | 'eggplant-slice'
  | 'sitaw'
  | 'rice'
  // lumpia
  | 'lumpia'
  | 'lumpia-raw'
  // halo-halo
  | 'ice'
  | 'red-beans'
  | 'nata'
  | 'kaong'
  | 'gulaman'
  | 'banana'
  | 'ube'
  | 'flan-slice'
  | 'ice-cream'
  | 'pinipig'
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

export interface GarnishDef {
  id: IngredientId
  label: string
  maxCount: number
  scale: number
  placement?: 'dish' | 'table'
}

export interface PlacedGarnish {
  uid: string
  garnishId: IngredientId
  x: number
  z: number
  rotY: number
  scale: number
  placement?: 'dish' | 'table'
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
  subtitle: string
  eatVerb: string
  eatActionLabel: string
  totalBites: number
  biteSound: BiteSound
  biteToastMessages: string[]
  variants: DishVariant[]
  steps: CookingStepDef[]
  garnishes: GarnishDef[]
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
  musicEnabled: boolean
  showAssist: boolean
  reducedMotion: boolean
}
