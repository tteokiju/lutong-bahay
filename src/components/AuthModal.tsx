import React, { useState } from 'react'
import { ArrowLeft, KeyRound, MailCheck, X } from 'lucide-react'
import { backend, sanitizeUsername } from '../lib/backend'
import type { UserAccount } from '../types'
import { sfx } from '../audio/soundEngine'

interface AuthModalProps {
  reason?: string
  initialMode?: 'signin' | 'signup' | 'forgot' | 'recovery'
  onSuccess: (user: UserAccount) => void
  onPasswordUpdated?: () => void
  onClose: () => void
}

export const AuthModal: React.FC<AuthModalProps> = ({
  reason,
  initialMode = 'signin',
  onSuccess,
  onPasswordUpdated,
  onClose,
}) => {
  const [tab, setTab] = useState<'signin' | 'signup' | 'forgot' | 'recovery'>(initialMode)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setNotice('')

    if (tab === 'forgot') {
      setBusy(true)
      const res = await backend.resetPassword(email)
      setBusy(false)
      if (res.error) {
        setError(res.error)
        return
      }
      if (res.notice) {
        sfx.tok()
        setNotice(res.notice)
      }
      return
    }

    if (tab === 'recovery') {
      if (password !== confirmPassword) {
        setError('Passwords do not match.')
        return
      }
      setBusy(true)
      const res = await backend.updatePassword(password)
      setBusy(false)
      if (res.error) {
        setError(res.error)
        return
      }
      sfx.tok()
      if (onPasswordUpdated) onPasswordUpdated()
      else onClose()
      return
    }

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

  const title =
    tab === 'signup'
      ? 'Create account'
      : tab === 'forgot'
        ? 'Reset password'
        : tab === 'recovery'
          ? 'Set new password'
          : 'Sign in'

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="auth-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        <h2 className="auth-title">{title}</h2>
        {reason && tab !== 'forgot' && tab !== 'recovery' && <p className="auth-reason">{reason}</p>}
        {tab === 'forgot' && (
          <p className="auth-reason">Enter your email and we&apos;ll send a link to reset your password.</p>
        )}
        {tab === 'recovery' && (
          <p className="auth-reason">Choose a new password for your account.</p>
        )}

        {(tab === 'signin' || tab === 'signup') && (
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
        )}

        {notice && (
          <div className="auth-notice">
            <MailCheck size={16} />
            <div>
              <span>{notice}</span>
              {tab === 'signin' && (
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
              )}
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

          {tab !== 'recovery' && (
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
          )}

          {tab !== 'forgot' && (
            <label>
              <span>{tab === 'recovery' ? 'New password' : 'Password'}</span>
              <input
                type="password"
                placeholder="6+ characters"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={tab === 'signin' ? 'current-password' : 'new-password'}
              />
            </label>
          )}

          {tab === 'recovery' && (
            <label>
              <span>Confirm password</span>
              <input
                type="password"
                placeholder="Repeat new password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
              />
            </label>
          )}

          {tab === 'signin' && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -4 }}>
              <button
                type="button"
                className="username-edit-link"
                style={{ padding: 0, fontSize: 12 }}
                onClick={() => {
                  sfx.tap()
                  setError('')
                  setNotice('')
                  setTab('forgot')
                }}
              >
                Forgot password?
              </button>
            </div>
          )}

          {error && <p className="auth-error">{error}</p>}

          <button type="submit" className="cta-blue full" disabled={busy}>
            {busy ? (
              '...'
            ) : tab === 'signup' ? (
              'Create account'
            ) : tab === 'forgot' ? (
              'Send reset link'
            ) : tab === 'recovery' ? (
              <>
                <KeyRound size={15} /> Update password
              </>
            ) : (
              'Sign in'
            )}
          </button>
        </form>

        {tab === 'forgot' ? (
          <button
            type="button"
            className="username-edit-link"
            style={{ alignSelf: 'center', display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 4 }}
            onClick={() => {
              sfx.tap()
              setError('')
              setNotice('')
              setTab('signin')
            }}
          >
            <ArrowLeft size={13} /> Back to sign in
          </button>
        ) : tab === 'recovery' ? null : (
          <p className="auth-footnote">
            {tab === 'signup'
              ? 'A confirmation link will be emailed to verify your account.'
              : 'Stays signed in until you sign out or clear cache.'}
          </p>
        )}
      </div>
    </div>
  )
}
