import React from 'react'

interface BrandLogoProps {
  compact?: boolean
  showTagline?: boolean
}

/**
 * Hand-drawn distressed rubber-stamp logo for "lutong bahay" —
 * featuring a smiling, steaming Filipino clay palayok pot
 * peeking out of a tilted stamped envelope in muted blue, orange & slate.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, showTagline = true }) => {
  if (compact) {
    return (
      <div className="brand-compact">
        <svg viewBox="0 0 80 80" width="38" height="38" aria-hidden="true">
          <rect width="80" height="80" rx="20" fill="#ffffff" stroke="#e2e8ec" strokeWidth="2" />
          <g transform="translate(40 44) rotate(-6)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-7 -22 C-9 -27, -5 -30, -7 -33" stroke="#6f93a8" strokeWidth="2.4" opacity="0.8" />
            <path d="M4 -24 C2 -29, 6 -32, 4 -35" stroke="#6f93a8" strokeWidth="2.4" opacity="0.8" />
            <path d="M-16 -8 C-20 -8, -21 -15, -15 -16" stroke="#c87743" strokeWidth="3" />
            <path d="M16 -8 C20 -8, 21 -15, 15 -16" stroke="#c87743" strokeWidth="3" />
            <path d="M-16 -4 C-18 -17, -12 -21, 0 -21 C12 -21, 18 -17, 16 -4 Z" fill="#f3dfc9" stroke="#36414b" strokeWidth="3.2" />
            <circle cx="-5.5" cy="-10" r="1.8" fill="#36414b" />
            <circle cx="5.5" cy="-10" r="1.8" fill="#36414b" />
            <path d="M-3 -6.5 Q0 -4 3 -6.5" stroke="#36414b" strokeWidth="2.2" />
            <rect x="-22" y="-4" width="44" height="29" rx="7" fill="#ffffff" stroke="#36414b" strokeWidth="3.4" />
            <path d="M-20 -1 L0 13 L20 -1" stroke="#6f93a8" strokeWidth="3" />
          </g>
        </svg>
        <span className="brand-compact-text">lutong bahay</span>
      </div>
    )
  }

  return (
    <div className="brand-hero" aria-label="lutong bahay">
      <svg viewBox="0 0 280 162" width="256" height="148" className="brand-hero-svg">
        <defs>
          <path id="lutong-arc" d="M 38 82 A 104 78 0 0 1 242 82" />
          <filter id="stamp-ink" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.88" numOctaves="2" seed="11" result="noise" />
            <feColorMatrix
              in="noise"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.2 0.84"
              result="mask"
            />
            <feComposite in="SourceGraphic" in2="mask" operator="in" />
          </filter>
        </defs>

        <text className="brand-arc-text" textAnchor="middle">
          <textPath href="#lutong-arc" startOffset="50%">
            lutong bahay
          </textPath>
        </text>

        <g
          filter="url(#stamp-ink)"
          transform="translate(140 103) rotate(-5)"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Rising muted-blue steam curls */}
          <path d="M-12 -39 C-15 -46, -10 -51, -12 -56" stroke="#6f93a8" strokeWidth="3" opacity="0.85" />
          <path d="M1 -42 C-2 -49, 3 -54, 1 -59" stroke="#6f93a8" strokeWidth="3" opacity="0.85" />
          <path d="M14 -38 C11 -45, 16 -50, 14 -55" stroke="#6f93a8" strokeWidth="3" opacity="0.85" />

          {/* Two cute palayok lug-ear handles */}
          <path d="M-29 -13 C-36 -13, -38 -25, -27 -27" stroke="#c87743" strokeWidth="4.6" />
          <path d="M29 -13 C36 -13, 38 -25, 27 -27" stroke="#c87743" strokeWidth="4.6" />

          {/* Warm terracotta-glazed clay palayok pot peeking out */}
          <path
            d="M-28 -6 C-33 -28, -22 -36, 0 -36 C22 -36, 33 -28, 28 -6 Z"
            fill="#f2dbc4"
            stroke="#34404a"
            strokeWidth="4.6"
          />
          {/* Subtle terracotta belly blush & rim */}
          <path d="M-25 -29 Q0 -25 25 -29" stroke="#c87743" strokeWidth="3.6" />
          <ellipse cx="-16" cy="-14" rx="4.2" ry="2.2" fill="#e59f72" opacity="0.65" />
          <ellipse cx="16" cy="-14" rx="4.2" ry="2.2" fill="#e59f72" opacity="0.65" />

          {/* Happy dot eyes & smile */}
          <circle cx="-9" cy="-18" r="2.8" fill="#34404a" />
          <circle cx="9" cy="-18" r="2.8" fill="#34404a" />
          <path d="M-5 -12.5 Q0 -7.5 5 -12.5" stroke="#34404a" strokeWidth="3" />

          {/* Crisp tilted white envelope with muted blue fold */}
          <rect x="-40" y="-6" width="80" height="48" rx="11" fill="#ffffff" stroke="#34404a" strokeWidth="4.6" />
          <path d="M-38 -2 L0 21 L38 -2" stroke="#6f93a8" strokeWidth="4.2" />
          {/* Tiny muted-orange wax seal dot */}
          <circle cx="0" cy="20" r="5.5" fill="#d48d5d" stroke="#34404a" strokeWidth="2.4" />
        </g>
      </svg>
      {showTagline && <p className="brand-tagline">Chop, simmer, &amp; write a note.</p>}
    </div>
  )
}
