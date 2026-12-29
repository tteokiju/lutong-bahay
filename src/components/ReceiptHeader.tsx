import React from 'react'

interface ReceiptHeaderProps {
  title: string
  instruction?: string
  progress?: number
  target?: number
  minimal?: boolean
}

/**
 * Minimal top step indicator (`"Step 1"`, `"Step 2"`, etc.) during cooking,
 * or compact header for plating/note phases.
 */
export const ReceiptHeader: React.FC<ReceiptHeaderProps> = ({
  title,
  instruction,
  progress,
  target,
  minimal = false,
}) => {
  const showDots = typeof progress === 'number' && typeof target === 'number' && target > 1 && target <= 8

  if (minimal) {
    return (
      <div className="step-pill-minimal" role="status" aria-live="polite">
        <span className="step-pill-label">{title}</span>
        {showDots && (
          <span className="step-pill-dots" aria-hidden="true">
            {Array.from({ length: target }).map((_, i) => (
              <span key={i} className={`step-pill-dot ${i < progress ? 'done' : ''}`} />
            ))}
          </span>
        )}
      </div>
    )
  }

  return (
    <div className="receipt-card" role="status" aria-live="polite">
      <h2 className="receipt-title">{title}</h2>
      {instruction && (
        <>
          <div className="receipt-divider" />
          <p className="receipt-instruction">{instruction}</p>
        </>
      )}
      <svg className="receipt-torn-edge" viewBox="0 0 360 12" preserveAspectRatio="none" aria-hidden="true">
        <path
          d="M0,0 L360,0 L360,6 L346,10 L331,5 L314,11 L296,6 L278,10 L262,4 L244,11 L226,6 L208,10 L190,5 L172,11 L154,6 L136,10 L118,5 L100,11 L82,6 L64,10 L46,5 L28,10 L12,5 L0,9 Z"
          fill="#ffffff"
        />
      </svg>
    </div>
  )
}
