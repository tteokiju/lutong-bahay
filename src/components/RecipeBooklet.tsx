import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpen, ChevronLeft, ChevronRight, Users, Utensils } from 'lucide-react'
import type { DishDef, StepIllustrationKind } from '../types'
import { sfx } from '../audio/soundEngine'
import './RecipeBooklet.css'

interface RecipeBookletProps {
  dish: DishDef
  activeStepIndex: number
  isOpen: boolean
  onCloseToTable: () => void
  onReopen: () => void
}

const STEPS_PER_SPREAD = 3

/** Hand-drawn ink sketch SVG illustrations paired with each step on the handwritten right page. */
const StepSketch: React.FC<{ kind: StepIllustrationKind }> = ({ kind }) => {
  const stroke = '#4a3d33'
  const accent = '#c8723a'
  const blue = '#5f87a0'

  switch (kind) {
    case 'chop':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <rect x="6" y="29" width="44" height="9" rx="3" fill="#f2e2ca" stroke={stroke} strokeWidth="1.7" />
          <path d="M16 25 C17 18, 25 18, 26 25 Z" fill="#e89a5a" stroke={stroke} strokeWidth="1.6" />
          <path d="M30 10 L48 16 L46 21 L28 18 Z" fill="#dce5eb" stroke={stroke} strokeWidth="1.7" strokeLinejoin="round" />
          <path d="M28 18 L18 22" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M22 12 L22 16 M27 11 L25 15" stroke={accent} strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      )
    case 'sear':
    case 'sizzle':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <ellipse cx="25" cy="27" rx="17" ry="7.5" fill="#dfe6ec" stroke={stroke} strokeWidth="1.7" />
          <path d="M41 26 L52 22" stroke={stroke} strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="22" cy="26" rx="5.5" ry="3" fill="#cf7d46" stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="31" cy="27.5" rx="4.5" ry="2.6" fill="#d9965c" stroke={stroke} strokeWidth="1.4" />
          <path d="M17 16 Q19 12 17 8 M26 14 Q28 10 26 6 M34 16 Q36 12 34 9" fill="none" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'pour':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <g transform="translate(26 12) rotate(-42)">
            <rect x="-8" y="-6" width="16" height="19" rx="3" fill="#eef4f8" stroke={stroke} strokeWidth="1.6" />
            <rect x="-3" y="-12" width="6" height="6" rx="1.5" fill="#eef4f8" stroke={stroke} strokeWidth="1.5" />
          </g>
          <path d="M17 18 Q13 26 15 36" fill="none" stroke={accent} strokeWidth="2.3" strokeLinecap="round" />
          <path d="M8 34 Q16 39 26 34" fill="none" stroke={blue} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )
    case 'whisk':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <path d="M10 27 Q10 38 28 38 Q46 38 46 27 Z" fill="#f7eed8" stroke={stroke} strokeWidth="1.7" />
          <path d="M35 8 L29 20" stroke={stroke} strokeWidth="2.3" strokeLinecap="round" />
          <ellipse cx="26" cy="25" rx="4.5" ry="7.5" transform="rotate(24 26 25)" fill="none" stroke={stroke} strokeWidth="1.4" />
          <ellipse cx="26" cy="25" rx="2" ry="7.5" transform="rotate(24 26 25)" fill="none" stroke={stroke} strokeWidth="1.2" />
          <path d="M16 18 A11 5 0 0 1 38 18" fill="none" stroke={blue} strokeWidth="1.4" strokeDasharray="2.5 2.5" />
        </svg>
      )
    case 'caramel':
    case 'steam':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <ellipse cx="28" cy="29" rx="17" ry="6.5" fill="#e5ebf0" stroke={stroke} strokeWidth="1.7" />
          <path d="M11 29 L14 37 Q28 41 42 37 L45 29" fill="#d8e1e8" stroke={stroke} strokeWidth="1.7" />
          <ellipse cx="28" cy="28" rx="12" ry="4" fill={kind === 'caramel' ? '#b85c24' : '#f4d36e'} stroke={stroke} strokeWidth="1.3" />
          <path d="M19 19 Q21 14 19 10 M28 17 Q30 12 28 8 M37 19 Q39 14 37 10" fill="none" stroke={blue} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case 'grill':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <rect x="8" y="22" width="40" height="14" rx="3" fill="#e6eaee" stroke={stroke} strokeWidth="1.7" />
          <path d="M12 26 H44 M12 31 H44" stroke={stroke} strokeWidth="1.4" />
          <path d="M16 17 Q18 11 21 16 Q24 10 27 16 M31 17 Q34 11 37 16" fill="none" stroke={accent} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      )
    case 'shave':
    case 'chill':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <path d="M19 19 L22 38 L34 38 L37 19 Z" fill="#eef6fb" stroke={stroke} strokeWidth="1.7" />
          <path d="M17 19 Q28 7 39 19 Z" fill="#ffffff" stroke={blue} strokeWidth="1.6" />
          <circle cx="28" cy="11" r="3" fill="#9a6eb8" stroke={stroke} strokeWidth="1.3" />
          <path d="M12 12 L14 14 M42 11 L44 13 M44 18 L46 18" stroke={blue} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'roll':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <rect x="11" y="21" width="34" height="11" rx="5.5" transform="rotate(-10 28 26)" fill="#e7bc74" stroke={stroke} strokeWidth="1.7" />
          <path d="M18 22 L21 31 M34 19 L37 28" stroke="#b57a37" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M16 13 Q28 8 40 13" fill="none" stroke={blue} strokeWidth="1.5" strokeDasharray="3 2.5" />
        </svg>
      )
    case 'stir':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <ellipse cx="28" cy="28" rx="16" ry="8" fill="#f3e6d3" stroke={stroke} strokeWidth="1.7" />
          <path d="M29 27 L42 9" stroke={stroke} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M17 28 A11 4.5 0 1 1 38 29" fill="none" stroke={blue} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M36 26 L39 29 L35 31" fill="none" stroke={blue} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'simmer':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <path d="M13 18 L15 31 Q28 35 41 31 L43 18 Z" fill="#d9895b" stroke={stroke} strokeWidth="1.7" />
          <ellipse cx="28" cy="18" rx="15" ry="4" fill="#eed6b8" stroke={stroke} strokeWidth="1.5" />
          <path d="M21 37 Q23 33 25 37 Q28 32 31 37 Q33 33 35 37" fill="none" stroke={accent} strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="24" cy="12" r="1.8" fill="none" stroke={blue} strokeWidth="1.3" />
          <circle cx="32" cy="10" r="2.2" fill="none" stroke={blue} strokeWidth="1.3" />
        </svg>
      )
    case 'plate':
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <ellipse cx="28" cy="30" rx="19" ry="7.5" fill="#ffffff" stroke={stroke} strokeWidth="1.7" />
          <ellipse cx="28" cy="30" rx="13" ry="4.5" fill="none" stroke={blue} strokeWidth="1.2" />
          <path d="M20 28 Q28 17 36 28 Z" fill="#e5b869" stroke={stroke} strokeWidth="1.5" />
          <path d="M26 14 L28 10 L30 14" fill="none" stroke={accent} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'pot':
    default:
      return (
        <svg viewBox="0 0 56 44" className="rb-sketch" aria-hidden="true">
          <path d="M12 19 C11 33, 18 37, 28 37 C38 37, 45 33, 44 19 Z" fill="#cf7f50" stroke={stroke} strokeWidth="1.7" />
          <ellipse cx="28" cy="19" rx="16" ry="4.5" fill="#f3dfc4" stroke={stroke} strokeWidth="1.6" />
          <path d="M8 22 C5 22, 5 27, 10 27 M48 22 C51 22, 51 27, 46 27" fill="none" stroke={stroke} strokeWidth="1.7" strokeLinecap="round" />
          <path d="M28 8 L28 15 M25 12 L28 15 L31 12" fill="none" stroke={blue} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
  }
}

