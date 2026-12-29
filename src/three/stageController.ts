import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { sfx } from '../audio/soundEngine'
import { DISHES, FLOATING_INGREDIENTS, resolveIngredient } from '../data/recipes'
import type { CookingStepDef, DishId, IngredientId, PlacedGarnish, PlateStyleId } from '../types'
import { buildFinishedDish, buildKitchenHub, populateCounterDishes, type BuiltDish } from './dishes'
import {
  buildCuttingBoard,
  buildIceShaver,
  buildIngredient,
  buildKnife,
  buildLlaneraTin,
  buildPourContainer,
  buildPrepTray,
  buildRecipeBooklet3D,
  buildSidePrepBowl,
  buildSinigangPacket,
  buildSingleBurner,
  buildVessel,
  buildWoodenSpoon,
  type BuiltPacket,
  type BuiltPourContainer,
  type BuiltVessel,
} from './ingredients'
import { BowlMixtureState } from './bowlMixtureState'
import { ChopPhysicsWorld } from './chopPhysics'
import { CrumbPool } from './crumbPool'
import { DecoratingPlacementController } from './decoratingPlacementController'
import { EggCrackController } from './eggCrackController'
import { initFoodAssetLoader } from './foodAssetLoader'
import { groundObjectToY } from './grounding'
import { LiquidSloshController } from './liquidSlosh'
import { glossy, liquidMat, matte, mesh, toy } from './materials'
import { applyOrganicDisplacement, createCrustyMesh, createWholeCornCobWithKernels, type BuiltCornCob } from './proceduralGeometry'
import { applyDishBiteStage } from './solidBiteGeometry'
import { ALL_FOOD_PRESETS, createRealisticFoodMaterial } from './stylizedFoodMaterials'
import { createShadowCircleTexture, createShavedIceTexture, createSteamSpriteTexture } from './textures'
import { WhiskController, type WhiskMixPalette } from './whiskController'

export type StageViewMode = 'hub' | 'cook' | 'plate' | 'serve' | 'eat' | 'debug'

export interface StageCallbacks {
  onHubDishClick?: (dishId: DishId) => void
  onHubFridgeClick?: () => void
  onHubCorkboardClick?: () => void
  onStepProgress?: (progress: number, target: number) => void
  onStepComplete?: () => void
  onGarnishSelect?: (uid: string | null) => void
  onGarnishMove?: (uid: string, x: number, z: number) => void
  onEatBite?: (bitesTaken: number, totalBites: number) => void
  onIngredientHover?: (info: { id: IngredientId; x: number; y: number } | null) => void
  onOpenBooklet?: () => void
}

interface Particle {
  mesh: THREE.Object3D
  vel: THREE.Vector3
  life: number
  maxLife: number
  gravity: number
  scale0: number
  fadeOut: boolean
}

interface SteamWisp {
  sprite: THREE.Sprite
  origin: THREE.Vector3
  age: number
  life: number
  drift: number
}

interface DraggablePiece {
  obj: THREE.Object3D
  ingId: IngredientId
  home: THREE.Vector3
  dropped: boolean
  falling: boolean
  landed: boolean
  floats: boolean
  splashed: boolean
  vel: THREE.Vector3
  bobPhase: number
  restY: number
  animatingTo?: THREE.Vector3
  animT: number
}

interface SpringState {
  y: number
  v: number
  k: number
  d: number
  baseScale: number
}

interface ChopItem {
  idx: number
  id: IngredientId
  group: THREE.Group
  pieces: THREE.Object3D[]
  cornCob?: BuiltCornCob
  cutCap?: THREE.Mesh
  home: THREE.Vector3
  state: 'dock' | 'dragging' | 'on_board' | 'stowing' | 'stowed'
  cutsDone: number
  cutsRequired: number
  stowT: number
  stowFrom: THREE.Vector3
  stowTo: THREE.Vector3
  returnHome: boolean
}

interface LiquidRipple {
  mesh: THREE.Mesh
  age: number
  maxAge: number
  delay: number
  maxScale: number
}

interface FryPiece {
  obj: THREE.Object3D
  flipped: number
  cook: number
  flipAnim: number
}

export class StageController {
  private container: HTMLElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private callbacks: StageCallbacks

  private rafId = 0
  private clock = new THREE.Clock()
  private disposed = false
  private paused = false

  private shadowPlane: THREE.Mesh
  private softBlob: THREE.Mesh
  private hubGroup: THREE.Group | null = null
  private hubCounterGroup: THREE.Group | null = null
  private kettleSpoutPos = new THREE.Vector3(0, 2, -2)
  private activeGroup = new THREE.Group()
  private physicsAccum = 0
  private springs = new Map<THREE.Object3D, SpringState>()
  private dragPrevPos = new THREE.Vector3()
  private dragVel = new THREE.Vector3()
  private pourLockedActive = false
  private packetLockedActive = false
  private plateStyle: PlateStyleId = 'speckled-blue'

  private camPosTarget = new THREE.Vector3(0, 2.55, 8.6)
  private camLookTarget = new THREE.Vector3(0, 1.05, -0.4)
  private camLookCurrent = new THREE.Vector3(0, 1.05, -0.4)

  private particles: Particle[] = []
  private steam: SteamWisp[] = []
  private steamActive = false
  private steamOrigin = new THREE.Vector3(0, 1.35, 0)
  private steamTex = createSteamSpriteTexture()
  private shavedIceTex = createShavedIceTexture()

  private mode: StageViewMode = 'hub'
  private dishId: DishId = 'adobo'
  private variantId = 'chicken'
  private currentStep: CookingStepDef | null = null
  private stepProgress = 0
  private stepTarget = 1
  private stepCompleted = false

