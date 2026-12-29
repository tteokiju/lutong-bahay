import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Strict single-admin email enforced both by Supabase Auth/RLS in Postgres
// AND checked on the frontend route guard before rendering admin UI.
export const ADMIN_EMAIL = 'jaeda.iral@gmail.com'

// Public browser-safe Supabase URL & anon/publishable key fallback (protected by Postgres RLS).
// Never put a Supabase service_role key in client code or VITE_* env vars.
const DEFAULT_SUPABASE_URL = 'https://iipzvjywxeyunftmssco.supabase.co'
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_BBIeI4mtmfJgsmSiU_Af5g_eqAjvazB'

export const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || DEFAULT_SUPABASE_URL

export const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  DEFAULT_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        // Implicit flow lets email confirmation links verify cleanly on ANY browser/device
        flowType: 'implicit',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null

export function isAdminEmail(email: string | null | undefined): boolean {
  return (email || '').trim().toLowerCase() === ADMIN_EMAIL
}
