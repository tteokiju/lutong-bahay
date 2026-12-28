import React, { useState } from 'react'
import { Check, Copy, Eye, Refrigerator, RotateCcw } from 'lucide-react'
import type { DishDef, GiftPayload } from '../types'
import { sfx } from '../audio/soundEngine'
import { StampBadge } from './StampBadge'

interface ShareModalProps {
  dish: DishDef
  payload: GiftPayload
  shareUrl: string
  onPreviewRecipient: () => void
  onSaveToFridge: () => void
  savedToFridge: boolean
  onCookAnother: () => void
}

export const ShareModal: React.FC<ShareModalProps> = ({
  dish,
  payload,
  shareUrl,
  onPreviewRecipient,
  onSaveToFridge,
  savedToFridge,
  onCookAnother,
}) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl)
      sfx.playChime(false)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      // Fallback for non-HTTPS contexts
      const ta = document.createElement('textarea')
      ta.value = shareUrl
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      sfx.playChime(false)
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    }
  }

  return (
    <div className="share-overlay">
      <div className="share-card">
        <div className="mini-envelope">
          <div className="mini-env-meta">
            <span className="env-from">From {payload.senderName || 'You'}</span>
            <span className="env-to-label">To</span>
            <strong className="env-to">{payload.recipientName || 'Someone special'}</strong>
          </div>
          <StampBadge stampId={payload.stampId} dateIso={payload.sentAt} small />
        </div>

        <h2 className="share-title">Your {dish.name} is wrapped!</h2>
        <p className="share-sub">
          Anyone with this link can open it right in their browser, read your letter, and eat every{' '}
          {dish.eatVerb}.
        </p>

        <div className="share-link-box">
          <input type="text" readOnly value={shareUrl} aria-label="Shareable link" />
          <button className={`copy-btn ${copied ? 'copied' : ''}`} onClick={handleCopy}>
            {copied ? (
              <>
                <Check size={15} /> Copied
              </>
            ) : (
              <>
                <Copy size={15} /> Copy
              </>
            )}
          </button>
        </div>

        <button
          className="cta-blue full"
          onClick={() => {
            sfx.playPaper()
            onPreviewRecipient()
          }}
        >
          <Eye size={17} /> Preview how they&apos;ll open it
        </button>

        <div className="share-secondary-row">
          <button
            className="soft-pill-btn"
            onClick={() => {
              sfx.playPop()
              onSaveToFridge()
            }}
            disabled={savedToFridge}
          >
            <Refrigerator size={15} /> {savedToFridge ? 'Saved to fridge' : 'Save to fridge'}
          </button>
          <button
            className="soft-pill-btn"
            onClick={() => {
              sfx.playPop()
              onCookAnother()
            }}
          >
            <RotateCcw size={15} /> Cook another
          </button>
        </div>
      </div>
    </div>
  )
}
