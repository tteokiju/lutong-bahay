import type { CorkboardNote, FridgeEntry, UserAccount } from '../types'
import { isSupabaseConfigured, supabase } from './supabase'

const LOCAL_USERS_KEY = 'lutong_local_users_v1'
const LOCAL_SESSION_KEY = 'lutong_local_session_v1'
const LOCAL_FRIDGE_PREFIX = 'lutong_fridge_user_'
const LOCAL_NOTES_PREFIX = 'lutong_notes_user_'
const LOCAL_CLIENT_ID_KEY = 'lutong_client_id_v1'
const LOCAL_SHARED_KEY = 'lutong_shared_dishes_v1'

interface StoredLocalUser {
  id: string
  email: string
  name: string
  username: string
  passwordHash: string
}

interface StoredSharedDish {
  share_id: string
  creator_user_id: string | null
  creator_client_id: string
  eaten: boolean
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

export function sanitizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 24)
}

export function getClientId(): string {
  try {
    let id = localStorage.getItem(LOCAL_CLIENT_ID_KEY)
    if (!id) {
      id = `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
      localStorage.setItem(LOCAL_CLIENT_ID_KEY, id)
    }
    return id
  } catch {
    return 'c-ephemeral'
  }
}

async function resolveProfileAccount(u: { id: string; email?: string; user_metadata?: Record<string, unknown> }): Promise<UserAccount> {
  const fallbackUsername =
    sanitizeUsername((u.user_metadata?.username as string) || (u.user_metadata?.name as string) || u.email?.split('@')[0] || 'chef') || 'chef'
  if (supabase) {
    const { data } = await supabase.from('profiles').select('username').eq('id', u.id).maybeSingle()
    const username = (data?.username as string) || fallbackUsername
    // Ensure a profile row exists if user just confirmed email
    if (!data?.username) {
      await supabase.from('profiles').upsert({ id: u.id, username }).select()
    }
    return {
      id: u.id,
      email: u.email || '',
      name: username,
      username,
    }
  }
  return {
    id: u.id,
    email: u.email || '',
    name: fallbackUsername,
    username: fallbackUsername,
  }
}

export const backend = {
  isCloud: isSupabaseConfigured,

  async getCurrentUser(): Promise<UserAccount | null> {
    if (supabase) {
      const { data } = await supabase.auth.getSession()
      const u = data.session?.user
      if (!u) return null
      return resolveProfileAccount(u)
    }
    return readJson<UserAccount | null>(LOCAL_SESSION_KEY, null)
  },

  onAuthChange(cb: (user: UserAccount | null) => void): () => void {
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange((_ev, session) => {
        const u = session?.user
        if (!u) {
          cb(null)
          return
        }
        void resolveProfileAccount(u).then(cb)
      })
      return () => data.subscription.unsubscribe()
    }
    return () => {}
  },

  onPasswordRecovery(cb: () => void): () => void {
    if (supabase) {
      const { data } = supabase.auth.onAuthStateChange((ev) => {
        if (ev === 'PASSWORD_RECOVERY') cb()
      })
      return () => data.subscription.unsubscribe()
    }
    return () => {}
  },

  async resetPassword(email: string): Promise<{ notice?: string; error?: string }> {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail.includes('@')) return { error: 'Enter a valid email address.' }
    if (!supabase) return { notice: 'Local mode does not support email password resets.' }
    const redirectUrl = `${window.location.origin}/`
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
      redirectTo: redirectUrl,
    })
    if (error) return { error: 'Could not send reset email right now. Please try again shortly.' }
    return {
      notice: `If an account exists for ${cleanEmail}, a password reset link has been sent. Check your inbox (and spam folder).`,
    }
  },

  async updatePassword(newPassword: string): Promise<{ ok?: boolean; error?: string }> {
    if (newPassword.length < 6) return { error: 'Password must be at least 6 characters.' }
    if (!supabase) return { error: 'Password updates require Supabase cloud auth.' }
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    if (error) return { error: 'Could not update password. Your reset link may have expired.' }
    return { ok: true }
  },

  async signUp(
    email: string,
    password: string,
    rawUsername: string,
  ): Promise<{ user?: UserAccount; notice?: string; error?: string }> {
    const cleanEmail = email.trim().toLowerCase()
    const cleanUsername = sanitizeUsername(rawUsername)
    if (!cleanEmail.includes('@')) return { error: 'Enter a valid email.' }
    if (cleanUsername.length < 2) return { error: 'Username must be at least 2 letters or numbers.' }
    if (password.length < 6) return { error: 'Password must be at least 6 characters.' }

    if (supabase) {
      // Check if username is already taken
      const { data: existing } = await supabase
        .from('profiles')
        .select('id')
        .ilike('username', cleanUsername)
        .maybeSingle()
      if (existing) {
        return { error: `@${cleanUsername} is already taken. Try another username.` }
      }

      const cleanBasePath = window.location.pathname.replace(/\/(?:g|eat)\/[A-Za-z0-9_-]+\/?$/, '/') || '/'
      const redirectUrl = `${window.location.origin}${cleanBasePath}`
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { username: cleanUsername, name: cleanUsername },
        },
      })
      if (error) return { error: error.message }
      if (!data.user || !data.session) {
        return {
          notice: `Confirmation email sent to ${cleanEmail}. Click the link in your inbox to verify and sign in as @${cleanUsername}!`,
        }
      }
      await supabase.from('profiles').upsert({ id: data.user.id, username: cleanUsername })
      return {
        user: { id: data.user.id, email: cleanEmail, name: cleanUsername, username: cleanUsername },
      }
    }

    const users = readJson<StoredLocalUser[]>(LOCAL_USERS_KEY, [])
    if (users.some((u) => u.email === cleanEmail)) {
      return { error: 'Account already exists. Try signing in.' }
    }
    if (users.some((u) => u.username.toLowerCase() === cleanUsername.toLowerCase())) {
      return { error: `@${cleanUsername} is already taken.` }
    }
    const created: StoredLocalUser = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      email: cleanEmail,
      name: cleanUsername,
      username: cleanUsername,
      passwordHash: simpleHash(password),
    }
    writeJson(LOCAL_USERS_KEY, [...users, created])
    const account: UserAccount = {
      id: created.id,
      email: created.email,
      name: created.username,
      username: created.username,
    }
    writeJson(LOCAL_SESSION_KEY, account)
    return { user: account }
  },

  async signIn(email: string, password: string): Promise<{ user?: UserAccount; error?: string }> {
    const cleanEmail = email.trim().toLowerCase()
    if (supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password })
      if (error) return { error: error.message }
      const account = await resolveProfileAccount(data.user)
      return { user: account }
    }

    const users = readJson<StoredLocalUser[]>(LOCAL_USERS_KEY, [])
    const match = users.find((u) => u.email === cleanEmail && u.passwordHash === simpleHash(password))
    if (!match) return { error: 'Invalid email or password.' }
    const account: UserAccount = {
      id: match.id,
      email: match.email,
      name: match.username || match.name,
      username: match.username || match.name,
    }
    writeJson(LOCAL_SESSION_KEY, account)
    return { user: account }
  },

  async updateUsername(user: UserAccount, rawUsername: string): Promise<{ user?: UserAccount; error?: string }> {
    const cleanUsername = sanitizeUsername(rawUsername)
    if (cleanUsername.length < 2) return { error: 'Username must be 2–24 letters, numbers, or _ . -' }

    if (supabase) {
      const { data: taken } = await supabase
        .from('profiles')
        .select('id')
        .ilike('username', cleanUsername)
        .neq('id', user.id)
        .maybeSingle()
      if (taken) return { error: `@${cleanUsername} is already taken.` }

      const { error } = await supabase
        .from('profiles')
        .upsert({ id: user.id, username: cleanUsername, updated_at: new Date().toISOString() })
      if (error) return { error: error.message }
      await supabase.auth.updateUser({ data: { username: cleanUsername, name: cleanUsername } })
      return { user: { ...user, username: cleanUsername, name: cleanUsername } }
    }

    const users = readJson<StoredLocalUser[]>(LOCAL_USERS_KEY, [])
    if (users.some((u) => u.id !== user.id && u.username.toLowerCase() === cleanUsername.toLowerCase())) {
      return { error: `@${cleanUsername} is already taken.` }
    }
    writeJson(
      LOCAL_USERS_KEY,
      users.map((u) => (u.id === user.id ? { ...u, username: cleanUsername, name: cleanUsername } : u)),
    )
    const updated: UserAccount = { ...user, username: cleanUsername, name: cleanUsername }
    writeJson(LOCAL_SESSION_KEY, updated)
    return { user: updated }
  },

  async resendConfirmation(email: string): Promise<{ notice?: string; error?: string }> {
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail.includes('@')) return { error: 'Enter your email first.' }
    if (!supabase) return { notice: 'Local mode does not need email confirmation.' }
    const redirectUrl = `${window.location.origin}${window.location.pathname}`
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: { emailRedirectTo: redirectUrl },
    })
    if (error) return { error: error.message }
    return { notice: `Sent a fresh confirmation link to ${cleanEmail}!` }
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

  // ── Single-use shared dish link tracking & creator lock ──

  async registerSharedDish(shareId: string, creatorUserId: string | null, creatorClientId: string): Promise<void> {
    if (supabase) {
      await supabase.from('shared_dishes').upsert({
        share_id: shareId,
        creator_user_id: creatorUserId,
        creator_client_id: creatorClientId,
        eaten: false,
      })
      return
    }
    const all = readJson<Record<string, StoredSharedDish>>(LOCAL_SHARED_KEY, {})
    all[shareId] = {
      share_id: shareId,
      creator_user_id: creatorUserId,
      creator_client_id: creatorClientId,
      eaten: false,
    }
    writeJson(LOCAL_SHARED_KEY, all)
  },

  async getSharedDishStatus(
    shareId: string,
  ): Promise<{ eaten: boolean; creatorUserId: string | null; creatorClientId: string } | null> {
    if (supabase) {
      const { data } = await supabase
        .from('shared_dishes')
        .select('eaten, creator_user_id, creator_client_id')
        .eq('share_id', shareId)
        .maybeSingle()
      if (!data) return null
      return {
        eaten: Boolean(data.eaten),
        creatorUserId: (data.creator_user_id as string | null) || null,
        creatorClientId: (data.creator_client_id as string) || '',
      }
    }
    const all = readJson<Record<string, StoredSharedDish>>(LOCAL_SHARED_KEY, {})
    const row = all[shareId]
    if (!row) return null
    return {
      eaten: row.eaten,
      creatorUserId: row.creator_user_id,
      creatorClientId: row.creator_client_id,
    }
  },

  async markSharedDishEaten(shareId: string): Promise<void> {
    if (supabase) {
      await supabase
        .from('shared_dishes')
        .update({ eaten: true, eaten_at: new Date().toISOString() })
        .eq('share_id', shareId)
      return
    }
    const all = readJson<Record<string, StoredSharedDish>>(LOCAL_SHARED_KEY, {})
    if (all[shareId]) {
      all[shareId].eaten = true
      writeJson(LOCAL_SHARED_KEY, all)
    }
  },

  // ── Fridge & Corkboard persistence ──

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
