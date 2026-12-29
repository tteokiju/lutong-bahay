import React, { useState } from 'react'
import { RotateCw, Trash2, ArrowRight, Plus, Refrigerator, Check } from 'lucide-react'
import { PLATE_STYLES, PLATING_ACCESSORIES, PLATING_DRINKS } from '../data/recipes'
import type { DishDef, GarnishDef, IngredientId, PlacedGarnish, PlateStyleId } from '../types'
import { sfx } from '../audio/soundEngine'
import { ToppingIcon } from './ToppingIcon'

type PlatingTab = 'extra' | 'drink' | 'plate' | 'accessory'

interface PlatingTrayProps {
  dish: DishDef
  garnishes: PlacedGarnish[]
  plateStyle: PlateStyleId
  selectedUid: string | null
  onAddGarnish: (item: GarnishDef) => void
  onChangePlateStyle: (style: PlateStyleId) => void
  onRotateSelected: () => void
  onRemoveSelected: () => void
  onSaveForLater: () => void
  onDonePlating: () => void
  onHoverIngredient?: (info: { id: IngredientId; x: number; y: number } | null) => void
}

const TABS: Array<{ id: PlatingTab; label: string }> = [
  { id: 'extra', label: 'Extras' },
  { id: 'drink', label: 'Drinks' },
  { id: 'plate', label: 'Dishes' },
  { id: 'accessory', label: 'Decor' },
]

export const PlatingTray: React.FC<PlatingTrayProps> = ({
  dish,
  garnishes,
  plateStyle,
  selectedUid,
  onAddGarnish,
  onChangePlateStyle,
  onRotateSelected,
  onRemoveSelected,
  onSaveForLater,
  onDonePlating,
  onHoverIngredient,
}) => {
  const [tab, setTab] = useState<PlatingTab>('extra')

  const countById = garnishes.reduce<Record<string, number>>((acc, g) => {
    acc[g.garnishId] = (acc[g.garnishId] || 0) + 1
    return acc
  }, {})

  const activeItems: GarnishDef[] =
    tab === 'extra'
      ? dish.garnishes
      : tab === 'drink'
        ? PLATING_DRINKS
        : tab === 'accessory'
          ? PLATING_ACCESSORIES
          : []

  return (
    <>
      <aside className="plating-sidebar" aria-label="Plating menu">
        <div className="plating-tabs" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`plating-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => {
                sfx.tap()
                setTab(t.id)
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="plating-sidebar-scroll" role="list">
          {tab === 'plate' ? (
            <div className="plate-swatch-grid">
              {PLATE_STYLES.map((p) => {
                const active = p.id === plateStyle
                return (
                  <button
                    key={p.id}
                    className={`plate-swatch-card ${active ? 'active' : ''}`}
                    onClick={() => {
                      sfx.clink()
                      onChangePlateStyle(p.id)
                    }}
                  >
                    <span
                      className={`plate-swatch-circle ${p.speckled ? 'speckled' : ''}`}
                      style={{
                        backgroundColor: p.baseHex,
                        borderColor: p.rimHex,
                      }}
                    >
                      {active && <Check size={14} strokeWidth={3} color={p.id === 'midnight-slate' ? '#fff' : '#36414b'} />}
                    </span>
                    <span className="garnish-label">{p.label}</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <div className="plating-item-grid">
              {activeItems.map((g) => {
                const used = countById[g.id as IngredientId] || 0
                const disabled = used >= g.maxCount
                return (
                  <button
                    key={g.id}
                    className={`garnish-sticker side ${disabled ? 'disabled' : ''}`}
                    disabled={disabled}
                    onMouseEnter={(ev) => {
                      const rect = ev.currentTarget.getBoundingClientRect()
                      onHoverIngredient?.({ id: g.id, x: rect.left + rect.width / 2, y: rect.top })
                    }}
                    onMouseLeave={() => onHoverIngredient?.(null)}
                    onClick={() => {
                      sfx.clink()
                      onAddGarnish(g)
                    }}
                    role="listitem"
                  >
                    <span className="garnish-icon-wrap" aria-hidden="true">
                      <ToppingIcon id={g.id} size={36} />
                    </span>
                    <span className="garnish-label">{g.label}</span>
                    {!disabled && (
                      <span className="garnish-add">
                        <Plus size={10} strokeWidth={3} />
                      </span>
                    )}
                    {used > 0 && <span className="garnish-count">{used}</span>}
                  </button>
                )
              })}
            </div>
          )}
        </div>
        <div className="plating-sidebar-foot">
          <span>
            <kbd className="kbd-hint">A</kbd> <kbd className="kbd-hint">D</kbd> or <kbd className="kbd-hint">←</kbd>{' '}
            <kbd className="kbd-hint">→</kbd> spin dish · <kbd className="kbd-hint">R</kbd> rotate item
          </span>
        </div>
      </aside>

      <div className="plating-bottom-bar">
        {selectedUid && (
          <div className="plating-edit-bar">
            <button
              className="plating-mini-btn"
              onClick={() => {
                sfx.tap()
                onRotateSelected()
              }}
              aria-label="Rotate (R)"
              title="Press R to rotate"
            >
              <RotateCw size={14} /> Rotate <kbd className="kbd-hint">R</kbd>
            </button>
            <button
              className="plating-mini-btn danger"
              onClick={() => {
                sfx.tap()
                onRemoveSelected()
              }}
              aria-label="Remove"
            >
              <Trash2 size={14} /> Remove
            </button>
          </div>
        )}

        <div className="plating-cta-row">
          <button
            className="soft-pill-btn"
            onClick={() => {
              sfx.tap()
              onSaveForLater()
            }}
          >
            <Refrigerator size={15} /> Save in ref
          </button>
          <button
            className="cta-blue"
            style={{ flex: 1 }}
            onClick={() => {
              sfx.tok()
              onDonePlating()
            }}
          >
            Write note <ArrowRight size={17} />
          </button>
        </div>
      </div>
    </>
  )
}
