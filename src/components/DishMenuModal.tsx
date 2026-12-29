import React, { useState } from 'react'
import { X } from 'lucide-react'
import { DISH_CATEGORIES, DISH_LIST } from '../data/recipes'
import type { DishCategory, DishId } from '../types'
import { sfx } from '../audio/soundEngine'
import { DishIcon } from './ToppingIcon'

interface DishMenuModalProps {
  disabledDishes?: DishId[]
  onClose: () => void
  onStartDish: (dishId: DishId, variantId: string) => void
}

export const DishMenuModal: React.FC<DishMenuModalProps> = ({ disabledDishes = [], onClose, onStartDish }) => {
  const [category, setCategory] = useState<'all' | DishCategory>('all')

  const available = DISH_LIST.filter((d) => !disabledDishes.includes(d.id))
  const filtered =
    category === 'all' ? available : available.filter((d) => d.category === category)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="menu-sheet wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="menu-awning" aria-hidden="true" />
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        <div className="menu-header">
          <h2 className="menu-title">Menu</h2>
          <div className="menu-cat-bar" role="tablist" aria-label="Dish categories">
            {DISH_CATEGORIES.map((c) => (
              <button
                key={c.id}
                role="tab"
                aria-selected={category === c.id}
                className={`menu-cat-pill ${category === c.id ? 'active' : ''}`}
                onClick={() => {
                  sfx.tap()
                  setCategory(c.id)
                }}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="dish-grid-scroll">
          <div className="dish-grid wide">
            {filtered.map((dish) => (
              <button
                key={dish.id}
                className="dish-tile rich"
                onClick={() => {
                  sfx.tok()
                  onStartDish(dish.id, dish.variants[0]?.id || 'classic')
                }}
              >
                <div className="dish-sticker">
                  <DishIcon id={dish.id} size={44} />
                </div>
                <strong className="dish-name">{dish.name}</strong>
                <span className="dish-desc">{dish.subtitle}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
