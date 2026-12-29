import { useCallback, useEffect, useRef, useState } from 'react'
import { Music, RefreshCw, VolumeX } from 'lucide-react'
import { sfx } from './audio/soundEngine'
import { AuthModal } from './components/AuthModal'
import { BrandLogo } from './components/BrandLogo'
import { CorkboardModal } from './components/CorkboardModal'
import { CornerNav } from './components/CornerNav'
import { DishMenuModal } from './components/DishMenuModal'
import { FridgeDrawer } from './components/FridgeDrawer'
import { IngredientHoverLabel } from './components/IngredientHoverLabel'
import { LetterComposer } from './components/LetterComposer'
import { PlatingTray } from './components/PlatingTray'
import { ReceiptHeader } from './components/ReceiptHeader'
import { RecipeBooklet } from './components/RecipeBooklet'
import { RecipientView } from './components/RecipientView'
import { SettingsPopover } from './components/SettingsPopover'
import { ShareModal } from './components/ShareModal'
import { DEFAULT_LETTER_SUGGESTIONS, DISHES, DISH_LIST, rollDishBiteCount } from './data/recipes'
import { fetchPublicAppSettings, initAnalytics, trackEvent, type PublicAppSettings } from './lib/analytics'
import { backend, getClientId } from './lib/backend'
import { isAdminEmail } from './lib/supabaseClient'
import { StageController } from './three/stageController'
import { setGraphicsQuality } from './three/stylizedFoodMaterials'
import type {
  AppMode,
  AppSettings,
  CorkboardNote,
  DishId,
  DoodleStroke,
  FridgeEntry,
  FridgeMagnet,
  GarnishDef,
  GiftPayload,
  IngredientId,
  PlacedGarnish,
  PlateStyleId,
  UserAccount,
} from './types'
import { clearGiftHash, decodeGiftFromLocation, encodeGiftLink } from './utils/share'
import {
  loadFridgeChalk,
  loadMagnets,
  loadSettings,
  saveFridgeChalk,
  saveMagnets,
  saveSettings,
} from './utils/storage'

function pickRandomFourDishes(prev: DishId[], disabled: DishId[] = []): DishId[] {
  const all = DISH_LIST.map((d) => d.id).filter((id) => !disabled.includes(id))
  if (all.length <= 4) return all
  for (let attempt = 0; attempt < 6; attempt++) {
    const shuffled = [...all].sort(() => Math.random() - 0.5).slice(0, 4)
    if (shuffled.some((id) => !prev.includes(id))) return shuffled
  }
  return all.slice(0, 4)
}

