import React, { useEffect, useRef, useState } from 'react'
import { MailOpen, Pin, Refrigerator, Sparkles, UtensilsCrossed } from 'lucide-react'
import type { DishDef, GiftPayload } from '../types'
import { sfx } from '../audio/soundEngine'
import { formatNoteTimestamp } from '../utils/share'
import { StampBadge } from './StampBadge'

interface RecipientViewProps {
  dish: DishDef
  payload: GiftPayload
  bitesTaken: number
  opened: boolean
  isPreview?: boolean
  blockedReason?: 'eaten' | 'self' | null
  savedToFridge: boolean
  pinnedNote: boolean
  onOpenEnvelope: () => void
  onTakeBite: () => void
  onSaveToFridge: () => void
  onPinNote: () => void
  onBackToKitchen: () => void
}

export const RecipientView: React.FC<RecipientViewProps> = ({
  dish,
  payload,
  bitesTaken,
  opened,
  isPreview = false,
  blockedReason = null,
  savedToFridge,
  pinnedNote,
  onOpenEnvelope,
  onTakeBite,
  onSaveToFridge,
  onPinNote,
  onBackToKitchen,
}) => {
  const doodleRef = useRef<HTMLCanvasElement | null>(null)
  const [showLetter, setShowLetter] = useState(true)

  useEffect(() => {
    if (!opened || !showLetter || !doodleRef.current) return
    const canvas = doodleRef.current
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#4a3327'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const s of payload.doodle) {
      if (s.points.length < 2) continue
      ctx.beginPath()
      ctx.moveTo(s.points[0][0], s.points[0][1])
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i][0], s.points[i][1])
      }
      ctx.stroke()
    }
  }, [opened, showLetter, payload.doodle])

  if (blockedReason) {
    return (
      <div className="sealed-overlay">
        <div className="blocked-dish-card">
          <div className="blocked-plate-art" aria-hidden="true">
            <svg viewBox="0 0 80 56" width="84" height="58">
              <ellipse cx="40" cy="34" rx="34" ry="18" fill="#ffffff" stroke="#8ba8ba" strokeWidth="2.4" />
              <ellipse cx="40" cy="34" rx="23" ry="11" fill="none" stroke="#dbe4ea" strokeWidth="1.8" />
              <circle cx="31" cy="33" r="1.8" fill="#c89262" />
              <circle cx="48" cy="37" r="1.4" fill="#c89262" />
              <circle cx="42" cy="30" r="1.5" fill="#c89262" />
            </svg>
          </div>
          <h2 className="blocked-title">
            {blockedReason === 'eaten' ? 'uh-oh!' : 'for your friend!'}
          </h2>
          <p className="blocked-msg">
            {blockedReason === 'eaten'
              ? 'Seems like someone already finished this dish.'
              : 'You cooked this one — send the link to someone else so they can open & enjoy it!'}
          </p>
          <button className="cta-blue full" onClick={onBackToKitchen}>
            Back to kitchen
          </button>
        </div>
      </div>
    )
  }

  const hasLeftovers = bitesTaken < dish.totalBites
  const finished = !hasLeftovers
  const toast =
    bitesTaken > 0 ? dish.biteToastMessages[Math.min(bitesTaken - 1, dish.biteToastMessages.length - 1)] : null
  const timestamp = formatNoteTimestamp(payload.sentAt)

  if (!opened) {
    return (
      <div className="sealed-overlay">
        <div className="sealed-card">
          <p className="sealed-kicker">{isPreview ? 'Preview' : timestamp}</p>
          <button
            className="sealed-envelope-btn"
            onClick={() => {
              sfx.paper()
              onOpenEnvelope()
            }}
          >
            <div className="sealed-env-flap" />
            <div className="sealed-env-body">
              <div className="mini-env-meta">
                <span className="env-from">From {payload.senderName || 'A friend'}</span>
                <span className="env-to-label">To</span>
                <strong className="env-to">{payload.recipientName || 'You'}</strong>
              </div>
              <StampBadge stampId={payload.stampId} dateIso={payload.sentAt} />
            </div>
            <span className="sealed-wax">
              <MailOpen size={17} /> Open
            </span>
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="recipient-hud">
      {toast && (
        <div className={`bite-toast ${finished ? 'done' : ''}`}>
          {finished ? <Sparkles size={14} /> : <UtensilsCrossed size={14} />}
          {toast}
        </div>
      )}

      {showLetter && (
        <div className="received-letter-card">
          <div className="received-letter-head">
            <span>Dear {payload.recipientName || 'friend'},</span>
            <button
              className="letter-hide-btn"
              onClick={() => {
                sfx.tap()
                setShowLetter(false)
              }}
            >
              Tuck away
            </button>
          </div>
          <p className="received-letter-body">
            {payload.letterText || `Made this warm ${dish.name} just for you. Kain tayo!`}
          </p>
          <div className="received-letter-foot">
            <span className="received-from">From {payload.senderName || 'A friend'}</span>
            {payload.doodle.length > 0 && (
              <canvas ref={doodleRef} width={240} height={92} className="received-doodle" />
            )}
          </div>
          <time className="note-timestamp-faded">{timestamp}</time>
        </div>
      )}

      <div className="recipient-actions">
        {!showLetter && (
          <button
            className="soft-pill-btn"
            onClick={() => {
              sfx.paper()
              setShowLetter(true)
            }}
          >
            <MailOpen size={15} /> Read note
          </button>
        )}

        {hasLeftovers && (
          <button className="cta-blue full" onClick={onTakeBite}>
            {dish.eatActionLabel} ({bitesTaken}/{dish.totalBites})
          </button>
        )}

        {!isPreview && (
          <div className="recipient-keep-row">
            {hasLeftovers && (
              <button
                className="soft-pill-btn"
                onClick={() => {
                  sfx.tap()
                  onSaveToFridge()
                }}
                disabled={savedToFridge}
              >
                <Refrigerator size={15} /> {savedToFridge ? 'In ref' : 'Keep leftovers'}
              </button>
            )}
            <button
              className="soft-pill-btn"
              onClick={() => {
                sfx.tap()
                onPinNote()
              }}
              disabled={pinnedNote}
            >
              <Pin size={15} /> {pinnedNote ? 'Pinned' : 'Keep note'}
            </button>
          </div>
        )}

        <button className="quiet-link" onClick={onBackToKitchen}>
          {isPreview ? 'Back to share link' : 'Kitchen'}
        </button>
      </div>
    </div>
  )
}
