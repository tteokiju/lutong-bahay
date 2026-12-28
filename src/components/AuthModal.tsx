import React, { useState } from 'react'
import { X } from 'lucide-react'
import { backend } from '../lib/backend'
import type { UserAccount } from '../types'
import { sfx } from '../audio/soundEngine'

interface AuthModalProps {
  reason?: string
  onSuccess: (user: UserAccount) => void
  onClose: () => void
}

export const AuthModal: React.FC<AuthModalProps> = ({ reason, onSuccess, onClose }) => {
  const [tab, setTab] = useState<'signin' | 'signup'>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const res =
      tab === 'signup'
        ? await backend.signUp(email, password, name)
        : await backend.signIn(email, password)
    setBusy(false)
    if (res.error) {
      setError(res.error)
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

        <h2 className="menu-title">{tab === 'signin' ? 'Sign in' : 'Create account'}</h2>
        {reason && <p className="auth-reason">{reason}</p>}

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${tab === 'signin' ? 'active' : ''}`}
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
            className={`auth-tab ${tab === 'signup' ? 'active' : ''}`}
            onClick={() => {
              sfx.tap()
              setTab('signup')
              setError('')
            }}
          >
            Sign up
          </button>
        </div>

        <form onSubmit={submit} className="auth-form">
          {tab === 'signup' && (
            <input
              type="text"
              placeholder="Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={32}
            />
          )}
          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <input
            type="password"
            placeholder="Password (6+ chars)"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete={tab === 'signup' ? 'new-password' : 'current-password'}
          />
          {error && <p className="auth-error">{error}</p>}
          <button type="submit" className="cta-blue full" disabled={busy}>
            {busy ? '...' : tab === 'signin' ? 'Sign in' : 'Create account'}
          </button>
        </form>
      </div>
    </div>
  )
}
