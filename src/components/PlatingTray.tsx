import React from 'react'
import { RotateCw, Trash2, ArrowRight, Plus } from 'lucide-react'
import type { DishDef, PlacedGarnish } from '../types'
import { sfx } from '../audio/soundEngine'
import { ToppingIcon } from './ToppingIcon'

interface PlatingTrayProps {
  dish: DishDef
  garnishes: PlacedGarnish[]
  selectedUid: string | null
  onAddGarnish: (garnishId: string) => void
  onRotateSelected: () => void
  onRemoveSelected: () => void
  onDonePlating: () => void
}

export const PlatingTray: React.FC<PlatingTrayProps> = ({
  dish,
  garnishes,
  selectedUid,
  onAddGarnish,
  onRotateSelected,
  onRemoveSelected,
  onDonePlating,
}) => {
  const countById = garnishes.reduce<Record<string, number>>((acc, g) => {
    acc[g.garnishId] = (acc[g.garnishId] || 0) + 1
    return acc
  }, {})

  return (
    <div className="plating-panel">
      {selectedUid && (
        <div className="plating-edit-bar">
          <span className="plating-edit-hint">Drag to reposition</span>
          <button
            className="plating-mini-btn"
            onClick={() => {
              sfx.playPop()
              onRotateSelected()
            }}
            aria-label="Rotate garnish"
          >
            <RotateCw size={14} /> Rotate
          </button>
          <button
            className="plating-mini-btn danger"
            onClick={() => {
              sfx.playPop()
              onRemoveSelected()
            }}
            aria-label="Remove garnish"
          >
            <Trash2 size={14} /> Remove
          </button>
        </div>
      )}

      <div className="garnish-scroll" role="list" aria-label="Plating garnishes">
        {dish.garnishes.map((g) => {
          const used = countById[g.id] || 0
          const disabled = used >= g.maxCount
          return (
            <button
              key={g.id}
              className={`garnish-sticker ${disabled ? 'disabled' : ''}`}
              disabled={disabled}
              onClick={() => {
                sfx.playClink()
                onAddGarnish(g.id)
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

      <button
        className="cta-blue full"
        onClick={() => {
          sfx.playChime(false)
          onDonePlating()
        }}
      >
        Slip a note on the plate <ArrowRight size={17} />
      </button>
    </div>
  )
}
