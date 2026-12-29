import React, { useEffect, useState } from 'react'
import { Save, AlertTriangle, Megaphone, CheckCircle2 } from 'lucide-react'
import { DISH_LIST } from '../data/recipes'
import type { DishId } from '../types'
import { supabase } from '../lib/supabaseClient'

interface AdminSettingsProps {
  adminEmail: string
}

export const AdminSettings: React.FC<AdminSettingsProps> = ({ adminEmail }) => {
  const [maintenance, setMaintenance] = useState(false)
  const [banner, setBanner] = useState('')
  const [disabledDishes, setDisabledDishes] = useState<DishId[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [statusMsg, setStatusMsg] = useState('')
  const [errorMsg, setErrorMsg] = useState('')

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    let active = true
    supabase
      .from('app_settings')
      .select('maintenance_mode, announcement_banner, disabled_dishes')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active) return
        setLoading(false)
        if (error) {
          setErrorMsg('Failed to load settings.')
          return
        }
        if (data) {
          setMaintenance(Boolean(data.maintenance_mode))
          setBanner(typeof data.announcement_banner === 'string' ? data.announcement_banner : '')
          setDisabledDishes(Array.isArray(data.disabled_dishes) ? (data.disabled_dishes as DishId[]) : [])
        }
      })
    return () => {
      active = false
    }
  }, [])

  const toggleDish = (id: DishId) => {
    setDisabledDishes((prev) =>
      prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id],
    )
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase) return
    setSaving(true)
    setStatusMsg('')
    setErrorMsg('')

    const { error } = await supabase
      .from('app_settings')
      .upsert({
        id: 1,
        maintenance_mode: maintenance,
        announcement_banner: banner.trim().slice(0, 240),
        disabled_dishes: disabledDishes,
        updated_at: new Date().toISOString(),
        updated_by: adminEmail,
      })

    setSaving(false)
    if (error) {
      setErrorMsg('Unable to save settings. Confirm your admin session is active.')
      return
    }
    setStatusMsg('Settings saved live to Supabase.')
    setTimeout(() => setStatusMsg(''), 3200)
  }

  if (loading) {
    return (
      <div className="adm-panel adm-center-pad">
        <div className="adm-spinner" />
        <p>Loading app settings…</p>
      </div>
    )
  }

  return (
    <form className="adm-settings" onSubmit={handleSave}>
      <div className="adm-toolbar">
        <div>
          <h2>Feature &amp; Maintenance Settings</h2>
          <p className="adm-muted">Changes are publicly readable by the game and editable only by {adminEmail}.</p>
        </div>
        <button type="submit" className="adm-btn-primary compact" disabled={saving}>
          <Save size={15} /> {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>

      {statusMsg && (
        <div className="adm-status-ok">
          <CheckCircle2 size={16} /> {statusMsg}
        </div>
      )}
      {errorMsg && <div className="adm-auth-error">{errorMsg}</div>}

      <section className="adm-panel">
        <div className="adm-setting-row">
          <div>
            <h3><AlertTriangle size={16} style={{ verticalAlign: '-2px', marginRight: 6, color: '#d87d3e' }} />Maintenance Mode</h3>
            <p className="adm-muted">Shows a friendly maintenance notice to regular players while keeping `/admin` accessible.</p>
          </div>
          <label className="adm-switch">
            <input
              type="checkbox"
              checked={maintenance}
              onChange={(e) => setMaintenance(e.target.checked)}
            />
            <span className="adm-slider" />
          </label>
        </div>
      </section>

      <section className="adm-panel">
        <h3 style={{ marginBottom: 6 }}><Megaphone size={16} style={{ verticalAlign: '-2px', marginRight: 6, color: '#5a849c' }} />Announcement Banner</h3>
        <p className="adm-muted" style={{ marginBottom: 10 }}>Optional short message shown at the top of the kitchen hub. Leave blank to hide.</p>
        <input
          type="text"
          className="adm-text-input"
          maxLength={240}
          value={banner}
          onChange={(e) => setBanner(e.target.value)}
          placeholder="e.g. New merienda dishes added — try fresh Turon today!"
        />
        <div className="adm-muted small" style={{ marginTop: 6 }}>{banner.length}/240 characters</div>
      </section>

      <section className="adm-panel">
        <div className="adm-panel-head">
          <h3>Dish Availability</h3>
          <span className="adm-muted">{DISH_LIST.length - disabledDishes.length} of {DISH_LIST.length} enabled</span>
        </div>
        <p className="adm-muted" style={{ marginBottom: 12 }}>Uncheck a dish to temporarily hide it from the player menu and counter shuffle.</p>
        <div className="adm-dish-toggle-grid">
          {DISH_LIST.map((d) => {
            const enabled = !disabledDishes.includes(d.id)
            return (
              <button
                key={d.id}
                type="button"
                className={`adm-dish-chip ${enabled ? 'enabled' : 'disabled'}`}
                onClick={() => toggleDish(d.id)}
              >
                <span className="adm-dish-dot" />
                <div>
                  <strong>{d.name}</strong>
                  <span>{d.category}</span>
                </div>
                <em>{enabled ? 'Live' : 'Hidden'}</em>
              </button>
            )
          })}
        </div>
      </section>
    </form>
  )
}
