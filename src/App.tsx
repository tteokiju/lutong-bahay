import { useCallback, useEffect, useRef, useState } from 'react'
import { Music, VolumeX } from 'lucide-react'
import { sfx } from './audio/soundEngine'
import { AuthModal } from './components/AuthModal'
import { BrandLogo } from './components/BrandLogo'
import { CorkboardModal } from './components/CorkboardModal'
import { CornerNav } from './components/CornerNav'
import { DishMenuModal } from './components/DishMenuModal'
import { FridgeDrawer } from './components/FridgeDrawer'
import { LetterComposer } from './components/LetterComposer'
import { PlatingTray } from './components/PlatingTray'
import { ReceiptHeader } from './components/ReceiptHeader'
import { RecipientView } from './components/RecipientView'
import { SettingsPopover } from './components/SettingsPopover'
import { ShareModal } from './components/ShareModal'
import { DEFAULT_LETTER_SUGGESTIONS, DISHES } from './data/recipes'
import { backend } from './lib/backend'
import { StageController } from './three/stageController'
import type {
  AppMode,
  AppSettings,
  CorkboardNote,
  DishId,
  DoodleStroke,
  FridgeEntry,
  FridgeMagnet,
  GiftPayload,
  IngredientId,
  PlacedGarnish,
  UserAccount,
} from './types'
import { clearGiftHash, decodeGiftFromHash, encodeGiftLink } from './utils/share'
import {
  loadFridgeChalk,
  loadMagnets,
  loadSettings,
  saveFridgeChalk,
  saveMagnets,
  saveSettings,
} from './utils/storage'

