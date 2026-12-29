import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Users, Utensils } from 'lucide-react'
import type { BookletStepItem, DishDef, StepIllustrationKind } from '../types'
import { sfx } from '../audio/soundEngine'
import './RecipeBooklet.css'

interface RecipeBookletProps {
  dish: DishDef
  activeStepIndex: number
  isOpen: boolean
  onCloseToTable: () => void
}

const STEPS_PER_SPREAD = 3
const FLIP_MS = 580

/**
 * Simple monochrome black ink line-art doodles (`fill="none"`, organic hand-drawn strokes).
 */
const StepInkDoodle: React.FC<{ kind: StepIllustrationKind }> = ({ kind }) => {
  const ink = '#1e2328'

  switch (kind) {
    case 'chop':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <path d="M7 31 Q27 30 47 31 L46 36 Q27 37 8 36 Z" stroke={ink} strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M14 28 C15 21, 23 20, 25 28" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M29 10 L46 16 L44 21 L27 18 Z" stroke={ink} strokeWidth="1.65" strokeLinejoin="round" />
          <path d="M27 18 L18 22" stroke={ink} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M20 14 L21 17 M25 13 L24 16" stroke={ink} strokeWidth="1.25" strokeLinecap="round" />
        </svg>
      )
    case 'sear':
    case 'sizzle':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <ellipse cx="23" cy="27" rx="16" ry="6.5" stroke={ink} strokeWidth="1.65" />
          <path d="M39 26 L50 22" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
          <ellipse cx="19" cy="26.5" rx="4.5" ry="2.2" stroke={ink} strokeWidth="1.35" />
          <ellipse cx="29" cy="27.5" rx="4" ry="2" stroke={ink} strokeWidth="1.35" />
          <path d="M16 17 Q18 13 16 9 M24 15 Q26 11 24 7 M32 17 Q34 13 32 10" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      )
    case 'pour':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <g transform="translate(27 12) rotate(-42)">
            <rect x="-7" y="-5" width="14" height="17" rx="2.5" stroke={ink} strokeWidth="1.6" />
            <path d="M-3 -5 L-3 -10 L3 -10 L3 -5" stroke={ink} strokeWidth="1.5" strokeLinejoin="round" />
          </g>
          <path d="M18 18 Q14 26 16 35" stroke={ink} strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 34 Q17 38 26 34" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'whisk':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <path d="M10 27 Q10 37 27 37 Q44 37 44 27 Z" stroke={ink} strokeWidth="1.65" strokeLinejoin="round" />
          <path d="M35 8 L29 19" stroke={ink} strokeWidth="2.1" strokeLinecap="round" />
          <ellipse cx="26" cy="24" rx="4.5" ry="7" transform="rotate(24 26 24)" stroke={ink} strokeWidth="1.35" />
          <ellipse cx="26" cy="24" rx="2" ry="7" transform="rotate(24 26 24)" stroke={ink} strokeWidth="1.15" />
          <path d="M15 18 A11 4.5 0 0 1 37 18" stroke={ink} strokeWidth="1.25" strokeDasharray="2.5 2.5" strokeLinecap="round" />
        </svg>
      )
    case 'caramel':
    case 'steam':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <ellipse cx="27" cy="28" rx="16" ry="5.5" stroke={ink} strokeWidth="1.6" />
          <path d="M11 28 L14 36 Q27 40 40 36 L43 28" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
          <path d="M18 19 Q20 14 18 10 M27 17 Q29 12 27 8 M36 19 Q38 14 36 10" stroke={ink} strokeWidth="1.45" strokeLinecap="round" />
        </svg>
      )
    case 'grill':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <rect x="8" y="22" width="38" height="13" rx="3" stroke={ink} strokeWidth="1.6" />
          <path d="M11 26 H43 M11 30.5 H43" stroke={ink} strokeWidth="1.3" />
          <path d="M16 17 Q18 11 21 16 Q24 10 27 16 M31 17 Q34 11 37 16" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'shave':
    case 'chill':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <path d="M18 19 L21 37 L33 37 L36 19 Z" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M16 19 Q27 7 38 19" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="27" cy="11" r="2.6" stroke={ink} strokeWidth="1.35" />
          <path d="M12 12 L14 14 M40 11 L42 13 M42 18 L44 18" stroke={ink} strokeWidth="1.35" strokeLinecap="round" />
        </svg>
      )
    case 'roll':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <rect x="11" y="20" width="32" height="10" rx="5" transform="rotate(-10 27 25)" stroke={ink} strokeWidth="1.65" />
          <path d="M18 21 L20 29 M33 18 L35 26" stroke={ink} strokeWidth="1.3" strokeLinecap="round" />
          <path d="M15 12 Q27 7 39 12" stroke={ink} strokeWidth="1.3" strokeDasharray="3 2.5" strokeLinecap="round" />
        </svg>
      )
    case 'stir':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <ellipse cx="27" cy="27" rx="15" ry="7" stroke={ink} strokeWidth="1.6" />
          <path d="M28 26 L40 9" stroke={ink} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M16 27 A10.5 4.2 0 1 1 36.5 28" stroke={ink} strokeWidth="1.4" strokeLinecap="round" />
          <path d="M34.5 25.5 L37.5 28 L34 30" stroke={ink} strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'simmer':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <path d="M12 18 L14 30 Q27 34 40 30 L42 18 Z" stroke={ink} strokeWidth="1.6" strokeLinejoin="round" />
          <ellipse cx="27" cy="18" rx="15" ry="3.8" stroke={ink} strokeWidth="1.5" />
          <path d="M20 36 Q22 32.5 24 36 Q27 32 30 36 Q32 32.5 34 36" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="23" cy="11.5" r="1.7" stroke={ink} strokeWidth="1.3" />
          <circle cx="31" cy="9.5" r="2.1" stroke={ink} strokeWidth="1.3" />
        </svg>
      )
    case 'plate':
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <ellipse cx="27" cy="29" rx="18" ry="6.8" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="27" cy="29" rx="12" ry="4" stroke={ink} strokeWidth="1.15" />
          <path d="M20 27 Q27 17 34 27" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      )
    case 'pot':
    default:
      return (
        <svg viewBox="0 0 54 42" className="rb-doodle" fill="none" aria-hidden="true">
          <path d="M12 19 C11 32, 18 36, 27 36 C36 36, 43 32, 42 19 Z" stroke={ink} strokeWidth="1.6" />
          <ellipse cx="27" cy="19" rx="15" ry="4" stroke={ink} strokeWidth="1.55" />
          <path d="M8 22 C5.5 22, 5.5 26.5, 10 26.5 M46 22 C48.5 22, 48.5 26.5, 44 26.5" stroke={ink} strokeWidth="1.55" strokeLinecap="round" />
          <path d="M27 8 L27 14.5 M24.5 12 L27 14.5 L29.5 12" stroke={ink} strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
  }
}

