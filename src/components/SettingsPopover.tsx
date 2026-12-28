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
          <h3>Settings</h3>
          <button className="modal-close inline" onClick={onClose} aria-label="Close settings">
            <X size={16} />
          </button>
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
          <span className="settings-label">
            Reduce motion
          </span>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => onChange({ ...settings, reducedMotion: e.target.checked })}
          />
        </label>

        <p className="settings-note">No accounts, no ads. Everything lives in your browser &amp; link.</p>
      </div>
    </div>
  )
}
