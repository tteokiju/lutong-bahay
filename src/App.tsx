import { useCallback, useEffect, useRef, useState } from 'react'
import { sfx } from './audio/soundEngine'
import { BrandLogo } from './components/BrandLogo'
import { CornerNav } from './components/CornerNav'
import { DishMenuModal } from './components/DishMenuModal'
import { FridgeDrawer } from './components/FridgeDrawer'
import { LetterComposer } from './components/LetterComposer'
import { PlatingTray } from './components/PlatingTray'
import { ReceiptHeader } from './components/ReceiptHeader'
import { RecipientView } from './components/RecipientView'
import { SettingsPopover } from './components/SettingsPopover'
import { ShareModal } from './components/ShareModal'
import { DishIcon, ToppingIcon } from './components/ToppingIcon'
import { DEFAULT_LETTER_SUGGESTIONS, DISHES } from './data/recipes'
import { StageController } from './three/stageController'
import type {
  AppMode,
  AppSettings,
  DishId,
  DoodleStroke,
  FridgeEntry,
  FridgeMagnet,
  GiftPayload,
  PlacedGarnish,
} from './types'
import { clearGiftHash, decodeGiftFromHash, encodeGiftLink } from './utils/share'
import {
  addFridgeEntry,
  loadFridgeChalk,
  loadFridgeEntries,
  loadMagnets,
  loadSettings,
  removeFridgeEntry,
  saveFridgeChalk,
  saveMagnets,
  saveSettings,
} from './utils/storage'

