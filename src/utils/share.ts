import LZString from 'lz-string'
import { DISHES, DISH_LIST, PLATE_STYLES, PLATING_ACCESSORIES, PLATING_DRINKS, STAMPS } from '../data/recipes'
import type { DishId, DoodleStroke, GiftPayload, IngredientId, PlacedGarnish, PlateStyleId } from '../types'

const LEGACY_HASH_PREFIX = '#gift='
const COMPACT_HASH_PREFIX = '#g='
const COMPACT_TOKEN_VERSION = '2'
export const MAX_LETTER_CHARS = 1600

/**
 * Shared compact ID dictionary (`ID_MAP`) mapping every dish, plate style, stamp,
 * and garnish/drink/accessory to short numeric indices so gift URLs stay tiny and clean.
 */
const DISH_IDS: DishId[] = DISH_LIST.map((d) => d.id)
const PLATE_IDS: PlateStyleId[] = PLATE_STYLES.map((p) => p.id)
const STAMP_IDS: string[] = STAMPS.map((s) => s.id)

// Collect a deterministic, stable ordered list of all garnish/drink/accessory IDs across all dishes
const GARNISH_IDS: IngredientId[] = (() => {
  const seen = new Set<IngredientId>()
  for (const d of DISH_LIST) {
    for (const g of d.garnishes) seen.add(g.id)
  }
  for (const dr of PLATING_DRINKS) seen.add(dr.id)
  for (const acc of PLATING_ACCESSORIES) seen.add(acc.id)
  return Array.from(seen)
})()

export const ID_MAP = {
  dishes: Object.fromEntries(DISH_IDS.map((id, i) => [id, i])) as Record<DishId, number>,
  dishByIndex: DISH_IDS,
  plates: Object.fromEntries(PLATE_IDS.map((id, i) => [id, i])) as Record<PlateStyleId, number>,
  plateByIndex: PLATE_IDS,
  stamps: Object.fromEntries(STAMP_IDS.map((id, i) => [id, i])) as Record<string, number>,
  stampByIndex: STAMP_IDS,
  garnishes: Object.fromEntries(GARNISH_IDS.map((id, i) => [id, i])) as Record<IngredientId, number>,
  garnishByIndex: GARNISH_IDS,
}

const PLACEMENT_TO_NUM = { dish: 0, table: 1, coaster: 2 } as const
const NUM_TO_PLACEMENT = ['dish', 'table', 'coaster'] as const

// Base64url helpers (URL-safe, zero '+' '/' '=' padding)
function bytesToBase64Url(bytes: Uint8Array): string {
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}

