import React from 'react'
import { STAMPS } from '../data/recipes'
import { formatPostmarkDate } from '../utils/share'

interface StampBadgeProps {
  stampId: string
  dateIso?: string
  showPostmark?: boolean
  small?: boolean
}

export const StampBadge: React.FC<StampBadgeProps> = ({
  stampId,
  dateIso,
  showPostmark = true,
  small = false,
}) => {
  const stamp = STAMPS.find((s) => s.id === stampId) || STAMPS[0]
  const glyph =
    stamp.motif === 'sampaguita'
      ? '✿'
      : stamp.motif === 'sun'
        ? '☀'
        : stamp.motif === 'calamansi'
          ? '◉'
          : stamp.motif === 'ube'
            ? '❋'
            : stamp.motif === 'heart'
              ? '♥'
              : '✦'

  const dateText = formatPostmarkDate(dateIso || new Date().toISOString())
  const [line1, line2] = dateText.split('\n')

  return (
    <div className={`stamp-wrap ${small ? 'small' : ''}`}>
      <div className="postage-stamp" style={{ backgroundColor: stamp.color }}>
        <span className="stamp-glyph" style={{ color: stamp.accent }}>
          {glyph}
        </span>
        <span className="stamp-name">{stamp.label}</span>
      </div>
      {showPostmark && (
        <svg className="postmark-svg" viewBox="0 0 112 52" aria-hidden="true">
          <g fill="none" stroke="#4a3327" strokeWidth="1.2" opacity="0.58">
            <circle cx="26" cy="26" r="22" />
            <circle cx="26" cy="26" r="18" strokeDasharray="2 2" />
            <path d="M46 16 Q60 12 72 16 T98 16 T112 16" />
            <path d="M48 23 Q62 19 74 23 T100 23 T112 23" />
            <path d="M48 30 Q62 26 74 30 T100 30 T112 30" />
            <path d="M46 37 Q60 33 72 37 T98 37 T112 37" />
          </g>
          <text x="26" y="24" textAnchor="middle" fontSize="6.5" fontFamily="monospace" fill="#4a3327" opacity="0.72">
            {line1}
          </text>
          <text x="26" y="33" textAnchor="middle" fontSize="6.2" fontFamily="monospace" fill="#4a3327" opacity="0.72">
            {line2}
          </text>
        </svg>
      )}
    </div>
  )
}
