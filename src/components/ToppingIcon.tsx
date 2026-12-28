import React from 'react'

/**
 * Custom illustrated icons matching the exact 3D garnish models
 * used on Adobo, Sinigang, and Leche Flan plates — no mismatched emojis!
 */
export const ToppingIcon: React.FC<{ id: string; size?: number }> = ({ id, size = 38 }) => {
  switch (id) {
    case 'rice':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="36" rx="17" ry="6" fill="#d8e0e6" opacity="0.55" />
          <path d="M8 34 C8 19, 15 11, 24 11 C33 11, 40 19, 40 34 Q24 38 8 34 Z" fill="#fbfaf7" stroke="#d5cfc5" strokeWidth="1.5" />
          <g fill="#e4ddd2">
            <ellipse cx="18" cy="20" rx="2.4" ry="1.1" transform="rotate(-18 18 20)" />
            <ellipse cx="27" cy="18" rx="2.4" ry="1.1" transform="rotate(20 27 18)" />
            <ellipse cx="22" cy="26" rx="2.5" ry="1.1" transform="rotate(8 22 26)" />
            <ellipse cx="31" cy="25" rx="2.3" ry="1.1" transform="rotate(-14 31 25)" />
            <ellipse cx="15" cy="29" rx="2.4" ry="1.1" transform="rotate(14 15 29)" />
            <ellipse cx="26" cy="31" rx="2.5" ry="1.1" transform="rotate(-6 26 31)" />
          </g>
        </svg>
      )
    case 'egg':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="35" rx="14" ry="5" fill="#d1d9df" opacity="0.5" />
          <ellipse cx="24" cy="25" rx="13" ry="16" transform="rotate(-18 24 25)" fill="#fdfbf6" stroke="#ddd5c9" strokeWidth="1.5" />
          <circle cx="24" cy="26" r="7.5" fill="#f0b138" />
          <ellipse cx="21.5" cy="23.5" rx="2.5" ry="1.6" fill="#ffd97a" opacity="0.85" />
        </svg>
      )
    case 'fried-garlic':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g stroke="#b88442" strokeWidth="1.2">
            <ellipse cx="18" cy="22" rx="6.5" ry="4.6" transform="rotate(-22 18 22)" fill="#dfb06a" />
            <ellipse cx="30" cy="21" rx="5.8" ry="4.2" transform="rotate(16 30 21)" fill="#d6a154" />
            <ellipse cx="24" cy="30" rx="6.8" ry="4.6" transform="rotate(6 24 30)" fill="#e3ba79" />
            <ellipse cx="16" cy="31" rx="4.5" ry="3.2" transform="rotate(-10 16 31)" fill="#cfa058" />
            <ellipse cx="33" cy="30" rx="4.6" ry="3.3" transform="rotate(26 33 30)" fill="#dfa962" />
          </g>
        </svg>
      )
    case 'scallions':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill="none" strokeWidth="3.2">
            <circle cx="17" cy="22" r="4.8" stroke="#5d9448" />
            <circle cx="30" cy="21" r="4.4" stroke="#75ab5a" />
            <circle cx="24" cy="31" r="5" stroke="#4f833c" />
            <circle cx="33" cy="31" r="3.6" stroke="#6aa04f" />
          </g>
        </svg>
      )
    case 'chili':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M12 20 C8 16, 8 12, 11 10" fill="none" stroke="#587b3c" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M12 20 C19 16, 30 21, 38 32 C30 34, 17 31, 12 20 Z" fill="#cf4638" />
          <path d="M16 21 C22 20, 29 24, 33 29" fill="none" stroke="#ec8274" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
        </svg>
      )
    case 'chili-green':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M10 18 C7 14, 7 11, 10 9" fill="none" stroke="#456e2d" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10 18 C20 15, 32 21, 40 34 C31 35, 16 30, 10 18 Z" fill="#6da14b" />
          <path d="M15 20 C22 20, 29 24, 34 30" fill="none" stroke="#a4cc82" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
        </svg>
      )
    case 'bay-leaf':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M11 36 C11 20, 23 11, 37 11 C37 25, 28 37, 11 36 Z" fill="#63804e" />
          <path d="M12 35 L34 14" stroke="#93ac7e" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M19 28 L17 22 M25 22 L23 17 M23 24 L29 26" stroke="#85a071" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      )
    case 'calamansi':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M8 25 C8 35, 16 40, 24 40 C32 40, 40 35, 40 25 Z" fill="#6b963a" />
          <ellipse cx="24" cy="24" rx="16" ry="8.5" fill="#77a344" />
          <ellipse cx="24" cy="23.5" rx="13.5" ry="6.5" fill="#f3da62" />
          <g stroke="#fff5c0" strokeWidth="1.2">
            <line x1="24" y1="17" x2="24" y2="30" />
            <line x1="12" y1="23.5" x2="36" y2="23.5" />
            <line x1="16" y1="18.8" x2="32" y2="28.2" />
            <line x1="32" y1="18.8" x2="16" y2="28.2" />
          </g>
        </svg>
      )
    case 'kangkong':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M24 38 C24 30, 24 25, 24 19" stroke="#78ab5e" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M24 20 C17 12, 9 13, 10 21 C12 27, 20 26, 24 20 Z" fill="#4f8942" />
          <path d="M24 19 C22 10, 28 7, 32 13 C34 18, 28 23, 24 19 Z" fill="#5e994f" />
          <path d="M24 27 C31 20, 39 22, 37 29 C35 34, 28 32, 24 27 Z" fill="#48803c" />
        </svg>
      )
    case 'shrimp':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M35 32 C39 30, 40 24, 35 19 C30 14, 19 14, 14 21 C11 26, 14 33, 21 34" fill="none" stroke="#e47c60" strokeWidth="8.5" strokeLinecap="round" />
          <path d="M21 34 L15 39 L16 32 Z" fill="#d96248" />
          <g stroke="#f6c5b3" strokeWidth="1.5" strokeLinecap="round">
            <path d="M20 18 L22 22" />
            <path d="M27 17 L27 21" />
            <path d="M33 21 L30 24" />
          </g>
          <circle cx="35" cy="27" r="1.4" fill="#2c2a2a" />
        </svg>
      )
    case 'tomato':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M9 29 C11 16, 26 11, 39 20 C35 31, 21 36, 9 29 Z" fill="#da5748" />
          <path d="M13 27 C17 22, 27 19, 34 22 C30 28, 20 31, 13 27 Z" fill="#f0977a" />
          <g fill="#f7e2a0">
            <ellipse cx="20" cy="25" rx="1.6" ry="1" transform="rotate(-18 20 25)" />
            <ellipse cx="26" cy="24" rx="1.6" ry="1" transform="rotate(14 26 24)" />
          </g>
        </svg>
      )
    case 'radish':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="28" rx="14" ry="10.5" fill="#e2ddd4" />
          <ellipse cx="24" cy="24" rx="14" ry="10" fill="#fbf9f5" stroke="#dcd6cc" strokeWidth="1.4" />
          <ellipse cx="24" cy="24" rx="9" ry="6" fill="none" stroke="#eeeae3" strokeWidth="1.5" />
        </svg>
      )
    case 'caramel-drip':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M10 27 C10 19, 17 17, 25 18 C32 19, 39 21, 38 28 C37 35, 29 37, 21 36 C13 35, 10 32, 10 27 Z" fill="#aa5519" />
          <path d="M14 24 C17 20, 23 20, 27 22" fill="none" stroke="#e39d52" strokeWidth="3" strokeLinecap="round" opacity="0.6" />
          <circle cx="32" cy="28" r="2.2" fill="#d9873d" opacity="0.55" />
        </svg>
      )
    case 'langka':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill="#f0bf43" stroke="#d1981e" strokeWidth="1.2" strokeLinecap="round">
            <rect x="10" y="16" width="24" height="5.8" rx="2.9" transform="rotate(-14 22 19)" />
            <rect x="14" y="23" width="25" height="5.8" rx="2.9" transform="rotate(9 26 26)" />
            <rect x="11" y="30" width="22" height="5.4" rx="2.7" transform="rotate(-6 22 32)" />
          </g>
        </svg>
      )
    case 'macapuno':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill="none" strokeLinecap="round">
            <path d="M12 24 C14 15, 26 14, 29 22 C31 27, 23 32, 17 29" stroke="#e8e2d7" strokeWidth="6" />
            <path d="M12 24 C14 15, 26 14, 29 22 C31 27, 23 32, 17 29" stroke="#ffffff" strokeWidth="3.6" />
            <path d="M21 31 C25 24, 34 25, 36 31 C37 35, 31 38, 26 36" stroke="#e4ddd0" strokeWidth="5.4" />
            <path d="M21 31 C25 24, 34 25, 36 31 C37 35, 31 38, 26 36" stroke="#ffffff" strokeWidth="3.2" />
          </g>
        </svg>
      )
    case 'ube-dollop':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M12 32 C12 26, 36 26, 36 32 C36 37, 12 37, 12 32 Z" fill="#8158a6" />
          <path d="M15 26 C15 20, 33 20, 33 26 C33 30, 15 30, 15 26 Z" fill="#956cb8" />
          <path d="M19 20 C20 14, 25 11, 27 10 C26 14, 30 16, 29 20 Z" fill="#ab86ca" />
        </svg>
      )
    case 'cherry':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M22 25 C22 15, 27 10, 34 10" fill="none" stroke="#5a8540" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="22" cy="30" r="10.5" fill="#cf3d47" />
          <ellipse cx="18.5" cy="26" rx="3.4" ry="2.2" transform="rotate(-24 18.5 26)" fill="#f39aa0" opacity="0.8" />
        </svg>
      )
    case 'mint':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M10 35 C12 19, 25 10, 38 11 C36 26, 25 36, 10 35 Z" fill="#599f54" />
          <path d="M11 34 L35 14" stroke="#9ad193" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )
    case 'gold-sprinkle':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill="#f2c64b" stroke="#cf9a24" strokeWidth="0.9">
            <path d="M24 11 L26.5 18.5 L34 21 L26.5 23.5 L24 31 L21.5 23.5 L14 21 L21.5 18.5 Z" />
            <path d="M35 28 L36.3 31.7 L40 33 L36.3 34.3 L35 38 L33.7 34.3 L30 33 L33.7 31.7 Z" fill="#f7da7d" />
            <path d="M14 29 L15 32 L18 33 L15 34 L14 37 L13 34 L10 33 L13 32 Z" fill="#f7da7d" />
          </g>
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <circle cx="24" cy="24" r="10" fill="#d48d5d" />
        </svg>
      )
  }
}

