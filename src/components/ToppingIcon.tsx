import React from 'react'
import type { DishId, IngredientId } from '../types'

/**
 * Custom illustrated icons matching the exact 3D toy-food garnish & dish models.
 */
export const ToppingIcon: React.FC<{ id: IngredientId | string; size?: number }> = ({ id, size = 36 }) => {
  switch (id) {
    case 'rice':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="36" rx="17" ry="5.5" fill="#d8e0e6" opacity="0.5" />
          <path d="M8 34 C8 19, 15 11, 24 11 C33 11, 40 19, 40 34 Q24 38 8 34 Z" fill="#fbfaf7" stroke="#d5cfc5" strokeWidth="1.5" />
          <g fill="#e4ddd2">
            <ellipse cx="18" cy="20" rx="2.4" ry="1.1" transform="rotate(-18 18 20)" />
            <ellipse cx="27" cy="18" rx="2.4" ry="1.1" transform="rotate(20 27 18)" />
            <ellipse cx="22" cy="26" rx="2.5" ry="1.1" />
            <ellipse cx="31" cy="25" rx="2.3" ry="1.1" transform="rotate(-14 31 25)" />
            <ellipse cx="15" cy="29" rx="2.4" ry="1.1" />
          </g>
        </svg>
      )
    case 'egg-half':
    case 'egg':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="25" rx="13" ry="16" transform="rotate(-18 24 25)" fill="#fdfbf6" stroke="#ddd5c9" strokeWidth="1.5" />
          <circle cx="24" cy="26" r="7.5" fill="#f0b138" />
          <ellipse cx="21.5" cy="23.5" rx="2.5" ry="1.6" fill="#ffd97a" opacity="0.85" />
        </svg>
      )
    case 'egg-sunny':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M10 28 C8 18, 18 12, 27 14 C37 15, 41 24, 37 32 C32 39, 15 39, 10 28 Z" fill="#ffffff" stroke="#e2dcd2" strokeWidth="1.4" />
          <circle cx="25" cy="25" r="7.5" fill="#f59c1e" />
          <ellipse cx="22.5" cy="22.5" rx="2.4" ry="1.5" fill="#ffd478" opacity="0.85" />
        </svg>
      )
    case 'garlic-chips':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g stroke="#b88442" strokeWidth="1.1">
            <ellipse cx="18" cy="22" rx="6.5" ry="4.6" transform="rotate(-22 18 22)" fill="#dfb06a" />
            <ellipse cx="30" cy="21" rx="5.8" ry="4.2" transform="rotate(16 30 21)" fill="#d6a154" />
            <ellipse cx="24" cy="30" rx="6.8" ry="4.6" fill="#e3ba79" />
            <ellipse cx="33" cy="30" rx="4.6" ry="3.3" fill="#dfa962" />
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
        </svg>
      )
    case 'chili-green':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M10 18 C7 14, 7 11, 10 9" fill="none" stroke="#456e2d" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M10 18 C20 15, 32 21, 40 34 C31 35, 16 30, 10 18 Z" fill="#6da14b" />
        </svg>
      )
    case 'chili-rings':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill="none" strokeWidth="3.4">
            <circle cx="17" cy="23" r="4.8" stroke="#d84034" />
            <circle cx="30" cy="21" r="4.6" stroke="#629e44" />
            <circle cx="25" cy="32" r="4.6" stroke="#d84034" />
          </g>
        </svg>
      )
    case 'onion-slices':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill="none" stroke="#a65277" strokeWidth="3.2" strokeLinecap="round">
            <path d="M13 24 A10 10 0 0 1 29 18" />
            <path d="M19 32 A10 10 0 0 1 35 25" />
            <path d="M15 30 A9 9 0 0 1 26 26" stroke="#cf8ba9" />
          </g>
        </svg>
      )
    case 'bay-leaf':
    case 'mint':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M11 36 C11 20, 23 11, 37 11 C37 25, 28 37, 11 36 Z" fill={id === 'mint' ? '#56a050' : '#63804e'} />
          <path d="M12 35 L34 14" stroke="#9ad193" strokeWidth="1.8" strokeLinecap="round" />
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
          </g>
        </svg>
      )
    case 'kangkong':
    case 'pechay':
    case 'cabbage':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M24 38 L24 20" stroke={id === 'pechay' ? '#e1efd2' : '#78ab5e'} strokeWidth="4" strokeLinecap="round" />
          <path d="M24 21 C15 12, 8 15, 11 24 C14 31, 21 28, 24 21 Z" fill={id === 'cabbage' ? '#7ac956' : '#4f8942'} />
          <path d="M24 20 C21 10, 29 7, 34 15 C36 22, 29 25, 24 20 Z" fill={id === 'cabbage' ? '#8ed468' : '#5e994f'} />
          <path d="M24 28 C31 21, 39 23, 37 30 C35 35, 28 33, 24 28 Z" fill="#4b853e" />
        </svg>
      )
    case 'okra':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M10 31 L31 15 C35 12, 39 16, 36 20 L18 35 C14 38, 8 34, 10 31 Z" fill="#5d9c44" />
          <path d="M14 31 L33 17" stroke="#8ec472" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'corn':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <circle cx="24" cy="25" r="14" fill="#f7cf42" stroke="#d9a61e" strokeWidth="1.4" />
          <circle cx="24" cy="25" r="7" fill="#f9f3d8" />
          <g fill="#e6b225" opacity="0.55">
            <circle cx="24" cy="14" r="2.2" />
            <circle cx="34" cy="20" r="2.2" />
            <circle cx="34" cy="30" r="2.2" />
            <circle cx="24" cy="36" r="2.2" />
            <circle cx="14" cy="30" r="2.2" />
            <circle cx="14" cy="20" r="2.2" />
          </g>
        </svg>
      )
    case 'eggplant-slice':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="26" rx="16" ry="12" fill="#5e3370" />
          <ellipse cx="24" cy="24" rx="14.5" ry="10.2" fill="#eae1c7" stroke="#5e3370" strokeWidth="2.2" />
        </svg>
      )
    case 'sitaw':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g stroke="#5a9c46" strokeWidth="4.2" strokeLinecap="round">
            <line x1="10" y1="20" x2="38" y2="17" />
            <line x1="9" y1="26" x2="39" y2="26" />
            <line x1="11" y1="33" x2="37" y2="31" />
          </g>
        </svg>
      )
    case 'shrimp':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M35 32 C39 30, 40 24, 35 19 C30 14, 19 14, 14 21 C11 26, 14 33, 21 34" fill="none" stroke="#e87a5c" strokeWidth="8.5" strokeLinecap="round" />
          <path d="M21 34 L15 39 L16 32 Z" fill="#d96248" />
        </svg>
      )
    case 'tomato-wedge':
    case 'tomato':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M9 29 C11 16, 26 11, 39 20 C35 31, 21 36, 9 29 Z" fill="#da5748" />
          <path d="M13 27 C17 22, 27 19, 34 22 C30 28, 20 31, 13 27 Z" fill="#f0977a" />
        </svg>
      )
    case 'radish':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="27" rx="14" ry="10.5" fill="#e2ddd4" />
          <ellipse cx="24" cy="24" rx="14" ry="10" fill="#fbf9f5" stroke="#dcd6cc" strokeWidth="1.4" />
        </svg>
      )
    case 'bagoong':
    case 'chili-sauce':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="29" rx="16" ry="10" fill="#ffffff" stroke="#8ba8ba" strokeWidth="2.2" />
          <ellipse cx="24" cy="28" rx="12" ry="7" fill={id === 'bagoong' ? '#7a3536' : '#cf402c'} />
        </svg>
      )
    case 'caramel-drip':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M10 27 C10 19, 17 17, 25 18 C32 19, 39 21, 38 28 C37 35, 29 37, 21 36 C13 35, 10 32, 10 27 Z" fill="#8c2b10" />
          <path d="M15 24 C18 20, 23 20, 27 22" fill="none" stroke="#de8f49" strokeWidth="2.6" strokeLinecap="round" opacity="0.6" />
        </svg>
      )
    case 'langka':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill="#f0bf43" stroke="#d1981e" strokeWidth="1.2">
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
            <path d="M12 24 C14 15, 26 14, 29 22 C31 27, 23 32, 17 29" stroke="#e4ddd0" strokeWidth="6" />
            <path d="M12 24 C14 15, 26 14, 29 22 C31 27, 23 32, 17 29" stroke="#ffffff" strokeWidth="3.6" />
          </g>
        </svg>
      )
    case 'ube':
    case 'ice-cream':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <circle cx="24" cy="24" r="12" fill={id === 'ice-cream' ? '#a474ce' : '#8558ad'} />
          <ellipse cx="24" cy="33" rx="13" ry="5" fill={id === 'ice-cream' ? '#9566bf' : '#734799'} />
          <ellipse cx="20" cy="20" rx="3.4" ry="2.2" fill="#cfaee8" opacity="0.65" />
        </svg>
      )
    case 'flan-slice':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M10 26 L36 16 L36 30 L10 34 Z" fill="#f3c556" />
          <path d="M10 26 L36 16 L33 13 L10 22 Z" fill="#9a3412" />
        </svg>
      )
    case 'lumpia':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <rect x="8" y="19" width="32" height="11" rx="5.5" transform="rotate(-14 24 24)" fill="#c98034" stroke="#a66220" strokeWidth="1.4" />
        </svg>
      )
    case 'pinipig':
    case 'peanuts':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill={id === 'pinipig' ? '#e3c782' : '#c99352'}>
            <ellipse cx="17" cy="23" rx="5" ry="3.2" transform="rotate(-20 17 23)" />
            <ellipse cx="29" cy="21" rx="5" ry="3.2" transform="rotate(18 29 21)" />
            <ellipse cx="23" cy="30" rx="5.2" ry="3.4" />
            <ellipse cx="33" cy="30" rx="4" ry="2.8" />
          </g>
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
    // ── Drinks ──
    case 'iced-kape':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M27 8 L24 22" stroke="#d48d5d" strokeWidth="3" strokeLinecap="round" />
          <path d="M14 16 L17 41 L31 41 L34 16 Z" fill="#f7efe3" stroke="#9ab5c5" strokeWidth="1.8" />
          <path d="M15.5 23 L17.3 40 L30.7 40 L32.5 23 Z" fill="#9a623c" />
          <rect x="18" y="18" width="5" height="5" rx="1.2" fill="#e5f2f9" />
          <rect x="25" y="19" width="5" height="5" rx="1.2" fill="#e5f2f9" />
        </svg>
      )
    case 'calamansi-juice':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M20 9 L23 22" stroke="#7ba3b8" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M15 17 L18 41 L30 41 L33 17 Z" fill="#fffdf6" stroke="#9ab5c5" strokeWidth="1.8" />
          <path d="M16 21 L18.2 40 L29.8 40 L32 21 Z" fill="#efd756" />
          <circle cx="33" cy="18" r="5" fill="#6ca13c" />
          <circle cx="33" cy="18" r="3" fill="#f4df68" />
        </svg>
      )
    case 'sago-gulaman':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M26 8 L24 20" stroke="#e8dfd2" strokeWidth="3.6" strokeLinecap="round" />
          <path d="M14 16 L17 41 L31 41 L34 16 Z" fill="#965025" opacity="0.88" stroke="#9ab5c5" strokeWidth="1.8" />
          <circle cx="20" cy="36" r="2.6" fill="#3a1c0e" />
          <circle cx="26" cy="37" r="2.6" fill="#3a1c0e" />
          <circle cx="23" cy="32" r="2.4" fill="#3a1c0e" />
          <circle cx="28" cy="32" r="2.4" fill="#3a1c0e" />
        </svg>
      )
    case 'tsokolate':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M34 22 C40 22, 40 34, 34 34" fill="none" stroke="#f2e3c8" strokeWidth="4" strokeLinecap="round" />
          <rect x="11" y="18" width="24" height="22" rx="6" fill="#f7ecd6" stroke="#d9c6a8" strokeWidth="1.6" />
          <ellipse cx="23" cy="19" rx="11" ry="4" fill="#5b321d" />
          <ellipse cx="23" cy="18" rx="6.5" ry="2.6" fill="#f6e7d4" />
        </svg>
      )
    case 'buko-juice':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M26 7 L24 19" stroke="#d8a666" strokeWidth="3" strokeLinecap="round" />
          <circle cx="24" cy="29" r="13.5" fill="#72a84b" />
          <ellipse cx="24" cy="18" rx="9" ry="4" fill="#faf6ed" />
          <ellipse cx="24" cy="18" rx="4.5" ry="2" fill="#e2eef4" />
        </svg>
      )
    // ── Cozy Table Accessories ──
    case 'potted-plant':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M16 26 L19 41 L29 41 L32 26 Z" fill="#cf7c4e" />
          <rect x="14" y="23" width="20" height="4.5" rx="2" fill="#dc8c5e" />
          <ellipse cx="18" cy="17" rx="5.5" ry="9" transform="rotate(-25 18 17)" fill="#5b9a54" />
          <ellipse cx="30" cy="17" rx="5.5" ry="9" transform="rotate(25 30 17)" fill="#6cb064" />
          <ellipse cx="24" cy="14" rx="5" ry="9" fill="#4f8c49" />
        </svg>
      )
    case 'scented-candle':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M24 8 C28 14, 28 18, 24 20 C20 18, 20 14, 24 8 Z" fill="#ffb84d" />
          <rect x="14" y="22" width="20" height="19" rx="5" fill="#f6eee3" stroke="#d8cab8" strokeWidth="1.6" />
          <ellipse cx="24" cy="23" rx="9" ry="3" fill="#fffaf0" />
        </svg>
      )
    case 'mini-vase':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M24 24 L25 14" stroke="#568e4c" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="25" cy="12" r="5" fill="#ffffff" stroke="#e2e8ec" strokeWidth="1.2" />
          <circle cx="25" cy="12" r="2.2" fill="#f4c44e" />
          <path d="M20 22 L28 22 L31 32 C32 37, 29 41, 24 41 C19 41, 16 37, 17 32 Z" fill="#9ab5c5" />
        </svg>
      )
    case 'cutlery-set':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <rect x="10" y="31" width="28" height="5" rx="2.5" fill="#8ba8ba" />
          <ellipse cx="18" cy="14" rx="4.5" ry="6.5" fill="#cfd6dc" />
          <rect x="16.5" y="20" width="3" height="20" rx="1.5" fill="#cfd6dc" />
          <rect x="28.5" y="18" width="3" height="22" rx="1.5" fill="#cfd6dc" />
          <path d="M26 10 V19 M30 10 V19 M34 10 V19 M26 18 H34" stroke="#cfd6dc" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )
    case 'linen-napkin':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <rect x="12" y="10" width="24" height="28" rx="4" fill="#f8f2e7" stroke="#dfd3c3" strokeWidth="1.6" />
          <rect x="11" y="21" width="26" height="6" rx="2" fill="#d48d5d" />
        </svg>
      )
    case 'ceramic-coaster':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <circle cx="24" cy="24" r="15" fill="#f7f4ee" stroke="#d5cfc5" strokeWidth="1.8" />
          <circle cx="24" cy="24" r="10.5" fill="none" stroke="#8ba8ba" strokeWidth="2.2" />
        </svg>
      )
    case 'woven-coaster':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <circle cx="24" cy="24" r="15.5" fill="#cfa36e" stroke="#a67945" strokeWidth="2" />
          <circle cx="24" cy="24" r="11" fill="none" stroke="#e4c290" strokeWidth="2" strokeDasharray="3 3" />
          <circle cx="24" cy="24" r="6" fill="none" stroke="#a67945" strokeWidth="1.6" strokeDasharray="3 2" />
        </svg>
      )
    case 'salt-pepper':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <rect x="11" y="18" width="11" height="20" rx="4" fill="#faf8f4" stroke="#cfd5da" strokeWidth="1.4" />
          <path d="M11 19 A5.5 5.5 0 0 1 22 19 Z" fill="#8ba8ba" />
          <rect x="26" y="18" width="11" height="20" rx="4" fill="#4a545e" />
          <path d="M26 19 A5.5 5.5 0 0 1 37 19 Z" fill="#d48d5d" />
        </svg>
      )
    case 'soy-cruet':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M14 20 L12 38 L24 38 L22 20 Z" fill="#4a220e" stroke="#b9c8d2" strokeWidth="1.5" />
          <rect x="15.5" y="12" width="5" height="8" rx="2" fill="#c84434" />
          <ellipse cx="33" cy="34" rx="8" ry="4" fill="#ffffff" stroke="#8ba8ba" strokeWidth="1.5" />
          <circle cx="33" cy="31" r="4" fill="#6d9c3c" />
        </svg>
      )
    case 'vintage-radio':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M34 16 L38 7" stroke="#9aa5ad" strokeWidth="2" strokeLinecap="round" />
          <rect x="8" y="16" width="32" height="22" rx="6" fill="#8faec0" />
          <rect x="12" y="21" width="14" height="12" rx="3" fill="#f4ede0" />
          <circle cx="32" cy="27" r="4.5" fill="#e2b86b" />
        </svg>
      )
    case 'polaroid-frame':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <rect x="12" y="8" width="24" height="29" rx="2.5" fill="#ffffff" stroke="#d5dce2" strokeWidth="1.5" />
          <rect x="15" y="11" width="18" height="17" rx="1" fill="#9ab5c5" />
          <circle cx="28" cy="16" r="3" fill="#f2c05c" />
          <rect x="14" y="36" width="20" height="5" rx="2" fill="#c99a6b" />
        </svg>
      )
    case 'malunggay':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M12 34 L36 14" stroke="#5c9448" strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="18" cy="23" rx="4.5" ry="3" fill="#4d8d40" />
          <ellipse cx="26" cy="27" rx="4.5" ry="3" fill="#599a4a" />
          <ellipse cx="25" cy="17" rx="4.5" ry="3" fill="#4d8d40" />
          <ellipse cx="33" cy="21" rx="4.5" ry="3" fill="#599a4a" />
        </svg>
      )
    case 'papaya-wedge':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M10 30 Q24 14 38 30 Q24 38 10 30 Z" fill="#dfecbf" stroke="#5e8f42" strokeWidth="3" />
        </svg>
      )
    case 'ginger-slices':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="18" cy="24" rx="8" ry="5.5" fill="#f4df9b" stroke="#cfa870" strokeWidth="2" />
          <ellipse cx="30" cy="28" rx="7.5" ry="5" fill="#f4df9b" stroke="#cfa870" strokeWidth="2" />
        </svg>
      )
    case 'chicharon':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M11 28 C10 18, 22 14, 31 19 C39 23, 38 34, 26 35 C16 36, 12 33, 11 28 Z" fill="#e0b36a" stroke="#b68038" strokeWidth="1.6" />
          <circle cx="20" cy="24" r="2.2" fill="#f2d294" />
          <circle cx="29" cy="27" r="2.5" fill="#c78e42" />
        </svg>
      )
    case 'cheese-grated':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill="#f4cb4c">
            <rect x="11" y="20" width="14" height="3.6" rx="1.8" transform="rotate(-15 18 22)" />
            <rect x="22" y="18" width="15" height="3.6" rx="1.8" transform="rotate(14 29 20)" />
            <rect x="14" y="28" width="16" height="3.6" rx="1.8" transform="rotate(8 22 30)" />
            <rect x="24" y="30" width="13" height="3.6" rx="1.8" transform="rotate(-12 30 32)" />
          </g>
        </svg>
      )
    case 'bell-pepper-strip':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <rect x="10" y="18" width="22" height="6" rx="3" transform="rotate(-14 21 21)" fill="#d44334" />
          <rect x="16" y="26" width="22" height="6" rx="3" transform="rotate(10 27 29)" fill="#569442" />
        </svg>
      )
    case 'potato-cube':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <rect x="12" y="18" width="13" height="12" rx="3.5" fill="#f0d894" stroke="#cfa964" strokeWidth="1.5" />
          <rect x="23" y="23" width="13" height="12" rx="3.5" fill="#ebd082" stroke="#cfa964" strokeWidth="1.5" />
        </svg>
      )
    case 'pandan-jelly':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <rect x="12" y="16" width="12" height="12" rx="3" fill="#4ba65c" />
          <rect x="25" y="19" width="11" height="11" rx="3" fill="#5db86e" />
          <rect x="18" y="27" width="11" height="11" rx="3" fill="#3f944f" />
        </svg>
      )
    case 'buko-strips':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <g fill="none" stroke="#f2f4ec" strokeWidth="4.2" strokeLinecap="round">
            <path d="M12 22 Q24 14 36 22" />
            <path d="M14 30 Q24 23 35 31" />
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

