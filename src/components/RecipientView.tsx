import React, { useEffect, useRef, useState } from 'react'
import { MailOpen, Refrigerator, Sparkles, UtensilsCrossed } from 'lucide-react'
import type { DishDef, GiftPayload } from '../types'
import { sfx } from '../audio/soundEngine'
import { StampBadge } from './StampBadge'

interface RecipientViewProps {
  dish: DishDef
  payload: GiftPayload
  bitesTaken: number
  opened: boolean
  savedToFridge: boolean
  onOpenEnvelope: () => void
  onTakeBite: () => void
  onSaveToFridge: () => void
  onBackToKitchen: () => void
}

export const RecipientView: React.FC<RecipientViewProps> = ({
  dish,
  payload,
  bitesTaken,
  opened,
  savedToFridge,
  onOpenEnvelope,
  onTakeBite,
  onSaveToFridge,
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

  const finished = bitesTaken >= dish.totalBites
  const toast =
    bitesTaken > 0 ? dish.biteToastMessages[Math.min(bitesTaken - 1, dish.biteToastMessages.length - 1)] : null

  if (!opened) {
    return (
      <div className="sealed-overlay">
        <div className="sealed-card">
          <p className="sealed-kicker">A warm parcel just arrived</p>
          <button
            className="sealed-envelope-btn"
            onClick={() => {
              sfx.playPaper()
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
              <MailOpen size={18} /> Tap to open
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
                sfx.playPop()
                setShowLetter(false)
              }}
            >
              Tuck away
            </button>
          </div>
          <p className="received-letter-body">{payload.letterText || `Made this warm ${dish.name} just for you. Kain tayo!`}</p>
          <div className="received-letter-foot">
            <span className="received-from">From {payload.senderName || 'A friend'}</span>
            {payload.doodle.length > 0 && (
              <canvas ref={doodleRef} width={240} height={92} className="received-doodle" />
            )}
          </div>
        </div>
      )}

      <div className="recipient-actions">
        {!showLetter && (
          <button
            className="soft-pill-btn"
            onClick={() => {
              sfx.playPaper()
              setShowLetter(true)
            }}
          >
            <MailOpen size={15} /> Read letter
          </button>
        )}

        {!finished ? (
          <button className="cta-blue full" onClick={onTakeBite}>
            {dish.eatActionLabel} ({bitesTaken}/{dish.totalBites})
          </button>
        ) : (
          <button
            className="cta-blue full"
            onClick={() => {
              sfx.playPop()
              onSaveToFridge()
            }}
            disabled={savedToFridge}
          >
            <Refrigerator size={17} /> {savedToFridge ? 'Kept inside your fridge' : 'Save keepsake to fridge'}
          </button>
        )}

        <button className="quiet-link" onClick={onBackToKitchen}>
          Cook your own dish in the kitchen
        </button>
      </div>
    </div>
  )
}
