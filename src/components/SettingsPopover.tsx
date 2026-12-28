import React from 'react'
import { Volume2, VolumeX, Sparkles, X, LogIn, LogOut, User } from 'lucide-react'
import type { AppSettings, UserAccount } from '../types'
import { backend } from '../lib/backend'

interface SettingsPopoverProps {
  settings: AppSettings
  user: UserAccount | null
  onChange: (next: AppSettings) => void
  onSignIn: () => void
  onSignOut: () => void
  onClose: () => void
}

export const SettingsPopover: React.FC<SettingsPopoverProps> = ({
  settings,
  user,
  onChange,
  onSignIn,
  onSignOut,
  onClose,
}) => {
  return (
    <div className="settings-backdrop" onClick={onClose}>
      <div className="settings-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="settings-head">
          <h3>Settings</h3>
          <button className="modal-close inline" onClick={onClose} aria-label="Close settings">
            <X size={16} />
          </button>
        </div>

        <div className="settings-account">
          <div className="settings-account-info">
            <User size={16} />
            <div>
              <strong>{user ? user.name : 'Guest'}</strong>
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

        <p className="settings-note">
          {backend.isCloud
            ? 'Connected to Supabase cloud database.'
            : 'Session stays signed in on this browser until cache reset.'}
        </p>
      </div>
    </div>
  )
}
