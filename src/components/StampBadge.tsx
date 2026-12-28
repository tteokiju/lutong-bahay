import React from 'react'
import { STAMPS } from '../data/recipes'
import { formatPostmarkDate } from '../utils/share'

interface StampBadgeProps {
  stampId: string
  dateIso?: string
  showPostmark?: boolean
  small?: boolean
}

/**
 * Vintage Republika ng Pilipinas postage stamps with perforated scalloped edges,
 * engraved monochrome motifs, heritage denominations, and offset Manila postmark.
 */
export const StampBadge: React.FC<StampBadgeProps> = ({
  stampId,
  dateIso,
  showPostmark = true,
  small = false,
}) => {
  const stamp = STAMPS.find((s) => s.id === stampId) || STAMPS[0]
  const dateText = formatPostmarkDate(dateIso || new Date().toISOString())
  const [line1, line2] = dateText.split('\n')

  const meta: Record<string, { value: string; sub: string; ink: string; bg: string }> = {
    sampaguita: { value: '25¢', sub: 'SAMPAGUITA', ink: '#3c6178', bg: '#e9f0f4' },
    sun: { value: '50¢', sub: 'PILIPINAS', ink: '#b36630', bg: '#f8ece0' },
    calamansi: { value: '10¢', sub: 'CALAMANSI', ink: '#4e6f52', bg: '#edf2ea' },
    ube: { value: '1P', sub: 'MAYON POST', ink: '#5e5678', bg: '#efecf4' },
    heart: { value: '2P', sub: 'SULAT AIR', ink: '#a45448', bg: '#f7eae7' },
    jeep: { value: '5P', sub: 'JEEPNEY', ink: '#3c6178', bg: '#f6ede2' },
  }
  const m = meta[stamp.id] || meta.sampaguita

  const renderMotif = () => {
    switch (stamp.motif) {
      case 'sampaguita':
        return (
          <g fill="none" stroke={m.ink} strokeWidth="1.5" strokeLinejoin="round">
            <circle cx="24" cy="20" r="3" fill={m.ink} opacity="0.3" />
            <ellipse cx="24" cy="13" rx="3.3" ry="5" />
            <ellipse cx="30.5" cy="17.5" rx="3.3" ry="5" transform="rotate(72 30.5 17.5)" />
            <ellipse cx="28" cy="25" rx="3.3" ry="5" transform="rotate(144 28 25)" />
            <ellipse cx="20" cy="25" rx="3.3" ry="5" transform="rotate(-144 20 25)" />
            <ellipse cx="17.5" cy="17.5" rx="3.3" ry="5" transform="rotate(-72 17.5 17.5)" />
          </g>
        )
      case 'sun':
        return (
          <g fill={m.ink} stroke={m.ink} strokeWidth="1.2">
            <circle cx="24" cy="20" r="5" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <line key={deg} x1="24" y1="9" x2="24" y2="12.8" transform={`rotate(${deg} 24 20)`} strokeWidth="1.8" strokeLinecap="round" />
            ))}
            <circle cx="13" cy="11" r="1.4" />
            <circle cx="35" cy="11" r="1.4" />
            <circle cx="24" cy="31" r="1.4" />
          </g>
        )
      case 'calamansi':
        return (
          <g fill="none" stroke={m.ink} strokeWidth="1.5">
            <circle cx="21" cy="21" r="6.5" fill={m.ink} fillOpacity="0.16" />
            <circle cx="29" cy="22" r="5.5" fill={m.ink} fillOpacity="0.24" />
            <path d="M21 14 C23 10, 29 10, 32 13 C29 16, 24 16, 21 14 Z" fill={m.ink} fillOpacity="0.35" />
          </g>
        )
      case 'ube':
        // Vintage engraved Mayon Volcano!
        return (
          <g fill="none" stroke={m.ink} strokeWidth="1.4" strokeLinejoin="round">
            <path d="M6 29 L21 12 Q24 10 27 12 L42 29 Z" fill={m.ink} fillOpacity="0.18" />
            <path d="M16 18 Q24 20 32 18" strokeOpacity="0.55" />
            <path d="M20 11 C19 8, 25 6, 29 9" strokeWidth="1.1" strokeOpacity="0.65" />
            <line x1="6" y1="29" x2="42" y2="29" strokeWidth="1.6" />
          </g>
        )
      case 'heart':
        return (
          <g fill={m.ink} fillOpacity="0.26" stroke={m.ink} strokeWidth="1.5">
            <path d="M24 29 C14 23, 12 16, 17 13 C20 11.5, 22.8 13, 24 15.5 C25.2 13, 28 11.5, 31 13 C36 16, 34 23, 24 29 Z" />
          </g>
        )
      default:
        // Vintage Philippine jeepney silhouette!
        return (
          <g fill="none" stroke={m.ink} strokeWidth="1.4" strokeLinejoin="round">
            <rect x="9" y="16" width="28" height="10" rx="2" fill={m.ink} fillOpacity="0.16" />
            <path d="M9 16 L13 12 L34 12 L37 16" />
            <rect x="13" y="18" width="6" height="4" />
            <rect x="21" y="18" width="6" height="4" />
            <rect x="29" y="18" width="6" height="4" />
            <circle cx="15" cy="27" r="2.6" fill={m.ink} />
            <circle cx="31" cy="27" r="2.6" fill={m.ink} />
          </g>
        )
    }
  }

  return (
    <div className={`stamp-wrap ${small ? 'small' : ''}`} title={`Vintage stamp: ${stamp.label}`}>
      {showPostmark && (
        <svg className="postmark-svg left" viewBox="0 0 88 46" aria-hidden="true">
          <g fill="none" stroke="#3f4b56" strokeWidth="1.15" opacity="0.5">
            <path d="M0 14 Q14 10 26 14 T46 14" />
            <path d="M0 20 Q14 16 26 20 T46 20" />
            <path d="M0 26 Q14 22 26 26 T46 26" />
            <path d="M0 32 Q14 28 26 32 T46 32" />
            <circle cx="64" cy="23" r="19" />
            <circle cx="64" cy="23" r="15.5" strokeDasharray="2 2" />
          </g>
          <text x="64" y="16" textAnchor="middle" fontSize="4.6" fontFamily="monospace" fill="#3f4b56" opacity="0.68" fontWeight="700">
            MANILA
          </text>
          <text x="64" y="23.5" textAnchor="middle" fontSize="5.4" fontFamily="monospace" fill="#3f4b56" opacity="0.72">
            {line1}
          </text>
          <text x="64" y="31" textAnchor="middle" fontSize="5.1" fontFamily="monospace" fill="#3f4b56" opacity="0.68">
            {line2}
          </text>
        </svg>
      )}
      <div
        className="vintage-stamp"
        style={{ backgroundColor: m.bg, color: m.ink, borderColor: '#ffffff' }}
      >
        <div className="vintage-stamp-inner" style={{ borderColor: m.ink }}>
          <span className="vs-country">PILIPINAS</span>
          <span className="vs-val">{m.value}</span>
          <svg viewBox="0 0 48 36" className="vs-motif" aria-hidden="true">
            {renderMotif()}
          </svg>
          <span className="vs-sub">{m.sub}</span>
        </div>
      </div>
    </div>
  )
}
