import React from 'react'

interface BrandLogoProps {
  compact?: boolean
  showTagline?: boolean
}

/**
 * Hand-drawn distressed rubber-stamp logo honoring Loaf Letters'
 * arched wordmark + smiling bread-in-envelope mascot — reimagined
 * as a steaming little Filipino rice bowl peeking out of a letter!
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, showTagline = true }) => {
  if (compact) {
    return (
      <div className="brand-compact">
        <svg viewBox="0 0 80 80" width="38" height="38" aria-hidden="true">
          <rect width="80" height="80" rx="20" fill="#fffefd" stroke="#eae3d9" strokeWidth="2" />
          <g
            transform="translate(40 43) rotate(-6)"
            fill="none"
            stroke="#4a3327"
            strokeWidth="3.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M-16 -4 C-18 -18, 18 -18, 16 -4" fill="#fffefd" />
            <circle cx="-5.5" cy="-10" r="1.9" fill="#4a3327" stroke="none" />
            <circle cx="5.5" cy="-10" r="1.9" fill="#4a3327" stroke="none" />
            <path d="M-3 -6.8 Q0 -4.2 3 -6.8" strokeWidth="2.4" />
            <rect x="-22" y="-4" width="44" height="29" rx="7" fill="#fffefd" />
            <path d="M-20 -1 L0 13 L20 -1" />
          </g>
        </svg>
        <span className="brand-compact-text">kusina letters</span>
      </div>
    )
  }

  return (
    <div className="brand-hero" aria-label="kusina letters">
      <svg viewBox="0 0 260 154" width="236" height="140" className="brand-hero-svg">
        <defs>
          <path id="kusina-arc" d="M 38 78 A 94 74 0 0 1 222 78" />
          {/* Subtle rubber-stamp distress filter */}
          <filter id="stamp-ink" x="-5%" y="-5%" width="110%" height="110%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="noise" />
            <feColorMatrix
              in="noise"
              type="matrix"
              values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.25 0.78"
              result="mask"
            />
            <feComposite in="SourceGraphic" in2="mask" operator="in" />
          </filter>
        </defs>

        <text className="brand-arc-text" textAnchor="middle">
          <textPath href="#kusina-arc" startOffset="50%">
            kusina letters
          </textPath>
        </text>

        <g
          filter="url(#stamp-ink)"
          transform="translate(130 98) rotate(-6)"
          fill="none"
          stroke="#4a3327"
          strokeWidth="4.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Steam curls */}
          <path d="M-11 -35 C-14 -42, -9 -47, -11 -52" strokeWidth="2.8" opacity="0.7" />
          <path d="M1 -38 C-2 -45, 3 -50, 1 -55" strokeWidth="2.8" opacity="0.7" />
          <path d="M13 -34 C10 -41, 15 -45, 13 -50" strokeWidth="2.8" opacity="0.7" />

          {/* Plump rice bowl dome peeking out */}
          <path d="M-27 -7 C-29 -32, 29 -32, 27 -7" fill="#fffdf9" />
          {/* Cute dot eyes & smile */}
          <circle cx="-9" cy="-18" r="2.7" fill="#4a3327" stroke="none" />
          <circle cx="9" cy="-18" r="2.7" fill="#4a3327" stroke="none" />
          <path d="M-5 -12.5 Q0 -7.5 5 -12.5" strokeWidth="3" />

          {/* Stamped tilted envelope */}
          <rect x="-38" y="-7" width="76" height="48" rx="11" fill="#fffdf9" />
          <path d="M-36 -3 L0 21 L36 -3" />
        </g>
      </svg>
      {showTagline && <p className="brand-tagline">Chop, simmer, &amp; write a note.</p>}
    </div>
  )
}
