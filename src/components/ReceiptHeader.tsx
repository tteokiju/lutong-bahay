import React from 'react'

interface ReceiptHeaderProps {
  icon: string
  stepNumber?: string
  title: string
  instruction: string
  progress?: number
  target?: number
  badge?: string
}

/**
 * Signature Loaf Letters torn-edge white paper receipt card
 * with dashed horizontal divider, cute icon badge, and one-line cue.
 */
export const ReceiptHeader: React.FC<ReceiptHeaderProps> = ({
  icon,
  stepNumber,
  title,
  instruction,
  progress,
  target,
  badge,
}) => {
  const showDots = typeof progress === 'number' && typeof target === 'number' && target > 1 && target <= 8

  return (
    <div className="receipt-card" role="status" aria-live="polite">
      <div className="receipt-top">
        <span className="receipt-icon" aria-hidden="true">
          {icon}
        </span>
        {stepNumber && <span className="receipt-step-num">{stepNumber}</span>}
        <h2 className="receipt-title">{title}</h2>
      </div>
      <div className="receipt-divider" />
      <p className="receipt-instruction">{instruction}</p>
      {showDots && (
        <div className="receipt-dots" aria-label={`${progress} of ${target}`}>
          {Array.from({ length: target }).map((_, i) => (
            <span key={i} className={`receipt-dot ${i < progress ? 'done' : ''}`} />
          ))}
        </div>
      )}
      {!showDots && badge && <span className="receipt-badge">{badge}</span>}
      {/* Subtle torn-paper SVG bottom edge */}
      <svg
        className="receipt-torn-edge"
        viewBox="0 0 360 12"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,0 L360,0 L360,6 L346,10 L331,5 L314,11 L296,6 L278,10 L262,4 L244,11 L226,6 L208,10 L190,5 L172,11 L154,6 L136,10 L118,5 L100,11 L82,6 L64,10 L46,5 L28,10 L12,5 L0,9 Z"
          fill="#fffefd"
        />
      </svg>
    </div>
  )
}
