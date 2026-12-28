import React from 'react'
import { ChevronLeft, SlidersHorizontal, Store, Refrigerator } from 'lucide-react'

interface CornerNavProps {
  leftKind?: 'fridge' | 'back'
  onLeft?: () => void
  leftBadgeCount?: number
  rightKind?: 'menu' | 'settings'
  onRight?: () => void
}

export const CornerNav: React.FC<CornerNavProps> = ({
  leftKind,
  onLeft,
  leftBadgeCount = 0,
  rightKind,
  onRight,
}) => {
  return (
    <div className="corner-nav">
      {leftKind ? (
        <button
          className="corner-btn"
          onClick={onLeft}
          aria-label={leftKind === 'fridge' ? 'Open fridge' : 'Go back'}
          title={leftKind === 'fridge' ? 'Your fridge' : 'Back'}
        >
          {leftKind === 'fridge' ? (
            <Refrigerator size={20} strokeWidth={2.1} color="#7696a5" />
          ) : (
            <ChevronLeft size={22} strokeWidth={2.4} color="#4a3327" />
          )}
          {leftKind === 'fridge' && leftBadgeCount > 0 && (
            <span className="corner-badge">{leftBadgeCount}</span>
          )}
        </button>
      ) : (
        <span />
      )}

      {rightKind ? (
        <button
          className="corner-btn"
          onClick={onRight}
          aria-label={rightKind === 'menu' ? 'Open recipe menu' : 'Open settings'}
          title={rightKind === 'menu' ? 'Menu' : 'Settings'}
        >
          {rightKind === 'menu' ? (
            <Store size={20} strokeWidth={2.1} color="#c77a52" />
          ) : (
            <SlidersHorizontal size={19} strokeWidth={2.2} color="#4a3327" />
          )}
        </button>
      ) : (
        <span />
      )}
    </div>
  )
}
