import React, { useEffect, useState } from 'react'
import { isAdminEmail, supabase } from '../lib/supabaseClient'

interface AdminGuardProps {
  children: (session: { email: string; signOut: () => Promise<void> }) => React.ReactNode
}

/**
 * Single-session admin gate with NO separate admin login screen.
 * - Unauthenticated visitors on `/admin/*` are redirected to the unified main sign-in modal (`/?signin=1&next=...`).
 * - Once signed in via the main website, the app automatically detects `jaeda.iral@gmail.com` and opens `/admin`.
 * - Non-admin signed-in users are redirected smoothly to `/` with zero admin data fetched or rendered.
 * - Real enforcement still happens inside Postgres RLS (`public.is_lutong_admin()`).
 */
export const AdminGuard: React.FC<AdminGuardProps> = ({ children }) => {
  const [authorizedEmail, setAuthorizedEmail] = useState<string | null>(null)
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    const redirectToMainSignIn = () => {
      const target = window.location.pathname || '/admin'
      const safeNext = /^\/admin(?:\/|$)/.test(target) ? target : '/admin'
      window.location.replace(`/?signin=1&next=${encodeURIComponent(safeNext)}`)
    }

    if (!supabase) {
      window.location.replace('/')
      return
    }

    let active = true

    const applySession = (sessionEmail: string | null | undefined) => {
      if (!active) return
      if (!sessionEmail) {
        redirectToMainSignIn()
        return
      }
      if (!isAdminEmail(sessionEmail)) {
        // Non-admin accounts never see admin UI or trigger admin queries
        window.location.replace('/')
        return
      }
      setAuthorizedEmail(sessionEmail)
      setChecking(false)
    }

    supabase.auth.getSession().then(({ data }) => {
      applySession(data.session?.user?.email)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      applySession(session?.user?.email)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut()
    window.location.replace('/')
  }

  if (checking || !authorizedEmail) {
    return (
      <div className="adm-auth-shell">
        <div className="adm-auth-card adm-loading">
          <div className="adm-spinner" aria-hidden="true" />
          <p>Checking session…</p>
        </div>
      </div>
    )
  }

  return <>{children({ email: authorizedEmail, signOut: handleSignOut })}</>
}