/** Crisp illustrated dish icons for Menu & Header matching the 3D dishes */
export const DishIcon: React.FC<{ id: 'adobo' | 'sinigang' | 'leche-flan'; size?: number }> = ({
  id,
  size = 38,
}) => {
  if (id === 'adobo') {
    return (
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
        <ellipse cx="24" cy="28" rx="19" ry="12" fill="#f8f6f2" stroke="#9ab5c5" strokeWidth="2.2" />
        <ellipse cx="24" cy="28" rx="13" ry="7.8" fill="#6a361a" />
        <path d="M13 26 C13 18, 22 15, 25 24 Z" fill="#fbf9f4" stroke="#e2dcd1" strokeWidth="1" />
        <ellipse cx="29" cy="25" rx="7" ry="4.8" transform="rotate(-12 29 25)" fill="#a15d30" />
        <ellipse cx="26" cy="31" rx="5.5" ry="3.8" fill="#8b4b22" />
        <ellipse cx="18" cy="31" rx="3.4" ry="2.6" fill="#fcfaf5" />
        <circle cx="18" cy="31" r="1.6" fill="#f0b138" />
      </svg>
    )
  }
  if (id === 'sinigang') {
    return (
      <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
        <path d="M7 22 C8 36, 15 41, 24 41 C33 41, 40 36, 41 22 Z" fill="#f9f7f3" stroke="#9ab5c5" strokeWidth="2" />
        <ellipse cx="24" cy="22" rx="17" ry="7.5" fill="#d99f54" stroke="#f9f7f3" strokeWidth="2" />
        <circle cx="18" cy="21" r="3.4" fill="#df5b48" />
        <ellipse cx="28" cy="20" rx="3.6" ry="2.4" fill="#fbf8f2" />
        <path d="M20 25 C22 19, 28 19, 29 24" fill="#599148" />
        <path d="M14 14 C13 10, 15 8, 14 5 M24 12 C23 8, 25 6, 24 3 M34 14 C33 10, 35 8, 34 5" stroke="#8aa9bc" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.65" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
      <ellipse cx="24" cy="32" rx="19" ry="9" fill="#f8f6f2" stroke="#9ab5c5" strokeWidth="2" />
      <ellipse cx="24" cy="31" rx="14.5" ry="6.2" fill="#a85217" />
      <path d="M12 22 L10 30 C10 34, 38 34, 38 30 L36 22 Z" fill="#f2c14e" />
      <ellipse cx="24" cy="21" rx="12.2" ry="5.5" fill="#b35c1a" />
      <ellipse cx="20" cy="19.5" rx="3.8" ry="1.6" fill="#e8a15d" opacity="0.65" />
    </svg>
  )
}