export default function App() {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<StageController | null>(null)

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings())
  const [user, setUser] = useState<UserAccount | null>(null)
  const [authReason, setAuthReason] = useState<string | null>(null)
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup' | 'forgot' | 'recovery'>('signin')
  const pendingAuthActionRef = useRef<((u: UserAccount) => Promise<void> | void) | null>(null)
  const postLoginNextRef = useRef<string | null>(null)

  const [fridgeEntries, setFridgeEntries] = useState<FridgeEntry[]>([])
  const [corkboardNotes, setCorkboardNotes] = useState<CorkboardNote[]>([])
  const [magnets, setMagnets] = useState<FridgeMagnet[]>(() => loadMagnets())
  const [chalk, setChalk] = useState<DoodleStroke[]>(() => loadFridgeChalk())
  const [counterDishes, setCounterDishes] = useState<DishId[]>(['adobo', 'bulalo', 'leche-flan', 'halo-halo'])
  const [publicConfig, setPublicConfig] = useState<PublicAppSettings | null>(null)
  const dishStartedAtRef = useRef<number>(0)
  const dishLoggedRef = useRef<boolean>(false)
  const giftOpenedLoggedRef = useRef<Set<string>>(new Set())

  const [mode, setMode] = useState<AppMode>('hub')
  const [menuOpen, setMenuOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [fridgeOpen, setFridgeOpen] = useState(false)
  const [corkboardOpen, setCorkboardOpen] = useState(false)
  const [toastMsg, setToastMsg] = useState<string | null>(null)

  const [dishId, setDishId] = useState<DishId>('adobo')
  const [variantId, setVariantId] = useState<string>('classic')
  const [plateStyle, setPlateStyle] = useState<PlateStyleId>('speckled-blue')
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
  const [isRecipientPreview, setIsRecipientPreview] = useState(false)
  const [isFromOwnFridge, setIsFromOwnFridge] = useState(false)
  const [giftBlockedReason, setGiftBlockedReason] = useState<'eaten' | 'self' | null>(null)
  const [envelopeOpened, setEnvelopeOpened] = useState(false)
  const [bitesTaken, setBitesTaken] = useState(0)
  const [eatTotalBites, setEatTotalBites] = useState(5)
  const [bookletOpen, setBookletOpen] = useState(false)
  const [hoveredIng, setHoveredIng] = useState<{ id: IngredientId; x: number; y: number } | null>(null)

  const currentDish = DISHES[activeGift && mode === 'recipient' ? activeGift.dishId : dishId]
  const currentStep = currentDish.steps[stepIndex]

  const dishIdRef = useRef(dishId)
  dishIdRef.current = dishId
  const variantIdRef = useRef(variantId)
  variantIdRef.current = variantId
  const plateStyleRef = useRef(plateStyle)
  plateStyleRef.current = plateStyle
  const stepIndexRef = useRef(stepIndex)
  stepIndexRef.current = stepIndex
  const activeGiftRef = useRef(activeGift)
  activeGiftRef.current = activeGift
  const isPreviewRef = useRef(isRecipientPreview)
  isPreviewRef.current = isRecipientPreview
  const isFromOwnFridgeRef = useRef(isFromOwnFridge)
  isFromOwnFridgeRef.current = isFromOwnFridge

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg)
    setTimeout(() => setToastMsg((cur) => (cur === msg ? null : cur)), 2600)
  }, [])

  // Validate a live #gift= link against Supabase (finished check + creator-lock check)
  const validateIncomingGift = useCallback(async (gift: GiftPayload, currentUser: UserAccount | null) => {
    const myClientId = getClientId()
    const payloadCreatorUserId = gift.creatorUserId || null
    const payloadCreatorClientId = gift.creatorClientId || ''

    let status: { eaten: boolean; creatorUserId: string | null; creatorClientId: string } | null = null
    if (gift.shareId) {
      status = await backend.getSharedDishStatus(gift.shareId)
    }

    if (status?.eaten) {
      setGiftBlockedReason('eaten')
      return
    }

    const creatorUid = status?.creatorUserId || payloadCreatorUserId
    const creatorCid = status?.creatorClientId || payloadCreatorClientId
    const isSameRegisteredUser = Boolean(creatorUid && currentUser?.id && currentUser.id === creatorUid)
    const isSameGuestBrowser = Boolean(!currentUser && creatorCid && creatorCid === myClientId)
    const isCreatorOnSameBrowser = Boolean(creatorUid && !currentUser && creatorCid && creatorCid === myClientId)

    if (isSameRegisteredUser || isSameGuestBrowser || isCreatorOnSameBrowser) {
      setGiftBlockedReason('self')
      return
    }

    setGiftBlockedReason(null)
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
        setSenderName((prev) => prev || u.username || u.name)
      } else {
        setFridgeEntries([])
        setCorkboardNotes([])
      }
      // Re-validate active link if opened via URL hash (not preview or fridge)
      if (activeGiftRef.current && !isPreviewRef.current && !isFromOwnFridgeRef.current) {
        void validateIncomingGift(activeGiftRef.current, u)
      }
    }
    backend.getCurrentUser().then(syncUser)
    const unsub = backend.onAuthChange((u) => {
      void syncUser(u)
      // Clean up Supabase email-confirmation hash (#access_token=...) without touching #gift= links
      if (u && window.location.hash.includes('access_token=') && !window.location.hash.includes('type=recovery')) {
        history.replaceState(null, '', window.location.pathname + window.location.search)
        showToast(isAdminEmail(u.email) ? `Welcome back, Admin (@${u.username})!` : `Email confirmed! Welcome, @${u.username}`)
      }
    })
    const unsubRecovery = backend.onPasswordRecovery(() => {
      setAuthInitialMode('recovery')
      setAuthReason('Choose a new password.')
    })

    // Detect ?signin=1&next=/admin redirect so there is only ONE unified sign-in modal
    const sp = new URLSearchParams(window.location.search)
    if (sp.get('signin') === '1') {
      const nextParam = sp.get('next')
      if (nextParam && /^\/admin(?:\/|$)/.test(nextParam)) {
        postLoginNextRef.current = nextParam
      }
      setAuthInitialMode('signin')
      setAuthReason('Sign in to your Lutong Bahay account.')
      history.replaceState(null, '', window.location.pathname + window.location.hash)
    }
    if (window.location.hash.includes('type=recovery')) {
      setAuthInitialMode('recovery')
      setAuthReason('Choose a new password.')
    }

    // Surface any Supabase email-verification error cleanly if present in the URL hash
    if (window.location.hash.includes('error_description=')) {
      const params = new URLSearchParams(window.location.hash.slice(1))
      const desc = params.get('error_description')
      if (desc) showToast(desc.replace(/\+/g, ' '))
      history.replaceState(null, '', window.location.pathname + window.location.search)
    }
    return () => {
      active = false
      unsub()
      unsubRecovery()
    }
  }, [validateIncomingGift, showToast])

  const requireAuth = useCallback(
    (reason: string, action: (u: UserAccount) => Promise<void> | void) => {
      if (user) {
        action(user)
      } else {
        pendingAuthActionRef.current = action
        setAuthInitialMode('signin')
        setAuthReason(reason)
      }
    },
    [user],
  )

  useEffect(() => {
    sfx.muted = settings.muted
    sfx.volume = settings.volume
    sfx.musicEnabled = settings.musicEnabled
    setGraphicsQuality(settings.graphicsQuality)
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
      const defaultPlate: PlateStyleId = dishIdRef.current === 'leche-flan' ? 'midnight-slate' : 'speckled-blue'
      setPlateStyle(defaultPlate)
      setMode('plate')
      setSelectedGarnishUid(null)
      stageRef.current?.showPlateMode(dishIdRef.current, variantIdRef.current, [], defaultPlate)
    }
  }, [])

  const startDish = useCallback((dId: DishId, vId = 'classic') => {
    setMenuOpen(false)
    setDishId(dId)
    setVariantId(vId)
    setPlateStyle(dId === 'leche-flan' ? 'midnight-slate' : 'speckled-blue')
    setStepIndex(0)
    setGarnishes([])
    setSelectedGarnishUid(null)
    setActiveSavedEntryId(null)
    setLetterText(DEFAULT_LETTER_SUGGESTIONS[dId])
    setDoodle([])
    setSavedCurrentToFridge(false)
    setPinnedCurrentNote(false)
    setActiveGift(null)
    setIsRecipientPreview(false)
    setIsFromOwnFridge(false)
    setGiftBlockedReason(null)
    dishStartedAtRef.current = Date.now()
    dishLoggedRef.current = false
    clearGiftHash()

    const firstStep = DISHES[dId].steps[0]
    setStepProgress(0)
    setHoveredIng(null)
    setBookletOpen(true)
    setMode('cook')
    stageRef.current?.showCookingStep(dId, vId, firstStep, true)
  }, [])

  useEffect(() => {
    const cleanupAnalytics = initAnalytics()
    void fetchPublicAppSettings().then((cfg) => {
      if (cfg) setPublicConfig(cfg)
    })
    return cleanupAnalytics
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
        const activeStep = DISHES[dishIdRef.current]?.steps[stepIndexRef.current]
        if (activeStep?.action === 'chop' && p > 0) {
          trackEvent('chop_action', {
            dishId: dishIdRef.current,
            dishName: DISHES[dishIdRef.current]?.name,
          })
        }
      },
      onStepComplete: () => advanceStep(),
      onGarnishSelect: (uid) => setSelectedGarnishUid(uid),
      onGarnishMove: (uid, x, z) => {
        setGarnishes((prev) => prev.map((g) => (g.uid === uid ? { ...g, x, z } : g)))
      },
      onEatBite: (taken, total) => {
        setBitesTaken(taken)
        // Mark single-use eating link as permanently finished once the final bite is eaten!
        const gift = activeGiftRef.current
        if (taken >= total && gift?.shareId && !isPreviewRef.current && !isFromOwnFridgeRef.current) {
          void backend.markSharedDishEaten(gift.shareId)
          trackEvent('eating_completed', {
            dishId: gift.dishId,
            dishName: DISHES[gift.dishId]?.name,
          })
        }
      },
      onIngredientHover: (info) => setHoveredIng(info),
      onOpenBooklet: () => setBookletOpen(true),
    })
    stageRef.current = controller

    const openGiftFromUrl = () => {
      const gift = decodeGiftFromLocation()
      if (!gift) return
      setActiveGift(gift)
      setIsRecipientPreview(false)
      setIsFromOwnFridge(false)
      setMode('recipient')
      setEnvelopeOpened(false)
      setBitesTaken(0)
      const rolled = rollDishBiteCount(gift.dishId)
      setEatTotalBites(rolled)
      setSavedCurrentToFridge(false)
      setPinnedCurrentNote(false)
      controller.showEatMode(gift.dishId, gift.variantId, gift.garnishes, 0, gift.plateStyle, rolled)
      const openKey = gift.shareId || `${gift.dishId}-${gift.sentAt}`
      if (!giftOpenedLoggedRef.current.has(openKey)) {
        giftOpenedLoggedRef.current.add(openKey)
        trackEvent('gift_link_opened', {
          dishId: gift.dishId,
          dishName: DISHES[gift.dishId]?.name,
        })
      }
      backend.getCurrentUser().then((u) => validateIncomingGift(gift, u))
    }

    openGiftFromUrl()
    window.addEventListener('hashchange', openGiftFromUrl)
    window.addEventListener('popstate', openGiftFromUrl)

    return () => {
      window.removeEventListener('hashchange', openGiftFromUrl)
      window.removeEventListener('popstate', openGiftFromUrl)
      controller.dispose()
      stageRef.current = null
    }
  }, [advanceStep, startDish, validateIncomingGift])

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

  // Keyboard controls during plating: 'R' rotates selected item, A/D or Left/Right rotates the whole dish!
  useEffect(() => {
    if (mode !== 'plate') {
      stageRef.current?.setDishTurnInput(0)
      return
    }
    const keys = { left: false, right: false }
    const updateSpin = () => {
      const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0)
      stageRef.current?.setDishTurnInput(dir as -1 | 0 | 1)
    }
    const onKeyDown = (ev: KeyboardEvent) => {
      const tag = (ev.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      if (ev.key === 'r' || ev.key === 'R') {
        ev.preventDefault()
        sfx.tap()
        handleRotateSelected()
      } else if (ev.key === 'a' || ev.key === 'A' || ev.key === 'ArrowLeft') {
        ev.preventDefault()
        keys.left = true
        updateSpin()
      } else if (ev.key === 'd' || ev.key === 'D' || ev.key === 'ArrowRight') {
        ev.preventDefault()
        keys.right = true
        updateSpin()
      }
    }
    const onKeyUp = (ev: KeyboardEvent) => {
      if (ev.key === 'a' || ev.key === 'A' || ev.key === 'ArrowLeft') {
        keys.left = false
        updateSpin()
      } else if (ev.key === 'd' || ev.key === 'D' || ev.key === 'ArrowRight') {
        keys.right = false
        updateSpin()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      stageRef.current?.setDishTurnInput(0)
    }
  }, [mode, handleRotateSelected])

  const handleRefreshCounter = () => {
    sfx.clink()
    trackEvent('reroll_triggered')
    const next = pickRandomFourDishes(counterDishes, publicConfig?.disabled_dishes || [])
    setCounterDishes(next)
    stageRef.current?.refreshCounterDishes(next)
  }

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
      stageRef.current?.showPlateMode(dishId, variantId, garnishes, plateStyle)
    } else if (mode === 'recipient' && isRecipientPreview && sharePayload) {
      setIsRecipientPreview(false)
      setActiveGift(null)
      setMode('share')
      stageRef.current?.showServePreview(sharePayload.dishId, sharePayload.variantId, sharePayload.garnishes, sharePayload.plateStyle)
    } else if (mode === 'share' || mode === 'recipient' || mode === 'debug') {
      clearGiftHash()
      setActiveGift(null)
      setIsRecipientPreview(false)
      setIsFromOwnFridge(false)
      setGiftBlockedReason(null)
      setMode('hub')
      stageRef.current?.showHub()
    }
  }

  const handleAddGarnish = (def: GarnishDef) => {
    const uid = `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const placement = def.placement || 'dish'
    const isTableOrCoaster = placement === 'table' || placement === 'coaster'
    const sameLayerCount = garnishes.filter((g) => (g.placement || 'dish') === placement).length
    let x = 0
    let z = 0
    if (placement === 'coaster') {
      const coasterSpots: Array<[number, number]> = [
        [2.35, -0.85],
        [2.45, 0.72],
        [-2.15, -1.15],
      ]
      const spot = coasterSpots[sameLayerCount % coasterSpots.length]
      x = spot[0]
      z = spot[1]
    } else if (isTableOrCoaster) {
      // If adding a drink and a coaster is already on the table, snap right onto the first open coaster!
      const openCoaster = garnishes.find(
        (c) =>
          c.placement === 'coaster' &&
          !garnishes.some(
            (t) => t.placement === 'table' && Math.hypot(t.x - c.x, t.z - c.z) < 0.65,
          ),
      )
      if (openCoaster && ['iced-kape', 'calamansi-juice', 'sago-gulaman', 'tsokolate', 'buko-juice'].includes(def.id)) {
        x = openCoaster.x
        z = openCoaster.z
      } else {
        const tableSpots: Array<[number, number]> = [
          [2.35, -0.85],
          [2.45, 0.72],
          [-2.15, -1.15],
          [1.85, 1.65],
          [0.45, -2.25],
          [-2.25, 0.95],
        ]
        const spot = tableSpots[sameLayerCount % tableSpots.length]
        x = spot[0]
        z = spot[1]
      }
    } else {
      const angle = sameLayerCount * 1.45 + 0.55
      const rad = currentDish.id === 'halo-halo' ? 0.36 : currentDish.id === 'adobo' ? 0.92 : 0.64
      x = Math.cos(angle) * rad
      z = Math.sin(angle) * rad
    }
    const next: PlacedGarnish = {
      uid,
      garnishId: def.id,
      x,
      z,
      rotY: isTableOrCoaster ? 0 : Math.random() * Math.PI * 2,
      scale: def.scale,
      placement,
    }
    setGarnishes((prev) => [...prev, next])
    setSelectedGarnishUid(uid)
  }

  const handleChangePlateStyle = (style: PlateStyleId) => {
    setPlateStyle(style)
    stageRef.current?.updatePlateStyle(style, garnishes)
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
        plateStyle,
        garnishes,
        senderName: senderName.trim() || u.username || u.name,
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
    const shareId = `lb-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    const clientId = getClientId()
    const payload: GiftPayload = {
      v: 1,
      shareId,
      creatorUserId: user?.id,
      creatorClientId: clientId,
      dishId,
      variantId,
      plateStyle,
      garnishes,
      senderName: senderName.trim() || user?.username || user?.name || 'A friend',
      recipientName: recipientName.trim() || 'You',
      letterText: letterText.trim() || DEFAULT_LETTER_SUGGESTIONS[dishId],
      doodle,
      stampId,
      sentAt: new Date().toISOString(),
    }
    void backend.registerSharedDish(shareId, user?.id || null, clientId)
    trackEvent('gift_link_created', {
      dishId,
      dishName: DISHES[dishId].name,
      toppingsCount: garnishes.length,
    })
    const url = encodeGiftLink(payload)
    setSharePayload(payload)
    setShareUrl(url)
    setSavedCurrentToFridge(false)
    setMode('share')
    stageRef.current?.showServePreview(dishId, variantId, garnishes, plateStyle)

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
    requireAuth('Sign in to pin this note onto your kitchen wall.', async (u) => {
      const note: CorkboardNote = {
        id: `note-${payload.sentAt}-${payload.dishId}`,
        dishId: payload.dishId,
        senderName: payload.senderName || 'A friend',
        recipientName: payload.recipientName || u.username || u.name,
        letterText: payload.letterText,
        doodle: payload.doodle,
        stampId: payload.stampId,
        createdAt: payload.sentAt || new Date().toISOString(),
      }
      const next = await backend.saveCorkboardNote(u.id, note)
      setCorkboardNotes(next)
      setPinnedCurrentNote(true)
      showToast('Note pinned!')
    })
  }

  const handleOpenFridgeEntry = (entry: FridgeEntry) => {
    setFridgeOpen(false)
    setActiveGift(entry.payload)
    setIsRecipientPreview(false)
    setIsFromOwnFridge(true)
    setGiftBlockedReason(null)
    setDishId(entry.payload.dishId)
    setVariantId(entry.payload.variantId)
    if (entry.payload.plateStyle) setPlateStyle(entry.payload.plateStyle)
    setMode('recipient')
    setEnvelopeOpened(true)
    const startBites = entry.bitesTaken || 0
    const rolled = Math.max(startBites + 1, rollDishBiteCount(entry.payload.dishId))
    setBitesTaken(startBites)
    setEatTotalBites(rolled)
    setSavedCurrentToFridge(true)
    setPinnedCurrentNote(false)
    stageRef.current?.showEatMode(
      entry.payload.dishId,
      entry.payload.variantId,
      entry.payload.garnishes,
      startBites,
      entry.payload.plateStyle,
      rolled,
    )
  }

  const handleSendSavedEntry = (entry: FridgeEntry) => {
    setFridgeOpen(false)
    setDishId(entry.payload.dishId)
    setVariantId(entry.payload.variantId)
    const style = entry.payload.plateStyle || 'speckled-blue'
    setPlateStyle(style)
    setGarnishes(entry.payload.garnishes)
    setLetterText(entry.payload.letterText || DEFAULT_LETTER_SUGGESTIONS[entry.payload.dishId])
    setStampId(entry.payload.stampId || 'sampaguita')
    setDoodle(entry.payload.doodle || [])
    setActiveSavedEntryId(entry.id)
    setMode('letter')
    stageRef.current?.showServePreview(entry.payload.dishId, entry.payload.variantId, entry.payload.garnishes, style)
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

      {publicConfig?.announcement_banner && mode === 'hub' && (
        <div className="app-announce-banner" role="status">
          {publicConfig.announcement_banner}
        </div>
      )}

      {publicConfig?.maintenance_mode && !isAdminEmail(user?.email) && (
        <div className="app-maintenance-overlay" role="dialog" aria-modal="true">
          <div className="app-maintenance-card">
            <BrandLogo showTagline={false} compact />
            <h2>Kitchen is resting</h2>
            <p>We&apos;re tidying up the stove and polishing new recipes. Check back soon!</p>
          </div>
        </div>
      )}

      {mode === 'hub' && (
        <>
          <header className="hub-top">
            <BrandLogo showTagline={false} />
          </header>

          <footer className="hub-bottom">
            <div className="hub-actions-row">
              <button
                className="soft-pill-btn refresh-counter-btn"
                onClick={handleRefreshCounter}
                title="Shuffle dishes on counter"
                aria-label="Refresh counter dishes"
              >
                <RefreshCw size={16} />
              </button>
              <button
                className="cta-blue"
                style={{ flex: 1 }}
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
              title={`Step ${stepIndex + 1} — ${currentStep.title}`}
              minimal
              progress={stepProgress}
              target={stepTarget}
            />
          </div>

          <RecipeBooklet
            key={currentDish.id}
            dish={currentDish}
            activeStepIndex={stepIndex}
            isOpen={bookletOpen}
            onCloseToTable={() => setBookletOpen(false)}
          />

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
            <ReceiptHeader title={`Plate ${currentDish.name}`} instruction="A/D or ←→ spin dish · R rotate item" />
          </div>

          <PlatingTray
            dish={currentDish}
            garnishes={garnishes}
            plateStyle={plateStyle}
            selectedUid={selectedGarnishUid}
            onAddGarnish={handleAddGarnish}
            onChangePlateStyle={handleChangePlateStyle}
            onRotateSelected={handleRotateSelected}
            onRemoveSelected={handleRemoveSelected}
            onSaveForLater={handleSavePlatedForLater}
            onHoverIngredient={setHoveredIng}
            onDonePlating={() => {
              if (!dishLoggedRef.current) {
                dishLoggedRef.current = true
                const elapsedSec = dishStartedAtRef.current
                  ? Math.round((Date.now() - dishStartedAtRef.current) / 1000)
                  : undefined
                trackEvent('dish_created', {
                  dishId,
                  dishName: DISHES[dishId].name,
                  durationSeconds: elapsedSec,
                  toppingsCount: garnishes.length,
                })
              }
              setMode('letter')
              stageRef.current?.showServePreview(dishId, variantId, garnishes, plateStyle)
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
            const rolled = rollDishBiteCount(sharePayload.dishId)
            setActiveGift(sharePayload)
            setIsRecipientPreview(true)
            setIsFromOwnFridge(false)
            setGiftBlockedReason(null)
            setEnvelopeOpened(false)
            setBitesTaken(0)
            setEatTotalBites(rolled)
            setSavedCurrentToFridge(false)
            setPinnedCurrentNote(false)
            setMode('recipient')
            stageRef.current?.showEatMode(
              sharePayload.dishId,
              sharePayload.variantId,
              sharePayload.garnishes,
              0,
              sharePayload.plateStyle,
              rolled,
            )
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
        <RecipientView
          dish={currentDish}
          payload={activeGift}
          bitesTaken={bitesTaken}
          totalBites={eatTotalBites}
          opened={envelopeOpened}
          isPreview={isRecipientPreview}
          blockedReason={giftBlockedReason}
          savedToFridge={savedCurrentToFridge}
          pinnedNote={pinnedCurrentNote}
          onOpenEnvelope={() => setEnvelopeOpened(true)}
          onSaveToFridge={() => handleSaveGiftToFridge(activeGift, 'received', bitesTaken)}
          onPinNote={() => handlePinNoteToCorkboard(activeGift)}
          onBackToKitchen={() => {
            if (isRecipientPreview && sharePayload) {
              setIsRecipientPreview(false)
              setActiveGift(null)
              setMode('share')
              stageRef.current?.showServePreview(
                sharePayload.dishId,
                sharePayload.variantId,
                sharePayload.garnishes,
                sharePayload.plateStyle,
              )
              return
            }
            clearGiftHash()
            setActiveGift(null)
            setIsRecipientPreview(false)
            setIsFromOwnFridge(false)
            setGiftBlockedReason(null)
            setMode('hub')
            stageRef.current?.showHub()
          }}
        />
      )}

      {hoveredIng && (mode === 'cook' || mode === 'plate') && (
        <IngredientHoverLabel id={hoveredIng.id} x={hoveredIng.x} y={hoveredIng.y} />
      )}

      {menuOpen && (
        <DishMenuModal
          disabledDishes={publicConfig?.disabled_dishes || []}
          onClose={() => setMenuOpen(false)}
          onStartDish={startDish}
        />
      )}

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
            setAuthReason('Sign in to view and pin notes here.')
          }}
          onClose={() => setCorkboardOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsPopover
          settings={settings}
          user={user}
          onChange={setSettings}
          onUpdateUser={(u) => {
            setUser(u)
            setSenderName(u.username)
            showToast(`Username updated to @${u.username}`)
          }}
          onSignIn={() => {
            setSettingsOpen(false)
            setAuthReason('Sign in to save dishes in your ref and notes on your wall.')
          }}
          onSignOut={handleSignOut}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {authReason !== null && (
        <AuthModal
          reason={authReason}
          initialMode={authInitialMode}
          onSuccess={async (u) => {
            setAuthReason(null)
            setAuthInitialMode('signin')
            setUser(u)
            const [f, c] = await Promise.all([
              backend.listFridgeDishes(u.id),
              backend.listCorkboardNotes(u.id),
            ])
            setFridgeEntries(f)
            setCorkboardNotes(c)
            setSenderName((prev) => prev || u.username || u.name)

            const nextAdminPath = postLoginNextRef.current
            postLoginNextRef.current = null
            if (nextAdminPath && isAdminEmail(u.email)) {
              window.location.assign(nextAdminPath)
              return
            }

            const fn = pendingAuthActionRef.current
            pendingAuthActionRef.current = null
            if (fn) await fn(u)
            else if (isAdminEmail(u.email)) showToast(`Welcome back, Admin (@${u.username})!`)
            else showToast(`Welcome, @${u.username}!`)
          }}
          onPasswordUpdated={() => {
            setAuthReason(null)
            setAuthInitialMode('signin')
            history.replaceState(null, '', window.location.pathname + window.location.search)
            showToast('Password updated! You are signed in.')
          }}
          onClose={() => {
            setAuthReason(null)
            setAuthInitialMode('signin')
            pendingAuthActionRef.current = null
            postLoginNextRef.current = null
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
