export type DishId = 'adobo' | 'sinigang' | 'leche-flan'

export type AppMode =
  | 'hub'
  | 'cook'
  | 'plate'
  | 'letter'
  | 'share'
  | 'recipient'
  | 'fridge'

export type StepActionType =
  | 'chop'
  | 'pour'
  | 'packet'
  | 'drop'
  | 'stir'
  | 'whisk'
  | 'heat'
  | 'flip'

export interface DishVariant {
  id: string
  label: string
  tagline: string
  accent: string
  swatch: string
}

export interface CookingStepDef {
  id: string
  number: string
  title: string
  instruction: string
  action: StepActionType
  /** Color of liquid or secondary element where applicable */
  color?: string
  /** Optional secondary accent color (e.g., second bottle/ingredient) */
  secondaryColor?: string
  /** Human-readable tool / ingredient label shown inside receipt card */
  badge: string
  /** Emoji or short icon key rendered in the receipt header */
  icon: string
  /** Target count for progress (chops, drops, stirs, seconds) */
  target: number
  /** Label for the action pill button when ready / hint */
  ctaHint?: string
}

export interface GarnishDef {
  id: string
  label: string
  emoji: string
  color: string
  accent: string
  maxCount: number
  scale: number
}

export interface PlacedGarnish {
  uid: string
  garnishId: string
  /** Local coordinates relative to plate center (-1.2 .. 1.2) */
  x: number
  z: number
  rotY: number
  scale: number
}

export interface StampDef {
  id: string
  label: string
  color: string
  accent: string
  motif: 'sampaguita' | 'sun' | 'calamansi' | 'ube' | 'heart' | 'jeep'
}

export interface DishDef {
  id: DishId
  name: string
  subtitle: string
  description: string
  categoryLabel: string
  accentColor: string
  bgTint: string
  eatVerb: string
  eatActionLabel: string
  totalBites: number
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
  dishId: DishId
  variantId: string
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
  kind: 'received' | 'sent'
  payload: GiftPayload
  thumbnail?: string
  savedAt: string
  bitesTaken: number
}

export interface FridgeMagnet {
  id: string
  emoji: string
  label: string
  x: number // percent 5..88
  y: number // percent 8..85
  rot: number
  color: string
}

export interface AppSettings {
  muted: boolean
  showAssist: boolean
  reducedMotion: boolean
}