export const RecipeBooklet: React.FC<RecipeBookletProps> = ({
  dish,
  activeStepIndex,
  isOpen,
  onCloseToTable,
}) => {
  const ingredients = useMemo(() => dish.bookletIngredients || [], [dish.bookletIngredients])
  const steps = useMemo(() => dish.bookletSteps || [], [dish.bookletSteps])

  const totalSpreads = Math.max(1, Math.ceil(steps.length / STEPS_PER_SPREAD))
  const [spread, setSpread] = useState(0)
  const [flipState, setFlipState] = useState<{ dir: 'next' | 'prev'; from: number; to: number } | null>(null)
  const [docking, setDocking] = useState(false)

  const handleDock = useCallback(() => {
    if (docking) return
    sfx.pageFlip()
    setDocking(true)
    window.setTimeout(() => {
      setDocking(false)
      onCloseToTable()
    }, 360)
  }, [docking, onCloseToTable])

  const turnPage = useCallback(
    (dir: 'next' | 'prev') => {
      if (flipState) return
      const target = dir === 'next' ? spread + 1 : spread - 1
      if (target < 0 || target >= totalSpreads) return
      sfx.pageFlip()
      setFlipState({ dir, from: spread, to: target })
      window.setTimeout(() => {
        setSpread(target)
        setFlipState(null)
      }, FLIP_MS)
    },
    [flipState, spread, totalSpreads],
  )

  useEffect(() => {
    if (!isOpen) return
    const onKey = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (ev.key === 'ArrowRight') {
        ev.preventDefault()
        turnPage('next')
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault()
        turnPage('prev')
      } else if (ev.key === 'Escape') {
        ev.preventDefault()
        handleDock()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, turnPage, handleDock])

  const apparatusLabel = (dish.requiredApparatus || [])
    .slice(0, 4)
    .map((a) => a.replace(/-/g, ' '))
    .join(' · ')

  const stepsForSpread = (sIdx: number): Array<BookletStepItem & { stepNumber: number }> => {
    const start = sIdx * STEPS_PER_SPREAD
    return steps.slice(start, start + STEPS_PER_SPREAD).map((s, i) => ({
      ...s,
      stepNumber: start + i + 1,
    }))
  }

  const renderLeftPage = (sIdx: number, interactive: boolean) => {
    const canPrev = interactive && sIdx > 0 && !flipState
    return (
      <section className="rb-page rb-page-left">
        <div className="rb-left-head">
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
                {item.filipinoName && <span className="rb-ing-fil"> ({item.filipinoName})</span>}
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

        <span className="rb-page-num">p. {sIdx * 2 + 1}</span>

        {canPrev && (
          <button
            type="button"
            className="rb-corner-hit rb-corner-left"
            onClick={() => turnPage('prev')}
            aria-label="Flip to previous page"
            title="Flip to previous page"
          >
            <span className="rb-dog-ear left" aria-hidden="true" />
          </button>
        )}
      </section>
    )
  }

  const renderRightPage = (sIdx: number, interactive: boolean) => {
    const visibleSteps = stepsForSpread(sIdx)
    const canNext = interactive && sIdx < totalSpreads - 1 && !flipState
    return (
      <section className="rb-page rb-page-right">
        <div className="rb-right-head">
          <h3 className="rb-hand-title">How to cook</h3>
        </div>

        <ol className="rb-step-list">
          {visibleSteps.map((st) => {
            const isCurrent = st.stepNumber - 1 === activeStepIndex
            return (
              <li key={st.stepNumber} className={`rb-step-row ${isCurrent ? 'current' : ''}`}>
                <div className="rb-step-doodle-box">
                  <StepInkDoodle kind={st.illustration} />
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

        {dish.servingNote && sIdx === totalSpreads - 1 && (
          <p className="rb-hand-note">Tip: {dish.servingNote}</p>
        )}

        <span className="rb-page-num">p. {sIdx * 2 + 2}</span>

        {canNext && (
          <button
            type="button"
            className="rb-corner-hit rb-corner-right"
            onClick={() => turnPage('next')}
            aria-label="Flip to next page"
            title="Flip to next page"
          >
            <span className="rb-dog-ear right" aria-hidden="true" />
          </button>
        )}
      </section>
    )
  }

  if (!isOpen) return null

  const baseLeftSpread = flipState?.dir === 'prev' ? flipState.to : spread
  const baseRightSpread = flipState?.dir === 'next' ? flipState.to : spread
  const showExternalFlipHint = !flipState && spread < totalSpreads - 1

  return (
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
        <div className="rb-book-stage">
          <div className="rb-book">
            <div className="rb-spine-shadow" aria-hidden="true" />

            {/* Static underlying left & right spread */}
            {renderLeftPage(baseLeftSpread, !flipState)}
            {renderRightPage(baseRightSpread, !flipState)}

            {/* Physical 3D full-page turning leaf (front + back faces turning across center spine) */}
            {flipState && (
              <div className={`rb-turn-leaf dir-${flipState.dir}`} aria-hidden="true">
                <div className="rb-turn-face rb-turn-front">
                  {flipState.dir === 'next'
                    ? renderRightPage(flipState.from, false)
                    : renderLeftPage(flipState.from, false)}
                </div>
                <div className="rb-turn-face rb-turn-back">
                  {flipState.dir === 'next'
                    ? renderLeftPage(flipState.to, false)
                    : renderRightPage(flipState.to, false)}
                </div>
              </div>
            )}

            {/* Sweeping shadow cast onto underneath page during flip */}
            {flipState && <div className={`rb-turn-cast dir-${flipState.dir}`} aria-hidden="true" />}
          </div>

          {/* Subtle external prompt floating BESIDE the bottom-right outer edge (NOT on the paper) */}
          {showExternalFlipHint && (
            <button
              type="button"
              className="rb-external-flip-hint"
              onClick={() => turnPage('next')}
              aria-label="Flip to next page"
            >
              <svg viewBox="0 0 36 22" width="32" height="20" fill="none" aria-hidden="true">
                <path
                  d="M33 4 C24 16, 14 17, 4 14 M9 9 L3.5 14 L10 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Flip to next page</span>
            </button>
          )}
        </div>

        <div className="rb-controls-single">
          <button type="button" className="cta-blue rb-start-btn" onClick={handleDock}>
            {activeStepIndex > 0 ? 'Keep cooking' : 'Start cooking'}
          </button>
        </div>
      </div>
    </div>
  )
}