  private raycaster = new THREE.Raycaster()
  private pointer = new THREE.Vector2()
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6)
  private isDragging = false
  // Removed duplicate unused note — keep clean state!
  private dragTarget: THREE.Object3D | null = null
  private lastHitPoint = new THREE.Vector3()
  private stirAngleAccum = 0
  private stirLastAngle = 0

  // Step-specific handles
  private vessel: BuiltVessel | null = null
  private vesselLiquid: THREE.Mesh | null = null

  private knifeObj: THREE.Group | null = null
  private knifeGrabbed = false
  private knifeHovered = false
  // Rests completely flat on its side beside the right edge of the cutting board (clear gap, zero clipping!)
  private knifeRestPos = new THREE.Vector3(2.58, 0.115, -0.18)
  private knifeRestRot = new THREE.Euler(Math.PI / 2, 0, Math.PI / 2)
  private counterBooklet: THREE.Group | null = null
  private chopItems: ChopItem[] = []
  private activeChopItem: ChopItem | null = null
  private draggingChopItem: ChopItem | null = null
  private chopStowedCount = 0
  private knifeSwing = 0
  private chopPhysics = new ChopPhysicsWorld()
  private crumbPool = new CrumbPool(64)
  private debugGroup: THREE.Group | null = null
  private eatTotalBites = 5
  private hoveredObj: THREE.Object3D | null = null
  private hoverAnims = new Map<
    THREE.Object3D,
    {
      baseY: number
      target: number
      t: number
      lift: number
      originals: Map<string, { hex: number; intensity: number }>
    }
  >()

  private fryPieces: FryPiece[] = []

  private pourContainers: BuiltPourContainer[] = []
  private activePourIdx = 0
  private pourStream: THREE.Mesh | null = null
  private pourRipple: THREE.Mesh | null = null
  private pourProgress = 0
  private pourMouthWorld = new THREE.Vector3()
  private splashTimer = 0
  private liquidBaseY = 0.24
  private liquidMaxRaise = 0.34

  private builtPacket: BuiltPacket | null = null
  private packetTorn = false
  private packetTearAnimating = false
  private packetTearT = 0
  private packetTearStartX = 0
  private packetProgress = 0
  private packetMouthWorld = new THREE.Vector3()
  private powderTimer = 0

  private dropPieces: DraggablePiece[] = []
  private dropTargetPos = new THREE.Vector3(0, 0.9, 0)

  private stirTool: THREE.Group | null = null
  private stirContent: THREE.Group | null = null
  private stirTiltX = 0
  private stirTiltZ = 0
  private stirSwirlVel = 0

  private stoveDial: THREE.Object3D | null = null
  private stoveRing: THREE.Mesh | null = null
  private heatProgress = 0
  private heatDragStartX = 0
  private heatBaseProgress = 0
  private lastDialClick = 0

  private flipGroup: THREE.Group | null = null
  private flipProgress = 0
  private flipAnimating = false
  private wobbleTime = 0

  // New realistic step handles: crack, whisk, skim, shave, roll, squeeze!
  private bowlMixture = new BowlMixtureState()
  private activeMixtureVessel: string | null = null
  private activeMixtureDish: DishId | null = null
  private platingCtrl: DecoratingPlacementController | null = null
  private eggCrackCtrl: EggCrackController | null = null
  private whiskCtrl: WhiskController | null = null
  private crackEggs: THREE.Group[] = []
  private skimFoams: THREE.Mesh[] = []
  private shaveCrank: THREE.Group | null = null
  private shaveIceMound: THREE.Mesh | null = null
  private shaveAccum = 0
  private shaveLastAngle = 0
  private shaveSnowTimer = 0
  private rollWrapper: THREE.Mesh | null = null
  private rollLog: THREE.Group | null = null
  private rollProgress = 0
  private rollStartY = 0
  private rolledDone: THREE.Group[] = []
  private squeezeHalf: THREE.Group | null = null
  private squeezeSquash = 0

  // Finished dish, plating & bite-mark eating
  private builtDish: BuiltDish | null = null
  private platePivot = new THREE.Group()
  private dishTurnInput = 0
  private dishTurnVel = 0
  private ripples: LiquidRipple[] = []
  private simBubbleTimer = 0
  private vesselContentItems: THREE.Object3D[] = []
  private garnishMeshes = new Map<string, THREE.Group>()
  private garnishBiteState = new Map<string, number>()
  private selectedGarnishUid: string | null = null
  private bitesTaken = 0
  private biteBounce = 0
  private dishSpinTarget = 0

  // Game-feel trauma micro-shake (respects reducedMotion accessibility setting)
  private trauma = 0
  private shakeClock = 0
  public reducedMotion = false

  constructor(container: HTMLElement, callbacks: StageCallbacks) {
    this.container = container
    this.callbacks = callbacks

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#f8f7f5')

    const w = Math.max(container.clientWidth, 1)
    const h = Math.max(container.clientHeight, 1)
    this.camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 60)
    this.camera.position.copy(this.camPosTarget)
    this.camera.lookAt(this.camLookTarget)

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(w, h)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.renderer.toneMapping = THREE.AgXToneMapping
    this.renderer.toneMappingExposure = 0.96
    container.appendChild(this.renderer.domElement)

    // Initialize shared Three.js r188 GLTFLoader + DRACO/KTX2/Meshopt decoders for CC0 food scans
    initFoodAssetLoader(this.renderer)

    // Calibrated anti-plastic kitchen daylight: warm directional key + cool subtle hemisphere fill
    // + low-intensity PMREM studio environment so matte crusts/wood stay genuinely matte!
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    this.scene.environmentIntensity = 0.28
    pmrem.dispose()

    const hemi = new THREE.HemisphereLight('#dceaf7', '#8f7e6c', 0.26)
    this.scene.add(hemi)

    const key = new THREE.DirectionalLight('#fff6e6', 2.75)
    key.position.set(-4.2, 8.8, 5.2)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.near = 1
    key.shadow.camera.far = 26
    const d = 6.2
    key.shadow.camera.left = -d
    key.shadow.camera.right = d
    key.shadow.camera.top = d
    key.shadow.camera.bottom = -d
    key.shadow.bias = -0.00025
    key.shadow.normalBias = 0.022
    key.shadow.radius = 3.4
    this.scene.add(key)

    const rim = new THREE.DirectionalLight('#d8e8f4', 0.48)
    rim.position.set(5.5, 4.8, -3.5)
    this.scene.add(rim)

    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ color: '#587182', opacity: 0.34 }),
    )
    this.shadowPlane.rotation.x = -Math.PI / 2
    this.shadowPlane.position.y = -0.005
    this.shadowPlane.receiveShadow = true
    this.scene.add(this.shadowPlane)

    this.softBlob = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 5.2),
      new THREE.MeshBasicMaterial({
        map: createShadowCircleTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    )
    this.softBlob.rotation.x = -Math.PI / 2
    this.softBlob.position.set(0.32, -0.004, 0.24)
    this.scene.add(this.softBlob)

    this.scene.add(this.activeGroup)
    this.scene.add(this.chopPhysics.group)
    this.scene.add(this.crumbPool.object)

    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: this.steamTex, transparent: true, opacity: 0, depthWrite: false }),
      )
      this.scene.add(sp)
      this.steam.push({
        sprite: sp,
        origin: new THREE.Vector3(),
        age: Math.random() * 2.4,
        life: 2.2 + Math.random() * 1.1,
        drift: (Math.random() - 0.5) * 0.34,
      })
    }

    this.bindEvents()
    this.showHub()
    this.loop()
  }

  private bindEvents() {
    const dom = this.renderer.domElement
    dom.style.touchAction = 'none'
    dom.addEventListener('pointerdown', this.onPointerDown)
    window.addEventListener('pointermove', this.onPointerMove)
    window.addEventListener('pointerup', this.onPointerUp)
    window.addEventListener('resize', this.onResize)
  }

  private onResize = () => {
    if (this.disposed) return
    const w = Math.max(this.container.clientWidth, 1)
    const h = Math.max(this.container.clientHeight, 1)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(w, h)
  }

  private updatePointer(ev: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1
  }

  private clearActiveGroup() {
    sfx.stopLoops()
    while (this.activeGroup.children.length > 0) {
      this.activeGroup.remove(this.activeGroup.children[0])
    }
    this.particles = []
    this.ripples = []
    this.crumbPool.clear()
    this.vesselContentItems = []
    this.springs.clear()
    this.platePivot = new THREE.Group()
    this.dishTurnInput = 0
    this.dishTurnVel = 0
    this.pourLockedActive = false
    this.packetLockedActive = false
    this.garnishMeshes.clear()
    this.garnishBiteState.clear()
    this.builtDish = null
    this.vessel = null
    this.vesselLiquid = null
    this.knifeObj = null
    this.knifeGrabbed = false
    this.knifeHovered = false
    this.counterBooklet = null
    this.clearAllHoverAnims()
    this.chopItems = []
    this.activeChopItem = null
    this.draggingChopItem = null
    this.chopStowedCount = 0
    this.chopPhysics.clear()
    this.debugGroup = null
    this.fryPieces = []
    this.pourContainers = []
    this.activePourIdx = 0
    this.pourStream = null
    this.pourRipple = null
    this.builtPacket = null
    this.dropPieces = []
    this.stirTool = null
    this.stirContent = null
    this.stoveDial = null
    this.stoveRing = null
    this.flipGroup = null
    this.bowlMixture.detachMount()
    if (this.platingCtrl) {
      this.platingCtrl.clear()
      this.platingCtrl = null
    }
    if (this.eggCrackCtrl) {
      this.eggCrackCtrl.dispose()
      this.eggCrackCtrl = null
    }
    if (this.whiskCtrl) {
      this.whiskCtrl.dispose()
      this.whiskCtrl = null
    }
    this.crackEggs = []
    this.skimFoams = []
    this.shaveCrank = null
    this.shaveIceMound = null
    this.rollWrapper = null
    this.rollLog = null
    this.rolledDone = []
    this.squeezeHalf = null
    this.isDragging = false
    this.dragTarget = null
    this.steamActive = false
  }

  public showHub() {
    this.mode = 'hub'
    this.currentStep = null
    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#faf9f7')
    this.softBlob.visible = false
    if (!this.hubGroup) {
      const refs = buildKitchenHub()
      this.hubGroup = refs.group
      this.hubCounterGroup = refs.counterDishesGroup
      this.kettleSpoutPos = refs.kettleSpoutPos
    }
    this.activeGroup.add(this.hubGroup)
    this.steamActive = true
    this.steamOrigin.copy(this.kettleSpoutPos)

    const aspect = this.camera.aspect
    const zoomBack = aspect < 0.75 ? 10.6 : aspect < 1.1 ? 9.0 : 8.1
    this.camPosTarget.set(0, 2.55, zoomBack)
    this.camLookTarget.set(0, 1.05, -0.4)
  }

  /** Shuffle/cycle random Filipino dishes onto the kitchen countertop with collision-free spacing & bounce! */
  public refreshCounterDishes(dishIds: DishId[]) {
    if (!this.hubCounterGroup) return
    populateCounterDishes(this.hubCounterGroup, dishIds)
    this.hubCounterGroup.children.forEach((child, i) => {
      if (!child.userData.dishId) return
      const base = child.scale.x || 0.33
      this.impulseSpring(child, -3.2 - i * 0.4, 210, 11, base)
    })
    LiquidSloshController.impulseAll(1.8, -1.2)
  }

  /** Trigger a volume-preserving squash-and-stretch jiggle spring on any 3D object. */
  private impulseSpring(obj: THREE.Object3D, impulseVel: number, k = 190, d = 10, baseScale?: number) {
    if (this.reducedMotion) return
    const existing = this.springs.get(obj)
    if (existing) {
      existing.v += impulseVel
      existing.k = k
      existing.d = d
    } else {
      this.springs.set(obj, {
        y: 0,
        v: impulseVel,
        k,
        d,
        baseScale: baseScale ?? (obj.scale.x || 1),
      })
    }
  }

  public showCookingStep(dishId: DishId, variantId: string, step: CookingStepDef, resetMixture = false) {
    this.mode = 'cook'
    this.dishId = dishId
    this.variantId = variantId
    this.currentStep = step

    // Maintain persistent cumulative bowl contents across crack -> pour -> squeeze -> whisk!
    const vKind = step.config.vessel || 'bowl'
    if (resetMixture || this.activeMixtureDish !== dishId || (vKind === 'llanera' || vKind === 'steamer') && this.activeMixtureVessel === 'bowl') {
      const targetHex = step.config.liquidTo || step.config.liquid || '#f5d263'
      this.bowlMixture.reset(vKind, targetHex)
      this.activeMixtureDish = dishId
      this.activeMixtureVessel = vKind
    } else if (!this.activeMixtureVessel) {
      this.activeMixtureVessel = vKind
    }

    this.stepProgress = 0
    this.stepCompleted = false
    this.pourProgress = 0
    this.stirAngleAccum = 0
    this.heatProgress = 0
    this.heatBaseProgress = 0
    this.lastDialClick = 0
    this.flipProgress = 0
    this.flipAnimating = false
    this.wobbleTime = 0
    this.stirTiltX = 0
    this.stirTiltZ = 0
    this.stirSwirlVel = 0
    this.shaveAccum = 0
    this.rollProgress = 0

    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#f8f7f5')
    this.softBlob.visible = true
    this.softBlob.scale.setScalar(1.05)

    // Zoomed-out gameplay framing so bottles/cans/tools lift freely with headroom
    this.camPosTarget.set(0, 5.25, 7.15)
    this.camLookTarget.set(0, 0.58, 0.08)

    const a = step.action
    if (a === 'chop') this.buildChopScene(step)
    else if (a === 'fry') this.buildFryScene(step)
    else if (a === 'pour') this.buildPourScene(step)
    else if (a === 'packet') this.buildPacketScene(step)
    else if (a === 'drop') this.buildDropScene(step)
    else if (a === 'stir' || a === 'whisk') this.buildStirScene(step)
    else if (a === 'heat') this.buildHeatScene(step)
    else if (a === 'flip') this.buildFlipScene()
    else if (a === 'crack') this.buildCrackScene(step)
    else if (a === 'skim') this.buildSkimScene(step)
    else if (a === 'shave') this.buildShaveScene(step)
    else if (a === 'roll') this.buildRollScene(step)
    else if (a === 'squeeze') this.buildSqueezeScene(step)

    this.mountCounterBooklet()
    this.callbacks.onStepProgress?.(0, this.stepTarget)
  }

  /** Places the physical 3D recipe booklet flush on the left side of the counter during cooking. */
  private mountCounterBooklet() {
    const book = buildRecipeBooklet3D()
    // Give extra horizontal breathing room during pour steps so the left milk can never clips the booklet
    if (this.currentStep?.action === 'pour') {
      book.position.set(-3.18, 0.002, 1.38)
    } else {
      book.position.set(-2.92, 0.002, 1.12)
    }
    book.rotation.y = 0.22
    book.userData.isCounterBooklet = true
    this.activeGroup.add(book)
    groundObjectToY(book, 0.002, 0.002)
    this.counterBooklet = book
  }

  private setupVessel(step: CookingStepDef, pos = new THREE.Vector3(0, 0, 0.15)) {
    const kind = step.config.vessel || 'palayok'
    const v = buildVessel(kind)
    v.group.position.copy(pos)
    this.activeGroup.add(v.group)
    this.vessel = v

    const contentGroup = new THREE.Group()
    contentGroup.position.copy(pos)
    this.activeGroup.add(contentGroup)

    // Pre-existing liquid
    const liqCol = step.config.liquid
    const level = step.config.level ?? 0.45
    if (liqCol) {
      const ly = v.baseY + (v.topY - v.baseY) * level
      const liq = mesh(
        new THREE.CylinderGeometry(v.innerRadius * 0.96, v.innerRadius * 0.84, Math.max(0.1, ly - v.baseY), 40),
        liquidMat(liqCol, step.config.liquidOpacity ?? 0.92),
      )
      liq.position.y = v.baseY + (ly - v.baseY) * 0.5
      if (kind === 'llanera') liq.scale.set(1.22, 1, 0.82)
      contentGroup.add(liq)
      this.vesselLiquid = liq
    }

    // Pre-existing contents (or iced glass for halo-halo)
    const contents = step.config.contents || []
    if (kind === 'glass') {
      contents.forEach((ref, i) => {
        const id = resolveIngredient(ref, this.dishId, this.variantId)
        const m = buildIngredient(id)
        m.scale.setScalar(0.85)
        m.position.set(((i % 2) - 0.5) * 0.2, 0.28 + i * 0.16, ((i % 3) - 1) * 0.12)
        contentGroup.add(m)
      })
      if (step.config.iced) {
        const ice = mesh(
          new THREE.CylinderGeometry(0.82, 0.68, 0.86, 30),
          toy('#ffffff', { map: this.shavedIceTex, rough: 0.48, clear: 0.22 }),
        )
        ice.position.y = 1.44
        contentGroup.add(ice)
        const dome = mesh(
          new THREE.SphereGeometry(0.82, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
          toy('#ffffff', { map: this.shavedIceTex, rough: 0.48, clear: 0.22 }),
        )
        dome.scale.set(1, 0.55, 1)
        dome.position.y = 1.86
        contentGroup.add(dome)
      }
    } else {
      contents.forEach((ref, i) => {
        const id = resolveIngredient(ref, this.dishId, this.variantId)
        const m = buildIngredient(id)
        const a = (i / Math.max(1, contents.length)) * Math.PI * 2 + 0.4
        const r = contents.length === 1 ? 0 : Math.min(0.48, v.innerRadius * 0.45)
        const cy = liqCol ? v.baseY + (v.topY - v.baseY) * level - 0.08 : v.baseY + 0.04
        m.position.set(Math.cos(a) * r, cy, Math.sin(a) * r)
        m.rotation.y = a
        m.userData.baseY = cy
        m.userData.bobPhase = i * 1.15
        contentGroup.add(m)
        if (liqCol) this.vesselContentItems.push(m)
      })
    }
    return { v, contentGroup }
  }

  private buildChopScene(step: CookingStepDef) {
    // Cutting board centered, raw ingredient dock BELOW board, and auto-stow prep bowl to the LEFT!
    const board = buildCuttingBoard()
    board.position.set(0, 0, -0.22)
    this.activeGroup.add(board)

    const tray = buildPrepTray()
    tray.position.set(0, 0, 1.78)
    this.activeGroup.add(tray)

    const sideBowl = buildSidePrepBowl()
    sideBowl.position.set(-2.65, 0, -0.35)
    this.activeGroup.add(sideBowl)

    const refs = step.config.items || ['garlic', 'onion', 'garlic']
    this.chopItems = []
    this.activeChopItem = null
    this.draggingChopItem = null
    this.chopStowedCount = 0
    this.chopPhysics.clear()
    this.chopPhysics.setBoardSurface(0.242)

    let totalCuts = 0
    const span = Math.min(3.5, Math.max(0.8, (refs.length - 1) * 0.82))
    refs.forEach((ref, i) => {
      const id = resolveIngredient(ref, this.dishId, this.variantId)
      const isCorn = id === 'corn'
      const cutsRequired = isCorn ? Math.max(3, step.config.cuts ?? 3) : Math.max(2, step.config.cuts ?? 2)
      totalCuts += cutsRequired

      const wrapper = new THREE.Group()
      let piece: THREE.Object3D
      let cornCob: BuiltCornCob | undefined
      if (isCorn) {
        cornCob = createWholeCornCobWithKernels({ length: 0.94, strips: 8, kernelsPerStrip: 11, seed: 61 + i * 11 })
        piece = cornCob.group
      } else {
        piece = buildIngredient(id)
      }
      // Locked base orientation (rotation.y = 0) — NEVER shifts unexpectedly between steps!
      wrapper.add(piece)
      const x = refs.length === 1 ? 0 : -span / 2 + (i / (refs.length - 1)) * span
      wrapper.position.set(x, 0.12, 1.78)
      this.activeGroup.add(wrapper)
      groundObjectToY(wrapper, 0.105, 0.004)
      wrapper.userData.chopIdx = i

      this.chopItems.push({
        idx: i,
        id,
        group: wrapper,
        pieces: [piece],
        cornCob,
        home: wrapper.position.clone(),
        state: 'dock',
        cutsDone: 0,
        cutsRequired,
        stowT: 0,
        stowFrom: new THREE.Vector3(),
        stowTo: new THREE.Vector3(-2.65, 0.26, -0.35),
        returnHome: false,
      })
    })
    this.stepTarget = totalCuts

    const knife = buildKnife()
    // Knife rests completely flat on its side beside the right edge of the cutting board (zero wood clipping!)
    knife.position.copy(this.knifeRestPos)
    knife.rotation.copy(this.knifeRestRot)
    this.activeGroup.add(knife)
    groundObjectToY(knife, 0.004, 0.002)
    this.knifeRestPos.y = knife.position.y
    this.knifeObj = knife
    this.knifeGrabbed = false
    this.knifeHovered = false

    this.camPosTarget.set(-0.2, 5.75, 7.65)
    this.camLookTarget.set(-0.25, 0.25, 0.52)
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.55, 0))
  }

  /** Side-by-side Material & Lighting Studio preview for inspecting roughness, clearcoat & craggy textures! */
  public showMaterialDebug() {
    this.mode = 'debug'
    this.currentStep = null
    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#f4f2ee')
    this.softBlob.visible = false

    const dg = new THREE.Group()
    const cols = 4
    const spacingX = 1.48
    const spacingZ = 1.48
    ALL_FOOD_PRESETS.forEach((entry, idx) => {
      const col = idx % cols
      const row = Math.floor(idx / cols)
      const x = (col - (cols - 1) / 2) * spacingX
      const z = (row - 1) * spacingZ

      let sampleObj: THREE.Object3D
      if (entry.sampleShape === 'drumstick') {
        sampleObj = createCrustyMesh('drumstick', { seed: 37 })
      } else if (entry.sampleShape === 'bun') {
        sampleObj = createCrustyMesh('bun', { seed: 29 })
      } else if (entry.sampleShape === 'corn') {
        sampleObj = createWholeCornCobWithKernels({ length: 0.84, strips: 8, kernelsPerStrip: 9, seed: 51 }).group
      } else if (entry.sampleShape === 'tomato') {
        sampleObj = createCrustyMesh('tomato', { seed: 19 })
      } else {
        const mat = createRealisticFoodMaterial(entry.preset)
        let geo: THREE.BufferGeometry
        if (entry.sampleShape === 'donut') {
          geo = applyOrganicDisplacement(new THREE.TorusGeometry(0.32, 0.14, 24, 42), {
            amplitude: 0.024,
            frequency: 7.5,
            octaves: 3,
            seed: idx + 2,
          })
        } else if (entry.sampleShape === 'box') {
          geo = applyOrganicDisplacement(new THREE.BoxGeometry(0.68, 0.44, 0.56, 16, 12, 16), {
            amplitude: 0.026,
            frequency: 6.2,
            octaves: 4,
            ridgeWeight: entry.preset === 'crinkledFoil' ? 0.65 : 0.25,
            seed: idx + 3,
          })
        } else {
          geo = applyOrganicDisplacement(new THREE.SphereGeometry(0.4, 36, 26), {
            amplitude: 0.028,
            frequency: 7,
            octaves: 4,
            ridgeWeight: entry.preset === 'bakedCheeseCorn' ? 0.55 : 0.15,
            seed: idx + 4,
          })
        }
        sampleObj = mesh(geo, mat)
      }
      sampleObj.position.set(x, 0.45, z)
      groundObjectToY(sampleObj, 0.02, 0.02)
      dg.add(sampleObj)
    })

    this.debugGroup = dg
    this.activeGroup.add(dg)
    this.camPosTarget.set(0, 5.4, 7.6)
    this.camLookTarget.set(0, 0.3, 0)
  }

  private buildFryScene(step: CookingStepDef) {
    const { v } = this.setupVessel(step, new THREE.Vector3(0, 0, 0.1))
    const refs = step.config.items || ['chicken-raw', 'chicken-raw', 'chicken-raw']
    this.stepTarget = refs.length * 2 // tap twice per piece to brown & flip!
    refs.forEach((ref, i) => {
      const id = resolveIngredient(ref, this.dishId, this.variantId)
      const obj = buildIngredient(id)
      const a = (i / refs.length) * Math.PI * 2 + 0.5
      const r = refs.length === 2 ? 0.56 : 0.52
      obj.position.set(Math.cos(a) * r, v.baseY + 0.04, 0.1 + Math.sin(a) * r * 0.72)
      obj.rotation.y = a + 0.4
      obj.userData.fryIdx = i
      this.activeGroup.add(obj)
      this.fryPieces.push({ obj, flipped: 0, cook: 0, flipAnim: 0 })
    })
    this.steamActive = true
    this.steamOrigin.set(0, v.topY + 0.35, 0.1)
    sfx.loop('sizzle').level(0.38)
  }

  private buildPourScene(step: CookingStepDef) {
    const isGlass = step.config.vessel === 'glass'
    const bowlCenter = new THREE.Vector3(0, 0, 0.2)
    // Suppress duplicate static yolks/liquid when live `BowlMixtureState` already holds eggs from prior step!
    const useLiveMixture = !isGlass && step.config.vessel === 'bowl' && this.bowlMixture.hasContents
    const vesselStep: CookingStepDef = useLiveMixture
      ? { ...step, config: { ...step.config, contents: [], liquid: undefined } }
      : step
    const { v } = this.setupVessel(vesselStep, bowlCenter)
    const pours = step.config.pours || [{ label: 'SAUCE', color: '#552813', kind: 'bottle' as const }]
    this.stepTarget = pours.length
    this.activePourIdx = 0
    this.pourProgress = 0
    this.liquidBaseY = v.baseY + 0.04
    this.liquidMaxRaise = (v.topY - v.baseY) * (step.config.levelTo ?? 0.58)

    if (useLiveMixture) {
      this.bowlMixture.targetMixedColor = step.config.liquidTo || '#f5dc8a'
      const attached = this.bowlMixture.attachToBowl(this.activeGroup, bowlCenter, v.innerRadius, v.baseY + 0.02, v.topY)
      this.vesselLiquid = attached.liquidMesh
    } else if (!this.vesselLiquid && !isGlass) {
      const geo = new THREE.CylinderGeometry(v.innerRadius * 0.94, v.innerRadius * 0.86, 0.25, 36)
      geo.translate(0, 0.125, 0)
      const fill = mesh(geo, liquidMat(pours[0].color, 0.95))
      fill.scale.set(1, 0.05, 1)
      if (step.config.vessel === 'llanera') fill.scale.set(1.22, 0.05, 0.82)
      fill.position.set(0, v.baseY + 0.02, 0.2)
      this.activeGroup.add(fill)
      this.vesselLiquid = fill
    }

    // Measure exact bowl outer XZ radius so adjacent cans/bottles never clip into the bowl wall!
    v.group.updateMatrixWorld(true)
    const bowlBox = new THREE.Box3().setFromObject(v.group)
    const bowlSize = new THREE.Vector3()
    bowlBox.getSize(bowlSize)
    const bowlOuterR = Math.max(v.innerRadius + 0.16, Math.max(bowlSize.x, bowlSize.z) * 0.5)

    pours.forEach((def, idx) => {
      const c = buildPourContainer(def)
      c.group.updateMatrixWorld(true)
      const canBox = new THREE.Box3().setFromObject(c.group)
      const canSize = new THREE.Vector3()
      canBox.getSize(canSize)
      const canRadius = Math.max(0.4, Math.max(canSize.x, canSize.z) * 0.5)
      // Strict mandatory clearance gap >= 0.24 world units between bowl outer rim and each can!
      const placeDist = bowlOuterR + canRadius + 0.24
      const x = pours.length === 1 ? placeDist : idx === 0 ? -placeDist : placeDist
      c.group.position.set(x, isGlass ? 0.75 : 0.004, 0.24)
      this.activeGroup.add(c.group)
      if (!isGlass) {
        groundObjectToY(c.group, 0.004, 0.002)
      }
      this.pourContainers.push(c)
    })

    const stream = mesh(new THREE.CylinderGeometry(0.036, 0.054, 1, 14), glossy(pours[0].color, 0.1))
    stream.visible = false
    this.activeGroup.add(stream)
    this.pourStream = stream

    const ripple = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.018, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7 }),
    )
    ripple.rotation.x = Math.PI / 2
    ripple.visible = false
    this.activeGroup.add(ripple)
    this.pourRipple = ripple

    const dragY = isGlass ? 2.65 : 1.92
    if (isGlass) {
      this.camPosTarget.set(0, 4.55, 8.0)
      this.camLookTarget.set(0, 1.45, 0.15)
    } else {
      this.camPosTarget.set(-0.1, 5.45, 8.15)
      this.camLookTarget.set(-0.1, 0.85, 0.22)
    }
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, dragY, 0))
  }

  private buildPacketScene(step: CookingStepDef) {
    this.setupVessel(step, new THREE.Vector3(0, 0, 0.22))
    this.stepTarget = 2
    const packet = buildSinigangPacket()
    packet.group.position.set(-1.58, 0.42, 0.32)
    packet.group.rotation.y = 0.22
    this.activeGroup.add(packet.group)
    this.builtPacket = packet
    this.packetTorn = false
    this.packetTearAnimating = false
    this.packetTearT = 0
    this.packetProgress = 0
    this.steamActive = true
    this.steamOrigin.set(0, 1.25, 0.22)
    sfx.loop('bubbles').level(0.24)
    this.camPosTarget.set(0, 5.15, 7.55)
    this.camLookTarget.set(0, 0.95, 0.18)
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1.92, 0))
  }

  private buildDropScene(step: CookingStepDef) {
    const isGlass = step.config.vessel === 'glass'
    const { v } = this.setupVessel(step, new THREE.Vector3(0, 0, -0.18))
    const refs = step.config.items || ['bay-leaf']
    this.stepTarget = refs.length
    this.dropTargetPos.set(0, step.config.onTop ? v.topY + 0.1 : v.baseY + (v.topY - v.baseY) * 0.55, -0.18)

    if (isGlass) {
      this.camPosTarget.set(0, 3.8, 6.5)
      this.camLookTarget.set(0, 1.25, 0.1)
    }

    const span = Math.min(2.65, (refs.length - 1) * 0.68)
    refs.forEach((ref, idx) => {
      const id = resolveIngredient(ref, this.dishId, this.variantId)
      const m = buildIngredient(id)
      const x = refs.length === 1 ? 0 : -span / 2 + (idx / (refs.length - 1)) * span
      const home = new THREE.Vector3(x, isGlass ? 0.22 : 0.12, 1.28)
      m.position.copy(home)
      m.userData.dropIndex = idx
      this.activeGroup.add(m)
      this.dropPieces.push({
        obj: m,
        ingId: id,
        home,
        dropped: false,
        falling: false,
        landed: false,
        floats: FLOATING_INGREDIENTS.has(id),
        splashed: false,
        vel: new THREE.Vector3(),
        bobPhase: idx * 1.3 + Math.random() * Math.PI,
        restY: v.baseY + 0.05,
        animT: 0,
      })
    })
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, isGlass ? 2.25 : 1.35, 0))
  }

  private buildStirScene(step: CookingStepDef) {
    const bowlCenter = new THREE.Vector3(0, 0, 0.05)
    const { v, contentGroup } = this.setupVessel(step, bowlCenter)
    this.stirContent = contentGroup
    // Hide static vesselLiquid so WhiskController's deformable sloshing liquid mesh has zero z-fighting!
    if (this.vesselLiquid) this.vesselLiquid.visible = false

    v.group.updateMatrixWorld(true)
    const bowlBox = new THREE.Box3().setFromObject(v.group)
    const bowlSize = new THREE.Vector3()
    bowlBox.getSize(bowlSize)
    const bowlOuterR = Math.max(v.innerRadius + 0.16, Math.max(bowlSize.x, bowlSize.z) * 0.5)

    const isWhisk = step.action === 'whisk'
    const baseHex = step.config.liquid || '#f5d263'
    const level = step.config.level ?? 0.6
    const liquidSurfaceY = v.baseY + (v.topY - v.baseY) * level

    const palette: WhiskMixPalette = isWhisk
      ? {
          unmixedBase: '#f6dfa0',
          streakA: '#f2a418',
          streakB: '#fff9ec',
          mixedUniform: baseHex,
        }
      : {
          unmixedBase: baseHex,
          streakA: new THREE.Color(baseHex).offsetHSL(0.02, 0.08, -0.14).getStyle(),
          streakB: new THREE.Color(baseHex).offsetHSL(-0.01, -0.05, 0.12).getStyle(),
          mixedUniform: baseHex,
        }

    const ctrl = new WhiskController({
      bowlCenter,
      bowlInnerRadius: v.innerRadius,
      bowlOuterRadius: bowlOuterR,
      bowlBottomY: v.baseY + 0.02,
      bowlTopY: v.topY,
      liquidSurfaceY,
      isWhisk,
      palette,
      bowlMixture: this.currentStep?.config.vessel === 'bowl' ? this.bowlMixture : undefined,
      onProgress: (done, target) => {
        this.stepProgress = done
        this.stepTarget = target
        this.callbacks.onStepProgress?.(done, target)
      },
      onComplete: () => this.completeStep(),
      onTrauma: (amt) => this.addTrauma(amt),
    })
    this.activeGroup.add(ctrl.group)
    this.whiskCtrl = ctrl
    this.stepTarget = ctrl.getProgress().target
    this.steamActive = !isWhisk
    this.steamOrigin.set(0, v.topY + 0.2, 0.05)
    this.camPosTarget.set(0.18, 5.25, 7.65)
    this.camLookTarget.set(0.18, 0.58, 0.08)
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, liquidSurfaceY + 0.12, 0))
  }

  private buildHeatScene(step: CookingStepDef) {
    const burner = buildSingleBurner()
    this.activeGroup.add(burner.group)
    this.stoveDial = burner.dial
    this.stoveRing = burner.ring
    this.stepTarget = 3

    const { v } = this.setupVessel(step, new THREE.Vector3(0, 0.42, -0.05))
    this.steamActive = false
    this.steamOrigin.set(0, v.topY + 0.55, -0.05)
    this.camPosTarget.set(0, 4.4, 7.2)
    this.camLookTarget.set(0, 0.8, 0.15)
  }

  private buildFlipScene() {
    this.stepTarget = 1
    const fg = new THREE.Group()
    const built = buildFinishedDish('leche-flan', this.variantId, 0.96)
    fg.add(built.group)
    const tin = buildLlaneraTin(1.24)
    tin.scale.set(1.24, 2.0, 1.24)
    tin.rotation.x = Math.PI
    tin.position.y = 1.16
    tin.name = 'llaneraCap'
    fg.add(tin)
    this.activeGroup.add(fg)
    this.flipGroup = fg
    this.camPosTarget.set(0, 4.3, 6.8)
    this.camLookTarget.set(0, 0.65, 0)
  }

  private buildCrackScene(step: CookingStepDef) {
    const bowlCenter = new THREE.Vector3(0, 0, -0.05)
    const { v } = this.setupVessel(step, bowlCenter)
    const count = step.config.count || 3
    this.stepTarget = count

    v.group.updateMatrixWorld(true)
    const bowlBox = new THREE.Box3().setFromObject(v.group)
    const bowlSize = new THREE.Vector3()
    bowlBox.getSize(bowlSize)
    const bowlOuterR = Math.max(v.innerRadius + 0.16, Math.max(bowlSize.x, bowlSize.z) * 0.5)

    // Mount persistent cumulative bowl mixture (starts visually empty on Step 1!)
    const useLiveMixture = step.config.vessel === 'bowl'
    if (useLiveMixture) {
      this.bowlMixture.attachToBowl(this.activeGroup, bowlCenter, v.innerRadius, v.baseY + 0.02, v.topY)
    }

    const ctrl = new EggCrackController({
      bowlCenter,
      bowlInnerRadius: v.innerRadius,
      bowlOuterRadius: bowlOuterR,
      bowlBottomY: v.baseY + 0.02,
      bowlTopY: v.topY,
      count,
      sunnyMode: step.config.vessel === 'sizzling',
      crumbPool: this.crumbPool,
      onProgress: (done, target) => {
        this.stepProgress = done
        this.stepTarget = target
        this.callbacks.onStepProgress?.(done, target)
      },
      onComplete: () => this.completeStep(),
      onSplash: (pos, color) => this.spawnLiquidRipple(pos.x, pos.y + 0.04, pos.z, color),
      onTrauma: (amt) => this.addTrauma(amt),
      onEggDeposit: useLiveMixture ? (nx, nz) => this.bowlMixture.depositEgg(nx, nz) : undefined,
    })
    this.activeGroup.add(ctrl.group)
    this.eggCrackCtrl = ctrl

    if (step.config.vessel === 'sizzling') {
      this.steamActive = true
      this.steamOrigin.set(0, 0.75, -0.05)
      sfx.loop('sizzle').level(0.32)
    }

    this.camPosTarget.set(0.12, 5.55, 8.25)
    this.camLookTarget.set(0.12, 0.42, 0.48)
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, v.topY + 0.15, 0))
  }

  private buildSkimScene(step: CookingStepDef) {
    const { v } = this.setupVessel(step, new THREE.Vector3(0, 0, 0))
    const count = step.config.count || 12
    this.stepTarget = count
    const foamMat = toy('#f7f3ea', { rough: 0.72, clear: 0.12, opacity: 0.94 })
    const foamY = v.baseY + (v.topY - v.baseY) * 0.67
    for (let i = 0; i < count; i++) {
      // Spread foam clusters realistically across outer rim + inner broth so user clears the whole pot!
      const ring = i < 4 ? 0.26 : i < 9 ? 0.58 : 0.86
      const ringCount = i < 4 ? 4 : i < 9 ? 5 : Math.max(1, count - 9)
      const idxInRing = i < 4 ? i : i < 9 ? i - 4 : i - 9
      const a = (idxInRing / ringCount) * Math.PI * 2 + ring * 1.4
      const puff = mesh(new THREE.SphereGeometry(0.14 + (i % 3) * 0.032, 16, 12), foamMat)
      puff.scale.set(1.22, 0.34, 1.04)
      puff.position.set(Math.cos(a) * ring, foamY, Math.sin(a) * ring)
      puff.userData.skimmed = false
      puff.userData.baseY = foamY
      puff.userData.phase = i * 0.9
      this.activeGroup.add(puff)
      this.skimFoams.push(puff)
    }
    const ladle = buildWoodenSpoon(true)
    ladle.position.set(0.55, v.topY * 0.82, 0.25)
    this.activeGroup.add(ladle)
    this.stirTool = ladle
    this.steamActive = true
    this.steamOrigin.set(0, v.topY + 0.2, 0)
    sfx.loop('bubbles').level(0.32)
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, v.topY * 0.78, 0))
  }

  private buildShaveScene(step: CookingStepDef) {
    this.setupVessel(step, new THREE.Vector3(0, 0, 0.1))
    this.stepTarget = 3 // 3 full circles (3 * 2π radians)
    const shaver = buildIceShaver()
    shaver.group.position.set(0, 0, 0.1)
    this.activeGroup.add(shaver.group)
    this.shaveCrank = shaver.crank

    const geo = new THREE.CylinderGeometry(0.82, 0.66, 0.95, 28)
    geo.translate(0, 0.475, 0)
    const ice = mesh(geo, toy('#ffffff', { map: this.shavedIceTex, rough: 0.48, clear: 0.2 }))
    ice.scale.set(1, 0.04, 1)
    ice.position.set(0, 1.0, 0.1)
    this.activeGroup.add(ice)
    this.shaveIceMound = ice

    this.camPosTarget.set(0, 4.7, 8.2)
    this.camLookTarget.set(0, 1.75, 0.1)
  }

  private buildRollScene(step: CookingStepDef) {
    this.activeGroup.add(buildCuttingBoard())
    this.stepTarget = step.config.count || 3
    this.spawnRollSheet()
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.4, 0))
  }

  private spawnRollSheet() {
    if (this.rollWrapper) this.activeGroup.remove(this.rollWrapper)
    if (this.rollLog) this.activeGroup.remove(this.rollLog)
    this.rollProgress = 0

    // Thin cream lumpia wrapper diamond
    const sheet = mesh(
      new THREE.PlaneGeometry(1.45, 1.45),
      matte('#faf2df', 0.65, { side: THREE.DoubleSide }),
    )
    sheet.rotation.x = -Math.PI / 2
    sheet.rotation.z = Math.PI / 4
    sheet.position.set(0, 0.26, 0.12)
    this.activeGroup.add(sheet)
    this.rollWrapper = sheet

    // Filling sausage that transforms into a rolled lumpia as you drag up!
    const log = new THREE.Group()
    const fill = mesh(new THREE.CapsuleGeometry(0.12, 0.82, 8, 16), toy('#c67e5f', { rough: 0.55 }))
    fill.rotation.z = Math.PI / 2
    log.add(fill)
    log.position.set(0, 0.36, 0.55)
    this.activeGroup.add(log)
    this.rollLog = log
  }

  private buildSqueezeScene(step: CookingStepDef) {
    const bowlCenter = new THREE.Vector3(0, 0, 0.1)
    const useLiveMixture = step.config.vessel === 'bowl' && this.bowlMixture.hasContents
    const vesselStep = useLiveMixture ? { ...step, config: { ...step.config, liquid: undefined } } : step
    const { v } = this.setupVessel(vesselStep, bowlCenter)
    if (useLiveMixture) {
      this.bowlMixture.attachToBowl(this.activeGroup, bowlCenter, v.innerRadius, v.baseY + 0.02, v.topY)
    }
    this.stepTarget = step.config.count || 3
    const half = buildIngredient('calamansi')
    half.scale.setScalar(1.75)
    half.rotation.x = Math.PI - 0.25
    half.position.set(0, 1.72, 0.1)
    this.activeGroup.add(half)
    this.squeezeHalf = half
    this.steamActive = true
    this.steamOrigin.set(0, 0.72, 0.1)
    sfx.loop('sizzle').level(0.36)
  }

  public showPlateMode(
    dishId: DishId,
    variantId: string,
    garnishes: PlacedGarnish[],
    plateStyle?: PlateStyleId,
  ) {
    this.mode = 'plate'
    this.dishId = dishId
    this.variantId = variantId
    if (plateStyle) this.plateStyle = plateStyle
    this.currentStep = null
    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#f8f7f5')
    this.softBlob.visible = true
    this.softBlob.scale.setScalar(1.25)

    this.platePivot = new THREE.Group()
    this.activeGroup.add(this.platePivot)
    this.builtDish = buildFinishedDish(dishId, variantId, 1.0, this.plateStyle)
    this.platePivot.add(this.builtDish.group)

    this.platingCtrl = new DecoratingPlacementController({
      platePivot: this.platePivot,
      supportObjects: [...this.builtDish.containerObjects, ...this.builtDish.foodObjects],
      maxDishRadius: this.builtDish.maxRadius,
      getCoasterMeshes: () =>
        Array.from(this.garnishMeshes.values()).filter((m) => m.userData.placement === 'coaster'),
      onCommitMove: (uid, x, z) => this.callbacks.onGarnishMove?.(uid, x, z),
    })

    if (
      dishId === 'sinigang' ||
      dishId === 'bulalo' ||
      dishId === 'sisig' ||
      dishId === 'tinola' ||
      dishId === 'arroz-caldo' ||
      dishId === 'caldereta'
    ) {
      this.steamActive = true
      this.steamOrigin.set(0, this.builtDish.surfaceY + 0.35, 0)
    }

    this.syncGarnishes(garnishes)
    this.dragPlane.setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, this.builtDish.surfaceY, 0),
    )

    // Frame slightly right & zoomed-out so the 1/4-width left sidebar + realistically scaled drinks/accessories fit!
    if (dishId === 'halo-halo') {
      this.camPosTarget.set(-0.75, 5.4, 9.2)
      this.camLookTarget.set(-0.75, 1.0, 0.25)
    } else {
      this.camPosTarget.set(-0.75, 6.2, 8.4)
      this.camLookTarget.set(-0.75, 0.25, 0.25)
    }
  }

  public setDishTurnInput(dir: -1 | 0 | 1) {
    this.dishTurnInput = dir
  }

  public updatePlateStyle(plateStyle: PlateStyleId, garnishes: PlacedGarnish[]) {
    this.plateStyle = plateStyle
    if (!this.builtDish) return
    this.platePivot.remove(this.builtDish.group)
    this.builtDish = buildFinishedDish(this.dishId, this.variantId, 1.0, plateStyle)
    this.platePivot.add(this.builtDish.group)
    this.platingCtrl?.setSupport(
      [...this.builtDish.containerObjects, ...this.builtDish.foodObjects],
      this.builtDish.maxRadius,
    )
    this.impulseSpring(this.builtDish.group, -2.6, 210, 12, 1.0)
    this.syncGarnishes(garnishes)
  }

  public showEatMode(
    dishId: DishId,
    variantId: string,
    garnishes: PlacedGarnish[],
    initialBites = 0,
    plateStyle?: PlateStyleId,
    totalBites?: number,
  ) {
    this.mode = 'eat'
    this.dishId = dishId
    this.variantId = variantId
    if (plateStyle) this.plateStyle = plateStyle
    this.currentStep = null
    this.bitesTaken = initialBites
    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#f8f7f5')
    this.softBlob.visible = true
    this.softBlob.scale.setScalar(1.22)

    this.platePivot = new THREE.Group()
    this.activeGroup.add(this.platePivot)
    this.builtDish = buildFinishedDish(dishId, variantId, 1.0, plateStyle)
    this.platePivot.add(this.builtDish.group)
    this.eatTotalBites = Math.max(2, totalBites || this.builtDish.biteParts.length || 5)
    this.syncGarnishes(garnishes)

    if (this.bitesTaken > 0) {
      applyDishBiteStage(this.builtDish, this.bitesTaken, this.eatTotalBites)
    }

    if (dishId === 'halo-halo') {
      this.camPosTarget.set(0, 4.9, 8.2)
      this.camLookTarget.set(0, 1.05, 0.45)
    } else {
      this.camPosTarget.set(0, 5.2, 7.3)
      this.camLookTarget.set(0, 0.28, 0.62)
    }
  }

  public showServePreview(
    dishId: DishId,
    variantId: string,
    garnishes: PlacedGarnish[],
    plateStyle?: PlateStyleId,
  ) {
    this.showPlateMode(dishId, variantId, garnishes, plateStyle)
    this.mode = 'serve'
    if (dishId !== 'halo-halo') {
      this.camPosTarget.set(0, 5.1, 7.4)
      this.camLookTarget.set(0, 0.28, 0.65)
    } else {
      this.camPosTarget.set(0, 4.9, 8.2)
      this.camLookTarget.set(0, 1.05, 0.45)
    }
  }

  /** Repulsion solver so no two 3D models ever merge/clip into each other on the XZ plane. */
  private resolveXZCollisions(
    items: Array<{ obj: THREE.Object3D; r: number }>,
    maxR: number,
    cx = 0,
    cz = 0,
    iterations = 5,
  ) {
    for (let iter = 0; iter < iterations; iter++) {
      for (let i = 0; i < items.length; i++) {
        for (let j = i + 1; j < items.length; j++) {
          const a = items[i]
          const b = items[j]
          const dx = b.obj.position.x - a.obj.position.x
          const dz = b.obj.position.z - a.obj.position.z
          const dist = Math.hypot(dx, dz)
          const minDist = a.r + b.r
          if (dist < minDist) {
            const nx = dist > 0.0001 ? dx / dist : Math.cos(i * 1.7 + j)
            const nz = dist > 0.0001 ? dz / dist : Math.sin(i * 1.7 + j)
            const push = (minDist - dist) * 0.52
            a.obj.position.x -= nx * push
            a.obj.position.z -= nz * push
            b.obj.position.x += nx * push
            b.obj.position.z += nz * push
          }
        }
      }
      for (const it of items) {
        const rx = it.obj.position.x - cx
        const rz = it.obj.position.z - cz
        const d = Math.hypot(rx, rz)
        if (d > maxR && d > 0.0001) {
          it.obj.position.x = cx + (rx / d) * maxR
          it.obj.position.z = cz + (rz / d) * maxR
        }
      }
    }
  }

  private computeTableItemY(x: number, z: number, placement: string): number {
    if (placement === 'coaster') return 0.004
    if (placement !== 'table') return (this.builtDish?.surfaceY || 0.28) + 0.02
    // Check if this table item (drink/accessory) sits over any coaster -> rest cleanly ON TOP of the coaster!
    for (const m of this.garnishMeshes.values()) {
      if (m.userData.placement !== 'coaster' || !m.visible) continue
      if (Math.hypot(m.position.x - x, m.position.z - z) < 0.72) {
        return 0.072
      }
    }
    return 0.01
  }

  public syncGarnishes(garnishes: PlacedGarnish[]) {
    if (!this.builtDish) return
    const alive = new Set(garnishes.map((g) => g.uid))
    this.platingCtrl?.removeMissing(alive)
    for (const [uid, m] of this.garnishMeshes.entries()) {
      if (!alive.has(uid)) {
        m.parent?.remove(m)
        this.garnishMeshes.delete(uid)
        this.garnishBiteState.delete(uid)
      }
    }
    // Sync coasters first so drinks immediately detect coasters underneath them
    const ordered = [...garnishes].sort((a, b) =>
      a.placement === 'coaster' ? -1 : b.placement === 'coaster' ? 1 : 0,
    )
    for (const item of ordered) {
      let m = this.garnishMeshes.get(item.uid)
      const placement = (item.placement || 'dish') as 'dish' | 'table' | 'coaster'
      const isDishItem = placement === 'dish'
      const targetY = this.computeTableItemY(item.x, item.z, placement)
      if (!m) {
        m = buildIngredient(item.garnishId)
        m.userData.garnishUid = item.uid
        m.userData.garnishId = item.garnishId
        m.userData.baseScale = item.scale
        m.userData.placement = placement
        if (isDishItem) this.platePivot.add(m)
        else this.activeGroup.add(m)
        this.garnishMeshes.set(item.uid, m)
        this.garnishBiteState.set(item.uid, 0)
        this.spawnBurst(new THREE.Vector3(item.x, targetY + 0.14, item.z), '#ffffff', 5)
      }
      const bState = this.garnishBiteState.get(item.uid) || 0
      if (bState >= 2) {
        m.visible = false
        continue
      }
      const nibble = bState === 1 ? 0.62 : 1
      if (this.platingCtrl && this.mode === 'plate') {
        this.platingCtrl.registerOrSync(
          item.uid,
          m,
          placement,
          item.x,
          item.z,
          item.rotY,
          item.scale * nibble,
          item.uid === this.selectedGarnishUid,
        )
      } else {
        // Fallback resting position in eat/serve modes
        m.position.set(item.x, targetY, item.z)
        m.rotation.y = item.rotY
        m.scale.setScalar(item.scale * nibble)
        groundObjectToY(m, targetY, 0.004)
      }
    }
  }

  public setSelectedGarnish(uid: string | null) {
    this.selectedGarnishUid = uid
    for (const [id, m] of this.garnishMeshes.entries()) {
      const base = (m.userData.baseScale as number) || 1
      m.scale.setScalar(base * (id === uid ? 1.12 : 1))
    }
  }

  public takeBite() {
    if (!this.builtDish) return
    const total = this.eatTotalBites
    if (this.bitesTaken >= total) return

    this.bitesTaken++
    const isFinal = this.bitesTaken >= total
    const parts = this.builtDish.biteParts
    const frac = Math.min(1, this.bitesTaken / total)
    const targetHidden = isFinal ? parts.length : Math.floor(frac * parts.length)

    // Pick active bite part for crumb/ripple origin BEFORE applying deterministic solid bite stage
    const activeIdx = Math.min(parts.length - 1, Math.max(0, targetHidden))
    const part = parts[activeIdx] || parts[parts.length - 1]
    const worldPos = new THREE.Vector3()
    if (part) part.getWorldPosition(worldPos)

    // Deterministic solid volumetric cross-section bite transition (NO hollow interiors!)
    applyDishBiteStage(this.builtDish, this.bitesTaken, total)
    this.biteBounce = 1.0

    const dish = DISHES[this.dishId]
    const crumbCol =
      this.dishId === 'adobo' || this.dishId === 'sisig'
        ? '#8c4b23'
        : this.dishId === 'halo-halo'
          ? '#a87ad1'
          : this.dishId === 'kare-kare'
            ? '#d47c2e'
            : '#e2b55b'

    // Grounded physical crumbs that fall, bounce, and settle FLUSH on the dish bottom (zero floating!)
    this.crumbPool.spawn({
      origin: worldPos,
      color: crumbCol,
      floorY: this.builtDish.floorY,
      maxR: this.builtDish.maxRadius * 0.82,
      count: 9,
    })

    // Nearby dish toppings get visibly bitten then disappear cleanly (table drinks/accessories/coasters stay!)
    for (const [uid, gMesh] of this.garnishMeshes.entries()) {
      if (gMesh.userData.placement === 'table' || gMesh.userData.placement === 'coaster') continue
      const state = this.garnishBiteState.get(uid) || 0
      if (state >= 2) continue
      const dist = Math.hypot(gMesh.position.x - worldPos.x, gMesh.position.z - worldPos.z)
      if (isFinal || dist < 1.12) {
        if (isFinal || state === 1) {
          this.garnishBiteState.set(uid, 2)
          gMesh.visible = false
          this.spawnBurst(gMesh.position.clone(), crumbCol, 5)
        } else {
          this.garnishBiteState.set(uid, 1)
          const base = (gMesh.userData.baseScale as number) || 1
          gMesh.scale.set(base * 0.6, base * 0.78, base * 0.55)
          gMesh.rotation.y += 0.45
          const notch = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), toy(crumbCol, { rough: 0.5 }))
          notch.position.set(0.12, 0.08, 0.08)
          gMesh.add(notch)
        }
      }
    }
    this.impulseSpring(this.builtDish.group, -3.4, 210, 10, 1.0)

    this.spawnBurst(worldPos, crumbCol, 8)
    this.addTrauma(0.18)
    sfx.bite(dish.biteSound)
    if (isFinal) {
      this.steamActive = false
      sfx.tok()
    }
    this.callbacks.onEatBite?.(this.bitesTaken, total)
  }

  public autoCompleteCurrentStep() {
    if (!this.currentStep || this.stepCompleted) return
    const a = this.currentStep.action
    if (a === 'chop') {
      for (const item of this.chopItems) {
        if (item.state === 'stowed') continue
        item.group.position.set(0, 0.25, -0.22)
        item.state = 'on_board'
        this.activeChopItem = item
        while (item.cutsDone < item.cutsRequired) {
          this.performChopOnActive()
        }
      }
    } else if (a === 'crack' && this.eggCrackCtrl) {
      this.eggCrackCtrl.autoCompleteAll()
    } else if ((a === 'stir' || a === 'whisk') && this.whiskCtrl) {
      this.whiskCtrl.autoComplete()
    } else if (a === 'pour' && this.currentStep.config.vessel === 'bowl') {
      // Ensure "Do it for me" still deposits real milk pools into persistent `BowlMixtureState`
      this.pourContainers.forEach((c, idx) => {
        const ox = idx === 0 ? -0.18 : 0.16
        const oz = idx === 0 ? 0.12 : -0.16
        for (let k = 0; k < 5; k++) {
          this.bowlMixture.depositLiquidStream(ox + (k - 2) * 0.08, oz + ((k % 2) - 0.5) * 0.12, c.def.color, Boolean(c.def.thick), 0.28)
        }
      })
      this.stepProgress = this.stepTarget
      this.callbacks.onStepProgress?.(this.stepTarget, this.stepTarget)
      this.completeStep()
    } else if (a === 'squeeze' && this.currentStep.config.vessel === 'bowl') {
      this.bowlMixture.depositCitrusDrops(-0.1, 0.08, '#f4de62')
      this.bowlMixture.depositCitrusDrops(0.16, -0.06, '#f4de62')
      this.stepProgress = this.stepTarget
      this.callbacks.onStepProgress?.(this.stepTarget, this.stepTarget)
      this.completeStep()
    } else if (a === 'flip') {
      this.triggerFlip()
    } else if (a === 'packet') {
      this.triggerPacketTear()
      this.packetTorn = true
      this.packetProgress = 1
      if (this.vesselLiquid) (this.vesselLiquid.material as THREE.MeshPhysicalMaterial).color.set('#d89b4b')
      this.completeStep()
    } else {
      this.stepProgress = this.stepTarget
      this.callbacks.onStepProgress?.(this.stepTarget, this.stepTarget)
      this.completeStep()
    }
  }

  private completeStep() {
    if (this.stepCompleted) return
    this.stepCompleted = true
    sfx.stopLoops()
    if (this.pourStream) this.pourStream.visible = false
    if (this.pourRipple) this.pourRipple.visible = false
    sfx.tok()
    this.callbacks.onStepProgress?.(this.stepTarget, this.stepTarget)
    setTimeout(() => {
      if (!this.disposed) this.callbacks.onStepComplete?.()
    }, 460)
  }

  private performChopOnActive() {
    const item = this.activeChopItem
    if (!item || item.state !== 'on_board') return

    item.cutsDone++
    this.knifeSwing = 1.0
    sfx.chop(item.id.includes('pork') ? 'meat' : item.id === 'garlic' ? 'garlic' : 'veg')
    sfx.thud(0.75)
    this.addTrauma(0.16)

    const bladePos = item.group.position.clone().add(new THREE.Vector3(0.08, 0.16, 0))

    // Spawn tiny wood/food crumbs that bounce and settle FLUSH on the cutting board (y = 0.242)!
    this.crumbPool.spawn({
      origin: bladePos,
      color: item.id === 'corn' ? '#f5cd48' : item.id.includes('pork') ? '#7b4022' : '#e8d4b2',
      floorY: 0.242,
      centerX: 0,
      centerZ: -0.22,
      maxR: 1.72,
      count: 7,
    })

    if (item.cornCob) {
      // WHOLE CORN COB REALISTIC SHAVING:
      // Physically strip longitudinal strips of individual kernels along the blade path to reveal the fibrous core!
      const cob = item.cornCob
      const totalStrips = cob.kernelStrips.length
      const unshaved = []
      for (let s = 0; s < totalStrips; s++) {
        if (!cob.shavedStrips.has(s)) unshaved.push(s)
      }
      const remainingCuts = Math.max(1, item.cutsRequired - item.cutsDone + 1)
      const stripBatch = Math.max(2, Math.ceil(unshaved.length / remainingCuts))
      for (let k = 0; k < Math.min(stripBatch, unshaved.length); k++) {
        const sIdx = unshaved[k]
        cob.shavedStrips.add(sIdx)
        for (const km of cob.kernelStrips[sIdx]) {
          km.visible = false
        }
      }
      // Spawn loose/clustered golden kernels that physically scatter, bounce & settle on the board!
      this.chopPhysics.spawnCutPieces({
        id: 'corn',
        ownerIdx: item.idx,
        bladePos,
        count: 11,
        scatterSpeed: 1.85,
      })
      this.impulseSpring(item.group, -3.4, 240, 12, 1.0)
    } else {
      // REAL VISIBLE SLICING (no instant mesh swap, orientation remains strictly locked!):
      // Shrink remaining hunk smoothly along cut axis & reveal moist fresh cut cross-section cap!
      const mainPiece = item.pieces[0]
      if (mainPiece) {
        const fracLeft = Math.max(0.28, 1 - (item.cutsDone / item.cutsRequired) * 0.66)
        mainPiece.scale.x = fracLeft
        mainPiece.position.x = -(1 - fracLeft) * 0.16

        if (!item.cutCap) {
          const capCol =
            item.id === 'tomato'
              ? '#ef7668'
              : item.id === 'onion'
                ? '#f4e6ed'
                : item.id === 'carrot'
                  ? '#f28c3a'
                  : item.id.includes('pork')
                    ? '#d98c80'
                    : '#f6eed7'
          const cap = mesh(
            new THREE.CircleGeometry(0.16, 18),
            createRealisticFoodMaterial('moistInterior', { color: capCol }),
          )
          cap.rotation.y = Math.PI / 2
          cap.position.set(0.14, 0.16, 0)
          item.group.add(cap)
          item.cutCap = cap
        }
        item.cutCap.position.x = mainPiece.position.x + fracLeft * 0.18
        item.cutCap.visible = true
      }

      // Spawn physical detached cut slices/wedges that fly off the blade, bounce & collide on the board!
      this.chopPhysics.spawnCutPieces({
        id: item.id,
        ownerIdx: item.idx,
        bladePos,
        count: 3,
        scatterSpeed: 1.45,
      })
      this.impulseSpring(item.group, -4.0, 230, 12, 1.0)
      groundObjectToY(item.group, 0.242, 0.004)
    }

    this.stepProgress++
    this.callbacks.onStepProgress?.(this.stepProgress, this.stepTarget)

    // Once minimum chops/shaves are met, sweep all detached physical pieces into the side prep bowl!
    if (item.cutsDone >= item.cutsRequired) {
      item.state = 'stowing'
      item.stowT = 0
      item.stowFrom.copy(item.group.position)
      const angle = this.chopStowedCount * 1.65
      const r = Math.min(0.28, this.chopStowedCount * 0.07)
      const bowlTarget = new THREE.Vector3(-2.65 + Math.cos(angle) * r, 0.28 + this.chopStowedCount * 0.03, -0.35 + Math.sin(angle) * r)
      item.stowTo.copy(bowlTarget)
      // Sweep every detached physical cut slice / shaved corn kernel cleanly into the side prep bowl!
      this.chopPhysics.sweepOwnerToBowl(item.idx, bowlTarget)
      // For corn cob, clear the stripped bare cob off the board as the golden kernel pile sweeps into the bowl
      if (item.cornCob) {
        item.stowTo.set(-3.4, 0.45, -1.6)
      }
      this.chopStowedCount++
      this.activeChopItem = null
      // Release the knife back to rest so the player picks the next ingredient cleanly
      this.knifeGrabbed = false
      if (this.stepProgress >= this.stepTarget) {
        setTimeout(() => {
          if (!this.disposed) this.completeStep()
        }, 720)
      }
    }
  }

  private triggerPacketTear() {
    if (!this.builtPacket || this.packetTorn || this.packetTearAnimating) return
    this.packetTearAnimating = true
    this.packetTearT = 0
    sfx.tear()
    this.spawnBurst(this.builtPacket.group.position.clone().add(new THREE.Vector3(0, 1.24, 0)), '#e9cfa1', 6)
  }

  private triggerFlip() {
    if (this.flipAnimating || this.stepCompleted) return
    this.flipAnimating = true
    this.flipProgress = 0
    this.addTrauma(0.24)
    sfx.unmold()
  }

  private addTrauma(amount: number) {
    if (this.reducedMotion) return
    this.trauma = Math.min(1, this.trauma + Math.max(0, amount))
  }

  /** Spawn 2 concentric expanding liquid surface ripples at impact! */
  private spawnLiquidRipple(x: number, y: number, z: number, tint = '#ffffff') {
    const baseColor = new THREE.Color(tint).lerp(new THREE.Color('#ffffff'), 0.65)
    for (let ring = 0; ring < 2; ring++) {
      const m = new THREE.Mesh(
        new THREE.TorusGeometry(0.18, 0.016, 8, 32),
        new THREE.MeshBasicMaterial({
          color: baseColor,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        }),
      )
      m.rotation.x = Math.PI / 2
      m.position.set(x, y + 0.025, z)
      m.scale.setScalar(0.25)
      m.visible = ring === 0
      this.activeGroup.add(m)
      this.ripples.push({
        mesh: m,
        age: 0,
        delay: ring * 0.14,
        maxAge: 0.72 + ring * 0.16,
        maxScale: 2.1 + ring * 0.55,
      })
    }
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: string, count: number) {
    const geo = new THREE.SphereGeometry(0.055, 8, 8)
    const mat = toy(colorHex, { rough: 0.45 })
    for (let i = 0; i < count; i++) {
      const m = mesh(geo, mat)
      m.position.copy(origin)
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5
      const speed = 0.85 + Math.random() * 1.25
      this.activeGroup.add(m)
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(angle) * speed, 1.5 + Math.random() * 1.2, Math.sin(angle) * speed),
        life: 0,
        maxLife: 0.48 + Math.random() * 0.22,
        gravity: 5.5,
        scale0: 0.7 + Math.random() * 0.5,
        fadeOut: true,
      })
    }
  }

  private onPointerDown = (ev: PointerEvent) => {
    sfx.unlock()
    this.updatePointer(ev)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    this.raycaster.ray.intersectPlane(this.dragPlane, this.lastHitPoint)

    if (this.mode === 'hub' && this.hubGroup) {
      const hits = this.raycaster.intersectObjects(this.hubGroup.children, true)
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object
        while (obj) {
          if (obj.userData.hubAction === 'fridge') {
            sfx.tap()
            this.callbacks.onHubFridgeClick?.()
            return
          }
          if (obj.userData.hubAction === 'corkboard') {
            sfx.tap()
            this.callbacks.onHubCorkboardClick?.()
            return
          }
          if (obj.userData.dishId) {
            sfx.tap()
            this.callbacks.onHubDishClick?.(obj.userData.dishId as DishId)
            return
          }
          obj = obj.parent
        }
      }
      return
    }

    if (this.mode === 'eat' && this.builtDish) {
      const hits = this.raycaster.intersectObject(this.platePivot, true)
      if (hits.length > 0) this.takeBite()
      return
    }

    if (this.mode === 'plate') {
      const list = Array.from(this.garnishMeshes.values()).filter((m) => m.visible)
      const hits = this.raycaster.intersectObjects(list, true)
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object
        while (obj && !obj.userData.garnishUid) obj = obj.parent
        if (obj && obj.userData.garnishUid) {
          const uid = obj.userData.garnishUid as string
          this.dragTarget = obj
          this.isDragging = true
          this.selectedGarnishUid = uid
          this.platingCtrl?.startDrag(uid)
          this.callbacks.onGarnishSelect?.(uid)
          return
        }
      }
      this.callbacks.onGarnishSelect?.(null)
      this.selectedGarnishUid = null
      return
    }

    if (this.mode !== 'cook' || !this.currentStep || this.stepCompleted) return

    // Clicking the physical 3D recipe booklet resting on the left side of the counter re-opens the full booklet!
    if (this.counterBooklet) {
      const bHits = this.raycaster.intersectObject(this.counterBooklet, true)
      if (bHits.length > 0) {
        sfx.pageFlip()
        this.callbacks.onOpenBooklet?.()
        return
      }
    }

    const action = this.currentStep.action

    if (action === 'chop') {
      // 1. No ingredient on the board yet -> player can ONLY drag an ingredient from the dock.
      //    Clicking the knife before placing an ingredient does NOT grab it!
      if (!this.activeChopItem) {
        const dockMeshes = this.chopItems.filter((c) => c.state === 'dock').map((c) => c.group)
        const hits = this.raycaster.intersectObjects(dockMeshes, true)
        if (hits.length > 0) {
          let o: THREE.Object3D | null = hits[0].object
          while (o && o.userData.chopIdx === undefined) o = o.parent
          if (o) {
            const item = this.chopItems[o.userData.chopIdx as number]
            if (item && item.state === 'dock') {
              this.setHoveredTarget(null, null)
              item.state = 'dragging'
              item.returnHome = false
              this.draggingChopItem = item
              this.isDragging = true
              this.dragTarget = item.group
              sfx.tap()
              return
            }
          }
        }
        return
      }
      // 2. Ingredient IS on the board, but knife hasn't been explicitly clicked/grabbed yet!
      if (!this.knifeGrabbed) {
        if (this.knifeObj) {
          const kHits = this.raycaster.intersectObject(this.knifeObj, true)
          if (kHits.length > 0) {
            this.knifeGrabbed = true
            this.knifeHovered = false
            sfx.clink()
            this.impulseSpring(this.knifeObj, 3.2, 220, 12, 1.0)
          }
        }
        return
      }
      // 3. Both gates met (ingredient on board + knife grabbed): click to chop (>= 2 chops required)!
      const bladeX = this.knifeObj ? this.knifeObj.position.x - 0.36 : this.lastHitPoint.x
      const bladeZ = this.knifeObj ? this.knifeObj.position.z : this.lastHitPoint.z
      const d = Math.hypot(
        this.activeChopItem.group.position.x - bladeX,
        this.activeChopItem.group.position.z - bladeZ,
      )
      if (d < 0.96) {
        this.performChopOnActive()
      } else {
        this.knifeSwing = 0.72
        sfx.chop('veg')
      }
    } else if (action === 'fry') {
      // Tap a piece to flip & sear it!
      const hits = this.raycaster.intersectObjects(this.fryPieces.map((f) => f.obj), true)
      let picked: FryPiece | undefined
      if (hits.length > 0) {
        let o: THREE.Object3D | null = hits[0].object
        while (o && o.userData.fryIdx === undefined) o = o.parent
        if (o) picked = this.fryPieces[o.userData.fryIdx as number]
      }
      if (!picked) picked = this.fryPieces.find((f) => f.flipped < 2)
      if (picked && picked.flipped < 2) {
        picked.flipped++
        picked.flipAnim = 1
        sfx.turn()
        sfx.sizzleBurst(0.85)
        this.spawnBurst(picked.obj.position.clone().add(new THREE.Vector3(0, 0.2, 0)), '#e8c47a', 5)
        this.stepProgress++
        this.callbacks.onStepProgress?.(this.stepProgress, this.stepTarget)
        if (this.stepProgress >= this.stepTarget) this.completeStep()
      }
    } else if (action === 'pour') {
      const c = this.pourContainers[this.activePourIdx]
      if (c) {
        this.isDragging = true
        this.dragTarget = c.group
      }
    } else if (action === 'packet' && this.builtPacket) {
      this.isDragging = true
      this.packetTearStartX = ev.clientX
      if (!this.packetTorn) this.triggerPacketTear()
      else this.dragTarget = this.builtPacket.group
    } else if (action === 'drop') {
      const activeMeshes = this.dropPieces.filter((p) => !p.dropped).map((p) => p.obj)
      const hits = this.raycaster.intersectObjects(activeMeshes, true)
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object
        while (obj && obj.userData.dropIndex === undefined) obj = obj.parent
        if (obj) {
          this.isDragging = true
          this.dragTarget = obj
          this.dragPrevPos.copy(obj.position)
          this.dragVel.set(0, 0, 0)
          sfx.tap()
        }
      }
    } else if (action === 'crack' && this.eggCrackCtrl) {
      if (this.eggCrackCtrl.tryGrab(this.raycaster)) {
        this.setHoveredTarget(null, null)
        this.isDragging = true
      }
    } else if ((action === 'stir' || action === 'whisk') && this.whiskCtrl) {
      if (this.whiskCtrl.tryGrab(this.raycaster)) {
        this.isDragging = true
        this.whiskCtrl.movePointerTo(this.lastHitPoint)
      }
    } else if (action === 'skim' && this.stirTool) {
      this.isDragging = true
      this.stirLastAngle = Math.atan2(this.lastHitPoint.z, this.lastHitPoint.x)
      this.moveStirToolTo(this.lastHitPoint.x, this.lastHitPoint.z)
    } else if (action === 'heat') {
      this.isDragging = true
      this.heatDragStartX = ev.clientX
      this.heatBaseProgress = this.heatProgress
      if (this.heatProgress < 0.05) sfx.ignite()
      else sfx.click()
    } else if (action === 'flip') {
      this.triggerFlip()
    } else if (action === 'shave') {
      this.isDragging = true
      this.shaveLastAngle = Math.atan2(this.pointer.y, this.pointer.x)
    } else if (action === 'roll') {
      this.isDragging = true
      this.rollStartY = ev.clientY
    } else if (action === 'squeeze' && this.squeezeHalf) {
      this.squeezeSquash = 1
      sfx.squish()
      sfx.sizzleBurst(0.9)
      if (this.currentStep.config.vessel === 'bowl') {
        this.bowlMixture.depositCitrusDrops((Math.random() - 0.5) * 0.45, (Math.random() - 0.5) * 0.45, '#f4de62')
      }
      this.spawnBurst(new THREE.Vector3(0, 1.35, 0.1), '#f4de62', 8)
      this.stepProgress++
      this.callbacks.onStepProgress?.(this.stepProgress, this.stepTarget)
      if (this.stepProgress >= this.stepTarget) this.completeStep()
    }
  }

  private moveStirToolTo(wx: number, wz: number) {
    if (!this.stirTool) return
    const maxR = 0.88
    let tx = wx
    let tz = wz
    const dist = Math.hypot(tx, tz)
    if (dist > maxR) {
      tx = (tx / dist) * maxR
      tz = (tz / dist) * maxR
    }
    const dx = tx - this.stirTool.position.x
    const dz = tz - this.stirTool.position.z
    this.stirTool.position.x = tx
    this.stirTool.position.z = tz
    this.stirTiltZ = THREE.MathUtils.clamp(-dx * 0.45, -0.32, 0.32)
    this.stirTiltX = THREE.MathUtils.clamp(dz * 0.45, -0.32, 0.32)
    this.stirSwirlVel = Math.min(3.5, Math.hypot(dx, dz) * 14)

    // Skim foam puffs when ladle passes over them!
    if (this.currentStep?.action === 'skim') {
      for (const puff of this.skimFoams) {
        if (puff.userData.skimmed) continue
        if (Math.hypot(puff.position.x - tx, puff.position.z - tz) < 0.42) {
          puff.userData.skimmed = true
          puff.visible = false
          sfx.scoop()
          this.spawnBurst(puff.position.clone(), '#f5f1e6', 5)
          this.stepProgress++
          this.callbacks.onStepProgress?.(this.stepProgress, this.stepTarget)
          if (this.stepProgress >= this.stepTarget) this.completeStep()
        }
      }
    }
  }

  private clearAllHoverAnims() {
    for (const [obj, anim] of this.hoverAnims.entries()) {
      obj.position.y = anim.baseY
      obj.traverse((child) => {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
        if (m && m.emissive && anim.originals.has(m.uuid)) {
          const orig = anim.originals.get(m.uuid)!
          m.emissive.setHex(orig.hex)
          m.emissiveIntensity = orig.intensity
        }
      })
    }
    this.hoverAnims.clear()
    this.hoveredObj = null
    this.renderer.domElement.style.cursor = ''
    this.callbacks.onIngredientHover?.(null)
  }

  /**
   * Smoothly transitions hover lift (+Y) and a very slight full-model white glow
   * via cubic ease-out in the animation loop (no abrupt snaps).
   */
  private setHoveredTarget(
    obj: THREE.Object3D | null,
    ingTooltip: { id: IngredientId; x: number; y: number } | null,
    lift = 0.11,
  ) {
    if (this.hoveredObj && this.hoveredObj !== obj) {
      const prev = this.hoverAnims.get(this.hoveredObj)
      if (prev) prev.target = 0
    }
    this.hoveredObj = obj
    if (obj) {
      let anim = this.hoverAnims.get(obj)
      if (!anim) {
        const originals = new Map<string, { hex: number; intensity: number }>()
        obj.traverse((child) => {
          const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
          if (m && m.emissive && !originals.has(m.uuid)) {
            originals.set(m.uuid, { hex: m.emissive.getHex(), intensity: m.emissiveIntensity ?? 1 })
          }
        })
        anim = { baseY: obj.position.y, target: 1, t: 0, lift, originals }
        this.hoverAnims.set(obj, anim)
      } else {
        anim.target = 1
        anim.lift = lift
      }
      this.renderer.domElement.style.cursor = 'pointer'
    } else if (!this.knifeHovered) {
      this.renderer.domElement.style.cursor = ''
    }
    this.callbacks.onIngredientHover?.(ingTooltip)
  }

  private stepHoverAnims(dt: number) {
    const rate = dt / 0.22 // ~220ms smooth cubic ease-out
    const white = new THREE.Color('#ffffff')
    const tmpCol = new THREE.Color()

    for (const [obj, anim] of this.hoverAnims.entries()) {
      // Skip Y override if the user started dragging this object
      if (this.dragTarget === obj || (this.draggingChopItem && this.draggingChopItem.group === obj)) {
        anim.target = 0
      }

      if (anim.target > anim.t) anim.t = Math.min(1, anim.t + rate)
      else if (anim.target < anim.t) anim.t = Math.max(0, anim.t - rate * 1.15)

      // Cubic ease-out for silky gentle lift & white glow fade
      const ease = 1 - Math.pow(1 - anim.t, 3)

      if (this.dragTarget !== obj && (!this.draggingChopItem || this.draggingChopItem.group !== obj)) {
        obj.position.y = anim.baseY + ease * anim.lift
      }

      obj.traverse((child) => {
        const m = (child as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
        if (m && m.emissive && anim.originals.has(m.uuid)) {
          const orig = anim.originals.get(m.uuid)!
          if (ease <= 0.001) {
            m.emissive.setHex(orig.hex)
            m.emissiveIntensity = orig.intensity
          } else {
            tmpCol.setHex(orig.hex).lerp(white, ease)
            m.emissive.copy(tmpCol)
            // Subtle, soft full-model white glow (~0.12 peak, never harsh)
            m.emissiveIntensity = orig.intensity + (0.12 - orig.intensity) * ease
          }
        }
      })

      if (anim.t <= 0 && anim.target === 0) {
        this.hoverAnims.delete(obj)
      }
    }
  }

  private updateIngredientHover(ev: PointerEvent) {
    if (this.isDragging) {
      this.setHoveredTarget(null, null)
      return
    }

    // Check 3D recipe booklet on the left side of the counter first during cooking
    if (this.mode === 'cook' && this.counterBooklet) {
      const bHits = this.raycaster.intersectObject(this.counterBooklet, true)
      if (bHits.length > 0) {
        this.setHoveredTarget(this.counterBooklet, null, 0.065)
        return
      }
    }

    const candidates: Array<{ obj: THREE.Object3D; id: IngredientId }> = []
    if (this.mode === 'cook' && this.currentStep && !this.stepCompleted) {
      if (this.currentStep.action === 'chop') {
        for (const c of this.chopItems) {
          if (c.state === 'dock' || c.state === 'on_board') {
            candidates.push({ obj: c.group, id: c.id })
          }
        }
      } else if (this.currentStep.action === 'drop') {
        for (const dp of this.dropPieces) {
          if (!dp.dropped) candidates.push({ obj: dp.obj, id: dp.ingId })
        }
      } else if (this.currentStep.action === 'crack' && this.eggCrackCtrl) {
        for (const eggObj of this.eggCrackCtrl.getHoverCandidates()) {
          candidates.push({ obj: eggObj, id: 'egg' })
        }
      }
    } else if (this.mode === 'plate') {
      for (const m of this.garnishMeshes.values()) {
        if (m.visible && m.userData.garnishId) {
          candidates.push({ obj: m, id: m.userData.garnishId as IngredientId })
        }
      }
    }

    if (candidates.length === 0) {
      this.setHoveredTarget(null, null)
      return
    }

    const hits = this.raycaster.intersectObjects(
      candidates.map((c) => c.obj),
      true,
    )
    if (hits.length === 0) {
      this.setHoveredTarget(null, null)
      return
    }

    let matched: { obj: THREE.Object3D; id: IngredientId } | undefined
    let cur: THREE.Object3D | null = hits[0].object
    while (cur && !matched) {
      matched = candidates.find((c) => c.obj === cur)
      cur = cur.parent
    }
    if (!matched) {
      this.setHoveredTarget(null, null)
      return
    }

    this.setHoveredTarget(matched.obj, { id: matched.id, x: ev.clientX, y: ev.clientY }, 0.11)
  }

  private onPointerMove = (ev: PointerEvent) => {
    this.updatePointer(ev)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    this.raycaster.ray.intersectPlane(this.dragPlane, this.lastHitPoint)

    if (this.mode === 'cook' && this.currentStep?.action === 'chop' && this.knifeObj && !this.stepCompleted) {
      // Dragging an ingredient from the below-board dock onto the cutting board
      if (this.isDragging && this.draggingChopItem) {
        const x = THREE.MathUtils.clamp(this.lastHitPoint.x, -2.1, 2.1)
        const z = THREE.MathUtils.clamp(this.lastHitPoint.z, -1.1, 2.15)
        this.draggingChopItem.group.position.set(x, 0.56, z)
        return
      }
      // STRICT ACTIVATION GATE: Knife ONLY tracks cursor when BOTH ingredient is on board AND knife was clicked!
      if (this.activeChopItem && this.knifeGrabbed) {
        this.setHoveredTarget(null, null)
        const tx = THREE.MathUtils.clamp(this.lastHitPoint.x + 0.36, -1.5, 1.9)
        const tz = THREE.MathUtils.clamp(this.lastHitPoint.z, -1.15, 0.85)
        this.knifeObj.position.x = THREE.MathUtils.lerp(this.knifeObj.position.x, tx, 0.5)
        this.knifeObj.position.z = THREE.MathUtils.lerp(this.knifeObj.position.z, tz, 0.5)
        return
      }
      // Check hover on parked flat knife (subtle lift cue once ingredient is on the board)
      if (this.activeChopItem && !this.knifeGrabbed) {
        const kHits = this.raycaster.intersectObject(this.knifeObj, true)
        this.knifeHovered = kHits.length > 0
        if (this.knifeHovered) {
          this.setHoveredTarget(null, null)
          this.renderer.domElement.style.cursor = 'pointer'
          return
        }
      } else {
        this.knifeHovered = false
      }
      this.updateIngredientHover(ev)
      return
    }

    if (this.mode === 'cook' && this.currentStep?.action === 'crack' && this.eggCrackCtrl && !this.stepCompleted) {
      if (this.eggCrackCtrl.isDragging()) {
        this.eggCrackCtrl.dragTo(this.lastHitPoint)
        return
      }
      this.updateIngredientHover(ev)
      return
    }

    if (
      this.mode === 'cook' &&
      (this.currentStep?.action === 'whisk' || this.currentStep?.action === 'stir') &&
      this.whiskCtrl &&
      !this.stepCompleted
    ) {
      if (this.whiskCtrl.isGrabbed()) {
        this.whiskCtrl.movePointerTo(this.lastHitPoint)
        this.renderer.domElement.style.cursor = 'grabbing'
        return
      }
      const overWhisk = this.whiskCtrl.checkHover(this.raycaster)
      if (overWhisk) {
        this.setHoveredTarget(null, null)
        this.renderer.domElement.style.cursor = 'pointer'
        return
      }
      this.updateIngredientHover(ev)
      return
    }

    if (!this.isDragging) {
      this.updateIngredientHover(ev)
      return
    }

    if (this.mode === 'plate' && this.platingCtrl?.isDragging()) {
      this.platingCtrl.dragTo(this.lastHitPoint)
      return
    }

    if (this.mode !== 'cook' || !this.currentStep || this.stepCompleted) return

    // Clicking the physical 3D recipe booklet resting on the left side of the counter re-opens the full booklet!
    if (this.counterBooklet) {
      const bHits = this.raycaster.intersectObject(this.counterBooklet, true)
      if (bHits.length > 0) {
        sfx.pageFlip()
        this.callbacks.onOpenBooklet?.()
        return
      }
    }

    const action = this.currentStep.action

    if (action === 'pour' && this.dragTarget) {
      const isGlass = this.currentStep.config.vessel === 'glass'
      const x = THREE.MathUtils.clamp(this.lastHitPoint.x, -2.5, 2.5)
      const z = THREE.MathUtils.clamp(this.lastHitPoint.z, -1.1, 1.3)
      this.dragTarget.position.x = THREE.MathUtils.lerp(this.dragTarget.position.x, x, 0.45)
      this.dragTarget.position.z = THREE.MathUtils.lerp(this.dragTarget.position.z, z, 0.45)
      this.dragTarget.position.y = THREE.MathUtils.lerp(this.dragTarget.position.y, isGlass ? 2.68 : 1.92, 0.25)
    } else if (action === 'packet' && this.builtPacket) {
      if (!this.packetTorn) {
        if (Math.abs(ev.clientX - this.packetTearStartX) > 34) this.triggerPacketTear()
      } else {
        const p = this.builtPacket.group
        const x = THREE.MathUtils.clamp(this.lastHitPoint.x, -2.3, 1.5)
        const z = THREE.MathUtils.clamp(this.lastHitPoint.z, -1.0, 1.2)
        p.position.x = THREE.MathUtils.lerp(p.position.x, x, 0.45)
        p.position.z = THREE.MathUtils.lerp(p.position.z, z, 0.45)
        p.position.y = THREE.MathUtils.lerp(p.position.y, 1.92, 0.25)
      }
    } else if (action === 'drop' && this.dragTarget) {
      const isGlass = this.currentStep.config.vessel === 'glass'
      const nextX = THREE.MathUtils.clamp(this.lastHitPoint.x, -2.3, 2.3)
      const nextY = isGlass ? 2.35 : 1.48
      const nextZ = THREE.MathUtils.clamp(this.lastHitPoint.z, -1.2, 2.0)
      this.dragVel.set(
        THREE.MathUtils.clamp((nextX - this.dragPrevPos.x) * 26, -4.5, 4.5),
        0,
        THREE.MathUtils.clamp((nextZ - this.dragPrevPos.z) * 26, -4.5, 4.5),
      )
      this.dragPrevPos.set(nextX, nextY, nextZ)
      this.dragTarget.position.set(nextX, nextY, nextZ)
    } else if ((action === 'stir' || action === 'whisk' || action === 'skim') && this.stirTool) {
      this.moveStirToolTo(this.lastHitPoint.x, this.lastHitPoint.z)
      if (action !== 'skim') {
        const r = Math.hypot(this.lastHitPoint.x, this.lastHitPoint.z)
        if (r > 0.14) {
          const ang = Math.atan2(this.lastHitPoint.z, this.lastHitPoint.x)
          let delta = ang - this.stirLastAngle
          if (delta > Math.PI) delta -= Math.PI * 2
          if (delta < -Math.PI) delta += Math.PI * 2
          this.stirLastAngle = ang
          const absD = Math.abs(delta)
          if (absD > 0.01 && absD < 1.2) {
            sfx.loop(action === 'whisk' ? 'whisk' : 'swish').level(0.55)
            this.stirAngleAccum += absD
            // Require at least 3 full circles (3 * 2π radians)
            const circles = Math.min(this.stepTarget, Math.floor(this.stirAngleAccum / (Math.PI * 2)))
            if (circles > this.stepProgress) {
              this.stepProgress = circles
              this.callbacks.onStepProgress?.(this.stepProgress, this.stepTarget)
              if (this.stepProgress >= this.stepTarget) this.completeStep()
            }
          }
        }
      }
    } else if (action === 'heat') {
      const dx = ev.clientX - this.heatDragStartX
      const nextP = THREE.MathUtils.clamp(this.heatBaseProgress + dx / 180, 0, 1)
      if (Math.abs(nextP - this.lastDialClick) > 0.16) {
        this.lastDialClick = nextP
        sfx.click()
      }
      this.heatProgress = nextP
      this.steamActive = this.heatProgress > 0.25
      sfx.loop(this.currentStep.config.heatMode === 'caramelize' ? 'flame' : 'bubbles').level(this.heatProgress * 0.5)
      if (this.vesselLiquid && this.currentStep.config.liquid && this.currentStep.config.toColor) {
        const c = new THREE.Color(this.currentStep.config.liquid).lerp(
          new THREE.Color(this.currentStep.config.toColor),
          this.heatProgress,
        )
        ;(this.vesselLiquid.material as THREE.MeshPhysicalMaterial).color.copy(c)
      }
      const prog = Math.min(this.stepTarget, Math.floor(this.heatProgress * (this.stepTarget + 0.01)))
      if (prog !== this.stepProgress) {
        this.stepProgress = prog
        this.callbacks.onStepProgress?.(prog, this.stepTarget)
      }
      if (this.heatProgress >= 0.98) this.completeStep()
    } else if (action === 'shave' && this.shaveCrank) {
      const ang = Math.atan2(this.pointer.y, this.pointer.x)
      let delta = ang - this.shaveLastAngle
      if (delta > Math.PI) delta -= Math.PI * 2
      if (delta < -Math.PI) delta += Math.PI * 2
      this.shaveLastAngle = ang
      const absD = Math.abs(delta)
      if (absD > 0.01 && absD < 1.2) {
        this.shaveCrank.rotation.y += delta * 2.2
        this.shaveAccum += absD
        sfx.loop('scrape').level(0.55)
        // Require at least 3 full circles (3 * 2π radians)
        const ratio = Math.min(1, this.shaveAccum / (Math.PI * 6))
        if (this.shaveIceMound) this.shaveIceMound.scale.y = 0.04 + ratio * 0.98
        this.shaveSnowTimer -= 0.016
        if (this.shaveSnowTimer <= 0) {
          this.shaveSnowTimer = 0.04
          const fl = mesh(new THREE.SphereGeometry(0.042, 6, 6), toy('#ffffff'))
          fl.position.set((Math.random() - 0.5) * 0.35, 2.05, 0.1 + (Math.random() - 0.5) * 0.3)
          this.activeGroup.add(fl)
          this.particles.push({
            mesh: fl,
            vel: new THREE.Vector3(0, -0.6, 0),
            life: 0,
            maxLife: 0.42,
            gravity: 5.5,
            scale0: 1,
            fadeOut: false,
          })
        }
        const prog = Math.min(this.stepTarget, Math.floor(ratio * (this.stepTarget + 0.01)))
        if (prog > this.stepProgress) {
          this.stepProgress = prog
          this.callbacks.onStepProgress?.(prog, this.stepTarget)
        }
        if (ratio >= 1) this.completeStep()
      }
    } else if (action === 'roll' && this.rollLog && this.rollWrapper) {
      const dy = this.rollStartY - ev.clientY // drag UP!
      this.rollProgress = THREE.MathUtils.clamp(dy / 140, 0, 1)
      this.rollLog.position.z = 0.55 - this.rollProgress * 0.85
      this.rollLog.rotation.x = -this.rollProgress * Math.PI * 3.5
      this.rollWrapper.scale.y = Math.max(0.15, 1 - this.rollProgress * 0.85)
      if (this.rollProgress >= 0.96) {
        sfx.rustle()
        const done = buildIngredient('lumpia-raw')
        done.position.set(-1.1 + this.rolledDone.length * 0.42, 0.25, -0.78)
        done.rotation.y = Math.PI / 2
        this.activeGroup.add(done)
        this.rolledDone.push(done)
        this.stepProgress++
        this.isDragging = false
        this.callbacks.onStepProgress?.(this.stepProgress, this.stepTarget)
        if (this.stepProgress >= this.stepTarget) {
          if (this.rollWrapper) this.rollWrapper.visible = false
          if (this.rollLog) this.rollLog.visible = false
          this.completeStep()
        } else {
          this.spawnRollSheet()
        }
      }
    }
  }

  private onPointerUp = () => {
    if (this.eggCrackCtrl && this.eggCrackCtrl.isDragging()) {
      this.eggCrackCtrl.release()
      this.isDragging = false
      this.dragTarget = null
      return
    }
    if (this.whiskCtrl && this.whiskCtrl.isGrabbed()) {
      this.whiskCtrl.releasePointer()
      this.isDragging = false
      return
    }
    if (!this.isDragging) return
    sfx.loop('pour').level(0)
    sfx.loop('thickPour').level(0)
    sfx.loop('powder').level(0)
    sfx.loop('swish').level(0)
    sfx.loop('whisk').level(0)
    sfx.loop('scrape').level(0)

    if (this.mode === 'plate' && this.platingCtrl?.isDragging()) {
      this.platingCtrl.endDrag()
    }

    if (this.mode === 'cook' && this.currentStep?.action === 'chop' && this.draggingChopItem) {
      const item = this.draggingChopItem
      this.draggingChopItem = null
      const x = item.group.position.x
      const z = item.group.position.z
      const onBoard = Math.abs(x) < 1.85 && z > -1.45 && z < 1.05
      if (onBoard && !this.activeChopItem) {
        item.state = 'on_board'
        item.group.position.set(THREE.MathUtils.clamp(x, -1.15, 1.15), 0.25, THREE.MathUtils.clamp(z, -0.85, 0.45))
        groundObjectToY(item.group, 0.242, 0.004)
        this.activeChopItem = item
        this.impulseSpring(item.group, -3.6, 220, 12, 1.0)
        sfx.thud(0.85)
      } else {
        item.state = 'dock'
        item.returnHome = true
      }
      this.isDragging = false
      this.dragTarget = null
      return
    }

    if (this.mode === 'cook' && this.currentStep?.action === 'drop' && this.dragTarget && this.vessel) {
      const idx = this.dragTarget.userData.dropIndex as number
      const dp = this.dropPieces[idx]
      if (dp && !dp.dropped) {
        const vx = this.vessel.group.position.x
        const vz = this.vessel.group.position.z
        const dist = Math.hypot(this.dragTarget.position.x - vx, this.dragTarget.position.z - vz)
        const catchR = this.vessel.innerRadius + 0.68
        if (dist < catchR) {
          dp.dropped = true
          dp.falling = true
          dp.landed = false
          dp.splashed = false
          // Inherit player's drag direction — NEVER snap to a predetermined spot!
          dp.vel.set(this.dragVel.x * 0.36, -0.6, this.dragVel.z * 0.36)
          // For dry glass (e.g. Halo-Halo step 1), stack neatly from the very bottom upward
          const landedCount = this.dropPieces.filter((p) => p.dropped && p !== dp).length
          if (this.currentStep.config.onTop) {
            dp.restY = this.vessel.topY + 0.06
          } else if (!this.currentStep.config.liquid) {
            dp.restY = this.vessel.baseY + 0.04 + landedCount * 0.13
          } else {
            dp.restY = this.vessel.baseY + 0.06
          }
          this.stepProgress++
          this.callbacks.onStepProgress?.(this.stepProgress, this.stepTarget)
          if (this.stepProgress >= this.stepTarget) {
            setTimeout(() => {
              if (!this.disposed) this.completeStep()
            }, 340)
          }
        } else {
          dp.animatingTo = dp.home.clone()
          dp.animT = 0
        }
      }
    }
    this.isDragging = false
    this.dragTarget = null
    this.pourLockedActive = false
    this.packetLockedActive = false
    if (this.pourStream) this.pourStream.visible = false
    if (this.pourRipple) this.pourRipple.visible = false
  }

  public captureThumbnail(): string | undefined {
    try {
      this.renderer.render(this.scene, this.camera)
      return this.renderer.domElement.toDataURL('image/jpeg', 0.72)
    } catch {
      return undefined
    }
  }

  public setPaused(p: boolean) {
    this.paused = p
    if (!p) this.clock.getDelta()
  }

  private loop = () => {
    if (this.disposed) return
    this.rafId = requestAnimationFrame(this.loop)
    if (this.paused) return
    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime

    this.camera.position.lerp(this.camPosTarget, Math.min(1, dt * 4.5))
    this.camLookCurrent.lerp(this.camLookTarget, Math.min(1, dt * 4.5))
    if (this.trauma > 0 && !this.reducedMotion) {
      this.trauma = Math.max(0, this.trauma - dt * 2.6)
      this.shakeClock += dt * 34
      const sq = this.trauma * this.trauma * 0.08
      this.camera.position.x += Math.sin(this.shakeClock * 1.7) * sq
      this.camera.position.y += Math.sin(this.shakeClock * 2.3) * sq
    }
    this.camera.lookAt(this.camLookCurrent)

    if (this.mode === 'debug' && this.debugGroup) {
      this.debugGroup.children.forEach((m, i) => {
        m.rotation.y += dt * (0.45 + (i % 3) * 0.12)
      })
    }

    // Chopping state machine animations: auto-lift & arc chopped ingredient to side prep bowl!
    for (const item of this.chopItems) {
      if (item.state === 'stowing') {
        item.stowT = Math.min(1, item.stowT + dt * 1.95)
        const p = item.stowT
        const ease = 1 - Math.pow(1 - p, 2.5)
        item.group.position.lerpVectors(item.stowFrom, item.stowTo, ease)
        // Smooth Y lift arc as the chopped ingredient rises up and moves to the side!
        item.group.position.y += Math.sin(p * Math.PI) * 0.92
        if (item.stowT >= 1) {
          item.state = 'stowed'
          item.group.position.copy(item.stowTo)
          if (item.cornCob) item.group.visible = false
          sfx.clink()
          this.impulseSpring(item.group, -3.2, 220, 11, 1.0)
        }
      } else if (item.returnHome) {
        item.group.position.lerp(item.home, Math.min(1, dt * 12))
        if (item.group.position.distanceTo(item.home) < 0.02) {
          item.group.position.copy(item.home)
          item.returnHome = false
        }
      }
    }

    if (this.mode === 'serve' && this.builtDish) {
      this.dishSpinTarget += dt * 0.25
      this.platePivot.rotation.y = Math.sin(this.dishSpinTarget) * 0.22
    }
    if (this.mode === 'plate' && this.builtDish) {
      const targetVel = this.dishTurnInput * 2.1
      this.dishTurnVel = THREE.MathUtils.lerp(this.dishTurnVel, targetVel, Math.min(1, dt * 10))
      if (Math.abs(this.dishTurnVel) > 0.002) {
        this.platePivot.rotation.y += this.dishTurnVel * dt
      }
    }

    // Living ambient motion across every mode so nothing ever feels stiff or frozen!
    if (!this.reducedMotion) {
      if (this.mode === 'hub' && this.hubCounterGroup) {
        this.hubCounterGroup.children.forEach((child, i) => {
          child.rotation.y = Math.sin(t * 0.9 + i * 1.4) * 0.06
        })
      }
      // Dancing scented candle flames
      this.activeGroup.traverse((o) => {
        if (o.userData.flickerFlame) {
          const flick = 1 + Math.sin(t * 13 + o.id) * 0.1 + Math.sin(t * 19.7) * 0.07
          o.scale.set(1 / Math.sqrt(flick), flick, 1 / Math.sqrt(flick))
          o.rotation.z = Math.sin(t * 7.3) * 0.09
        }
      })
      // Gently bobbing uncracked eggs
      for (let i = 0; i < this.crackEggs.length; i++) {
        const egg = this.crackEggs[i]
        if (!egg.userData.cracked && this.vessel) {
          egg.position.y = this.vessel.topY + 0.72 + Math.sin(t * 2.6 + i * 1.2) * 0.045
          egg.rotation.z = Math.sin(t * 1.9 + i) * 0.06
        }
      }
      // Subtle floating sway of pot ingredients & gentle liquid surface simmer
      for (const item of this.vesselContentItems) {
        const baseY = (item.userData.baseY as number) || 0.6
        const ph = (item.userData.bobPhase as number) || 0
        item.position.y = baseY + Math.sin(t * 2.3 + ph) * 0.018
        item.rotation.z = Math.sin(t * 1.7 + ph) * 0.045
      }
      if (this.vesselLiquid && this.mode === 'cook' && this.currentStep?.config.liquid) {
        this.simBubbleTimer -= dt
        const isWarm = this.currentStep.action === 'heat' || this.currentStep.action === 'skim' || this.currentStep.action === 'stir' || this.currentStep.action === 'drop' || this.currentStep.action === 'packet'
        if (isWarm && this.simBubbleTimer <= 0 && this.vessel) {
          this.simBubbleTimer = 0.24 + Math.random() * 0.22
          const ang = Math.random() * Math.PI * 2
          const rad = Math.random() * this.vessel.innerRadius * 0.78
          const liqLevel = this.currentStep.config.level ?? 0.55
          const ly = this.vessel.baseY + (this.vessel.topY - this.vessel.baseY) * liqLevel
          const b = mesh(
            new THREE.SphereGeometry(0.035 + Math.random() * 0.025, 8, 6),
            new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.42 }),
          )
          b.position.set(this.vessel.group.position.x + Math.cos(ang) * rad, ly + 0.02, this.vessel.group.position.z + Math.sin(ang) * rad)
          this.activeGroup.add(b)
          this.particles.push({
            mesh: b,
            vel: new THREE.Vector3(0, 0.26, 0),
            life: 0,
            maxLife: 0.42,
            gravity: 0.2,
            scale0: 1.0,
            fadeOut: true,
          })
        }
      }
      // Subtle sizzling micro-tremble on frying/grilling pieces
      for (let i = 0; i < this.fryPieces.length; i++) {
        const fp = this.fryPieces[i]
        if (fp.flipAnim <= 0) {
          fp.obj.rotation.z = Math.sin(t * 22 + i * 2.3) * 0.018
        }
      }
    }

    // Expanding concentric liquid surface ripples!
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const rp = this.ripples[i]
      rp.age += dt
      if (rp.age < rp.delay) continue
      const localAge = rp.age - rp.delay
      if (localAge >= rp.maxAge) {
        this.activeGroup.remove(rp.mesh)
        this.ripples.splice(i, 1)
        continue
      }
      rp.mesh.visible = true
      const p = localAge / rp.maxAge
      const easeOut = 1 - Math.pow(1 - p, 2.2)
      rp.mesh.scale.setScalar(0.25 + easeOut * rp.maxScale)
      ;(rp.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.8
    }
    if (this.biteBounce > 0 && this.builtDish) {
      this.biteBounce = Math.max(0, this.biteBounce - dt * 4)
      const s = 1 + Math.sin(this.biteBounce * Math.PI) * 0.07
      this.builtDish.group.scale.set(s, 1 / Math.sqrt(s), s)
    }

    // Update dedicated tactile cooking & decorating controllers
    this.eggCrackCtrl?.update(dt)
    this.whiskCtrl?.update(dt)
    this.platingCtrl?.update(dt)

    this.stepHoverAnims(dt)

    if (this.knifeObj) {
      if (this.knifeSwing > 0) this.knifeSwing = Math.max(0, this.knifeSwing - dt * 5.2)
      const down = Math.sin(this.knifeSwing * Math.PI)
      if (this.knifeGrabbed && this.activeChopItem) {
        this.knifeObj.position.y = THREE.MathUtils.lerp(this.knifeObj.position.y, 1.05 - down * 0.62, 0.38)
        this.knifeObj.rotation.x = THREE.MathUtils.lerp(this.knifeObj.rotation.x, 0.14, 0.24)
        this.knifeObj.rotation.y = THREE.MathUtils.lerp(this.knifeObj.rotation.y, -0.25, 0.24)
        this.knifeObj.rotation.z = THREE.MathUtils.lerp(this.knifeObj.rotation.z, -0.08 - down * 0.28, 0.35)
      } else {
        // Lay completely flat on its side beside the cutting board until ingredient is on board AND knife is clicked
        const restY = this.knifeRestPos.y + (this.knifeHovered ? 0.09 : 0)
        this.knifeObj.position.x = THREE.MathUtils.lerp(this.knifeObj.position.x, this.knifeRestPos.x, 0.18)
        this.knifeObj.position.y = THREE.MathUtils.lerp(this.knifeObj.position.y, restY, 0.2)
        this.knifeObj.position.z = THREE.MathUtils.lerp(this.knifeObj.position.z, this.knifeRestPos.z, 0.18)
        this.knifeObj.rotation.x = THREE.MathUtils.lerp(this.knifeObj.rotation.x, this.knifeRestRot.x, 0.18)
        this.knifeObj.rotation.y = THREE.MathUtils.lerp(this.knifeObj.rotation.y, this.knifeRestRot.y, 0.18)
        this.knifeObj.rotation.z = THREE.MathUtils.lerp(this.knifeObj.rotation.z, this.knifeRestRot.z, 0.18)
      }
    }

    // Fry flip + smooth raw->cooked browning
    for (const fp of this.fryPieces) {
      const targetCook = fp.flipped * 0.5
      if (fp.cook < targetCook) {
        fp.cook = Math.min(targetCook, fp.cook + dt * 1.4)
        fp.obj.traverse((o) => {
          const mat = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined
          if (mat?.userData?.raw && mat.userData.cooked) {
            mat.color.set(mat.userData.raw).lerp(new THREE.Color(mat.userData.cooked), fp.cook)
          }
        })
      }
      if (fp.flipAnim > 0) {
        fp.flipAnim = Math.max(0, fp.flipAnim - dt * 3.4)
        const k = Math.sin(fp.flipAnim * Math.PI)
        fp.obj.position.y = (this.vessel?.baseY || 0.2) + 0.04 + k * 0.55
        fp.obj.rotation.x = (1 - fp.flipAnim) * Math.PI * fp.flipped
      }
    }

    // Forgiving, consistent pouring from bottle/can/jar/bowl `mouth` with hysteresis!
    if (this.currentStep?.action === 'pour' && this.pourStream && !this.stepCompleted) {
      const active = this.pourContainers[this.activePourIdx]
      if (active) {
        const b = active.group
        const potX = this.vessel ? this.vessel.group.position.x : 0
        const potZ = this.vessel ? this.vessel.group.position.z : 0.2
        const innerR = this.vessel ? this.vessel.innerRadius : 1.05
        const dist = Math.hypot(b.position.x - potX, b.position.z - potZ)
        if (this.isDragging && this.dragTarget === b) {
          if (!this.pourLockedActive && dist < innerR + 1.18) this.pourLockedActive = true
          else if (this.pourLockedActive && dist > innerR + 1.65) this.pourLockedActive = false
        } else {
          this.pourLockedActive = false
        }
        const shouldPour = this.pourLockedActive
        const tiltDir = b.position.x >= potX ? 1.42 : -1.42
        b.rotation.z = THREE.MathUtils.lerp(b.rotation.z, shouldPour ? tiltDir : 0, 0.22)
        b.updateMatrixWorld(true)

        if (shouldPour && Math.abs(b.rotation.z) > 0.58) {
          active.mouth.getWorldPosition(this.pourMouthWorld)
          const totalDone = (this.activePourIdx + this.pourProgress) / this.pourContainers.length
          const liquidY =
            this.currentStep.config.vessel === 'glass'
              ? 1.72
              : this.liquidBaseY + totalDone * this.liquidMaxRaise
          const streamLen = Math.max(0.1, this.pourMouthWorld.y - liquidY)

          ;(this.pourStream.material as THREE.MeshPhysicalMaterial).color.set(active.def.color)
          this.pourStream.visible = true
          this.pourStream.position.set(this.pourMouthWorld.x, liquidY + streamLen * 0.5, this.pourMouthWorld.z)
          this.pourStream.scale.set(1, streamLen, 1)

          if (this.pourRipple) {
            this.pourRipple.visible = true
            this.pourRipple.position.set(this.pourMouthWorld.x, liquidY + 0.02, this.pourMouthWorld.z)
            this.pourRipple.scale.setScalar(0.7 + ((t * 3.6) % 1.3))
          }

          sfx.loop(active.def.thick ? 'thickPour' : 'pour').level(0.55)
          this.pourProgress = Math.min(1, this.pourProgress + dt * 0.62)
          active.liquid.scale.y = Math.max(0.08, 1 - this.pourProgress * 0.85)
          if (this.currentStep.config.vessel === 'bowl' && this.bowlMixture.hasContents) {
            // Live cumulative accumulation of condensed/evap milk pools straight into `BowlMixtureState`!
            const nx = (this.pourMouthWorld.x - potX) / Math.max(0.4, innerR * 0.88)
            const nz = (this.pourMouthWorld.z - potZ) / Math.max(0.4, innerR * 0.88)
            this.bowlMixture.depositLiquidStream(nx, nz, active.def.color, Boolean(active.def.thick), dt)
          } else if (this.vesselLiquid) {
            this.vesselLiquid.scale.y = 0.08 + ((this.activePourIdx + this.pourProgress) / this.pourContainers.length) * 1.4
            if (this.currentStep.config.liquidTo) {
              ;(this.vesselLiquid.material as THREE.MeshPhysicalMaterial).color.lerp(
                new THREE.Color(this.currentStep.config.liquidTo),
                dt * 1.8,
              )
            }
          }
          this.splashTimer -= dt
          if (this.splashTimer <= 0) {
            this.splashTimer = 0.16
            this.spawnBurst(new THREE.Vector3(this.pourMouthWorld.x, liquidY + 0.03, this.pourMouthWorld.z), active.def.color, 2)
          }
          if (this.pourProgress >= 1) {
            sfx.loop('pour').level(0)
            sfx.loop('thickPour').level(0)
            this.pourStream.visible = false
            if (this.pourRipple) this.pourRipple.visible = false
            b.rotation.z = 0
            b.visible = false
            this.activePourIdx++
            this.pourProgress = 0
            this.stepProgress = this.activePourIdx
            this.isDragging = false
            this.dragTarget = null
            this.callbacks.onStepProgress?.(this.stepProgress, this.stepTarget)
            if (this.activePourIdx >= this.pourContainers.length) this.completeStep()
          }
        } else {
          this.pourStream.visible = false
          if (this.pourRipple) this.pourRipple.visible = false
          sfx.loop('pour').level(0)
          sfx.loop('thickPour').level(0)
        }
      }
    }

    // Sinigang Mix foil sachet tear & powder cascade
    if (this.currentStep?.action === 'packet' && this.builtPacket && !this.stepCompleted) {
      const p = this.builtPacket.group
      if (this.packetTearAnimating) {
        this.packetTearT = Math.min(1, this.packetTearT + dt * 2.8)
        this.builtPacket.tearStrip.position.x = this.packetTearT * 1.45
        this.builtPacket.tearStrip.position.y = 1.24 + Math.sin(this.packetTearT * Math.PI) * 0.45
        this.builtPacket.tearStrip.rotation.z = -this.packetTearT * 1.4
        if (this.packetTearT >= 1) {
          this.builtPacket.tearStrip.visible = false
          this.packetTearAnimating = false
          this.packetTorn = true
          this.stepProgress = 1
          this.callbacks.onStepProgress?.(1, 2)
        }
      } else if (this.packetTorn) {
        const dist = Math.hypot(p.position.x, p.position.z - 0.22)
        if (this.isDragging) {
          if (!this.packetLockedActive && dist < 1.95) this.packetLockedActive = true
          else if (this.packetLockedActive && dist > 2.45) this.packetLockedActive = false
        } else {
          this.packetLockedActive = false
        }
        const shouldPour = this.packetLockedActive
        p.rotation.z = THREE.MathUtils.lerp(p.rotation.z, shouldPour ? -1.85 : 0, 0.2)
        p.updateMatrixWorld(true)
        if (shouldPour && p.rotation.z < -0.78) {
          this.builtPacket.mouth.getWorldPosition(this.packetMouthWorld)
          sfx.loop('powder').level(0.58)
          this.powderTimer -= dt
          if (this.powderTimer <= 0) {
            this.powderTimer = 0.032
            const grainGeo = new THREE.SphereGeometry(0.036, 6, 6)
            const grainMat = toy(Math.random() > 0.4 ? '#e0b777' : '#d69747', { rough: 0.75 })
            for (let i = 0; i < 3; i++) {
              const g = mesh(grainGeo, grainMat)
              g.position.set(
                this.packetMouthWorld.x + (Math.random() - 0.5) * 0.14,
                this.packetMouthWorld.y,
                this.packetMouthWorld.z + (Math.random() - 0.5) * 0.08,
              )
              this.activeGroup.add(g)
              this.particles.push({
                mesh: g,
                vel: new THREE.Vector3((Math.random() - 0.5) * 0.22, -0.5, (Math.random() - 0.5) * 0.2),
                life: 0,
                maxLife: 0.52,
                gravity: 6.2,
                scale0: 0.8 + Math.random() * 0.5,
                fadeOut: false,
              })
            }
          }
          this.packetProgress = Math.min(1, this.packetProgress + dt * 0.55)
          if (this.vesselLiquid) {
            const c = new THREE.Color('#dfe7ec').lerp(new THREE.Color('#d89b4b'), this.packetProgress)
            ;(this.vesselLiquid.material as THREE.MeshPhysicalMaterial).color.copy(c)
          }
          if (this.packetProgress >= 1) this.completeStep()
        } else {
          sfx.loop('powder').level(0)
        }
      }
    }

    // Fixed-timestep (60 Hz) physics: directional gravity drops, sink/float buoyancy, wall bounce, & jiggle springs!
    const FIXED_DT = 1 / 60
    this.physicsAccum = Math.min(0.1, this.physicsAccum + dt)
    while (this.physicsAccum >= FIXED_DT) {
      this.physicsAccum -= FIXED_DT
      this.stepFixedPhysics(FIXED_DT, t)
    }

    // Gentle bobbing for unskimmed Bulalo foam puffs
    for (const puff of this.skimFoams) {
      if (puff.userData.skimmed) continue
      const baseY = (puff.userData.baseY as number) || 0.85
      const ph = (puff.userData.phase as number) || 0
      puff.position.y = baseY + Math.sin(t * 2.8 + ph) * 0.018
    }

    if (this.stirTool && (this.currentStep?.action === 'stir' || this.currentStep?.action === 'whisk' || this.currentStep?.action === 'skim')) {
      this.stirTiltX = THREE.MathUtils.lerp(this.stirTiltX, 0, dt * 7)
      this.stirTiltZ = THREE.MathUtils.lerp(this.stirTiltZ, 0, dt * 7)
      this.stirTool.rotation.x = this.stirTiltX
      this.stirTool.rotation.z = this.stirTiltZ
      this.stirSwirlVel = Math.max(0, this.stirSwirlVel - dt * 2.4)
      if (this.stirContent && this.stirSwirlVel > 0.01) {
        this.stirContent.rotation.y += dt * this.stirSwirlVel
      }
    }

    if (this.currentStep?.action === 'heat' && this.stoveDial && this.stoveRing) {
      this.stoveDial.rotation.z = -this.heatProgress * Math.PI * 1.4
      ;(this.stoveRing.material as THREE.MeshStandardMaterial).emissiveIntensity = this.heatProgress * 1.25
    }

    if (this.squeezeHalf) {
      if (this.squeezeSquash > 0) this.squeezeSquash = Math.max(0, this.squeezeSquash - dt * 4.5)
      const sq = Math.sin(this.squeezeSquash * Math.PI)
      this.squeezeHalf.scale.set(1.75 * (1 + sq * 0.16), 1.75 * (1 - sq * 0.26), 1.75 * (1 + sq * 0.16))
    }

    if (this.flipGroup) {
      const cap = this.flipGroup.getObjectByName('llaneraCap')
      if (this.flipAnimating) {
        this.flipProgress = Math.min(1, this.flipProgress + dt * 1.35)
        if (cap) {
          cap.position.y = 1.16 + Math.pow(this.flipProgress, 0.7) * 2.5
          cap.rotation.z = this.flipProgress * 0.35
          if (this.flipProgress >= 0.99) {
            cap.visible = false
            this.flipAnimating = false
            this.wobbleTime = 2.2
            this.impulseSpring(this.flipGroup, -5.2, 115, 5.2, 1.0)
            this.completeStep()
          }
        }
      }
      if (this.wobbleTime > 0) {
        this.wobbleTime = Math.max(0, this.wobbleTime - dt)
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.life += dt
      if (p.life >= p.maxLife) {
        this.activeGroup.remove(p.mesh)
        this.particles.splice(i, 1)
        continue
      }
      p.vel.y -= p.gravity * dt
      p.mesh.position.addScaledVector(p.vel, dt)
      if (p.fadeOut) p.mesh.scale.setScalar(p.scale0 * (1 - p.life / p.maxLife))
    }

    for (const wisp of this.steam) {
      if (!this.steamActive) {
        wisp.sprite.material.opacity = THREE.MathUtils.lerp(wisp.sprite.material.opacity, 0, dt * 3)
        continue
      }
      wisp.age += dt
      if (wisp.age >= wisp.life) {
        wisp.age = 0
        wisp.origin.copy(this.steamOrigin)
        wisp.origin.x += (Math.random() - 0.5) * 0.45
        wisp.origin.z += (Math.random() - 0.5) * 0.35
      }
      const p = wisp.age / wisp.life
      const isHub = this.mode === 'hub'
      wisp.sprite.position.set(
        wisp.origin.x + wisp.drift * p * (isHub ? 0.45 : 0.95) + Math.sin(t * 2 + wisp.drift * 10) * 0.04,
        wisp.origin.y + p * (isHub ? 0.7 : 1.1),
        wisp.origin.z,
      )
      const s = (isHub ? 0.17 : 0.32) + p * (isHub ? 0.26 : 0.54)
      wisp.sprite.scale.set(s, s, 1)
      wisp.sprite.material.opacity = Math.sin(p * Math.PI) * (isHub ? 0.32 : 0.44)
    }

    this.renderer.render(this.scene, this.camera)
  }

  /** Fixed 60 Hz physics integrator: rigid-body chop pieces, settled crumbs, directional drops, buoyancy & springs. */
  private stepFixedPhysics(dt: number, elapsed: number) {
    // 0. Rigid-body chopped slices/wedges, sloshing drink liquids, & settled grounded crumbs!
    this.chopPhysics.step(dt)
    this.crumbPool.step(dt)
    LiquidSloshController.step(dt)

    // 1. Damped harmonic jiggle/bounce springs (volume-preserving squash & stretch)
    for (const [obj, sp] of this.springs.entries()) {
      const accel = -sp.k * sp.y - sp.d * sp.v
      sp.v += accel * dt
      sp.y += sp.v * dt
      const sy = THREE.MathUtils.clamp(1 + sp.y, 0.72, 1.34)
      const sxz = 1 / Math.sqrt(sy)
      obj.scale.set(sp.baseScale * sxz, sp.baseScale * sy, sp.baseScale * sxz)
      if (Math.abs(sp.y) < 0.0015 && Math.abs(sp.v) < 0.008) {
        obj.scale.setScalar(sp.baseScale)
        this.springs.delete(obj)
      }
    }

    // 2. Dropped ingredient gravity, directional trajectory, vessel wall reflection, & sink/float buoyancy!
    if (this.vessel && this.dropPieces.length > 0) {
      const vx = this.vessel.group.position.x
      const vz = this.vessel.group.position.z
      const hasLiquid = Boolean(this.currentStep?.config.liquid)
      const isOnTop = Boolean(this.currentStep?.config.onTop)
      const liquidLevel = this.currentStep?.config.level ?? 0.55
      const liquidY = this.vessel.baseY + (this.vessel.topY - this.vessel.baseY) * liquidLevel
      const wallR = Math.max(0.32, this.vessel.innerRadius - 0.2)

      for (const dp of this.dropPieces) {
        if (dp.animatingTo) {
          dp.animT = Math.min(1, dp.animT + dt * 5.2)
          dp.obj.position.lerp(dp.animatingTo, 0.25)
          if (dp.animT >= 1) dp.animatingTo = undefined
          continue
        }
        if (!dp.dropped) continue

        if (dp.falling || (hasLiquid && !isOnTop)) {
          const inLiquid = hasLiquid && !isOnTop && dp.obj.position.y <= liquidY + 0.04

          if (inLiquid && !dp.splashed) {
            dp.splashed = true
            sfx.splash(0.92)
            this.spawnLiquidRipple(dp.obj.position.x, liquidY, dp.obj.position.z, this.currentStep?.config.liquid || '#ffffff')
            if (this.vesselLiquid) this.impulseSpring(this.vesselLiquid, -1.6, 155, 8.5, 1.0)
            this.spawnBurst(
              new THREE.Vector3(dp.obj.position.x, liquidY + 0.02, dp.obj.position.z),
              this.currentStep?.config.liquid || '#f4ece0',
              7,
            )
            dp.vel.multiplyScalar(0.38)
            this.impulseSpring(dp.obj, -3.4, 180, 9.5)
          }

          if (inLiquid) {
            if (dp.floats) {
              // Buoyant ingredient (leaves, chili, bay leaf, okra, etc.): floats & bobs at liquid surface!
              const targetY = liquidY - 0.025 + Math.sin(elapsed * 2.7 + dp.bobPhase) * 0.024
              const buoyancyForce = (targetY - dp.obj.position.y) * 28
              dp.vel.y += buoyancyForce * dt
              dp.vel.y *= 0.86
              dp.vel.x *= 0.9
              dp.vel.z *= 0.9
              dp.obj.rotation.z = Math.sin(elapsed * 2.1 + dp.bobPhase) * 0.08
              dp.landed = true
              dp.falling = false
            } else {
              // Dense ingredient (meat, bone, tomato, radish, corn, egg, etc.): sinks smoothly to pot floor!
              dp.vel.y -= 5.4 * dt
              dp.vel.multiplyScalar(0.93)
            }
          } else {
            // Free fall in air along player's release direction
            dp.vel.y -= 15.5 * dt
            dp.vel.x *= 0.985
            dp.vel.z *= 0.985
          }

          dp.obj.position.addScaledVector(dp.vel, dt)

          // Keep smoothly inside the vessel's inner cylindrical wall with gentle bounce
          const rx = dp.obj.position.x - vx
          const rz = dp.obj.position.z - vz
          const rDist = Math.hypot(rx, rz)
          if (rDist > wallR && rDist > 0.001) {
            const nx = rx / rDist
            const nz = rz / rDist
            dp.obj.position.x = vx + nx * wallR
            dp.obj.position.z = vz + nz * wallR
            const dot = dp.vel.x * nx + dp.vel.z * nz
            if (dot > 0) {
              dp.vel.x -= 1.35 * dot * nx
              dp.vel.z -= 1.35 * dot * nz
            }
          }

          // Floor / bottom impact (dry Halo-Halo glass falls all the way to the bottom!)
          if (dp.obj.position.y <= dp.restY) {
            dp.obj.position.y = dp.restY
            if (!dp.landed) {
              dp.landed = true
              if (!hasLiquid || isOnTop) {
                sfx.thud(0.85)
                this.spawnBurst(dp.obj.position.clone(), '#f6efe4', 4)
              }
              this.impulseSpring(dp.obj, -4.4, 210, 10)
            }
            if (Math.abs(dp.vel.y) > 0.75) {
              dp.vel.y = -dp.vel.y * 0.26
            } else {
              dp.vel.y = 0
              dp.falling = false
            }
            dp.vel.x *= 0.72
            dp.vel.z *= 0.72
          }
        }
      }

      // Separate dropped pieces cleanly on XZ so no two 3D models ever merge!
      const activeDrops = this.dropPieces.filter((p) => p.dropped && !p.animatingTo)
      if (activeDrops.length > 1) {
        this.resolveXZCollisions(
          activeDrops.map((p) => ({ obj: p.obj, r: 0.25 })),
          wallR,
          vx,
          vz,
          2,
        )
      }
    }
  }

  public dispose() {
    this.disposed = true
    sfx.stopLoops()
    cancelAnimationFrame(this.rafId)
    const dom = this.renderer.domElement
    dom.removeEventListener('pointerdown', this.onPointerDown)
    window.removeEventListener('pointermove', this.onPointerMove)
    window.removeEventListener('pointerup', this.onPointerUp)
    window.removeEventListener('resize', this.onResize)
    this.renderer.dispose()
    if (dom.parentNode === this.container) this.container.removeChild(dom)
  }
}