export default function App() {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<StageController | null>(null)

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings())
  const [user, setUser] = useState<UserAccount | null>(null)
  const [authReason, setAuthReason] = useState<string | null>(null)
  const pendingAuthActionRef = useRef<((u: UserAccount) => Promise<void> | void) | null>(null)

  const [fridgeEntries, setFridgeEntries] = useState<FridgeEntry[]>([])
  const [corkboardNotes, setCorkboardNotes] = useState<CorkboardNote[]>([])
  const [magnets, setMagnets] = useState<FridgeMagnet[]>(() => loadMagnets())
  const [chalk, setChalk] = useState<DoodleStroke[]>(() => loadFridgeChalk())

  const [mode, setMode] = useState<AppMode>('hub')
  const [menuOpen, setMenuOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [fridgeOpen, setFridgeOpen] = useState(false)
  const [corkboardOpen, setCorkboardOpen] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const [dishId, setDishId] = useState<DishId>('adobo')
  const [variantId, setVariantId] = useState<string>('classic')
  const [stepIndex, setStepIndex] = useState(0)
  const [stepProgress, setStepProgress] = useState(0)
  const [stepTarget, setStepTarget] = useState(1)

  const [garnishes, setGarnishes] = useState<PlacedGarnish[]>([])
  const [selectedGarnishUid, setSelectedGarnishUid] = useState<string | null>(null)
  const [activeSavedEntryId, setActiveSavedEntryId] = useState<string | null>(null)

  const [senderName, setSenderName] = useState('')
  const [recipientName, setRecipientName] = useState('')
  const [letterText, setLetterText] = useState('')
  const [doodle, setDoodle] = useState<DoodleStroke[]>([])
  const [stampId, setStampId] = useState('sampaguita')
  const [sharePayload, setSharePayload] = useState<GiftPayload | null>(null)
  const [shareUrl, setShareUrl] = useState('')
  const [savedCurrentToFridge, setSavedCurrentToFridge] = useState(false)
  const [pinnedCurrentNote, setPinnedCurrentNote] = useState(false)

  const [activeGift, setActiveGift] = useState<GiftPayload | null>(null)
  const [envelopeOpened, setEnvelopeOpened] = useState(false)
  const [bitesTaken, setBitesTaken] = useState(0)

  const currentDish = DISHES[activeGift && mode === 'recipient' ? activeGift.dishId : dishId]
  const currentStep = currentDish.steps[stepIndex]

  const dishIdRef = useRef(dishId)
  dishIdRef.current = dishId
  const variantIdRef = useRef(variantId)
  variantIdRef.current = variantId
  const stepIndexRef = useRef(stepIndex)
  stepIndexRef.current = stepIndex

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2600)
  }, [])

  // Load persistent session & sync user's Fridge + Corkboard
  useEffect(() => {
    let active = true
    const syncUser = async (u: UserAccount | null) => {
      if (!active) return
      setUser(u)
      if (u) {
        const [f, c] = await Promise.all([
          backend.listFridgeDishes(u.id),
          backend.listCorkboardNotes(u.id),
        ])
        if (!active) return
        setFridgeEntries(f)
        setCorkboardNotes(c)
        setSenderName((prev) => prev || u.name)
      } else {
        setFridgeEntries([])
        setCorkboardNotes([])
      }
    }
    backend.getCurrentUser().then(syncUser)
    const unsub = backend.onAuthChange(syncUser)
    return () => {
      active = false
      unsub()
    }
  }, [])

  const requireAuth = useCallback(
    (reason: string, action: (u: UserAccount) => Promise<void> | void) => {
      if (user) {
        action(user)
      } else {
        pendingAuthActionRef.current = action
        setAuthReason(reason)
      }
    },
    [user],
  )

  useEffect(() => {
    sfx.muted = settings.muted
    sfx.musicEnabled = settings.musicEnabled
    if (stageRef.current) stageRef.current.reducedMotion = settings.reducedMotion
    saveSettings(settings)
  }, [settings])

  const advanceStep = useCallback(() => {
    const dish = DISHES[dishIdRef.current]
    const nextIdx = stepIndexRef.current + 1
    if (nextIdx < dish.steps.length) {
      setStepIndex(nextIdx)
      const nextStep = dish.steps[nextIdx]
      setStepProgress(0)
      stageRef.current?.showCookingStep(dishIdRef.current, variantIdRef.current, nextStep)
    } else {
      setMode('plate')
      setSelectedGarnishUid(null)
      stageRef.current?.showPlateMode(dishIdRef.current, variantIdRef.current, [])
    }
  }, [])

  const startDish = useCallback((dId: DishId, vId = 'classic') => {
    setMenuOpen(false)
    setDishId(dId)
    setVariantId(vId)
    setStepIndex(0)
    setGarnishes([])
    setSelectedGarnishUid(null)
    setActiveSavedEntryId(null)
    setLetterText(DEFAULT_LETTER_SUGGESTIONS[dId])
    setDoodle([])
    setSavedCurrentToFridge(false)
    setPinnedCurrentNote(false)
    setActiveGift(null)
    clearGiftHash()

    const firstStep = DISHES[dId].steps[0]
    setStepProgress(0)
    setMode('cook')
    stageRef.current?.showCookingStep(dId, vId, firstStep)
  }, [])

  useEffect(() => {
    if (!hostRef.current) return
    const controller = new StageController(hostRef.current, {
      onHubDishClick: (pickedId) => startDish(pickedId, 'classic'),
      onHubFridgeClick: () => setFridgeOpen(true),
      onHubCorkboardClick: () => setCorkboardOpen(true),
      onStepProgress: (p, t) => {
        setStepProgress(p)
        setStepTarget(t)
      },
      onStepComplete: () => advanceStep(),
      onGarnishSelect: (uid) => setSelectedGarnishUid(uid),
      onGarnishMove: (uid, x, z) => {
        setGarnishes((prev) => prev.map((g) => (g.uid === uid ? { ...g, x, z } : g)))
      },
      onEatBite: (taken) => setBitesTaken(taken),
    })
    stageRef.current = controller

    const gift = decodeGiftFromHash()
    if (gift) {
      setActiveGift(gift)
      setMode('recipient')
      setEnvelopeOpened(false)
      setBitesTaken(0)
      setSavedCurrentToFridge(false)
      setPinnedCurrentNote(false)
      controller.showEatMode(gift.dishId, gift.variantId, gift.garnishes, 0)
    }

    return () => {
      controller.dispose()
      stageRef.current = null
    }
  }, [advanceStep, startDish])

  useEffect(() => {
    if (mode === 'plate') stageRef.current?.syncGarnishes(garnishes)
  }, [garnishes, mode])

  useEffect(() => {
    if (mode === 'plate') stageRef.current?.setSelectedGarnish(selectedGarnishUid)
  }, [selectedGarnishUid, mode])

  const handleRotateSelected = useCallback(() => {
    setGarnishes((prev) => {
      const targetUid = selectedGarnishUid || prev[prev.length - 1]?.uid
      if (!targetUid) return prev
      return prev.map((g) => (g.uid === targetUid ? { ...g, rotY: g.rotY + Math.PI / 4 } : g))
    })
  }, [selectedGarnishUid])

  // Keyboard 'R' shortcut to rotate selected garnish during plating stage
  useEffect(() => {
    if (mode !== 'plate') return
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (ev.key === 'r' || ev.key === 'R') {
        ev.preventDefault()
        sfx.tap()
        handleRotateSelected()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mode, handleRotateSelected])

  const goBack = () => {
    sfx.tap()
    if (mode === 'cook') {
      if (stepIndex > 0) {
        const prev = stepIndex - 1
        setStepIndex(prev)
        const s = DISHES[dishId].steps[prev]
        setStepProgress(0)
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

  const handleAddGarnish = (garnishId: IngredientId) => {
    const def = currentDish.garnishes.find((g) => g.id === garnishId)
    if (!def) return
    const uid = `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const count = garnishes.length
    const angle = count * 1.45 + 0.55
    const rad = currentDish.id === 'halo-halo' ? 0.36 : currentDish.id === 'adobo' ? 0.92 : 0.64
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

  const handleRemoveSelected = () => {
    if (!selectedGarnishUid) return
    setGarnishes((prev) => prev.filter((g) => g.uid !== selectedGarnishUid))
    setSelectedGarnishUid(null)
  }

  const handleSavePlatedForLater = () => {
    const thumb = stageRef.current?.captureThumbnail()
    requireAuth('Sign in to store this dish in your ref and send it anytime.', async (u) => {
      const now = new Date().toISOString()
      const payload: GiftPayload = {
        v: 1,
        dishId,
        variantId,
        garnishes,
        senderName: senderName.trim() || u.name,
        recipientName: '',
        letterText: DEFAULT_LETTER_SUGGESTIONS[dishId],
        doodle: [],
        stampId,
        sentAt: now,
      }
      const entry: FridgeEntry = {
        id: `saved-${Date.now()}-${dishId}`,
        kind: 'saved',
        payload,
        thumbnail: thumb,
        savedAt: now,
        bitesTaken: 0,
      }
      const next = await backend.saveFridgeDish(u.id, entry)
      setFridgeEntries(next)
      setMode('hub')
      stageRef.current?.showHub()
      showToast('Saved in ref — send anytime!')
    })
  }

  const handleSealAndSend = () => {
    const payload: GiftPayload = {
      v: 1,
      dishId,
      variantId,
      garnishes,
      senderName: senderName.trim() || user?.name || 'A friend',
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

    // If this dish was sent from the fridge's saved queue, remove the old draft entry
    if (activeSavedEntryId && user) {
      backend.deleteFridgeDish(user.id, activeSavedEntryId).then(setFridgeEntries)
      setActiveSavedEntryId(null)
    }
  }

  const handleSaveGiftToFridge = (payload: GiftPayload, kind: 'sent' | 'received', bites = 0) => {
    const thumb = stageRef.current?.captureThumbnail()
    const reason =
      kind === 'received'
        ? 'Sign in to keep these leftovers in your ref.'
        : 'Sign in to keep this dish in your ref.'
    requireAuth(reason, async (u) => {
      const entry: FridgeEntry = {
        id: `${kind}-${payload.sentAt}-${payload.dishId}`,
        kind,
        payload,
        thumbnail: thumb,
        savedAt: new Date().toISOString(),
        bitesTaken: bites,
      }
      const next = await backend.saveFridgeDish(u.id, entry)
      setFridgeEntries(next)
      setSavedCurrentToFridge(true)
      showToast(kind === 'received' ? 'Leftovers kept in ref' : 'Saved in ref')
    })
  }

  const handlePinNoteToCorkboard = (payload: GiftPayload) => {
    requireAuth('Sign in to pin this note onto your kitchen corkboard.', async (u) => {
      const note: CorkboardNote = {
        id: `note-${payload.sentAt}-${payload.dishId}`,
        dishId: payload.dishId,
        senderName: payload.senderName || 'A friend',
        recipientName: payload.recipientName || u.name,
        letterText: payload.letterText,
        doodle: payload.doodle,
        stampId: payload.stampId,
        createdAt: payload.sentAt || new Date().toISOString(),
      }
      const next = await backend.saveCorkboardNote(u.id, note)
      setCorkboardNotes(next)
      setPinnedCurrentNote(true)
      showToast('Note pinned to corkboard')
    })
  }

  const handleOpenFridgeEntry = (entry: FridgeEntry) => {
    setFridgeOpen(false)
    setActiveGift(entry.payload)
    setDishId(entry.payload.dishId)
    setVariantId(entry.payload.variantId)
    setMode('recipient')
    setEnvelopeOpened(true)
    const startBites = entry.bitesTaken || 0
    setBitesTaken(startBites)
    setSavedCurrentToFridge(true)
    setPinnedCurrentNote(false)
    stageRef.current?.showEatMode(entry.payload.dishId, entry.payload.variantId, entry.payload.garnishes, startBites)
  }

  const handleSendSavedEntry = (entry: FridgeEntry) => {
    setFridgeOpen(false)
    setDishId(entry.payload.dishId)
    setVariantId(entry.payload.variantId)
    setGarnishes(entry.payload.garnishes)
    setLetterText(entry.payload.letterText || DEFAULT_LETTER_SUGGESTIONS[entry.payload.dishId])
    setStampId(entry.payload.stampId || 'sampaguita')
    setDoodle(entry.payload.doodle || [])
    setActiveSavedEntryId(entry.id)
    setMode('letter')
    stageRef.current?.showServePreview(entry.payload.dishId, entry.payload.variantId, entry.payload.garnishes)
  }

  const handleSignOut = async () => {
    await backend.signOut()
    setUser(null)
    setFridgeEntries([])
    setCorkboardNotes([])
    setSettingsOpen(false)
    showToast('Signed out')
  }

  return (
    <div className="app-shell sprinkle-bg">
      <div ref={hostRef} className="stage-canvas-host" />

      <CornerNav
        leftKind={mode === 'hub' ? 'fridge' : 'back'}
        leftBadgeCount={fridgeEntries.length}
        onLeft={() => {
          sfx.tap()
          if (mode === 'hub') setFridgeOpen(true)
          else goBack()
        }}
        showCorkboard={mode === 'hub'}
        corkboardCount={corkboardNotes.length}
        onOpenCorkboard={() => {
          sfx.tap()
          setCorkboardOpen(true)
        }}
        rightKind={mode === 'hub' ? 'menu' : 'settings'}
        onRight={() => {
          sfx.tap()
          if (mode === 'hub') setMenuOpen(true)
          else setSettingsOpen(true)
        }}
        showHubSettings={mode === 'hub'}
        onHubSettings={() => {
          sfx.tap()
          setSettingsOpen(true)
        }}
      />

      {toastMsg && <div className="app-toast">{toastMsg}</div>}

      {mode === 'hub' && (
        <>
          <header className="hub-top">
            <BrandLogo showTagline={false} />
          </header>

          <footer className="hub-bottom">
            <div className="hub-actions">
              <button
                className="cta-blue full"
                onClick={() => {
                  sfx.tap()
                  setMenuOpen(true)
                }}
              >
                Cook
              </button>
            </div>
          </footer>
        </>
      )}

      {mode === 'cook' && currentStep && (
        <>
          <div className="receipt-wrap">
            <ReceiptHeader
              title={currentStep.title}
              instruction={
                currentStep.action === 'packet' && stepProgress >= 1
                  ? 'Drag over pot to pour'
                  : currentStep.hint
              }
              progress={stepProgress}
              target={stepTarget}
            />
          </div>

          <div className="cook-bottom">
            {settings.showAssist && (
              <button className="quiet-link" onClick={() => stageRef.current?.autoCompleteCurrentStep()}>
                Do it for me
              </button>
            )}
          </div>
        </>
      )}

      {mode === 'plate' && (
        <>
          <div className="receipt-wrap">
            <ReceiptHeader title={`Plate ${currentDish.name}`} instruction="Tap to add · Drag to move · R to rotate" />
          </div>

          <PlatingTray
            dish={currentDish}
            garnishes={garnishes}
            selectedUid={selectedGarnishUid}
            onAddGarnish={handleAddGarnish}
            onRotateSelected={handleRotateSelected}
            onRemoveSelected={handleRemoveSelected}
            onSaveForLater={handleSavePlatedForLater}
            onDonePlating={() => {
              setMode('letter')
              stageRef.current?.showServePreview(dishId, variantId, garnishes)
            }}
          />
        </>
      )}

      {mode === 'letter' && (
        <>
          <div className="receipt-wrap">
            <ReceiptHeader title="Note" instruction="Tuck in a message" />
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
            setSavedCurrentToFridge(false)
            setPinnedCurrentNote(false)
            setMode('recipient')
            stageRef.current?.showEatMode(sharePayload.dishId, sharePayload.variantId, sharePayload.garnishes, 0)
          }}
          onSaveToFridge={() => handleSaveGiftToFridge(sharePayload, 'sent', 0)}
          onCookAnother={() => {
            clearGiftHash()
            setMode('hub')
            stageRef.current?.showHub()
            setMenuOpen(true)
          }}
        />
      )}

      {mode === 'recipient' && activeGift && (
        <>
          {envelopeOpened && (
            <div className="receipt-wrap">
              <ReceiptHeader
                title={bitesTaken >= currentDish.totalBites ? 'Ubos na.' : currentDish.name}
                instruction={
                  bitesTaken >= currentDish.totalBites ? 'All done' : `Tap to take a ${currentDish.eatVerb}`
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
            pinnedNote={pinnedCurrentNote}
            onOpenEnvelope={() => setEnvelopeOpened(true)}
            onTakeBite={() => stageRef.current?.takeBite()}
            onSaveToFridge={() => handleSaveGiftToFridge(activeGift, 'received', bitesTaken)}
            onPinNote={() => handlePinNoteToCorkboard(activeGift)}
            onBackToKitchen={() => {
              clearGiftHash()
              setActiveGift(null)
              setMode('hub')
              stageRef.current?.showHub()
            }}
          />
        </>
      )}

      {menuOpen && <DishMenuModal onClose={() => setMenuOpen(false)} onStartDish={startDish} />}

      {fridgeOpen && (
        <FridgeDrawer
          user={user}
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
          onSendSavedEntry={handleSendSavedEntry}
          onRemoveEntry={(id) => {
            if (user) backend.deleteFridgeDish(user.id, id).then(setFridgeEntries)
          }}
          onRequestAuth={() => {
            setFridgeOpen(false)
            setAuthReason('Sign in to access and save dishes in your ref.')
          }}
          onClose={() => setFridgeOpen(false)}
        />
      )}

      {corkboardOpen && (
        <CorkboardModal
          user={user}
          notes={corkboardNotes}
          onDelete={(id: string) => {
            if (user) backend.deleteCorkboardNote(user.id, id).then(setCorkboardNotes)
          }}
          onRequestAuth={() => {
            setCorkboardOpen(false)
            setAuthReason('Sign in to view and pin notes on your corkboard.')
          }}
          onClose={() => setCorkboardOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsPopover
          settings={settings}
          user={user}
          onChange={setSettings}
          onSignIn={() => {
            setSettingsOpen(false)
            setAuthReason('Sign in to save dishes in your ref and notes on your corkboard.')
          }}
          onSignOut={handleSignOut}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {authReason !== null && (
        <AuthModal
          reason={authReason}
          onSuccess={async (u) => {
            setAuthReason(null)
            setUser(u)
            const [f, c] = await Promise.all([
              backend.listFridgeDishes(u.id),
              backend.listCorkboardNotes(u.id),
            ])
            setFridgeEntries(f)
            setCorkboardNotes(c)
            setSenderName((prev) => prev || u.name)
            const fn = pendingAuthActionRef.current
            pendingAuthActionRef.current = null
            if (fn) await fn(u)
            else showToast(`Welcome, ${u.name}!`)
          }}
          onClose={() => {
            setAuthReason(null)
            pendingAuthActionRef.current = null
          }}
        />
      )}

      {/* Lower-right floating chill BGM toggle button */}
      <button
        className={`bgm-fab ${settings.musicEnabled && !settings.muted ? 'on' : ''}`}
        onClick={() => {
          sfx.unlock()
          const nextMusic = !settings.musicEnabled
          setSettings((prev) => ({ ...prev, musicEnabled: nextMusic, muted: nextMusic ? false : prev.muted }))
          sfx.tap()
        }}
        aria-label={settings.musicEnabled ? 'Mute background music' : 'Play background music'}
        title={settings.musicEnabled ? 'Music on' : 'Music off'}
      >
        {settings.musicEnabled && !settings.muted ? (
          <Music size={19} strokeWidth={2.2} />
        ) : (
          <VolumeX size={19} strokeWidth={2.1} />
        )}
      </button>
    </div>
  )
}
