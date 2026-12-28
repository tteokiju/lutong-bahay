import React, { useState } from 'react'
import { MailCheck, X } from 'lucide-react'
import { backend, sanitizeUsername } from '../lib/backend'
import type { UserAccount } from '../types'
import { sfx } from '../audio/soundEngine'

interface AuthModalProps {
  reason?: string
  onSuccess: (user: UserAccount) => void
  onClose: () => void
}

export const AuthModal: React.FC<AuthModalProps> = ({ reason, onSuccess, onClose }) => {
  const [tab, setTab] = useState<'signin' | 'signup'>('signin')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    const res =
      tab === 'signup'
        ? await backend.signUp(email, password, username)
        : await backend.signIn(email, password)
    setBusy(false)
    if (res.error) {
      setError(res.error)
      return
    }
    if ('notice' in res && typeof res.notice === 'string' && res.notice) {
      sfx.tok()
      setNotice(res.notice)
      setTab('signin')
      return
    }
    if (res.user) {
      sfx.tok()
      onSuccess(res.user)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="auth-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        <h2 className="auth-title">{tab === 'signin' ? 'Sign in' : 'Create account'}</h2>
        {reason && <p className="auth-reason">{reason}</p>}

        <div className="auth-tabs">
          <button
            type="button"
            className={tab === 'signin' ? 'active' : ''}
            onClick={() => {
              sfx.tap()
              setTab('signin')
              setError('')
            }}
          >
            Sign in
          </button>
          <button
            type="button"
            className={tab === 'signup' ? 'active' : ''}
            onClick={() => {
              sfx.tap()
              setTab('signup')
              setError('')
              setNotice('')
            }}
          >
            Sign up
          </button>
        </div>

        {notice && (
          <div className="auth-notice">
            <MailCheck size={16} />
            <div>
              <span>{notice}</span>
              <button
                type="button"
                className="username-edit-link"
                style={{ display: 'block', marginTop: 4, padding: 0 }}
                disabled={busy}
                onClick={async () => {
                  setBusy(true)
                  setError('')
                  const r = await backend.resendConfirmation(email)
                  setBusy(false)
                  if (r.error) setError(r.error)
                  else if (r.notice) setNotice(r.notice)
                }}
              >
                Resend confirmation email
              </button>
            </div>
          </div>
        )}

        <form onSubmit={submit} className="auth-form">
          {tab === 'signup' && (
            <label>
              <span>Username</span>
              <input
                type="text"
                placeholder="ate_maria"
                required
                minLength={2}
                maxLength={24}
                value={username}
                onChange={(e) => setUsername(sanitizeUsername(e.target.value))}
                autoComplete="username"
              />
            </label>
          )}
          <label>
            <span>Email</span>
            <input
              type="email"
              placeholder="you@email.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label>
            <span>Password</span>
            <input
              type="password"
              placeholder="6+ characters"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
            />
          </label>
          {error && <p className="auth-error">{error}</p>}
          <button type="submit" className="cta-blue full" disabled={busy}>
            {busy ? '...' : tab === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="auth-footnote">
          {tab === 'signup'
            ? 'A confirmation link will be emailed to verify your account.'
            : 'Stays signed in until you sign out or clear cache.'}
        </p>
      </div>
    </div>
  )
}
