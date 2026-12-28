import { DEFAULT_MAGNETS } from '../data/recipes'
import type { AppSettings, DoodleStroke, FridgeEntry, FridgeMagnet } from '../types'

const KEYS = {
  entries: 'kusina_fridge_entries_v1',
  magnets: 'kusina_fridge_magnets_v1',
  chalk: 'kusina_fridge_chalk_v1',
  settings: 'kusina_settings_v1',
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Quota or private mode — silently skip
  }
}

export function loadFridgeEntries(): FridgeEntry[] {
  return readJson<FridgeEntry[]>(KEYS.entries, [])
}

export function saveFridgeEntries(entries: FridgeEntry[]) {
  writeJson(KEYS.entries, entries.slice(0, 24))
}

export function addFridgeEntry(entry: FridgeEntry): FridgeEntry[] {
  const existing = loadFridgeEntries().filter((e) => e.id !== entry.id)
  const next = [entry, ...existing].slice(0, 24)
  saveFridgeEntries(next)
  return next
}

export function removeFridgeEntry(id: string): FridgeEntry[] {
  const next = loadFridgeEntries().filter((e) => e.id !== id)
  saveFridgeEntries(next)
  return next
}

export function loadMagnets(): FridgeMagnet[] {
  const saved = readJson<FridgeMagnet[]>(KEYS.magnets, DEFAULT_MAGNETS)
  // Migrate older emoji-based magnets safely to iconId format
  if (!Array.isArray(saved) || saved.some((m) => !m.iconId)) {
    return DEFAULT_MAGNETS
  }
  return saved
}

export function saveMagnets(magnets: FridgeMagnet[]) {
  writeJson(KEYS.magnets, magnets)
}

export function loadFridgeChalk(): DoodleStroke[] {
  return readJson<DoodleStroke[]>(KEYS.chalk, [])
}

export function saveFridgeChalk(strokes: DoodleStroke[]) {
  writeJson(KEYS.chalk, strokes.slice(-60))
}

export function loadSettings(): AppSettings {
  const saved = readJson<Partial<AppSettings>>(KEYS.settings, {})
  return {
    muted: saved.muted ?? false,
    volume: typeof saved.volume === 'number' ? saved.volume : 0.9,
    musicEnabled: saved.musicEnabled ?? true,
    showAssist: saved.showAssist ?? true,
    reducedMotion: saved.reducedMotion ?? false,
    graphicsQuality: saved.graphicsQuality === 'medium' ? 'medium' : 'high',
  }
}

export function saveSettings(settings: AppSettings) {
  writeJson(KEYS.settings, settings)
}
