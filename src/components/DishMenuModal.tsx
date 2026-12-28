import React from 'react'
import { X } from 'lucide-react'
import { DISH_LIST } from '../data/recipes'
import type { DishId } from '../types'
import { sfx } from '../audio/soundEngine'
import { DishIcon } from './ToppingIcon'

interface DishMenuModalProps {
  onClose: () => void
  onStartDish: (dishId: DishId, variantId: string) => void
}

export const DishMenuModal: React.FC<DishMenuModalProps> = ({ onClose, onStartDish }) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="menu-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="menu-awning" aria-hidden="true" />
        <button className="modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>

        <div className="menu-header">
          <h2 className="menu-title">Menu</h2>
        </div>
        <div className="dish-grid">
          {DISH_LIST.map((dish) => (
            <button
              key={dish.id}
              className="dish-tile"
              onClick={() => {
                sfx.tok()
                onStartDish(dish.id, dish.variants[0]?.id || 'classic')
              }}
            >
              <div className="dish-sticker">
                <DishIcon id={dish.id} size={40} />
              </div>
              <strong className="dish-name">{dish.name}</strong>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
