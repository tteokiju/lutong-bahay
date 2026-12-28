import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Public Supabase project URL & modern publishable key (safe for browser clients; protected by Postgres RLS)
const DEFAULT_SUPABASE_URL = 'https://iipzvjywxeyunftmssco.supabase.co'
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_BBIeI4mtmfJgsmSiU_Af5g_eqAjvazB'

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || DEFAULT_SUPABASE_URL
const publishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  DEFAULT_SUPABASE_PUBLISHABLE_KEY

export const isSupabaseConfigured = Boolean(url && publishableKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url, publishableKey, {
      auth: {
        // Implicit flow lets email confirmation links verify cleanly on ANY browser/device (not just the original tab)
        flowType: 'implicit',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
