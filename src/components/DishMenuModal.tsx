import React, { useState } from 'react'
import { X } from 'lucide-react'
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
    initialDishId ? DISH_LIST.find((d) => d.id === initialDishId)?.variants[0].id || '' : '',
  )

  const handlePickDish = (d: DishDef) => {
    sfx.tap()
    if (d.variants.length <= 1) {
      onStartDish(d.id, d.variants[0].id)
      return
    }
    setSelectedDish(d)
    setVariantId(d.variants[0].id)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="menu-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="menu-awning" aria-hidden="true" />
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        {!selectedDish ? (
          <>
            <div className="menu-header">
              <h2 className="menu-title">Menu</h2>
            </div>
            <div className="dish-grid">
              {DISH_LIST.map((dish) => (
                <button key={dish.id} className="dish-tile" onClick={() => handlePickDish(dish)}>
                  <div className="dish-sticker">
                    <DishIcon id={dish.id} size={40} />
                  </div>
                  <strong className="dish-name">{dish.name}</strong>
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <button
              className="menu-back-link"
              onClick={() => {
                sfx.tap()
                setSelectedDish(null)
              }}
            >
              ← Menu
            </button>
            <div className="menu-header">
              <div className="dish-sticker lg">
                <DishIcon id={selectedDish.id} size={52} />
              </div>
              <h2 className="menu-title">{selectedDish.name}</h2>
            </div>

            <div className="variant-list">
              {selectedDish.variants.map((v) => {
                const active = v.id === variantId
                return (
                  <button
                    key={v.id}
                    className={`variant-chip ${active ? 'active' : ''}`}
                    onClick={() => {
                      sfx.tap()
                      setVariantId(v.id)
                    }}
                  >
                    <span className="variant-text">
                      <strong>{v.label}</strong>
                    </span>
                    <span className="variant-radio">{active ? '✓' : ''}</span>
                  </button>
                )
              })}
            </div>

            <button
              className="cta-blue full"
              onClick={() => {
                sfx.tok()
                onStartDish(selectedDish.id, variantId)
              }}
            >
              Start
            </button>
          </>
        )}
      </div>
    </div>
  )
}
