import React, { useEffect, useRef } from 'react'
import { LogIn, Trash2, X } from 'lucide-react'
import { DISHES } from '../data/recipes'
import type { CorkboardNote, DoodleStroke, UserAccount } from '../types'
import { formatNoteTimestamp } from '../utils/share'
import { sfx } from '../audio/soundEngine'
import { StampBadge } from './StampBadge'
import { DishIcon } from './ToppingIcon'

interface CorkboardModalProps {
  user: UserAccount | null
  notes: CorkboardNote[]
  onDelete: (id: string) => void
  onRequestAuth: () => void
  onClose: () => void
}

const MiniDoodle: React.FC<{ strokes: DoodleStroke[] }> = ({ strokes }) => {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const c = ref.current
    if (!c) return
    const ctx = c.getContext('2d')!
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.strokeStyle = '#3c4752'
    ctx.lineWidth = 3
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const s of strokes) {
      if (s.points.length < 2) continue
      ctx.beginPath()
      ctx.moveTo(s.points[0][0], s.points[0][1])
      for (let i = 1; i < s.points.length; i++) ctx.lineTo(s.points[i][0], s.points[i][1])
      ctx.stroke()
    }
  }, [strokes])
  return <canvas ref={ref} width={240} height={92} className="cork-doodle" />
}

export const CorkboardModal: React.FC<CorkboardModalProps> = ({
  user,
  notes,
  onDelete,
  onRequestAuth,
  onClose,
}) => {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="cork-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="fridge-head">
          <h2>Corkboard</h2>
          <button className="modal-close inline" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="cork-surface">
          {!user ? (
            <div className="cork-empty">
              <p>Sign in to view and pin notes on your corkboard.</p>
              <button
                className="cta-blue"
                onClick={() => {
                  sfx.tap()
                  onRequestAuth()
                }}
              >
                <LogIn size={15} /> Sign in
              </button>
            </div>
          ) : notes.length === 0 ? (
            <div className="cork-empty">
              <p>No pinned notes yet.</p>
            </div>
          ) : (
            <div className="cork-grid">
              {notes.map((n, idx) => {
                const dish = DISHES[n.dishId]
                return (
                  <article
                    key={n.id}
                    className="cork-note"
                    style={{ transform: `rotate(${idx % 2 === 0 ? -1.4 : 1.3}deg)` }}
                  >
                    <span className="cork-pin" aria-hidden="true" />
                    <div className="cork-note-top">
                      <div className="cork-note-dish">
                        {dish && <DishIcon id={dish.id} size={24} />}
                        <span>{dish?.name}</span>
                      </div>
                      <StampBadge stampId={n.stampId} dateIso={n.createdAt} showPostmark={false} small />
                    </div>
                    <p className="cork-to">Dear {n.recipientName},</p>
                    <p className="cork-body">{n.letterText}</p>
                    {n.doodle.length > 0 && <MiniDoodle strokes={n.doodle} />}
                    <div className="cork-foot">
                      <div>
                        <span className="cork-from">From {n.senderName}</span>
                        <time className="cork-time">{formatNoteTimestamp(n.createdAt)}</time>
                      </div>
                      <button
                        className="fridge-del-btn"
                        onClick={() => {
                          sfx.tap()
                          onDelete(n.id)
                        }}
                        aria-label="Remove note"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