function base64UrlToBytes(str: string): Uint8Array {
  const norm = str.replace(/-/g, '+').replace(/_/g, '/')
  const pad = norm.length % 4 === 0 ? '' : '='.repeat(4 - (norm.length % 4))
  const bin = atob(norm + pad)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/**
 * Compact tuple structure for v2 Base64url gift links:
 * [0] dishIdx (number)
 * [1] plateIdx (number)
 * [2] stampIdx (number)
 * [3] shareId (short string, without redundant "lb-" prefix)
 * [4] sentEpochMin36 (base-36 minutes since Unix epoch)
 * [5] senderName
 * [6] recipientName
 * [7] letterText
 * [8] garnishes: Array<[garnishIdx, x*20, z*20, rotStep(0..7), scale*20, placementNum]>
 * [9] doodle: Array<[colorIdx, ...flatIntCoords]>
 * [10] creatorUserId (optional)
 * [11] creatorClientId (optional)
 */
type CompactTuple = [
  number,
  number,
  number,
  string,
  string,
  string,
  string,
  string,
  Array<[number, number, number, number, number, number]>,
  number[][],
  string?,
  string?,
]

function encodeCompactCode(payload: GiftPayload): string {
  const dishIdx = ID_MAP.dishes[payload.dishId] ?? 0
  const plateIdx = payload.plateStyle ? (ID_MAP.plates[payload.plateStyle] ?? 0) : 0
  const stampIdx = ID_MAP.stamps[payload.stampId] ?? 0
  const shortShareId = (payload.shareId || '').replace(/^lb-/, '')
  const sentMs = Date.parse(payload.sentAt || '') || Date.now()
  const sentMin36 = Math.floor(sentMs / 60000).toString(36)

  const compactGarnishes: CompactTuple[8] = (payload.garnishes || []).slice(0, 24).map((g) => {
    const gIdx = ID_MAP.garnishes[g.garnishId] ?? 0
    const qx = Math.round(g.x * 20)
    const qz = Math.round(g.z * 20)
    const qRot = ((Math.round(g.rotY / (Math.PI / 4)) % 8) + 8) % 8
    const qScale = Math.round((g.scale || 1) * 20)
    const pNum = PLACEMENT_TO_NUM[g.placement || 'dish'] ?? 0
    return [gIdx, qx, qz, qRot, qScale, pNum]
  })

  const compactDoodle: CompactTuple[9] = (payload.doodle || []).slice(0, 32).map((stroke) => {
    const flat: number[] = []
    for (const [x, y] of stroke.points) {
      flat.push(Math.round(x), Math.round(y))
    }
    return flat
  })

  const tuple: CompactTuple = [
    dishIdx,
    plateIdx,
    stampIdx,
    shortShareId,
    sentMin36,
    payload.senderName.slice(0, 32),
    payload.recipientName.slice(0, 32),
    payload.letterText.slice(0, MAX_LETTER_CHARS),
    compactGarnishes,
    compactDoodle,
  ]
  if (payload.creatorUserId || payload.creatorClientId) {
    tuple.push(payload.creatorUserId || '', payload.creatorClientId || '')
  }

  const rawJson = JSON.stringify(tuple)
  const rawBytes = new TextEncoder().encode(rawJson)
  const rawB64 = `${COMPACT_TOKEN_VERSION}r${bytesToBase64Url(rawBytes)}`

  // Pick whichever representation (raw UTF-8 Base64url vs LZ-compressed Base64url) is shorter!
  const lzBytes = LZString.compressToUint8Array(rawJson)
  const lzB64 = `${COMPACT_TOKEN_VERSION}z${bytesToBase64Url(lzBytes)}`
  return lzB64.length < rawB64.length ? lzB64 : rawB64
}

function decodeCompactCode(code: string): GiftPayload | null {
  if (!code || code.length < 4 || code[0] !== COMPACT_TOKEN_VERSION) return null
  try {
    const mode = code[1]
    const body = code.slice(2)
    let rawJson: string | null = null
    if (mode === 'z') {
      rawJson = LZString.decompressFromUint8Array(base64UrlToBytes(body))
    } else if (mode === 'r') {
      rawJson = new TextDecoder().decode(base64UrlToBytes(body))
    }
    if (!rawJson) return null

    const t = JSON.parse(rawJson) as CompactTuple
    if (!Array.isArray(t) || t.length < 8) return null

    const dishId = ID_MAP.dishByIndex[t[0]]
    if (!dishId || !DISHES[dishId]) return null
    const plateStyle = ID_MAP.plateByIndex[t[1]] || 'speckled-blue'
    const stampId = ID_MAP.stampByIndex[t[2]] || 'sampaguita'
    const shareId = t[3] ? `lb-${t[3]}` : undefined
    const sentMin = parseInt(t[4] || '', 36)
    const sentAt = Number.isFinite(sentMin) && sentMin > 0 ? new Date(sentMin * 60000).toISOString() : new Date().toISOString()

    const garnishes: PlacedGarnish[] = (Array.isArray(t[8]) ? t[8] : []).slice(0, 24).map((g, i) => ({
      uid: `g-${i}`,
      garnishId: ID_MAP.garnishByIndex[g[0]] || DISHES[dishId].garnishes[0]?.id || 'rice',
      x: (g[1] || 0) / 20,
      z: (g[2] || 0) / 20,
      rotY: ((g[3] || 0) * Math.PI) / 4,
      scale: (g[4] || 20) / 20,
      placement: NUM_TO_PLACEMENT[g[5] || 0] || 'dish',
    }))

    const doodle: DoodleStroke[] = (Array.isArray(t[9]) ? t[9] : []).slice(0, 32).map((flat) => {
      const points: Array<[number, number]> = []
      if (Array.isArray(flat)) {
        for (let i = 0; i + 1 < flat.length; i += 2) {
          points.push([flat[i], flat[i + 1]])
        }
      }
      return { points }
    })

    return {
      v: 1,
      shareId,
      creatorUserId: t[10] || undefined,
      creatorClientId: t[11] || undefined,
      dishId,
      variantId: DISHES[dishId].variants[0].id,
      plateStyle,
      garnishes,
      senderName: (t[5] || 'A friend').slice(0, 32),
      recipientName: (t[6] || 'You').slice(0, 32),
      letterText: (t[7] || '').slice(0, MAX_LETTER_CHARS),
      doodle,
      stampId,
      sentAt,
    }
  } catch {
    return null
  }
}

/**
 * Resolves the production origin dynamically (no hardcoded localhost!).
 * Uses `VITE_PUBLIC_ORIGIN` if explicitly configured at build time, otherwise `window.location.origin`.
 */
function getShareOrigin(): string {
  const configured = (import.meta.env.VITE_PUBLIC_ORIGIN as string | undefined)?.trim().replace(/\/+$/, '')
  if (configured) return configured
  return window.location.origin
}

/**
 * Generates a clean, short gift/eating share link:
 * - On Cloudflare Pages / custom domain (`lutongbahay.<tld>`, `lutongbahay.pages.dev`) & local root:
 *     `https://lutongbahay.pages.dev/g/<code>`
 * - On GitHub Pages subpath (`*.github.io/<repo>/`) where `_redirects` is not active:
 *     `https://<user>.github.io/<repo>/#g=<code>`
 */
export function encodeGiftLink(payload: GiftPayload): string {
  const code = encodeCompactCode(payload)
  const origin = getShareOrigin()
  const isGitHubPagesSubpath =
    window.location.hostname.endsWith('.github.io') && window.location.pathname.split('/').filter(Boolean).length >= 1

  if (isGitHubPagesSubpath) {
    const repoSeg = window.location.pathname.split('/').filter(Boolean)[0]
    return `${origin}/${repoSeg}/${COMPACT_HASH_PREFIX}${code}`
  }
  return `${origin}/g/${code}`
}

/**
 * Future-ready stub for ultra-short 5–6 character random codes (e.g. `https://lutongbahay.com/g/k9x2p`)
 * backed by Cloudflare Pages Functions + Cloudflare KV or D1 when long custom notes/doodles are needed:
 *
 * ```ts
 * export async function createShortKvGiftLink(payload: GiftPayload): Promise<string> {
 *   const res = await fetch('/api/gifts', {
 *     method: 'POST',
 *     headers: { 'Content-Type': 'application/json' },
 *     body: JSON.stringify(payload),
 *   })
 *   if (!res.ok) return encodeGiftLink(payload) // automatic stateless fallback!
 *   const { code } = (await res.json()) as { code: string }
 *   return `${getShareOrigin()}/g/${code}`
 * }
 * ```
 */

function parseLegacyQueryGift(search: string): GiftPayload | null {
  if (!search) return null
  const params = new URLSearchParams(search)
  const dishParam = params.get('dish') as DishId | null
  if (!dishParam || !(dishParam in DISHES)) return null

  const dish = DISHES[dishParam]
  const rawItems = (params.get('items') || params.get('garnishes') || '').split(',').filter(Boolean)
  const garnishes: PlacedGarnish[] = rawItems.slice(0, 12).map((raw, i) => {
    const byIdx = /^\d+$/.test(raw) ? ID_MAP.garnishByIndex[Number(raw)] : undefined
    const garnishId = byIdx || (raw as IngredientId)
    const ang = (i / Math.max(1, rawItems.length)) * Math.PI * 2
    return {
      uid: `q-${i}`,
      garnishId,
      x: Math.cos(ang) * 0.45,
      z: Math.sin(ang) * 0.45,
      rotY: 0,
      scale: 0.9,
      placement: 'dish',
    }
  })

  return {
    v: 1,
    dishId: dishParam,
    variantId: params.get('variant') || dish.variants[0].id,
    plateStyle: (params.get('plate') as PlateStyleId) || 'speckled-blue',
    garnishes,
    senderName: (params.get('from') || 'A friend').slice(0, 32),
    recipientName: (params.get('to') || 'You').slice(0, 32),
    letterText: (params.get('note') || '').slice(0, MAX_LETTER_CHARS),
    doodle: [],
    stampId: params.get('stamp') || 'sampaguita',
    sentAt: new Date().toISOString(),
  }
}

/**
 * Decodes a gift payload from ANY supported URL format (100% backwards-compatible):
 * 1. Compact path route: `/g/<code>` or `/eat/<code>`
 * 2. Compact hash route: `#g=<code>` or `#g/<code>`
 * 3. Legacy LZ-String hash route: `#gift=<lz>`
 * 4. Legacy query-string route: `/?mode=gift&dish=adobo&...`
 */
export function decodeGiftFromLocation(loc: Pick<Location, 'pathname' | 'search' | 'hash'> = window.location): GiftPayload | null {
  // 1. Compact path routes: /g/<code> or /eat/<code>
  const pathMatch = loc.pathname.match(/\/(?:g|eat)\/([A-Za-z0-9_-]+)\/?$/)
  if (pathMatch?.[1]) {
    const decoded = decodeCompactCode(pathMatch[1])
    if (decoded) return decoded
  }

  // 2. Compact hash routes: #g=<code> or #g/<code>
  if (loc.hash.startsWith(COMPACT_HASH_PREFIX)) {
    const decoded = decodeCompactCode(loc.hash.slice(COMPACT_HASH_PREFIX.length))
    if (decoded) return decoded
  }
  if (loc.hash.startsWith('#g/')) {
    const decoded = decodeCompactCode(loc.hash.slice(3))
    if (decoded) return decoded
  }

  // 3. Legacy LZ-String `#gift=...` hash route
  const legacyHash = decodeGiftFromHash(loc.hash)
  if (legacyHash) return legacyHash

  // 4. Legacy query-string route (?mode=gift&dish=...)
  if (loc.search) {
    const legacyQuery = parseLegacyQueryGift(loc.search)
    if (legacyQuery) return legacyQuery
  }

  return null
}

/** Legacy hash decoder kept exported for backwards compatibility. */
export function decodeGiftFromHash(hash = window.location.hash): GiftPayload | null {
  if (!hash || !hash.startsWith(LEGACY_HASH_PREFIX)) return null
  try {
    const raw = hash.slice(LEGACY_HASH_PREFIX.length)
    const json = LZString.decompressFromEncodedURIComponent(raw)
    if (!json) return null
    const parsed = JSON.parse(json) as Partial<GiftPayload>
    if (!parsed || typeof parsed !== 'object') return null
    const validDishIds = Object.keys(DISHES) as DishId[]
    if (!parsed.dishId || !validDishIds.includes(parsed.dishId)) return null
    return {
      v: 1,
      shareId: typeof parsed.shareId === 'string' ? parsed.shareId : undefined,
      creatorUserId: typeof parsed.creatorUserId === 'string' ? parsed.creatorUserId : undefined,
      creatorClientId: typeof parsed.creatorClientId === 'string' ? parsed.creatorClientId : undefined,
      dishId: parsed.dishId,
      variantId: parsed.variantId || DISHES[parsed.dishId].variants[0].id,
      plateStyle: parsed.plateStyle,
      garnishes: Array.isArray(parsed.garnishes) ? parsed.garnishes.slice(0, 24) : [],
      senderName: (parsed.senderName || 'A friend').slice(0, 32),
      recipientName: (parsed.recipientName || 'You').slice(0, 32),
      letterText: (parsed.letterText || '').slice(0, MAX_LETTER_CHARS),
      doodle: Array.isArray(parsed.doodle) ? parsed.doodle.slice(0, 40) : [],
      stampId: parsed.stampId || 'sampaguita',
      sentAt: parsed.sentAt || new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function clearGiftHash() {
  const isGiftPath = /\/(?:g|eat)\/[A-Za-z0-9_-]+\/?$/.test(window.location.pathname)
  if (isGiftPath) {
    const cleanPath = window.location.pathname.replace(/\/(?:g|eat)\/[A-Za-z0-9_-]+\/?$/, '/') || '/'
    history.replaceState(null, '', cleanPath)
    return
  }
  if (window.location.hash) {
    history.replaceState(null, '', window.location.pathname + window.location.search)
  }
}

export function formatPostmarkDate(iso: string): string {
  try {
    const d = new Date(iso)
    const mon = d.toLocaleString('en-US', { month: 'short' }).toUpperCase()
    const day = String(d.getDate()).padStart(2, '0')
    const yr = d.getFullYear()
    return `${mon} ${day}\n${yr}`
  } catch {
    return 'TODAY'
  }
}

export function formatNoteTimestamp(iso: string): string {
  try {
    const d = new Date(iso)
    const date = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    return `${date} · ${time}`
  } catch {
    return ''
  }
}
