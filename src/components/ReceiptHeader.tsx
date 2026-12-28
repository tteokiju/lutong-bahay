import React from 'react'

interface ReceiptHeaderProps {
  title: string
  instruction: string
  progress?: number
  target?: number
}

/** Quiet, minimal torn-paper step header. */
export const ReceiptHeader: React.FC<ReceiptHeaderProps> = ({
  title,
  instruction,
  progress,
  target,
}) => {
  const showDots = typeof progress === 'number' && typeof target === 'number' && target > 1 && target <= 8

  return (
    <div className="receipt-card" role="status" aria-live="polite">
      <h2 className="receipt-title">{title}</h2>
      <div className="receipt-divider" />
      <p className="receipt-instruction">{instruction}</p>
      {showDots && (
        <div className="receipt-dots" aria-label={`${progress} of ${target}`}>
          {Array.from({ length: target }).map((_, i) => (
            <span key={i} className={`receipt-dot ${i < progress ? 'done' : ''}`} />
          ))}
        </div>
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
