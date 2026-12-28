import type { CorkboardNote, FridgeEntry, UserAccount } from '../types'
import { isSupabaseConfigured, supabase } from './supabase'

const LOCAL_USERS_KEY = 'lutong_local_users_v1'
const LOCAL_SESSION_KEY = 'lutong_local_session_v1'
const LOCAL_FRIDGE_PREFIX = 'lutong_fridge_user_'
const LOCAL_NOTES_PREFIX = 'lutong_notes_user_'

interface StoredLocalUser {
  id: string
  email: string
  name: string
  passwordHash: string
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* ignore storage quota */
  }
}

function simpleHash(pw: string): string {
  let h = 2166136261
  for (let i = 0; i < pw.length; i++) {
    h ^= pw.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return (h >>> 0).toString(36)
}

export const backend = {
  isCloud: isSupabaseConfigured,

  async getCurrentUser(): Promise<UserAccount | null> {
    if (supabase) {
      const { data } = await supabase.auth.getSession()
      const u = data.session?.user
      if (!u) return null
      return {
        id: u.id,
        email: u.email || '',
        name: (u.user_metadata?.name as string) || u.email?.split('@')[0] || 'Chef',
      }
    }
    return readJson<UserAccount | null>(LOCAL_SESSION_KEY, null)
  },

  onAuthChange(cb: (user: UserAccount | null) => void): () => void {
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange((_ev, session) => {
        const u = session?.user
        cb(
          u
            ? {
                id: u.id,
                email: u.email || '',
                name: (u.user_metadata?.name as string) || u.email?.split('@')[0] || 'Chef',
              }
            : null,
        )
      })
      return () => data.subscription.unsubscribe()
    }
    return () => {}
  },

  async signUp(email: string, password: string, name: string): Promise<{ user?: UserAccount; error?: string }> {
    const cleanEmail = email.trim().toLowerCase()
    const cleanName = name.trim() || cleanEmail.split('@')[0] || 'Chef'
    if (!cleanEmail.includes('@')) return { error: 'Enter a valid email.' }
    if (password.length < 6) return { error: 'Password must be at least 6 characters.' }

    if (supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { name: cleanName } },
      })
      if (error) return { error: error.message }
      if (!data.user || !data.session) {
        return { error: 'Account created! Check your email to confirm, then sign in.' }
      }
      return { user: { id: data.user.id, email: cleanEmail, name: cleanName } }
    }

    const users = readJson<StoredLocalUser[]>(LOCAL_USERS_KEY, [])
    if (users.some((u) => u.email === cleanEmail)) {
      return { error: 'Account already exists. Try signing in.' }
    }
    const created: StoredLocalUser = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      name: cleanName,
      passwordHash: simpleHash(password),
    }
    writeJson(LOCAL_USERS_KEY, [...users, created])
    const account: UserAccount = { id: created.id, email: created.email, name: created.name }
    writeJson(LOCAL_SESSION_KEY, account)
    return { user: account }
  },

  async signIn(email: string, password: string): Promise<{ user?: UserAccount; error?: string }> {
    const cleanEmail = email.trim().toLowerCase()
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
      if (error) return { error: error.message }
      const u = data.user
      return {
        user: {
          id: u.id,
          email: u.email || cleanEmail,
          name: (u.user_metadata?.name as string) || cleanEmail.split('@')[0],
        },
      }
    }

    const users = readJson<StoredLocalUser[]>(LOCAL_USERS_KEY, [])
    const match = users.find((u) => u.email === cleanEmail && u.passwordHash === simpleHash(password))
    if (!match) return { error: 'Invalid email or password.' }
    const account: UserAccount = { id: match.id, email: match.email, name: match.name }
    writeJson(LOCAL_SESSION_KEY, account)
    return { user: account }
  },

  async signOut(): Promise<void> {
    if (supabase) {
      await supabase.auth.signOut()
      return
    }
    try {
      localStorage.removeItem(LOCAL_SESSION_KEY)
    } catch {
      /* ignore */
    }
  },

  async listFridgeDishes(userId: string): Promise<FridgeEntry[]> {
    if (supabase) {
      const { data } = await supabase
        .from('fridge_dishes')
        .select('*')
        .eq('user_id', userId)
        .order('saved_at', { ascending: false })
        .limit(24)
      if (!data) return []
      return data.map((row) => ({
        id: row.id as string,
        kind: row.kind as FridgeEntry['kind'],
        payload: row.payload as FridgeEntry['payload'],
        thumbnail: (row.thumbnail as string | null) || undefined,
        savedAt: row.saved_at as string,
        bitesTaken: (row.bites_taken as number) || 0,
      }))
    }
    return readJson<FridgeEntry[]>(`${LOCAL_FRIDGE_PREFIX}${userId}`, [])
  },

  async saveFridgeDish(userId: string, entry: FridgeEntry): Promise<FridgeEntry[]> {
    if (supabase) {
      await supabase.from('fridge_dishes').upsert({
        id: entry.id,
        user_id: userId,
        kind: entry.kind,
        payload: entry.payload,
        thumbnail: entry.thumbnail || null,
        bites_taken: entry.bitesTaken,
        saved_at: entry.savedAt,
      })
      return this.listFridgeDishes(userId)
    }
    const cur = readJson<FridgeEntry[]>(`${LOCAL_FRIDGE_PREFIX}${userId}`, []).filter((e) => e.id !== entry.id)
    const next = [entry, ...cur].slice(0, 24)
    writeJson(`${LOCAL_FRIDGE_PREFIX}${userId}`, next)
    return next
  },

  async deleteFridgeDish(userId: string, id: string): Promise<FridgeEntry[]> {
    if (supabase) {
      await supabase.from('fridge_dishes').delete().eq('id', id).eq('user_id', userId)
      return this.listFridgeDishes(userId)
    }
    const next = readJson<FridgeEntry[]>(`${LOCAL_FRIDGE_PREFIX}${userId}`, []).filter((e) => e.id !== id)
    writeJson(`${LOCAL_FRIDGE_PREFIX}${userId}`, next)
    return next
  },

  async listCorkboardNotes(userId: string): Promise<CorkboardNote[]> {
    if (supabase) {
      const { data } = await supabase
        .from('corkboard_notes')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(40)
      if (!data) return []
      return data.map((row) => ({
        id: row.id as string,
        dishId: row.dish_id as CorkboardNote['dishId'],
        senderName: row.sender_name as string,
        recipientName: row.recipient_name as string,
        letterText: row.letter_text as string,
        doodle: (row.doodle as CorkboardNote['doodle']) || [],
        stampId: (row.stamp_id as string) || 'sampaguita',
        createdAt: row.created_at as string,
      }))
    }
    return readJson<CorkboardNote[]>(`${LOCAL_NOTES_PREFIX}${userId}`, [])
  },

  async saveCorkboardNote(userId: string, note: CorkboardNote): Promise<CorkboardNote[]> {
    if (supabase) {
      await supabase.from('corkboard_notes').upsert({
        id: note.id,
        user_id: userId,
        dish_id: note.dishId,
        sender_name: note.senderName,
        recipient_name: note.recipientName,
        letter_text: note.letterText,
        doodle: note.doodle,
        stamp_id: note.stampId,
        created_at: note.createdAt,
      })
      return this.listCorkboardNotes(userId)
    }
    const cur = readJson<CorkboardNote[]>(`${LOCAL_NOTES_PREFIX}${userId}`, []).filter((n) => n.id !== note.id)
    const next = [note, ...cur].slice(0, 40)
    writeJson(`${LOCAL_NOTES_PREFIX}${userId}`, next)
    return next
  },

  async deleteCorkboardNote(userId: string, id: string): Promise<CorkboardNote[]> {
    if (supabase) {
      await supabase.from('corkboard_notes').delete().eq('id', id).eq('user_id', userId)
      return this.listCorkboardNotes(userId)
    }
    const next = readJson<CorkboardNote[]>(`${LOCAL_NOTES_PREFIX}${userId}`, []).filter((n) => n.id !== id)
    writeJson(`${LOCAL_NOTES_PREFIX}${userId}`, next)
    return next
  },
}
