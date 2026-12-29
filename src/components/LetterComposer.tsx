import React, { useEffect, useRef, useState } from 'react'
import { Send, Eraser, PenLine } from 'lucide-react'
import { DEFAULT_LETTER_SUGGESTIONS, STAMPS } from '../data/recipes'
import type { DishDef, DoodleStroke } from '../types'
import { sfx } from '../audio/soundEngine'
import { formatNoteTimestamp, MAX_LETTER_CHARS } from '../utils/share'
import { StampBadge } from './StampBadge'

interface LetterComposerProps {
  dish: DishDef
  senderName: string
  recipientName: string
  letterText: string
  doodle: DoodleStroke[]
  stampId: string
  onChangeSender: (v: string) => void
  onChangeRecipient: (v: string) => void
  onChangeLetter: (v: string) => void
  onChangeDoodle: (v: DoodleStroke[]) => void
  onChangeStamp: (id: string) => void
  onSealAndSend: () => void
}

export const LetterComposer: React.FC<LetterComposerProps> = ({
  dish,
  senderName,
  recipientName,
  letterText,
  doodle,
  stampId,
  onChangeSender,
  onChangeRecipient,
  onChangeLetter,
  onChangeDoodle,
  onChangeStamp,
  onSealAndSend,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const drawingRef = useRef(false)
  const activeStrokeRef = useRef<Array<[number, number]>>([])
  const [sealing, setSealing] = useState(false)
  const [composedAt] = useState(() => new Date().toISOString())

  // Redraw saved strokes on mount/update
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#4a3327'
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const s of doodle) {
      if (s.points.length < 2) continue
      ctx.beginPath()
      ctx.moveTo(s.points[0][0], s.points[0][1])
      for (let i = 1; i < s.points.length; i++) {
        ctx.lineTo(s.points[i][0], s.points[i][1])
      }
      ctx.stroke()
    }
  }, [doodle])

  const getPos = (ev: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = ev.currentTarget.getBoundingClientRect()
    return [
      Math.round(((ev.clientX - rect.left) / rect.width) * ev.currentTarget.width),
      Math.round(((ev.clientY - rect.top) / rect.height) * ev.currentTarget.height),
    ]
  }

  const handleDown = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    ev.currentTarget.setPointerCapture(ev.pointerId)
    drawingRef.current = true
    activeStrokeRef.current = [getPos(ev)]
  }

  const handleMove = (ev: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return
    const pt = getPos(ev)
    const pts = activeStrokeRef.current
    pts.push(pt)
    const canvas = canvasRef.current
    if (!canvas || pts.length < 2) return
    const ctx = canvas.getContext('2d')!
    ctx.strokeStyle = '#4a3327'
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    const prev = pts[pts.length - 2]
    ctx.beginPath()
    ctx.moveTo(prev[0], prev[1])
    ctx.lineTo(pt[0], pt[1])
    ctx.stroke()
  }

  const handleUp = () => {
    if (!drawingRef.current) return
    drawingRef.current = false
    if (activeStrokeRef.current.length >= 2) {
      // Lightly decimate points so share URLs stay compact
      const thinned = activeStrokeRef.current.filter(
        (_, i) => i === 0 || i === activeStrokeRef.current.length - 1 || i % 2 === 0,
      )
      onChangeDoodle([...doodle, { points: thinned }].slice(-24))
    }
    activeStrokeRef.current = []
  }

  const handleSend = () => {
    sfx.paper()
    setSealing(true)
    setTimeout(() => {
      onSealAndSend()
    }, 340)
  }

  return (
    <div className="letter-overlay">
      <div className={`letter-sheet ${sealing ? 'sealing' : ''}`}>
        <div className="note-timestamp-bar">
          <span className="note-timestamp">{formatNoteTimestamp(composedAt)}</span>
        </div>
        <div className="letter-names">
          <label>
            <span>To</span>
            <input
              type="text"
              maxLength={28}
              value={recipientName}
              onChange={(e) => onChangeRecipient(e.target.value)}
              placeholder="Jasmine"
            />
          </label>
          <label>
            <span>From</span>
            <input
              type="text"
              maxLength={28}
              value={senderName}
              onChange={(e) => onChangeSender(e.target.value)}
              placeholder="Belle"
            />
          </label>
        </div>

        <textarea
          className="letter-textarea"
          maxLength={MAX_LETTER_CHARS}
          rows={4}
          value={letterText}
          onChange={(e) => onChangeLetter(e.target.value)}
          placeholder={DEFAULT_LETTER_SUGGESTIONS[dish.id]}
        />

        <div className="doodle-row">
          <div className="doodle-pad-wrap">
            <span className="doodle-hint">
              <PenLine size={12} /> Doodle
            </span>
            <canvas
              ref={canvasRef}
              width={240}
              height={92}
              className="doodle-canvas"
              onPointerDown={handleDown}
              onPointerMove={handleMove}
              onPointerUp={handleUp}
              onPointerCancel={handleUp}
            />
            {doodle.length > 0 && (
              <button
                className="doodle-clear"
                onClick={() => {
                  sfx.tap()
                  onChangeDoodle([])
                }}
                aria-label="Clear drawing"
              >
                <Eraser size={13} />
              </button>
            )}
          </div>
          <StampBadge stampId={stampId} />
        </div>

        <div className="stamp-picker">
          {STAMPS.map((st) => (
            <button
              key={st.id}
              className={`stamp-pill ${st.id === stampId ? 'active' : ''}`}
              style={{ '--st-col': st.color } as React.CSSProperties}
              onClick={() => {
                sfx.tap()
                onChangeStamp(st.id)
              }}
            >
              <span className="stamp-dot" />
              {st.label}
            </button>
          ))}
        </div>

        <button className="cta-blue full" onClick={handleSend}>
          Seal &amp; send <Send size={15} />
        </button>
      </div>
    </div>
  )
}