export const RecipeBooklet: React.FC<RecipeBookletProps> = ({
  dish,
  activeStepIndex,
  isOpen,
  onCloseToTable,
  onReopen,
}) => {
  const ingredients = useMemo(() => dish.bookletIngredients || [], [dish.bookletIngredients])
  const steps = useMemo(() => dish.bookletSteps || [], [dish.bookletSteps])

  const totalSpreads = Math.max(1, Math.ceil(steps.length / STEPS_PER_SPREAD))
  const [spread, setSpread] = useState(0)
  const [flipDir, setFlipDir] = useState<'next' | 'prev' | null>(null)
  const [docking, setDocking] = useState(false)

  const handleDock = useCallback(() => {
    if (docking) return
    sfx.paper()
    setDocking(true)
    window.setTimeout(() => {
      setDocking(false)
      onCloseToTable()
    }, 340)
  }, [docking, onCloseToTable])

  const goSpread = useCallback(
    (dir: 'next' | 'prev') => {
      const target = dir === 'next' ? spread + 1 : spread - 1
      if (target < 0 || target >= totalSpreads) return
      sfx.paper()
      setFlipDir(dir)
      window.setTimeout(() => {
        setSpread(target)
      }, 170)
      window.setTimeout(() => {
        setFlipDir(null)
      }, 390)
    },
    [spread, totalSpreads],
  )

  // Keyboard arrow support while booklet is open
  useEffect(() => {
    if (!isOpen) return
    const onKey = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (ev.key === 'ArrowRight') {
        ev.preventDefault()
        goSpread('next')
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault()
        goSpread('prev')
      } else if (ev.key === 'Escape') {
        ev.preventDefault()
        handleDock()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, goSpread, handleDock])

  const visibleSteps = useMemo(() => {
    const start = spread * STEPS_PER_SPREAD
    return steps.slice(start, start + STEPS_PER_SPREAD).map((s, i) => ({
      ...s,
      stepNumber: start + i + 1,
    }))
  }, [steps, spread])

  // Split long ingredient lists gently across spread 0 / spread 1 if > 8, else keep full list on left page
  const apparatusLabel = (dish.requiredApparatus || [])
    .slice(0, 4)
    .map((a) => a.replace(/-/g, ' '))
    .join(' · ')

  return (
    <>
      {/* Persistent docked mini recipe book resting on the LEFT side of the table */}
      {!isOpen && (
        <button
          type="button"
          className="rb-table-dock"
          onClick={() => {
            sfx.paper()
            onReopen()
          }}
          aria-label={`Open ${dish.name} recipe booklet`}
          title="Open recipe booklet"
        >
          <span className="rb-dock-spine" aria-hidden="true" />
          <span className="rb-dock-cover">
            <BookOpen size={15} strokeWidth={2.2} />
            <strong>{dish.name}</strong>
            <span>Recipe</span>
          </span>
        </button>
      )}

      {/* Opened mini recipe booklet overlay */}
      {isOpen && (
        <div
          className={`rb-backdrop ${docking ? 'docking' : ''}`}
          onClick={handleDock}
          role="dialog"
          aria-modal="true"
          aria-label={`${dish.name} recipe booklet`}
        >
          <div
            className={`rb-book-wrap ${docking ? 'docking' : ''}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`rb-book ${flipDir ? `flipping-${flipDir}` : ''}`}>
              {/* Center spine crease */}
              <div className="rb-spine-shadow" aria-hidden="true" />

              {/* LEFT PAGE — Clean aesthetic sans-serif: Servings badge + Measured Ingredients */}
              <section className="rb-page rb-page-left">
                <div className="rb-left-head">
                  <div className="rb-dish-kicker">Lutong Bahay Recipe</div>
                  <h2 className="rb-dish-title">{dish.name}</h2>
                  {dish.servingYield && (
                    <div className="rb-servings-badge">
                      <Users size={12} />
                      <span>{dish.servingYield}</span>
                    </div>
                  )}
                </div>

                <h3 className="rb-sec-label">Ingredients</h3>
                <ul className="rb-ing-list">
                  {ingredients.map((item, idx) => (
                    <li key={`${item.englishName}-${idx}`} className="rb-ing-item">
                      <span className="rb-ing-amt">
                        {item.amount}
                        <em>{item.metric}</em>
                      </span>
                      <span className="rb-ing-name">
                        {item.englishName}
                        {item.filipinoName && (
                          <span className="rb-ing-fil"> ({item.filipinoName})</span>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>

                {apparatusLabel && (
                  <div className="rb-apparatus-foot">
                    <Utensils size={12} />
                    <span>{apparatusLabel}</span>
                  </div>
                )}

                <span className="rb-page-num">p. {spread * 2 + 1}</span>
              </section>

              {/* RIGHT PAGE — Handwritten font + Hand-drawn SVG step illustrations */}
              <section className={`rb-page rb-page-right ${flipDir ? `page-curl-${flipDir}` : ''}`}>
                <div className="rb-right-head">
                  <h3 className="rb-hand-title">How to cook</h3>
                  {totalSpreads > 1 && (
                    <span className="rb-spread-pill">
                      {spread + 1} / {totalSpreads}
                    </span>
                  )}
                </div>

                <ol className="rb-step-list">
                  {visibleSteps.map((st) => {
                    const isCurrent = st.stepNumber - 1 === activeStepIndex
                    return (
                      <li
                        key={st.stepNumber}
                        className={`rb-step-row ${isCurrent ? 'current' : ''}`}
                      >
                        <div className="rb-step-sketch-box">
                          <StepSketch kind={st.illustration} />
                        </div>
                        <div className="rb-step-copy">
                          <div className="rb-step-num-line">
                            <span className="rb-step-badge">Step {st.stepNumber}</span>
                            <strong className="rb-step-title">{st.title}</strong>
                          </div>
                          <p className="rb-step-text">{st.instruction}</p>
                        </div>
                      </li>
                    )
                  })}
                </ol>

                {dish.servingNote && spread === totalSpreads - 1 && (
                  <p className="rb-hand-note">Tip: {dish.servingNote}</p>
                )}

                <span className="rb-page-num">p. {spread * 2 + 2}</span>
              </section>
            </div>

            {/* Booklet footer controls: Prev / Start Cooking / Next */}
            <div className="rb-controls">
              {totalSpreads > 1 ? (
                <button
                  type="button"
                  className="rb-nav-btn"
                  disabled={spread === 0}
                  onClick={() => goSpread('prev')}
                  aria-label="Previous pages"
                >
                  <ChevronLeft size={16} /> Prev
                </button>
              ) : (
                <span />
              )}

              <button type="button" className="cta-blue rb-start-btn" onClick={handleDock}>
                {activeStepIndex > 0 ? 'Keep cooking' : 'Start cooking'}
              </button>

              {totalSpreads > 1 ? (
                <button
                  type="button"
                  className="rb-nav-btn"
                  disabled={spread >= totalSpreads - 1}
                  onClick={() => goSpread('next')}
                  aria-label="Next pages"
                >
                  Next <ChevronRight size={16} />
                </button>
              ) : (
                <span />
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
