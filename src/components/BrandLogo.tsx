import React from 'react'

interface BrandLogoProps {
  compact?: boolean
  showTagline?: boolean
}

/**
 * Hand-drawn distressed rubber-stamp logo for "lutong bahay" —
 * featuring a cute smiling Filipino Leche Flan with dripping caramel
 * peeking out of a tilted stamped envelope in muted blue, orange & slate.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false, showTagline = true }) => {
  if (compact) {
    return (
      <div className="brand-compact">
        <svg viewBox="0 0 80 80" width="38" height="38" aria-hidden="true">
          <rect width="80" height="80" rx="20" fill="#ffffff" stroke="#e2e8ec" strokeWidth="2" />
          <g transform="translate(40 44) rotate(-6)" fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Cute Leche Flan peeking out */}
            <path
              d="M-17 -4 L-12 -22 Q0 -25 12 -22 L17 -4 Z"
              fill="#f8db8c"
              stroke="#36414b"
              strokeWidth="3.2"
            />
            <path
              d="M-12 -22 Q0 -25 12 -22 L13 -16 C9 -14, 7 -18, 4 -15 C1 -12, -2 -17, -6 -14 C-9 -12, -11 -16, -13 -16 Z"
              fill="#c8723a"
              stroke="#36414b"
              strokeWidth="2.4"
            />
            <circle cx="-5.5" cy="-10" r="1.8" fill="#36414b" />
            <circle cx="5.5" cy="-10" r="1.8" fill="#36414b" />
            <path d="M-3 -6.8 Q0 -4.2 3 -6.8" stroke="#36414b" strokeWidth="2.1" />
            {/* Tilted white envelope */}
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
          transform="translate(140 105) rotate(-5)"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Little muted-blue sparkle ticks above the flan */}
          <path d="M-19 -43 L-23 -49" stroke="#6f93a8" strokeWidth="3" opacity="0.85" />
          <path d="M0 -47 L0 -54" stroke="#6f93a8" strokeWidth="3" opacity="0.85" />
          <path d="M19 -43 L23 -49" stroke="#6f93a8" strokeWidth="3" opacity="0.85" />

          {/* Plump golden Leche Flan custard body peeking out of the envelope */}
          <path
            d="M-31 -6 L-22 -37 Q0 -42 22 -37 L31 -6 Z"
            fill="#f7da8a"
            stroke="#34404a"
            strokeWidth="4.6"
          />

          {/* Glossy caramel cap with cute scalloped drips */}
          <path
            d="M-22 -37 Q0 -42 22 -37 L24.5 -27 C20 -24, 17 -29, 13 -24 C9 -18, 5 -26, 0 -23 C-5 -20, -9 -28, -14 -24 C-18 -21, -21 -26, -24.5 -27 Z"
            fill="#c9713b"
            stroke="#34404a"
            strokeWidth="4"
          />
          {/* Subtle caramel shine highlight */}
          <path d="M-13 -35 Q-5 -37 5 -36" stroke="#f5cfb0" strokeWidth="2.8" opacity="0.85" />

          {/* Soft blush cheeks */}
          <ellipse cx="-16" cy="-14" rx="4.2" ry="2.2" fill="#e5976a" opacity="0.65" />
          <ellipse cx="16" cy="-14" rx="4.2" ry="2.2" fill="#e5976a" opacity="0.65" />

          {/* Happy dot eyes & tiny smile */}
          <circle cx="-9" cy="-17.5" r="2.8" fill="#34404a" />
          <circle cx="9" cy="-17.5" r="2.8" fill="#34404a" />
          <path d="M-4.5 -12 Q0 -7.5 4.5 -12" stroke="#34404a" strokeWidth="3" />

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
