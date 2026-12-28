import React, { useEffect, useRef, useState } from 'react'
import { X, DoorOpen, Pencil, Plus, Trash2, MailOpen, Send, LogIn } from 'lucide-react'
import { DISHES, EXTRA_MAGNET_IDS } from '../data/recipes'
import type { DoodleStroke, FridgeEntry, FridgeMagnet, UserAccount } from '../types'
import { sfx } from '../audio/soundEngine'
import { DishIcon, ToppingIcon } from './ToppingIcon'

interface FridgeDrawerProps {
  user: UserAccount | null
  entries: FridgeEntry[]
  magnets: FridgeMagnet[]
  chalk: DoodleStroke[]
  onUpdateMagnets: (next: FridgeMagnet[]) => void
  onUpdateChalk: (next: DoodleStroke[]) => void
  onOpenEntry: (entry: FridgeEntry) => void
  onSendSavedEntry: (entry: FridgeEntry) => void
  onRemoveEntry: (id: string) => void
  onRequestAuth: () => void
  onClose: () => void
}

export const FridgeDrawer: React.FC<FridgeDrawerProps> = ({
  user,
  entries,
  magnets,
  chalk,
  onUpdateMagnets,
  onUpdateChalk,
  onOpenEntry,
  onSendSavedEntry,
  onRemoveEntry,
  onRequestAuth,
  onClose,
}) => {
  const [doorOpen, setDoorOpen] = useState(true)
  const [drawMode, setDrawMode] = useState(false)
  const [dragId, setDragId] = useState<string | null>(null)
  const doorRef = useRef<HTMLDivElement | null>(null)
  const chalkRef = useRef<HTMLCanvasElement | null>(null)
  const activeStroke = useRef<Array<[number, number]>>([])
  const isDrawing = useRef(false)

  useEffect(() => {
    const canvas = chalkRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#6f8ea1'
    ctx.lineWidth = 3.2
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const s of chalk) {
      if (s.points.length < 2) continue
      ctx.beginPath()
      ctx.moveTo(s.points[0][0], s.points[0][1])
      for (let i = 1; i < s.points.length; i++) ctx.lineTo(s.points[i][0], s.points[i][1])
      ctx.stroke()
    }
  }, [chalk, doorOpen])

  const handleDoorMove = (ev: React.PointerEvent<HTMLDivElement>) => {
    if (!dragId || !doorRef.current) return
    const rect = doorRef.current.getBoundingClientRect()
    const x = Math.min(86, Math.max(4, ((ev.clientX - rect.left) / rect.width) * 100 - 6))
    const y = Math.min(84, Math.max(6, ((ev.clientY - rect.top) / rect.height) * 100 - 5))
    onUpdateMagnets(magnets.map((m) => (m.id === dragId ? { ...m, x, y } : m)))
  }

  const handleAddMagnet = () => {
    sfx.clink()
    const pick = EXTRA_MAGNET_IDS[Math.floor(Math.random() * EXTRA_MAGNET_IDS.length)]
    onUpdateMagnets([
      ...magnets,
      {
        id: `m-${Date.now()}`,
        iconId: pick,
        x: 24 + Math.random() * 46,
        y: 24 + Math.random() * 46,
        rot: (Math.random() - 0.5) * 18,
      },
    ])
  }

  const chalkPos = (ev: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = ev.currentTarget.getBoundingClientRect()
    return [
      Math.round(((ev.clientX - r.left) / r.width) * ev.currentTarget.width),
      Math.round(((ev.clientY - r.top) / r.height) * ev.currentTarget.height),
    ]
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="fridge-sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <div className="fridge-head">
          <h2>Ref</h2>
          <div className="fridge-head-actions">
            <button
              className="soft-pill-btn compact"
              onClick={() => {
                sfx.tap()
                setDoorOpen((v) => !v)
              }}
            >
              <DoorOpen size={15} /> {doorOpen ? 'Door' : `Inside (${entries.length})`}
            </button>
            <button className="modal-close inline" onClick={onClose} aria-label="Close">
              <X size={18} />
            </button>
          </div>
        </div>

        {!doorOpen ? (
          <div
            ref={doorRef}
            className="fridge-door"
            onPointerMove={handleDoorMove}
            onPointerUp={() => setDragId(null)}
            onPointerLeave={() => setDragId(null)}
          >
            <div className="fridge-handle" aria-hidden="true" />
            <canvas
              ref={chalkRef}
              width={360}
              height={420}
              className={`fridge-chalk ${drawMode ? 'active' : ''}`}
              onPointerDown={(ev) => {
                if (!drawMode) return
                ev.currentTarget.setPointerCapture(ev.pointerId)
                isDrawing.current = true
                activeStroke.current = [chalkPos(ev)]
              }}
              onPointerMove={(ev) => {
                if (!isDrawing.current || !chalkRef.current) return
                const pt = chalkPos(ev)
                activeStroke.current.push(pt)
                const ctx = chalkRef.current.getContext('2d')!
                ctx.strokeStyle = '#6f8ea1'
                ctx.lineWidth = 3.2
                ctx.lineCap = 'round'
                const prev = activeStroke.current[activeStroke.current.length - 2]
                if (!prev) return
                ctx.beginPath()
                ctx.moveTo(prev[0], prev[1])
                ctx.lineTo(pt[0], pt[1])
                ctx.stroke()
              }}
              onPointerUp={() => {
                if (!isDrawing.current) return
                isDrawing.current = false
                if (activeStroke.current.length >= 2) {
                  onUpdateChalk([...chalk, { points: activeStroke.current }].slice(-40))
                }
                activeStroke.current = []
              }}
            />
            {magnets.map((m) => (
              <button
                key={m.id}
                className="fridge-magnet"
                style={{
                  left: `${m.x}%`,
                  top: `${m.y}%`,
                  transform: `rotate(${m.rot}deg)`,
                }}
                onPointerDown={(ev) => {
                  if (drawMode) return
                  ev.stopPropagation()
                  sfx.clink()
                  setDragId(m.id)
                }}
                aria-label="Magnet"
              >
                <ToppingIcon id={m.iconId} size={32} />
              </button>
            ))}

            <div className="fridge-door-tools">
              <button className="soft-pill-btn compact" onClick={handleAddMagnet}>
                <Plus size={14} /> Magnet
              </button>
              <button
                className={`soft-pill-btn compact ${drawMode ? 'active' : ''}`}
                onClick={() => {
                  sfx.tap()
                  setDrawMode((v) => !v)
                }}
              >
                <Pencil size={14} /> {drawMode ? 'Done' : 'Draw'}
              </button>
              {chalk.length > 0 && (
                <button
                  className="soft-pill-btn compact"
                  onClick={() => {
                    sfx.tap()
                    onUpdateChalk([])
                  }}
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="fridge-inside">
            {!user ? (
              <div className="fridge-empty">
                <p>Sign in to keep dishes &amp; leftovers in your ref.</p>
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
            ) : entries.length === 0 ? (
              <div className="fridge-empty">
                <p>Ref is empty. Save a cooked dish or leftovers here.</p>
              </div>
            ) : (
              <div className="fridge-grid">
                {entries.map((entry) => {
                  const dish = DISHES[entry.payload.dishId]
                  if (!dish) return null
                  const remaining = Math.max(0, dish.totalBites - (entry.bitesTaken || 0))
                  return (
                    <div key={entry.id} className="fridge-item">
                      {entry.thumbnail ? (
                        <img src={entry.thumbnail} alt={dish.name} className="fridge-thumb" />
                      ) : (
                        <div className="fridge-thumb placeholder">
                          <DishIcon id={dish.id} size={44} />
                        </div>
                      )}
                      <div className="fridge-item-meta">
                        <span className="fridge-kind">
                          {entry.kind === 'saved'
                            ? 'Ready to send'
                            : entry.kind === 'received'
                              ? `Leftover · ${remaining} left`
                              : `Sent to ${entry.payload.recipientName}`}
                        </span>
                        <strong>{dish.name}</strong>
                      </div>
                      <div className="fridge-item-actions">
                        {entry.kind === 'saved' ? (
                          <button
                            className="fridge-open-btn"
                            onClick={() => {
                              sfx.paper()
                              onSendSavedEntry(entry)
                            }}
                          >
                            <Send size={13} /> Send
                          </button>
                        ) : (
                          <button
                            className="fridge-open-btn"
                            onClick={() => {
                              sfx.paper()
                              onOpenEntry(entry)
                            }}
                          >
                            <MailOpen size={13} /> Open
                          </button>
                        )}
                        <button
                          className="fridge-del-btn"
                          onClick={() => {
                            sfx.tap()
                            onRemoveEntry(entry.id)
                          }}
                          aria-label="Remove"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