/** Crisp illustrated dish icons for all 8 Filipino classics. */
export const DishIcon: React.FC<{ id: DishId; size?: number }> = ({ id, size = 38 }) => {
  switch (id) {
    case 'adobo':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="28" rx="19" ry="12" fill="#ffffff" stroke="#8ba8ba" strokeWidth="2" />
          <ellipse cx="24" cy="28" rx="13" ry="7.8" fill="#5e2c14" />
          <path d="M13 26 C13 18, 22 15, 25 24 Z" fill="#fbf9f4" stroke="#e2dcd1" strokeWidth="1" />
          <ellipse cx="29" cy="25" rx="7" ry="4.8" transform="rotate(-12 29 25)" fill="#a15d30" />
          <ellipse cx="18" cy="31" rx="3.4" ry="2.6" fill="#fcfaf5" />
          <circle cx="18" cy="31" r="1.6" fill="#f0b138" />
        </svg>
      )
    case 'sinigang':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M7 22 C8 36, 15 41, 24 41 C33 41, 40 36, 41 22 Z" fill="#ffffff" stroke="#8ba8ba" strokeWidth="2" />
          <ellipse cx="24" cy="22" rx="17" ry="7.5" fill="#d89b4b" stroke="#ffffff" strokeWidth="2" />
          <circle cx="18" cy="21" r="3.4" fill="#df5b48" />
          <ellipse cx="28" cy="20" rx="3.6" ry="2.4" fill="#fbf8f2" />
          <path d="M20 25 C22 19, 28 19, 29 24" fill="#599148" />
        </svg>
      )
    case 'leche-flan':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="34" rx="19" ry="8" fill="#3e4d5c" />
          <path d="M13 16 L10 32 C10 36, 38 36, 38 32 L35 16 Z" fill="#f5d178" />
          <ellipse cx="24" cy="16" rx="11" ry="4.8" fill="#82200a" />
          <path d="M15 17 C15 24, 18 25, 18 19 M28 18 C28 28, 32 28, 32 18" stroke="#82200a" strokeWidth="3.2" strokeLinecap="round" fill="none" />
        </svg>
      )
    case 'halo-halo':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M14 17 L17 40 L31 40 L34 17 Z" fill="#eef5f9" stroke="#8ba8ba" strokeWidth="1.8" />
          <rect x="17" y="33" width="14" height="5" fill="#8c2e2d" rx="1" />
          <rect x="16" y="28" width="16" height="5" fill="#6cb85b" rx="1" />
          <path d="M14 19 C15 12, 33 12, 34 19 Z" fill="#ffffff" />
          <circle cx="24" cy="12" r="6" fill="#9a68c4" />
          <path d="M29 14 L34 6" stroke="#b8c2ca" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )
    case 'bulalo':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M7 22 C8 36, 15 41, 24 41 C33 41, 40 36, 41 22 Z" fill="#faf6ee" stroke="#8ba8ba" strokeWidth="2" />
          <ellipse cx="24" cy="22" rx="17" ry="7.5" fill="#dec07c" stroke="#faf6ee" strokeWidth="2" />
          <ellipse cx="20" cy="22" rx="6.5" ry="4.5" fill="#7a4b32" />
          <ellipse cx="20" cy="22" rx="3" ry="2" fill="#f5eee2" />
          <circle cx="31" cy="21" r="4.5" fill="#f7cf42" />
          <path d="M12 21 C12 15, 19 15, 20 20" fill="#6cc04a" />
        </svg>
      )
    case 'kare-kare':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M6 22 C7 36, 14 40, 22 40 C30 40, 37 36, 38 22 Z" fill="#ffffff" stroke="#d48d5d" strokeWidth="2" />
          <ellipse cx="22" cy="22" rx="15" ry="7" fill="#d47b2c" stroke="#ffffff" strokeWidth="1.8" />
          <ellipse cx="18" cy="21" rx="4.5" ry="3.2" fill="#8c4f2b" />
          <ellipse cx="27" cy="23" rx="4" ry="2.6" fill="#5e3370" />
          <ellipse cx="38" cy="34" rx="7" ry="4.5" fill="#ffffff" stroke="#8ba8ba" strokeWidth="1.5" />
          <ellipse cx="38" cy="34" rx="4.5" ry="2.6" fill="#7a3536" />
        </svg>
      )
    case 'lumpia':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="30" rx="19" ry="11" fill="#ffffff" stroke="#8ba8ba" strokeWidth="2" />
          <rect x="11" y="20" width="22" height="6.5" rx="3.2" transform="rotate(-10 22 23)" fill="#c98034" />
          <rect x="12" y="26" width="22" height="6.5" rx="3.2" transform="rotate(-6 23 29)" fill="#d68f40" />
          <circle cx="35" cy="31" r="5" fill="#cf402c" stroke="#ffffff" strokeWidth="1.6" />
        </svg>
      )
    case 'sisig':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="28" rx="20" ry="12" fill="#c98f5c" />
          <ellipse cx="24" cy="27" rx="17" ry="9.5" fill="#2d3136" />
          <ellipse cx="24" cy="26" rx="13" ry="6.5" fill="#874824" />
          <ellipse cx="24" cy="25" rx="6.5" ry="4.5" fill="#ffffff" />
          <circle cx="24" cy="25" r="2.8" fill="#f59c1e" />
        </svg>
      )
    case 'tinola':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M7 22 C8 36, 15 41, 24 41 C33 41, 40 36, 41 22 Z" fill="#faf8f4" stroke="#6c9157" strokeWidth="2" />
          <ellipse cx="24" cy="22" rx="17" ry="7.5" fill="#dec984" stroke="#faf8f4" strokeWidth="2" />
          <ellipse cx="20" cy="22" rx="6" ry="3.8" fill="#b88454" />
          <path d="M26 20 Q32 16 34 22 Z" fill="#dfecbf" />
          <circle cx="15" cy="24" r="2.6" fill="#4d8d40" />
        </svg>
      )
    case 'arroz-caldo':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M7 22 C8 36, 15 41, 24 41 C33 41, 40 36, 41 22 Z" fill="#ffffff" stroke="#d48d5d" strokeWidth="2" />
          <ellipse cx="24" cy="22" rx="17" ry="7.5" fill="#e6c56c" stroke="#ffffff" strokeWidth="2" />
          <ellipse cx="19" cy="22" rx="5" ry="3.4" fill="#ffffff" />
          <circle cx="19" cy="22" r="2.2" fill="#f0b138" />
          <circle cx="29" cy="21" r="2" fill="#c98c3c" />
          <circle cx="31" cy="24" r="1.8" fill="#5da346" />
        </svg>
      )
    case 'bicol-express':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="28" rx="19" ry="12" fill="#ffffff" stroke="#8ba8ba" strokeWidth="2" />
          <ellipse cx="24" cy="28" rx="13.5" ry="8" fill="#ebd2a0" />
          <rect x="16" y="23" width="8" height="6" rx="2.5" fill="#8b4d2a" />
          <rect x="25" y="25" width="8" height="6" rx="2.5" fill="#9c5934" />
          <path d="M18 22 Q26 20 33 24" stroke="#5da346" strokeWidth="2.8" strokeLinecap="round" fill="none" />
          <circle cx="23" cy="28" r="2" fill="#dc3b30" />
        </svg>
      )
    case 'caldereta':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M7 22 C8 36, 15 41, 24 41 C33 41, 40 36, 41 22 Z" fill="#ffffff" stroke="#c44b2d" strokeWidth="2" />
          <ellipse cx="24" cy="22" rx="17" ry="7.5" fill="#b63c20" stroke="#ffffff" strokeWidth="2" />
          <rect x="16" y="19" width="7" height="5.5" rx="2" fill="#6b361e" />
          <rect x="26" y="19" width="6" height="5" rx="2" fill="#f0d894" />
          <path d="M19 25 L29 24" stroke="#f4cb4c" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      )
    case 'tapsilog':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="28" rx="19" ry="12" fill="#ffffff" stroke="#8ba8ba" strokeWidth="2" />
          <path d="M11 26 C11 19, 21 17, 23 25 Z" fill="#faf2d8" stroke="#dfd5be" strokeWidth="1" />
          <rect x="24" y="21" width="12" height="5" rx="2" fill="#5c2c18" />
          <rect x="25" y="27" width="11" height="4.5" rx="2" fill="#6d351d" />
          <ellipse cx="17" cy="31" rx="5.5" ry="4" fill="#ffffff" stroke="#e2dcd2" strokeWidth="1" />
          <circle cx="17" cy="31" r="2.2" fill="#f59c1e" />
        </svg>
      )
    case 'tortang-talong':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="28" rx="19" ry="12" fill="#ffffff" stroke="#8ba8ba" strokeWidth="2" />
          <ellipse cx="22" cy="28" rx="11" ry="6.2" fill="#d99f42" />
          <path d="M33 28 L39 27" stroke="#4c7636" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="16" cy="33" r="4" fill="#cf402c" />
        </svg>
      )
    case 'pancit-canton':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="28" rx="19" ry="12" fill="#ffffff" stroke="#8ba8ba" strokeWidth="2" />
          <ellipse cx="23" cy="27" rx="13" ry="7.5" fill="#e6b858" />
          <path d="M14 27 Q23 22 32 27 M16 30 Q24 26 31 30" stroke="#c28e34" strokeWidth="2" fill="none" />
          <circle cx="29" cy="25" r="3.4" fill="#f07c5a" />
          <circle cx="36" cy="31" r="3.5" fill="#6da03b" />
        </svg>
      )
    case 'palabok':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="28" rx="19" ry="12" fill="#ffffff" stroke="#d48d5d" strokeWidth="2" />
          <ellipse cx="24" cy="27" rx="13.5" ry="8" fill="#df6b1d" />
          <ellipse cx="18" cy="27" rx="4" ry="2.8" fill="#ffffff" />
          <circle cx="18" cy="27" r="1.8" fill="#f0b138" />
          <circle cx="29" cy="26" r="3.2" fill="#f07c5a" />
          <circle cx="24" cy="31" r="2.6" fill="#e0b36a" />
        </svg>
      )
    case 'turon':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <ellipse cx="24" cy="30" rx="19" ry="11" fill="#ffffff" stroke="#d48d5d" strokeWidth="2" />
          <rect x="11" y="20" width="25" height="7" rx="3.5" transform="rotate(-10 23 23)" fill="#b86b24" />
          <rect x="12" y="27" width="25" height="7" rx="3.5" transform="rotate(-5 24 30)" fill="#c97a2c" />
          <path d="M16 20 L18 28 M25 19 L27 27" stroke="#7d2c0b" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )
    case 'buko-pandan':
      return (
        <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">
          <path d="M8 22 C9 36, 15 41, 24 41 C33 41, 39 36, 40 22 Z" fill="#ffffff" stroke="#579c5b" strokeWidth="2" />
          <ellipse cx="24" cy="22" rx="16" ry="7.2" fill="#e6f2df" stroke="#ffffff" strokeWidth="2" />
          <rect x="15" y="19" width="6" height="5" rx="1.5" fill="#4ba65c" />
          <rect x="27" y="20" width="6" height="5" rx="1.5" fill="#5db86e" />
          <circle cx="24" cy="20" r="4" fill="#a474ce" />
        </svg>
      )
  }
}
