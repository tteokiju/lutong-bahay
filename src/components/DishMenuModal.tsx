import React, { useState } from 'react'
import { X, Sparkles } from 'lucide-react'
import { DISH_LIST } from '../data/recipes'
import type { DishDef, DishId } from '../types'
import { sfx } from '../audio/soundEngine'
import { DishIcon } from './ToppingIcon'

interface DishMenuModalProps {
  initialDishId?: DishId | null
  onClose: () => void
  onStartDish: (dishId: DishId, variantId: string) => void
}

export const DishMenuModal: React.FC<DishMenuModalProps> = ({
  initialDishId = null,
  onClose,
  onStartDish,
}) => {
  const [selectedDish, setSelectedDish] = useState<DishDef | null>(
    initialDishId ? DISH_LIST.find((d) => d.id === initialDishId) || null : null,
  )
  const [variantId, setVariantId] = useState<string>(
    initialDishId
      ? DISH_LIST.find((d) => d.id === initialDishId)?.variants[0].id || ''
      : '',
  )

  const handlePickDish = (d: DishDef) => {
    sfx.playPop()
    setSelectedDish(d)
    setVariantId(d.variants[0].id)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="menu-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        {/* Pastel blue striped bakery awning header */}
        <div className="menu-awning" aria-hidden="true" />
        <button className="modal-close" onClick={onClose} aria-label="Close menu">
          <X size={18} />
        </button>

        {!selectedDish ? (
          <>
            <div className="menu-header">
              <span className="menu-kicker">
                <Sparkles size={13} /> Lutong Bahay Menu
              </span>
              <h2 className="menu-title">What are we cooking?</h2>
              <p className="menu-sub">Three Filipino classics, made warm to send.</p>
            </div>
            <div className="dish-shelf">
              {DISH_LIST.map((dish) => (
                <button
                  key={dish.id}
                  className="dish-card"
                  style={{ '--card-tint': dish.bgTint } as React.CSSProperties}
                  onClick={() => handlePickDish(dish)}
                >
                  <div className="dish-sticker">
                    <DishIcon id={dish.id} size={38} />
                  </div>
                  <div className="dish-info">
                    <span className="dish-cat">{dish.categoryLabel}</span>
                    <strong className="dish-name">{dish.name}</strong>
                    <span className="dish-sub">{dish.subtitle}</span>
                  </div>
                  <span className="dish-arrow">→</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              className="menu-back-link"
              onClick={() => {
                sfx.playPop()
                setSelectedDish(null)
              }}
            >
              ← All dishes
            </button>
            <div className="menu-header">
              <div className="dish-sticker lg">
                <DishIcon id={selectedDish.id} size={50} />
              </div>
              <h2 className="menu-title">Make {selectedDish.name}</h2>
              <p className="menu-sub">Pick a style to start cooking.</p>
            </div>

            <div className="variant-list">
              {selectedDish.variants.map((v) => {
                const active = v.id === variantId
                return (
                  <button
                    key={v.id}
                    className={`variant-chip ${active ? 'active' : ''}`}
                    onClick={() => {
                      sfx.playPop()
                      setVariantId(v.id)
                    }}
                  >
                    <span className="variant-swatch" style={{ backgroundColor: v.swatch }} />
                    <span className="variant-text">
                      <strong>{v.label}</strong>
                      <small>{v.tagline}</small>
                    </span>
                    <span className="variant-radio">{active ? '✓' : ''}</span>
                  </button>
                )
              })}
            </div>

            <button
              className="cta-blue full"
              onClick={() => {
                sfx.playChime(false)
                onStartDish(selectedDish.id, variantId)
              }}
            >
              Let&apos;s get cookin&apos;!
            </button>
          </>
        )}
      </div>
    </div>
  )
}
