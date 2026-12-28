import React from 'react'
import { Volume2, VolumeX, Sparkles, X } from 'lucide-react'
import type { AppSettings } from '../types'

interface SettingsPopoverProps {
  settings: AppSettings
  onChange: (next: AppSettings) => void
  onClose: () => void
}

export const SettingsPopover: React.FC<SettingsPopoverProps> = ({
  settings,
  onChange,
  onClose,
}) => {
  return (
    <div className="settings-backdrop" onClick={onClose}>
      <div className="settings-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="settings-head">
          <h3>Kitchen Settings</h3>
          <button className="modal-close inline" onClick={onClose} aria-label="Close settings">
            <X size={16} />
          </button>
        </div>

        <label className="settings-row">
          <span className="settings-label">
            {settings.muted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            Cozy kitchen sounds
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
            Show &ldquo;Do it for me&rdquo; button
          </span>
          <input
            type="checkbox"
            checked={settings.showAssist}
            onChange={(e) => onChange({ ...settings, showAssist: e.target.checked })}
          />
        </label>

        <p className="settings-note">
          Inspired by <em>Loaf Letters</em>. All dishes, letters, and fridge keepsakes in{' '}
          <strong>lutong bahay</strong> stay local or travel right inside your shareable link — no
          accounts, no ads.
        </p>
      </div>
    </div>
  )
}