export default function App() {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<StageController | null>(null)

  // Persistent state
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings())
  const [fridgeEntries, setFridgeEntries] = useState<FridgeEntry[]>(() => loadFridgeEntries())
  const [magnets, setMagnets] = useState<FridgeMagnet[]>(() => loadMagnets())
  const [chalk, setChalk] = useState<DoodleStroke[]>(() => loadFridgeChalk())

  // Active flow state
  const [mode, setMode] = useState<AppMode>('hub')
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPreselect, setMenuPreselect] = useState<DishId | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [fridgeOpen, setFridgeOpen] = useState(false)

  // Cooking state
  const [dishId, setDishId] = useState<DishId>('adobo')
  const [variantId, setVariantId] = useState<string>('chicken')
  const [stepIndex, setStepIndex] = useState(0)
  const [stepProgress, setStepProgress] = useState(0)
  const [stepTarget, setStepTarget] = useState(1)

  // Plating state
  const [garnishes, setGarnishes] = useState<PlacedGarnish[]>([])
  const [selectedGarnishUid, setSelectedGarnishUid] = useState<string | null>(null)

  // Letter & share state
  const [senderName, setSenderName] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [letterText, setLetterText] = useState('')
  const [doodle, setDoodle] = useState<DoodleStroke[]>([])
  const [stampId, setStampId] = useState('sampaguita')
  const [sharePayload, setSharePayload] = useState<GiftPayload | null>(null)
  const [shareUrl, setShareUrl] = useState('')
  const [savedCurrentToFridge, setSavedCurrentToFridge] = useState(false)

  // Recipient mode state
  const [activeGift, setActiveGift] = useState<GiftPayload | null>(null)
  const [envelopeOpened, setEnvelopeOpened] = useState(false)
  const [bitesTaken, setBitesTaken] = useState(0)

  const currentDish = DISHES[activeGift && mode === 'recipient' ? activeGift.dishId : dishId]
  const currentStep = currentDish.steps[stepIndex]

  // Keep refs fresh for StageController callbacks
  const modeRef = useRef(mode)
  modeRef.current = mode
  const dishIdRef = useRef(dishId)
  dishIdRef.current = dishId
  const variantIdRef = useRef(variantId)
  variantIdRef.current = variantId
  const stepIndexRef = useRef(stepIndex)
  stepIndexRef.current = stepIndex

  useEffect(() => {
    sfx.muted = settings.muted
    saveSettings(settings)
  }, [settings])

  const advanceStep = useCallback(() => {
    const dish = DISHES[dishIdRef.current]
    const nextIdx = stepIndexRef.current + 1
    if (nextIdx < dish.steps.length) {
      setStepIndex(nextIdx)
      const nextStep = dish.steps[nextIdx]
      setStepProgress(0)
      setStepTarget(nextStep.target)
      stageRef.current?.showCookingStep(dishIdRef.current, variantIdRef.current, nextStep)
    } else {
      // Enter Plating Studio!
      setMode('plate')
      setSelectedGarnishUid(null)
      stageRef.current?.showPlateMode(dishIdRef.current, variantIdRef.current, [])
    }
  }, [])

  // Mount Three.js StageController once
  useEffect(() => {
    if (!hostRef.current) return
    const controller = new StageController(hostRef.current, {
      onHubDishClick: (pickedId) => {
        setMenuPreselect(pickedId)
        setMenuOpen(true)
      },
      onStepProgress: (p, t) => {
        setStepProgress(p)
        setStepTarget(t)
      },
      onStepComplete: () => {
        advanceStep()
      },
      onGarnishSelect: (uid) => setSelectedGarnishUid(uid),
      onGarnishMove: (uid, x, z) => {
        setGarnishes((prev) => prev.map((g) => (g.uid === uid ? { ...g, x, z } : g)))
      },
      onEatBite: (taken) => {
        setBitesTaken(taken)
      },
    })
    stageRef.current = controller

    // Check if opened via a shared gift URL (#gift=...)
    const gift = decodeGiftFromHash()
    if (gift) {
      setActiveGift(gift)
      setMode('recipient')
      setEnvelopeOpened(false)
      setBitesTaken(0)
      setSavedCurrentToFridge(false)
      controller.showEatMode(gift.dishId, gift.variantId, gift.garnishes, 0)
    }

    return () => {
      controller.dispose()
      stageRef.current = null
    }
  }, [advanceStep])

  // Sync garnish additions/rotations/removals with 3D scene
  useEffect(() => {
    if (mode === 'plate') {
      stageRef.current?.syncGarnishes(garnishes)
    }
  }, [garnishes, mode])

  useEffect(() => {
    if (mode === 'plate') {
      stageRef.current?.setSelectedGarnish(selectedGarnishUid)
    }
  }, [selectedGarnishUid, mode])

  const startDish = (dId: DishId, vId: string) => {
    setMenuOpen(false)
    setMenuPreselect(null)
    setDishId(dId)
    setVariantId(vId)
    setStepIndex(0)
    setGarnishes([])
    setSelectedGarnishUid(null)
    setLetterText(DEFAULT_LETTER_SUGGESTIONS[dId])
    setDoodle([])
    setSavedCurrentToFridge(false)
    setActiveGift(null)
    clearGiftHash()

    const firstStep = DISHES[dId].steps[0]
    setStepProgress(0)
    setStepTarget(firstStep.target)
    setMode('cook')
    stageRef.current?.showCookingStep(dId, vId, firstStep)
  }

  const goBack = () => {
    sfx.playPop()
    if (mode === 'cook') {
      if (stepIndex > 0) {
        const prev = stepIndex - 1
        setStepIndex(prev)
        const s = DISHES[dishId].steps[prev]
        setStepProgress(0)
        setStepTarget(s.target)
        stageRef.current?.showCookingStep(dishId, variantId, s)
      } else {
        setMode('hub')
        stageRef.current?.showHub()
      }
    } else if (mode === 'plate') {
      const lastIdx = DISHES[dishId].steps.length - 1
      setStepIndex(lastIdx)
      setMode('cook')
      stageRef.current?.showCookingStep(dishId, variantId, DISHES[dishId].steps[lastIdx])
    } else if (mode === 'letter') {
      setMode('plate')
      stageRef.current?.showPlateMode(dishId, variantId, garnishes)
    } else if (mode === 'share' || mode === 'recipient') {
      clearGiftHash()
      setActiveGift(null)
      setMode('hub')
      stageRef.current?.showHub()
    }
  }

  const handleAddGarnish = (garnishId: string) => {
    const def = currentDish.garnishes.find((g) => g.id === garnishId)
    if (!def) return
    const uid = `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    // Spread new garnishes cleanly around the plate rim so they never hide under meat
    const count = garnishes.length
    const angle = (count * 1.35) + 0.55
    const rad = currentDish.id === 'adobo' ? 0.92 : currentDish.id === 'sinigang' ? 0.62 : 0.58
    const next: PlacedGarnish = {
      uid,
      garnishId,
      x: Math.cos(angle) * rad,
      z: Math.sin(angle) * rad,
      rotY: Math.random() * Math.PI * 2,
      scale: def.scale,
    }
    setGarnishes((prev) => [...prev, next])
    setSelectedGarnishUid(uid)
  }

  const handleRotateSelected = () => {
    if (!selectedGarnishUid) return
    setGarnishes((prev) =>
      prev.map((g) => (g.uid === selectedGarnishUid ? { ...g, rotY: g.rotY + Math.PI / 4 } : g)),
    )
  }

  const handleRemoveSelected = () => {
    if (!selectedGarnishUid) return
    setGarnishes((prev) => prev.filter((g) => g.uid !== selectedGarnishUid))
    setSelectedGarnishUid(null)
  }

  const handleSealAndSend = () => {
    const payload: GiftPayload = {
      v: 1,
      dishId,
      variantId,
      garnishes,
      senderName: senderName.trim() || 'A friend',
      recipientName: recipientName.trim() || 'You',
      letterText: letterText.trim() || DEFAULT_LETTER_SUGGESTIONS[dishId],
      doodle,
      stampId,
      sentAt: new Date().toISOString(),
    }
    const url = encodeGiftLink(payload)
    setSharePayload(payload)
    setShareUrl(url)
    setSavedCurrentToFridge(false)
    setMode('share')
    stageRef.current?.showServePreview(dishId, variantId, garnishes)
  }

  const handleSaveGiftToFridge = (payload: GiftPayload, kind: 'sent' | 'received') => {
    const thumb = stageRef.current?.captureThumbnail()
    const entry: FridgeEntry = {
      id: `${kind}-${payload.sentAt}-${payload.dishId}`,
      kind,
      payload,
      thumbnail: thumb,
      savedAt: new Date().toISOString(),
      bitesTaken: 0,
    }
    setFridgeEntries(addFridgeEntry(entry))
    setSavedCurrentToFridge(true)
  }

  const handleOpenFridgeEntry = (entry: FridgeEntry) => {
    setFridgeOpen(false)
    setActiveGift(entry.payload)
    setDishId(entry.payload.dishId)
    setVariantId(entry.payload.variantId)
    setMode('recipient')
    setEnvelopeOpened(true)
    setBitesTaken(0)
    setSavedCurrentToFridge(true)
    stageRef.current?.showEatMode(
      entry.payload.dishId,
      entry.payload.variantId,
      entry.payload.garnishes,
      0,
    )
  }

  return (
    <div className="app-shell sprinkle-bg">
      {/* Live 3D Three.js Diorama Canvas */}
      <div ref={hostRef} className="stage-canvas-host" />

      {/* Floating die-cut hub stickers — custom illustrated Filipino food icons */}
      {mode === 'hub' && (
        <>
          <div className="hub-sticker s1" aria-hidden="true">
            <DishIcon id="leche-flan" size={38} />
          </div>
          <div className="hub-sticker s2" aria-hidden="true">
            <ToppingIcon id="calamansi" size={34} />
          </div>
          <div className="hub-sticker s3" aria-hidden="true">
            <ToppingIcon id="chili" size={34} />
          </div>
        </>
      )}

      {/* Minimal circular floating corner navigation */}
      <CornerNav
        leftKind={mode === 'hub' ? 'fridge' : 'back'}
        leftBadgeCount={fridgeEntries.length}
        onLeft={() => {
          sfx.playPop()
          if (mode === 'hub') setFridgeOpen(true)
          else goBack()
        }}
        rightKind={mode === 'hub' ? 'menu' : 'settings'}
        onRight={() => {
          sfx.playPop()
          if (mode === 'hub') {
            setMenuPreselect(null)
            setMenuOpen(true)
          } else {
            setSettingsOpen(true)
          }
        }}
      />

      {/* ---------- HUB MODE ---------- */}
      {mode === 'hub' && (
        <>
          <header className="hub-top">
            <BrandLogo showTagline />
          </header>

          <footer className="hub-bottom">
            <p className="hub-hint">Tap a dish on the counter, or open the menu</p>
            <div className="hub-actions">
              <button
                className="cta-blue full"
                onClick={() => {
                  sfx.playPop()
                  setMenuPreselect(null)
                  setMenuOpen(true)
                }}
              >
                Cook a Filipino dish
              </button>
              <button
                className="menu-badge-btn"
                onClick={() => {
                  sfx.playPop()
                  setMenuPreselect(null)
                  setMenuOpen(true)
                }}
                aria-label="Open dish menu"
              >
                <span>📖</span>
                menu
              </button>
            </div>
          </footer>
        </>
      )}

      {/* ---------- COOK MODE ---------- */}
      {mode === 'cook' && currentStep && (
        <>
          <div className="receipt-wrap">
            <ReceiptHeader
              icon={currentStep.icon}
              stepNumber={currentStep.number}
              title={currentStep.title}
              instruction={currentStep.instruction}
              progress={stepProgress}
              target={stepTarget}
              badge={currentStep.badge}
            />
          </div>

          <div className="cook-bottom">
            <span className="cook-step-pill">
              {currentDish.name} · Step {stepIndex + 1} of {currentDish.steps.length}
            </span>
            {settings.showAssist && (
              <button
                className="quiet-link"
                onClick={() => stageRef.current?.autoCompleteCurrentStep()}
              >
                Do it for me
              </button>
            )}
          </div>
        </>
      )}

      {/* ---------- PLATE MODE ---------- */}
      {mode === 'plate' && (
        <>
          <div className="receipt-wrap">
            <ReceiptHeader
              icon="🍽️"
              title={`Plate your ${currentDish.name}`}
              instruction="Tap garnishes below to add them, then drag to arrange."
            />
          </div>

          <PlatingTray
            dish={currentDish}
            garnishes={garnishes}
            selectedUid={selectedGarnishUid}
            onAddGarnish={handleAddGarnish}
            onRotateSelected={handleRotateSelected}
            onRemoveSelected={handleRemoveSelected}
            onDonePlating={() => {
              setMode('letter')
              stageRef.current?.showServePreview(dishId, variantId, garnishes)
            }}
          />
        </>
      )}

      {/* ---------- LETTER MODE ---------- */}
      {mode === 'letter' && (
        <>
          <div className="receipt-wrap">
            <ReceiptHeader
              icon="💌"
              title="Write a note"
              instruction="Add a short message, doodle a heart, and seal it in an envelope."
            />
          </div>

          <LetterComposer
            dish={currentDish}
            senderName={senderName}
            recipientName={recipientName}
            letterText={letterText}
            doodle={doodle}
            stampId={stampId}
            onChangeSender={setSenderName}
            onChangeRecipient={setRecipientName}
            onChangeLetter={setLetterText}
            onChangeDoodle={setDoodle}
            onChangeStamp={setStampId}
            onSealAndSend={handleSealAndSend}
          />
        </>
      )}

      {/* ---------- SHARE MODE ---------- */}
      {mode === 'share' && sharePayload && (
        <ShareModal
          dish={currentDish}
          payload={sharePayload}
          shareUrl={shareUrl}
          savedToFridge={savedCurrentToFridge}
          onPreviewRecipient={() => {
            setActiveGift(sharePayload)
            setEnvelopeOpened(false)
            setBitesTaken(0)
            setMode('recipient')
            stageRef.current?.showEatMode(
              sharePayload.dishId,
              sharePayload.variantId,
              sharePayload.garnishes,
              0,
            )
          }}
          onSaveToFridge={() => handleSaveGiftToFridge(sharePayload, 'sent')}
          onCookAnother={() => {
            clearGiftHash()
            setMode('hub')
            stageRef.current?.showHub()
            setMenuOpen(true)
          }}
        />
      )}

      {/* ---------- RECIPIENT MODE ---------- */}
      {mode === 'recipient' && activeGift && (
        <>
          {envelopeOpened && (
            <div className="receipt-wrap">
              <ReceiptHeader
                icon={activeGift.dishId === 'adobo' ? '🍗' : activeGift.dishId === 'sinigang' ? '🥘' : '🍮'}
                title={
                  bitesTaken >= currentDish.totalBites
                    ? 'Ubos na!'
                    : `Warm ${currentDish.name} for ${activeGift.recipientName}`
                }
                instruction={
                  bitesTaken >= currentDish.totalBites
                    ? 'Every last bite enjoyed.'
                    : `Tap the dish to take a ${currentDish.eatVerb}.`
                }
                progress={bitesTaken}
                target={currentDish.totalBites}
              />
            </div>
          )}

          <RecipientView
            dish={currentDish}
            payload={activeGift}
            bitesTaken={bitesTaken}
            opened={envelopeOpened}
            savedToFridge={savedCurrentToFridge}
            onOpenEnvelope={() => setEnvelopeOpened(true)}
            onTakeBite={() => stageRef.current?.takeBite()}
            onSaveToFridge={() => handleSaveGiftToFridge(activeGift, 'received')}
            onBackToKitchen={() => {
              clearGiftHash()
              setActiveGift(null)
              setMode('hub')
              stageRef.current?.showHub()
            }}
          />
        </>
      )}

      {/* ---------- MODALS ---------- */}
      {menuOpen && (
        <DishMenuModal
          initialDishId={menuPreselect}
          onClose={() => setMenuOpen(false)}
          onStartDish={startDish}
        />
      )}

      {fridgeOpen && (
        <FridgeDrawer
          entries={fridgeEntries}
          magnets={magnets}
          chalk={chalk}
          onUpdateMagnets={(next) => {
            setMagnets(next)
            saveMagnets(next)
          }}
          onUpdateChalk={(next) => {
            setChalk(next)
            saveFridgeChalk(next)
          }}
          onOpenEntry={handleOpenFridgeEntry}
          onRemoveEntry={(id) => setFridgeEntries(removeFridgeEntry(id))}
          onClose={() => setFridgeOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsPopover
          settings={settings}
          onChange={setSettings}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  )
}
