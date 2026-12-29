import { supabase, supabaseAnonKey, supabaseUrl } from './supabaseClient'
import type { DishId } from '../types'

const VISITOR_KEY = 'lb_visitor_id_v1'
const SESSION_KEY = 'lb_session_id_v1'
const HEARTBEAT_MS = 20_000

export type DeviceType = 'desktop' | 'mobile' | 'tablet'

export type AnalyticsEventType =
  | 'dish_created'
  | 'gift_link_created'
  | 'gift_link_opened'
  | 'reroll_triggered'
  | 'chop_action'
  | 'eating_completed'

export interface PublicAppSettings {
  maintenance_mode: boolean
  announcement_banner: string
  disabled_dishes: DishId[]
  updated_at?: string
  updated_by?: string | null
}

let initialized = false
let sessionReadyPromise: Promise<boolean> | null = null
let sessionIdCache = ''
let visitorIdCache = ''
let activeTickMs = 0
let lastVisibleAt = 0
let heartbeatTimer: number | null = null
let lastChopEventAt = 0

function detectDeviceType(): DeviceType {
  if (typeof window === 'undefined') return 'desktop'
  const w = window.innerWidth || 1280
  const ua = navigator.userAgent || ''
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua)) return 'tablet'
  if (/Mobi|Android|iPhone|iPod/i.test(ua) || w < 700) return 'mobile'
  if (w < 1024 && 'ontouchstart' in window) return 'tablet'
  return 'desktop'
}

function makeUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
  })
}

function getVisitorId(): string {
  if (visitorIdCache) return visitorIdCache
  try {
    let id = localStorage.getItem(VISITOR_KEY)
    if (!id || !/^[a-zA-Z0-9._-]{6,64}$/.test(id)) {
      id = `v_${makeUuid().replace(/-/g, '').slice(0, 22)}`
      localStorage.setItem(VISITOR_KEY, id)
    }
    visitorIdCache = id
    return id
  } catch {
    visitorIdCache = `v_${makeUuid().replace(/-/g, '').slice(0, 22)}`
    return visitorIdCache
  }
}

function getSessionId(): { id: string; isNew: boolean } {
  if (sessionIdCache) return { id: sessionIdCache, isNew: false }
  try {
    const existing = sessionStorage.getItem(SESSION_KEY)
    if (existing && /^[0-9a-f-]{36}$/i.test(existing)) {
      sessionIdCache = existing
      return { id: existing, isNew: false }
    }
    const fresh = makeUuid()
    sessionStorage.setItem(SESSION_KEY, fresh)
    sessionIdCache = fresh
    return { id: fresh, isNew: true }
  } catch {
    const fresh = makeUuid()
    sessionIdCache = fresh
    return { id: fresh, isNew: true }
  }
}

function getReferrerHost(): string | null {
  try {
    if (!document.referrer) return null
    const u = new URL(document.referrer)
    if (u.host === window.location.host) return null
    return u.host.slice(0, 120)
  } catch {
    return null
  }
}

