import React from 'react'
import { ChevronLeft, SlidersHorizontal, Store, Refrigerator, Pin } from 'lucide-react'

interface CornerNavProps {
  leftKind?: 'fridge' | 'back'
  onLeft?: () => void
  leftBadgeCount?: number
  showCorkboard?: boolean
  corkboardCount?: number
  onOpenCorkboard?: () => void
  rightKind?: 'menu' | 'settings'
  onRight?: () => void
  showHubSettings?: boolean
  onHubSettings?: () => void
}

export const CornerNav: React.FC<CornerNavProps> = ({
  leftKind,
  onLeft,
  leftBadgeCount = 0,
  showCorkboard = false,
  corkboardCount = 0,
  onOpenCorkboard,
  rightKind,
  onRight,
  showHubSettings = false,
  onHubSettings,
}) => {
  return (
    <div className="corner-nav">
      <div className="corner-group">
        {leftKind && (
          <button
            className="corner-btn"
            onClick={onLeft}
            aria-label={leftKind === 'fridge' ? 'Open fridge' : 'Go back'}
            title={leftKind === 'fridge' ? 'Your ref' : 'Back'}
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
        )}

        {showCorkboard && onOpenCorkboard && (
          <button
            className="corner-btn"
            onClick={onOpenCorkboard}
            aria-label="Open corkboard"
            title="Corkboard notes"
          >
            <Pin size={19} strokeWidth={2.1} color="#c77a52" />
            {corkboardCount > 0 && <span className="corner-badge orange">{corkboardCount}</span>}
          </button>
        )}
      </div>

      <div className="corner-group">
        {showHubSettings && onHubSettings && (
          <button
            className="corner-btn"
            onClick={onHubSettings}
            aria-label="Settings & account"
            title="Settings & account"
          >
            <SlidersHorizontal size={18} strokeWidth={2.2} color="#5f7685" />
          </button>
        )}
        {rightKind && (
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
        )}
      </div>
    </div>
  )
}
