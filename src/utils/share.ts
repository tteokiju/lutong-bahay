import LZString from 'lz-string'
import { DISHES } from '../data/recipes'
import type { DishId, GiftPayload } from '../types'

const HASH_PREFIX = '#gift='

export function encodeGiftLink(payload: GiftPayload): string {
  const json = JSON.stringify(payload)
  const compressed = LZString.compressToEncodedURIComponent(json)
  const url = new URL(window.location.href)
  url.hash = `${HASH_PREFIX}${compressed}`
  return url.toString()
}

export function decodeGiftFromHash(hash = window.location.hash): GiftPayload | null {
  if (!hash || !hash.startsWith(HASH_PREFIX)) return null
  try {
    const raw = hash.slice(HASH_PREFIX.length)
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
      letterText: (parsed.letterText || '').slice(0, 500),
      doodle: Array.isArray(parsed.doodle) ? parsed.doodle.slice(0, 40) : [],
      stampId: parsed.stampId || 'sampaguita',
      sentAt: parsed.sentAt || new Date().toISOString(),
    }
  } catch {
    return null
  }
}

export function clearGiftHash() {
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