function getEntryPath(): string {
  try {
    const p = window.location.pathname || '/'
    if (/^\/(?:g|eat)\//.test(p)) return '/g/:code'
    return p.slice(0, 120)
  } catch {
    return '/'
  }
}

function isAdminPath(): boolean {
  try {
    return /^\/admin(?:\/|$)/.test(window.location.pathname || '')
  } catch {
    return false
  }
}

function flushActiveDuration(ended = false) {
  if (!supabase || !sessionIdCache || !visitorIdCache || isAdminPath()) return

  const now = Date.now()
  if (lastVisibleAt > 0 && document.visibilityState === 'visible') {
    activeTickMs += Math.max(0, Math.min(now - lastVisibleAt, 60_000))
    lastVisibleAt = now
  } else if (lastVisibleAt > 0 && ended) {
    activeTickMs += Math.max(0, Math.min(now - lastVisibleAt, 60_000))
    lastVisibleAt = 0
  }

  const deltaSeconds = Math.min(60, Math.floor(activeTickMs / 1000))
  if (deltaSeconds <= 0 && !ended) return
  activeTickMs = Math.max(0, activeTickMs - deltaSeconds * 1000)

  const payload = JSON.stringify({
    p_session_id: sessionIdCache,
    p_visitor_id: visitorIdCache,
    p_delta_seconds: deltaSeconds,
    p_ended: ended,
  })

  const rpcUrl = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/log_session_heartbeat`

  // Use keepalive fetch (supports apikey header cleanly on pagehide/beforeunload)
  if (ended && typeof fetch === 'function') {
    try {
      void fetch(rpcUrl, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        body: payload,
      }).catch(() => {
        /* non-blocking */
      })
      return
    } catch {
      /* fall through to supabase client */
    }
  }

  void supabase
    .rpc('log_session_heartbeat', {
      p_session_id: sessionIdCache,
      p_visitor_id: visitorIdCache,
      p_delta_seconds: deltaSeconds,
      p_ended: ended,
    })
    .then(
      () => undefined,
      () => undefined,
    )
}

function ensureSession(): Promise<boolean> {
  if (!supabase || isAdminPath()) return Promise.resolve(false)
  if (sessionReadyPromise) return sessionReadyPromise

  const { id } = getSessionId()
  const visitorId = getVisitorId()
  const deviceType = detectDeviceType()

  sessionReadyPromise = Promise.resolve(
    supabase.from('game_sessions').upsert(
      {
        id,
        visitor_id: visitorId,
        device_type: deviceType,
        viewport_w: Math.max(100, Math.min(window.innerWidth || 1280, 10000)),
        viewport_h: Math.max(100, Math.min(window.innerHeight || 720, 10000)),
        referrer_host: getReferrerHost(),
        entry_path: getEntryPath(),
        duration_seconds: 0,
      },
      { onConflict: 'id', ignoreDuplicates: true },
    ),
  )
    .then(({ error }) => {
      // If table isn't migrated yet or network blocked, fail silently without disrupting gameplay
      return !error
    })
    .catch(() => false)

  return sessionReadyPromise
}

/**
 * Starts non-blocking anonymous session tracking and visibility-aware heartbeats.
 * Automatically disabled on `/admin/*` routes so admin QA never skews player metrics.
 */
export function initAnalytics(): () => void {
  if (typeof window === 'undefined' || !supabase || isAdminPath() || initialized) {
    return () => {}
  }
  initialized = true
  lastVisibleAt = document.visibilityState === 'visible' ? Date.now() : 0

  void ensureSession()

  const onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      flushActiveDuration(false)
      lastVisibleAt = 0
    } else {
      lastVisibleAt = Date.now()
    }
  }

  const onPageHide = () => {
    flushActiveDuration(true)
  }

  heartbeatTimer = window.setInterval(() => {
    if (document.visibilityState === 'visible') {
      flushActiveDuration(false)
    }
  }, HEARTBEAT_MS)

  document.addEventListener('visibilitychange', onVisibility)
  window.addEventListener('pagehide', onPageHide)
  window.addEventListener('beforeunload', onPageHide)

  return () => {
    if (heartbeatTimer !== null) {
      window.clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
    document.removeEventListener('visibilitychange', onVisibility)
    window.removeEventListener('pagehide', onPageHide)
    window.removeEventListener('beforeunload', onPageHide)
    initialized = false
  }
}

export interface TrackEventOptions {
  dishId?: DishId
  dishName?: string
  durationSeconds?: number
  toppingsCount?: number
}

/**
 * Fires a lightweight, sanitized gameplay telemetry event via Supabase RPC.
 * Completely non-blocking and silent on errors.
 */
export function trackEvent(eventType: AnalyticsEventType, opts: TrackEventOptions = {}): void {
  if (!supabase || isAdminPath()) return

  // Rate-limit chop telemetry so rapid slicing doesn't spam requests
  if (eventType === 'chop_action') {
    const now = Date.now()
    if (now - lastChopEventAt < 2500) return
    lastChopEventAt = now
  }

  void ensureSession().then((ok) => {
    if (!ok || !supabase || !sessionIdCache || !visitorIdCache) return
    const safeDuration =
      typeof opts.durationSeconds === 'number' && Number.isFinite(opts.durationSeconds)
        ? Math.max(0, Math.min(Math.round(opts.durationSeconds), 7200))
        : null
    const safeToppings =
      typeof opts.toppingsCount === 'number' && Number.isFinite(opts.toppingsCount)
        ? Math.max(0, Math.min(Math.round(opts.toppingsCount), 40))
        : null

    void supabase
      .rpc('log_analytics_event', {
        p_session_id: sessionIdCache,
        p_visitor_id: visitorIdCache,
        p_event_type: eventType,
        p_device_type: detectDeviceType(),
        p_dish_id: opts.dishId || null,
        p_dish_name: opts.dishName ? opts.dishName.slice(0, 64) : null,
        p_duration_seconds: safeDuration,
        p_toppings_count: safeToppings,
      })
      .then(
        () => undefined,
        () => undefined,
      )
  })
}

export async function fetchPublicAppSettings(): Promise<PublicAppSettings | null> {
  if (!supabase) return null
  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('maintenance_mode, announcement_banner, disabled_dishes, updated_at, updated_by')
      .eq('id', 1)
      .maybeSingle()
    if (error || !data) return null
    return {
      maintenance_mode: Boolean(data.maintenance_mode),
      announcement_banner: typeof data.announcement_banner === 'string' ? data.announcement_banner : '',
      disabled_dishes: Array.isArray(data.disabled_dishes) ? (data.disabled_dishes as DishId[]) : [],
      updated_at: data.updated_at as string | undefined,
      updated_by: (data.updated_by as string | null) ?? null,
    }
  } catch {
    return null
  }
}
