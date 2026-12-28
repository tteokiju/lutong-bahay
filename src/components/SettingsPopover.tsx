import React, { useState } from 'react'
import { Volume2, VolumeX, Sparkles, X, LogIn, LogOut, User, Check } from 'lucide-react'
import type { AppSettings, UserAccount } from '../types'
import { backend, sanitizeUsername } from '../lib/backend'
import { sfx } from '../audio/soundEngine'

interface SettingsPopoverProps {
  settings: AppSettings
  user: UserAccount | null
  onChange: (next: AppSettings) => void
  onUpdateUser: (next: UserAccount) => void
  onOpenModelsGallery: () => void
  onOpenMaterialStudio: () => void
  onSignIn: () => void
  onSignOut: () => void
  onClose: () => void
}

export const SettingsPopover: React.FC<SettingsPopoverProps> = ({
  settings,
  user,
  onChange,
  onUpdateUser,
  onOpenModelsGallery,
  onOpenMaterialStudio,
  onSignIn,
  onSignOut,
  onClose,
}) => {
  const [editingUsername, setEditingUsername] = useState(false)
  const [draftUsername, setDraftUsername] = useState(user?.username || '')
  const [savingUser, setSavingUser] = useState(false)
  const [userErr, setUserErr] = useState('')

  const saveUsername = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setUserErr('')
    setSavingUser(true)
    const res = await backend.updateUsername(user, draftUsername)
    setSavingUser(false)
    if (res.error) {
      setUserErr(res.error)
      return
    }
    if (res.user) {
      sfx.tok()
      onUpdateUser(res.user)
      setEditingUsername(false)
    }
  }

  return (
    <div className="settings-backdrop" onClick={onClose}>
      <div className="settings-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="settings-head">
          <h3>Settings</h3>
          <button className="modal-close inline" onClick={onClose} aria-label="Close settings">
            <X size={16} />
          </button>
        </div>

        <div className="settings-account-wrap">
          <div className="settings-account">
            <div className="settings-account-info">
              <User size={16} />
              <div>
                <strong>{user ? `@${user.username}` : 'Guest'}</strong>
                <span>{user ? user.email : 'Playing freely'}</span>
              </div>
            </div>
            {user ? (
              <button className="soft-pill-btn compact" onClick={onSignOut}>
                <LogOut size={14} /> Sign out
              </button>
            ) : (
              <button className="soft-pill-btn compact" onClick={onSignIn}>
                <LogIn size={14} /> Sign in
              </button>
            )}
          </div>

          {user && !editingUsername && (
            <button
              type="button"
              className="username-edit-link"
              onClick={() => {
                sfx.tap()
                setDraftUsername(user.username)
                setUserErr('')
                setEditingUsername(true)
              }}
            >
              Change username
            </button>
          )}

          {user && editingUsername && (
            <form className="username-edit-form" onSubmit={saveUsername}>
              <input
                type="text"
                value={draftUsername}
                onChange={(e) => setDraftUsername(sanitizeUsername(e.target.value))}
                placeholder="new_username"
                minLength={2}
                maxLength={24}
                required
              />
              <button type="submit" className="soft-pill-btn compact" disabled={savingUser}>
                <Check size={14} /> Save
              </button>
              {userErr && <p className="auth-error">{userErr}</p>}
            </form>
          )}
        </div>

        <label className="settings-row">
          <span className="settings-label">
            {settings.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            Sounds
          </span>
          <input
            type="checkbox"
            checked={!settings.muted}
            onChange={(e) => onChange({ ...settings, muted: !e.target.checked })}
          />
        </label>

        {!settings.muted && (
          <label className="settings-row">
            <span className="settings-label">Volume</span>
            <input
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => onChange({ ...settings, volume: parseFloat(e.target.value) })}
              style={{ width: 112 }}
            />
          </label>
        )}

        <div className="settings-row">
          <span className="settings-label">Graphics</span>
          <div className="quality-toggle">
            <button
              type="button"
              className={settings.graphicsQuality === 'high' ? 'active' : ''}
              onClick={() => {
                sfx.tap()
                onChange({ ...settings, graphicsQuality: 'high' })
              }}
            >
              High
            </button>
            <button
              type="button"
              className={settings.graphicsQuality === 'medium' ? 'active' : ''}
              onClick={() => {
                sfx.tap()
                onChange({ ...settings, graphicsQuality: 'medium' })
              }}
            >
              Medium
            </button>
          </div>
        </div>

        <label className="settings-row">
          <span className="settings-label">
            <Sparkles size={17} />
            Assist button
          </span>
          <input
            type="checkbox"
            checked={settings.showAssist}
            onChange={(e) => onChange({ ...settings, showAssist: e.target.checked })}
          />
        </label>

        <label className="settings-row">
          <span className="settings-label">Reduce motion</span>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => onChange({ ...settings, reducedMotion: e.target.checked })}
          />
        </label>

        <button
          type="button"
          className="soft-pill-btn compact"
          style={{ width: '100%', marginTop: 8 }}
          onClick={() => {
            sfx.tap()
            onOpenModelsGallery()
          }}
        >
          Browse 3D Models Gallery
        </button>

        <button
          type="button"
          className="soft-pill-btn compact"
          style={{ width: '100%', marginTop: 6 }}
          onClick={() => {
            sfx.tap()
            onOpenMaterialStudio()
          }}
        >
          Inspect 3D Materials
        </button>

        <p className="settings-note">
          {backend.isCloud
            ? 'Connected to Supabase cloud database.'
            : 'Session stays signed in on this browser until cache reset.'}
        </p>
      </div>
    </div>
  )
}
