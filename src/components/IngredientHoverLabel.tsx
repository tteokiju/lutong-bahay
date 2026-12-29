import React from 'react'
import type { IngredientId } from '../types'
import { getIngredientLabel } from '../data/ingredientLabels'

interface IngredientHoverLabelProps {
  id: IngredientId
  x: number
  y: number
}

/**
 * Floating tooltip displaying the English ingredient name followed by its Filipino name
 * in parentheses, italicized, and in a lighter font color: e.g. `Eggplant` *(talong)*
 */
export const IngredientHoverLabel: React.FC<IngredientHoverLabelProps> = ({ id, x, y }) => {
  const { englishName, filipinoName } = getIngredientLabel(id)
  const clampedX = Math.max(136, Math.min(window.innerWidth - 136, x))
  const clampedY = Math.max(54, y - 16)

  return (
    <div
      className="ing-hover-tooltip"
      style={{ left: clampedX, top: clampedY }}
      role="tooltip"
    >
      <span>{englishName}</span>
      {filipinoName && <span className="ing-hover-fil"> ({filipinoName})</span>}
    </div>
  )
}
