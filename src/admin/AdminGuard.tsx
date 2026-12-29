import React, { useEffect, useState } from 'react'
import { Lock, LogIn, ShieldAlert, ArrowLeft } from 'lucide-react'
import { isAdminEmail, supabase } from '../lib/supabaseClient'
import { BrandLogo } from '../components/BrandLogo'

interface AdminGuardProps {
  children: (session: { email: string; signOut: () => Promise<void> }) => React.ReactNode
}

export const AdminGuard: React.FC<AdminGuardProps> = ({ children }) => {
  const [checking, setChecking] = useState(true)
  const [authorizedEmail, setAuthorizedEmail] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!supabase) {
      setChecking(false)
      return
    }
    let active = true

    const applySession = async (sessionEmail: string | null | undefined) => {
      if (!active) return
      if (!sessionEmail) {
        setAuthorizedEmail(null)
        setChecking(false)
        return
      }
      if (!isAdminEmail(sessionEmail)) {
        // Immediately revoke non-admin sessions on /admin and render ZERO admin data
        await supabase!.auth.signOut()
        if (!active) return
        setAuthorizedEmail(null)
        setError('This account is not authorized to access the Lutong Bahay admin console.')
        setChecking(false)
        return
      }
      setAuthorizedEmail(sessionEmail)
      setError('')
      setChecking(false)
    }

    supabase.auth.getSession().then(({ data }) => {
      void applySession(data.session?.user?.email)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      void applySession(session?.user?.email)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) {
      setError('Supabase is not configured.')
      return
    }
    setError('')
    const cleanEmail = email.trim().toLowerCase()
    if (!isAdminEmail(cleanEmail)) {
      setError('Access restricted to the authorized administrator account.')
      return
    }
    setSubmitting(true)
    const { data, error: signErr } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })
    setSubmitting(false)

    if (signErr) {
      setError('Invalid credentials. Please check your email and password.')
      return
    }
    if (!isAdminEmail(data.user?.email)) {
      await supabase.auth.signOut()
      setError('Access restricted to the authorized administrator account.')
      return
    }
    setPassword('')
    setAuthorizedEmail(data.user?.email || null)
  }

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut()
    setAuthorizedEmail(null)
    setPassword('')
  }

  if (checking) {
    return (
      <div className="adm-auth-shell">
        <div className="adm-auth-card adm-loading">
          <div className="adm-spinner" aria-hidden="true" />
          <p>Verifying administrator session…</p>
        </div>
      </div>
    )
  }

  if (!authorizedEmail) {
    return (
      <div className="adm-auth-shell">
        <div className="adm-auth-card">
          <div className="adm-auth-brand">
            <BrandLogo showTagline={false} compact />
            <span className="adm-lock-badge">
              <Lock size={13} /> Private Admin
            </span>
          </div>

          <h1 className="adm-auth-title">Admin Sign In</h1>
          <p className="adm-auth-sub">Restricted access — analytics &amp; 3D asset QA console.</p>

          {error && (
            <div className="adm-auth-error" role="alert">
              <ShieldAlert size={15} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="adm-auth-form">
            <label>
              <span>Email</span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@example.com"
                autoComplete="email"
                required
              />
            </label>
            <label>
              <span>Password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </label>
            <button type="submit" className="adm-btn-primary" disabled={submitting}>
              <LogIn size={16} />
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <a href="/" className="adm-back-link">
            <ArrowLeft size={14} /> Return to kitchen
          </a>
        </div>
      </div>
    )
  }

  return <>{children({ email: authorizedEmail, signOut: handleSignOut })}</>
}
