import * as THREE from 'three'
import { sfx } from '../audio/soundEngine'
import type { CookingStepDef, DishId, PlacedGarnish } from '../types'
import {
  buildCeramicBowl,
  buildCuttingBoard,
  buildFinishedDish,
  buildGarnishMesh,
  buildKitchenHub,
  buildKnife,
  buildLlaneraTin,
  buildPalayokPot,
  buildPourBottle,
  buildSingleBurner,
  buildWhisk,
  buildWoodenSpoon,
  clayMat,
  glossyMat,
  type BuiltDish,
} from './models'
import { createShadowCircleTexture, createSteamSpriteTexture } from './textures'

export type StageViewMode = 'hub' | 'cook' | 'plate' | 'serve' | 'eat'

export interface StageCallbacks {
  onHubDishClick?: (dishId: DishId) => void
  onStepProgress?: (progress: number, target: number) => void
  onStepComplete?: () => void
  onGarnishSelect?: (uid: string | null) => void
  onGarnishMove?: (uid: string, x: number, z: number) => void
  onEatBite?: (bitesTaken: number, totalBites: number) => void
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
  home: THREE.Vector3
  dropped: boolean
  animatingTo?: THREE.Vector3
  animT: number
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

  // Signature cool-lilac shadow receiver floor
  private shadowPlane: THREE.Mesh
  private softBlob: THREE.Mesh

  // Root groups for clean scene swaps
  private hubGroup: THREE.Group | null = null
  private kettleSpoutPos = new THREE.Vector3(0, 2, -2)
  private activeGroup = new THREE.Group()

  // Camera easing target
  private camPosTarget = new THREE.Vector3(0, 2.8, 7.6)
  private camLookTarget = new THREE.Vector3(0, 0.7, 0)
  private camLookCurrent = new THREE.Vector3(0, 0.7, 0)

  // Effects
  private particles: Particle[] = []
  private steam: SteamWisp[] = []
  private steamActive = false
  private steamOrigin = new THREE.Vector3(0, 1.35, 0)
  private steamTex = createSteamSpriteTexture()

  // Current state
  private mode: StageViewMode = 'hub'
  private dishId: DishId = 'adobo'
  private variantId = 'chicken'
  private currentStep: CookingStepDef | null = null
  private stepProgress = 0
  private stepCompleted = false

  // Interactive step handles
  private raycaster = new THREE.Raycaster()
  private pointer = new THREE.Vector2()
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6)
  private isDragging = false
  private dragTarget: THREE.Object3D | null = null
  private lastPointerAngle = 0
  private swirlAccum = 0
  private pourStream: THREE.Mesh | null = null
  private pourBottle: THREE.Group | null = null
  private pourLiquidFill: THREE.Mesh | null = null
  private pourProgress = 0
  private knifeObj: THREE.Group | null = null
  private chopTargets: THREE.Object3D[] = []
  private knifeSwing = 0
  private dropPieces: DraggablePiece[] = []
  private dropPotPos = new THREE.Vector3(0, 0.9, 0)
  private stirTool: THREE.Group | null = null
  private stirBowlContent: THREE.Group | null = null
  private stoveDial: THREE.Object3D | null = null
  private stoveRing: THREE.Mesh | null = null
  private heatProgress = 0
  private flipGroup: THREE.Group | null = null
  private flipProgress = 0
  private flipAnimating = false
  private wobbleTime = 0
  private simmerBubbleTimer = 0
  private pourSfxTimer = 0

  // Finished dish + plating / eat mode
  private builtDish: BuiltDish | null = null
  private garnishMeshes = new Map<string, THREE.Group>()
  private selectedGarnishUid: string | null = null
  private bitesTaken = 0
  private biteBounce = 0
  private lastHitPoint = new THREE.Vector3()
  private dishSpinTarget = 0

  constructor(container: HTMLElement, callbacks: StageCallbacks) {
    this.container = container
    this.callbacks = callbacks

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#f6f4f0')

    const w = Math.max(container.clientWidth, 1)
    const h = Math.max(container.clientHeight, 1)
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60)
    this.camera.position.copy(this.camPosTarget)
    this.camera.lookAt(this.camLookTarget)

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true, // Needed for fridge polaroid thumbnail capture
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.setSize(w, h)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.06

    container.appendChild(this.renderer.domElement)

    // Lighting setup mimicking Loaf Letters' soft bright studio + cool lilac shadow!
    const hemi = new THREE.HemisphereLight('#fffdf8', '#c6bcd0', 1.08)
    this.scene.add(hemi)

    const key = new THREE.DirectionalLight('#fff8ec', 1.38)
    key.position.set(-4.8, 7.6, 4.4)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.near = 1
    key.shadow.camera.far = 22
    const d = 5.2
    key.shadow.camera.left = -d
    key.shadow.camera.right = d
    key.shadow.camera.top = d
    key.shadow.camera.bottom = -d
    key.shadow.bias = -0.0005
    key.shadow.normalBias = 0.03
    this.scene.add(key)

    // Gentle cool rim fill so clay silhouettes pop cleanly
    const rim = new THREE.DirectionalLight('#dce6f2', 0.48)
    rim.position.set(5.5, 4.2, -3.5)
    this.scene.add(rim)

    // Signature cool-lilac (#cfc7d2) transparent shadow plane!
    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ color: '#8d7f9e', opacity: 0.24 }),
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
    this.softBlob.position.set(0.35, -0.004, 0.25)
    this.scene.add(this.softBlob)

    this.scene.add(this.activeGroup)

    // Pre-allocate steam wisps
    for (let i = 0; i < 8; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: this.steamTex,
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      )
      this.scene.add(sp)
      this.steam.push({
        sprite: sp,
        origin: new THREE.Vector3(),
        age: Math.random() * 2.4,
        life: 2.2 + Math.random() * 1.1,
        drift: (Math.random() - 0.5) * 0.4,
      })
    }

    // Event bindings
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
    while (this.activeGroup.children.length > 0) {
      this.activeGroup.remove(this.activeGroup.children[0])
    }
    this.garnishMeshes.clear()
    this.builtDish = null
    this.pourStream = null
    this.pourBottle = null
    this.pourLiquidFill = null
    this.knifeObj = null
    this.chopTargets = []
    this.dropPieces = []
    this.stirTool = null
    this.stirBowlContent = null
    this.stoveDial = null
    this.stoveRing = null
    this.flipGroup = null
    this.isDragging = false
    this.dragTarget = null
    this.steamActive = false
  }

  public showHub() {
    this.mode = 'hub'
    this.currentStep = null
    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#f8f6f2')
    this.softBlob.visible = false

    if (!this.hubGroup) {
      const refs = buildKitchenHub()
      this.hubGroup = refs.group
      this.kettleSpoutPos = refs.kettleSpoutPos
    }
    this.activeGroup.add(this.hubGroup)
    this.steamActive = true
    this.steamOrigin.copy(this.kettleSpoutPos)

    // Cozy front framing matching Loaf Letters home screen
    const aspect = this.camera.aspect
    const zoomBack = aspect < 0.75 ? 10.6 : aspect < 1.1 ? 9.0 : 8.1
    this.camPosTarget.set(0, 2.55, zoomBack)
    this.camLookTarget.set(0, 1.05, -0.4)
  }

  public showCookingStep(dishId: DishId, variantId: string, step: CookingStepDef) {
    this.mode = 'cook'
    this.dishId = dishId
    this.variantId = variantId
    this.currentStep = step
    this.stepProgress = 0
    this.stepCompleted = false
    this.pourProgress = 0
    this.swirlAccum = 0
    this.heatProgress = 0
    this.flipProgress = 0
    this.flipAnimating = false
    this.wobbleTime = 0

    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#f6f4f0')
    this.softBlob.visible = true
    this.softBlob.scale.setScalar(1.05)

    this.camPosTarget.set(0, 4.45, 5.45)
    this.camLookTarget.set(0, 0.45, 0.05)

    if (step.action === 'chop') this.buildChopScene(step)
    else if (step.action === 'pour') this.buildPourScene(step)
    else if (step.action === 'drop') this.buildDropScene(step)
    else if (step.action === 'stir' || step.action === 'whisk') this.buildStirScene(step)
    else if (step.action === 'heat') this.buildHeatScene()
    else if (step.action === 'flip') this.buildFlipScene()

    this.callbacks.onStepProgress?.(0, step.target)
  }

  private buildChopScene(step: CookingStepDef) {
    const board = buildCuttingBoard()
    board.position.set(0, 0, 0)
    this.activeGroup.add(board)

    const col = step.color || '#f2e4cb'
    const col2 = step.secondaryColor || col

    for (let i = 0; i < 5; i++) {
      const piece = new THREE.Group()
      const mat = i % 2 === 0 ? clayMat(col, 0.55) : clayMat(col2, 0.42)
      const body =
        this.dishId === 'adobo'
          ? new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12), mat)
          : new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.24, 20), mat)
      body.scale.set(1.05, 0.78, 1.0)
      body.castShadow = true
      piece.add(body)
      piece.position.set(-1.0 + i * 0.5, 0.42, (i % 2 === 0 ? -0.18 : 0.16))
      piece.userData.chopped = false
      this.activeGroup.add(piece)
      this.chopTargets.push(piece)
    }

    const knife = buildKnife()
    knife.position.set(0.35, 1.15, -0.35)
    knife.rotation.set(0.15, -0.25, -0.12)
    this.activeGroup.add(knife)
    this.knifeObj = knife
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.9, 0))
  }

  private buildPourScene(step: CookingStepDef) {
    const isFlan = this.dishId === 'leche-flan'
    let vessel: THREE.Group
    if (isFlan) {
      vessel = buildLlaneraTin(1.12)
      vessel.position.set(0, 0.02, 0.28)
      this.activeGroup.add(vessel)
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.88, 0.26, 30),
        glossyMat(step.color || '#a35116', 0.12),
      )
      fill.scale.set(1.22, 0.08, 0.82)
      fill.position.set(0, 0.12, 0.28)
      this.activeGroup.add(fill)
      this.pourLiquidFill = fill
    } else {
      vessel = buildPalayokPot(0.92)
      vessel.position.set(0, 0, 0.28)
      this.activeGroup.add(vessel)
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(1.06, 1.0, 0.3, 30),
        glossyMat(step.color || '#512814', 0.16),
      )
      fill.scale.set(1, 0.08, 1)
      fill.position.set(0, 0.24, 0.28)
      this.activeGroup.add(fill)
      this.pourLiquidFill = fill
    }

    const label =
      this.dishId === 'adobo' ? 'TOYO' : this.dishId === 'sinigang' ? 'ASIM' : 'CARAMEL'
    const bottle = buildPourBottle(label, step.color || '#512814')
    bottle.position.set(-1.38, 0.24, 0.35)
    bottle.userData.draggable = true
    this.activeGroup.add(bottle)
    this.pourBottle = bottle

    // Add a companion vinegar bottle on Adobo step to match "Pour toyo & suka"
    if (this.dishId === 'adobo') {
      const suka = buildPourBottle('SUKA', '#ebe0be', '#f9f5eb', '#6e5847')
      suka.scale.setScalar(0.86)
      suka.position.set(1.52, 0.18, 0.42)
      this.activeGroup.add(suka)
    }

    // Translucent pouring stream cylinder
    const stream = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.085, 1.85, 12),
      glossyMat(step.color || '#512814', 0.12),
    )
    stream.visible = false
    this.activeGroup.add(stream)
    this.pourStream = stream

    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1.1, 0))
  }

  private buildDropScene(step: CookingStepDef) {
    const pot = buildPalayokPot(0.96)
    pot.position.set(0, 0, -0.2)
    this.activeGroup.add(pot)
    this.dropPotPos.set(0, 0.85, -0.2)

    const broth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 0.94, 0.16, 32),
      glossyMat(this.dishId === 'adobo' ? '#582c17' : '#d59a4f', 0.18),
    )
    broth.position.set(0, 0.56, -0.2)
    this.activeGroup.add(broth)

    const items =
      this.dishId === 'adobo'
        ? ['bay-leaf', 'egg', 'bay-leaf', 'chili', 'fried-garlic']
        : ['kangkong', 'tomato', 'radish', 'shrimp', 'chili-green']

    const startXs = [-1.32, -0.66, 0, 0.66, 1.32]
    items.forEach((gid, idx) => {
      const m = buildGarnishMesh(gid)
      // Make adobo cuts plump for visual clarity
      if (this.dishId === 'adobo' && idx < 2) {
        const meat = new THREE.Mesh(
          new THREE.SphereGeometry(0.32, 20, 14),
          glossyMat(this.variantId === 'pork' ? '#7a3e21' : '#a46134', 0.28),
        )
        meat.scale.set(1.22, 0.72, 0.85)
        meat.position.y = 0.18
        m.clear()
        m.add(meat)
      }
      m.scale.setScalar(step.action === 'drop' ? 1.05 : 1)
      const home = new THREE.Vector3(startXs[idx], 0.14, 1.24)
      m.position.copy(home)
      m.userData.dropIndex = idx
      this.activeGroup.add(m)
      this.dropPieces.push({ obj: m, home, dropped: false, animT: 0 })
    })
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.3, 0))
  }

  private buildStirScene(step: CookingStepDef) {
    const isWhisk = step.action === 'whisk'
    if (isWhisk) {
      const bowl = buildCeramicBowl(1.42, 0.98, '#faf8f3', '#a6c4d1')
      this.activeGroup.add(bowl)
    } else {
      const pot = buildPalayokPot(0.98)
      this.activeGroup.add(pot)
    }

    const content = new THREE.Group()
    const col = step.color || '#f2c14e'
    const surface = new THREE.Mesh(
      new THREE.CylinderGeometry(isWhisk ? 1.24 : 1.08, 0.95, 0.16, 36),
      glossyMat(col, isWhisk ? 0.24 : 0.16),
    )
    surface.position.y = isWhisk ? 0.68 : 0.66
    content.add(surface)

    // Floating swirling bits for obvious visual motion!
    const bitIds = isWhisk
      ? ['gold-sprinkle', 'gold-sprinkle', 'gold-sprinkle']
      : this.dishId === 'adobo'
        ? ['bay-leaf', 'chili', 'fried-garlic', 'scallions']
        : ['kangkong', 'tomato', 'radish', 'chili-green']
    bitIds.forEach((id, i) => {
      const m = buildGarnishMesh(id)
      const a = (i / bitIds.length) * Math.PI * 2
      m.position.set(Math.cos(a) * 0.52, isWhisk ? 0.78 : 0.76, Math.sin(a) * 0.52)
      m.scale.setScalar(0.88)
      content.add(m)
    })

    this.activeGroup.add(content)
    this.stirBowlContent = content

    const tool = isWhisk ? buildWhisk() : buildWoodenSpoon()
    tool.position.set(0.5, 0.75, 0)
    this.activeGroup.add(tool)
    this.stirTool = tool

    this.steamActive = !isWhisk
    this.steamOrigin.set(0, 1.35, 0)
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.9, 0))
  }

  private buildHeatScene() {
    const burner = buildSingleBurner()
    this.activeGroup.add(burner.group)
    this.stoveDial = burner.dial
    this.stoveRing = burner.ring

    const llanera = buildLlaneraTin(1.05)
    llanera.position.set(0, 0.42, -0.05)
    this.activeGroup.add(llanera)

    const custard = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.86, 0.4, 30),
      glossyMat(this.variantId === 'ube' ? '#9e75c2' : '#f2c14e', 0.24),
    )
    custard.scale.set(1.22, 1, 0.82)
    custard.position.set(0, 0.78, -0.05)
    this.activeGroup.add(custard)

    this.steamActive = false
    this.steamOrigin.set(0, 1.4, -0.05)
    this.camPosTarget.set(0, 3.6, 5.8)
    this.camLookTarget.set(0, 0.65, 0.2)
  }

  private buildFlipScene() {
    const fg = new THREE.Group()
    const built = buildFinishedDish('leche-flan', this.variantId, 0.96)
    built.group.position.y = 0
    fg.add(built.group)

    // Full-height inverted tin llanera cap that cleanly hides the flan until tapped!
    const tin = buildLlaneraTin(1.22)
    tin.scale.set(1.22, 1.68, 1.22)
    tin.rotation.x = Math.PI
    tin.position.y = 0.94
    tin.name = 'llaneraCap'
    fg.add(tin)

    this.activeGroup.add(fg)
    this.flipGroup = fg
    this.camPosTarget.set(0, 3.7, 5.6)
    this.camLookTarget.set(0, 0.55, 0)
  }

  public showPlateMode(dishId: DishId, variantId: string, garnishes: PlacedGarnish[]) {
    this.mode = 'plate'
    this.dishId = dishId
    this.variantId = variantId
    this.currentStep = null
    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#f6f4f0')
    this.softBlob.visible = true
    this.softBlob.scale.setScalar(1.12)

    this.builtDish = buildFinishedDish(dishId, variantId, 1.0)
    this.activeGroup.add(this.builtDish.group)

    if (dishId === 'sinigang') {
      this.steamActive = true
      this.steamOrigin.set(0, 1.35, 0)
    }

    this.syncGarnishes(garnishes)
    this.dragPlane.setFromNormalAndCoplanarPoint(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, this.builtDish.surfaceY, 0),
    )

    // Pull camera back and look slightly forward so the dish floats cleanly ABOVE the garnish tray!
    this.camPosTarget.set(0, 4.9, 5.75)
    this.camLookTarget.set(0, 0.2, 0.58)
  }

  public showEatMode(
    dishId: DishId,
    variantId: string,
    garnishes: PlacedGarnish[],
    initialBites = 0,
  ) {
    this.mode = 'eat'
    this.dishId = dishId
    this.variantId = variantId
    this.currentStep = null
    this.bitesTaken = initialBites
    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#f6f4f0')
    this.softBlob.visible = true
    this.softBlob.scale.setScalar(1.12)

    this.builtDish = buildFinishedDish(dishId, variantId, 1.0)
    this.activeGroup.add(this.builtDish.group)
    this.syncGarnishes(garnishes)

    // Hide already-eaten bites
    this.builtDish.biteParts.forEach((p, idx) => {
      if (idx < this.bitesTaken) p.visible = false
    })
    if (this.builtDish.liquidMesh && this.bitesTaken > 0) {
      this.builtDish.liquidMesh.position.y = Math.max(0.28, 0.78 - this.bitesTaken * 0.095)
    }

    if (dishId === 'sinigang' && this.bitesTaken < 5) {
      this.steamActive = true
      this.steamOrigin.set(0, 1.35, 0)
    }

    this.camPosTarget.set(0, 4.5, 5.85)
    this.camLookTarget.set(0, 0.25, 0.72)
  }

  public showServePreview(dishId: DishId, variantId: string, garnishes: PlacedGarnish[]) {
    this.showPlateMode(dishId, variantId, garnishes)
    this.mode = 'serve'
    this.camPosTarget.set(0, 4.4, 5.95)
    this.camLookTarget.set(0, 0.25, 0.8)
  }

  public syncGarnishes(garnishes: PlacedGarnish[]) {
    if (!this.builtDish) return
    const alive = new Set(garnishes.map((g) => g.uid))
    // Remove deleted
    for (const [uid, mesh] of this.garnishMeshes.entries()) {
      if (!alive.has(uid)) {
        this.activeGroup.remove(mesh)
        this.garnishMeshes.delete(uid)
      }
    }
    // Add or update
    for (const item of garnishes) {
      let mesh = this.garnishMeshes.get(item.uid)
      if (!mesh) {
        mesh = buildGarnishMesh(item.garnishId)
        mesh.userData.garnishUid = item.uid
        this.activeGroup.add(mesh)
        this.garnishMeshes.set(item.uid, mesh)
        // Little pop-in bounce
        this.spawnBurst(new THREE.Vector3(item.x, this.builtDish.surfaceY + 0.12, item.z), '#fffdf8', 5)
      }
      mesh.position.set(item.x, this.builtDish.surfaceY + 0.02, item.z)
      mesh.rotation.y = item.rotY
      mesh.scale.setScalar(item.scale * (item.uid === this.selectedGarnishUid ? 1.12 : 1))
    }
  }

  public setSelectedGarnish(uid: string | null) {
    this.selectedGarnishUid = uid
    for (const [id, mesh] of this.garnishMeshes.entries()) {
      const target = id === uid ? 1.12 : 1
      mesh.scale.setScalar(target)
    }
  }

  /** Trigger a bite/spoonful from either clicking the 3D dish or the CTA pill */
  public takeBite() {
    if (!this.builtDish) return
    const total = this.builtDish.biteParts.length
    if (this.bitesTaken >= total) return

    const part = this.builtDish.biteParts[this.bitesTaken]
    const worldPos = new THREE.Vector3()
    part.getWorldPosition(worldPos)
    part.visible = false
    this.bitesTaken++
    this.biteBounce = 1.0

    // Sinigang broth lowers softly with each spoonful
    if (this.builtDish.liquidMesh) {
      this.builtDish.liquidMesh.position.y = Math.max(0.28, 0.78 - this.bitesTaken * 0.095)
    }

    const burstColor =
      this.dishId === 'adobo'
        ? '#c78c57'
        : this.dishId === 'sinigang'
          ? '#ebb86b'
          : '#f4c556'
    this.spawnBurst(worldPos, burstColor, 9)
    sfx.playBite(this.dishId !== 'adobo')
    if (this.bitesTaken >= total) {
      this.steamActive = false
      sfx.playChime(true)
    }
    this.callbacks.onEatBite?.(this.bitesTaken, total)
  }

  public autoCompleteCurrentStep() {
    if (!this.currentStep || this.stepCompleted) return
    const s = this.currentStep
    if (s.action === 'chop') {
      for (const piece of this.chopTargets) {
        if (!piece.userData.chopped) this.chopPiece(piece)
      }
    } else if (s.action === 'pour') {
      this.pourProgress = 1
      this.completeStep()
    } else if (s.action === 'drop') {
      for (const dp of this.dropPieces) {
        if (!dp.dropped) {
          dp.dropped = true
          dp.animatingTo = this.dropPotPos
            .clone()
            .add(new THREE.Vector3((Math.random() - 0.5) * 0.7, -0.15, (Math.random() - 0.5) * 0.7))
          dp.animT = 0
          sfx.playPlop(false)
        }
      }
      this.stepProgress = s.target
      this.callbacks.onStepProgress?.(this.stepProgress, s.target)
      this.completeStep()
    } else if (s.action === 'stir' || s.action === 'whisk') {
      this.stepProgress = s.target
      this.callbacks.onStepProgress?.(s.target, s.target)
      this.completeStep()
    } else if (s.action === 'heat') {
      this.heatProgress = 1
      this.steamActive = true
      this.stepProgress = s.target
      this.callbacks.onStepProgress?.(s.target, s.target)
      this.completeStep()
    } else if (s.action === 'flip') {
      this.triggerFlip()
    }
  }

  private completeStep() {
    if (this.stepCompleted) return
    this.stepCompleted = true
    if (this.pourStream) this.pourStream.visible = false
    sfx.playChime(false)
    this.spawnBurst(new THREE.Vector3(0, 1.0, 0), '#f6d05b', 12)
    this.callbacks.onStepProgress?.(this.currentStep?.target || 1, this.currentStep?.target || 1)
    setTimeout(() => {
      if (!this.disposed) this.callbacks.onStepComplete?.()
    }, 520)
  }

  private chopPiece(piece: THREE.Object3D) {
    if (piece.userData.chopped) return
    piece.userData.chopped = true
    this.knifeSwing = 1.0
    sfx.playChop()

    // Split visually into tiny cute diced pieces!
    const pos = piece.position.clone()
    piece.scale.set(0.46, 0.46, 0.46)
    piece.position.x -= 0.14
    const clone = piece.clone()
    clone.position.set(pos.x + 0.18, pos.y + 0.08, pos.z + 0.08)
    this.activeGroup.add(clone)

    this.spawnBurst(pos, this.currentStep?.color || '#f4ead7', 6)
    this.stepProgress++
    this.callbacks.onStepProgress?.(this.stepProgress, this.currentStep?.target || 5)
    if (this.stepProgress >= (this.currentStep?.target || 5)) {
      this.completeStep()
    }
  }

  private triggerFlip() {
    if (this.flipAnimating || this.stepCompleted) return
    this.flipAnimating = true
    this.flipProgress = 0
    sfx.playWobble()
  }

  private spawnBurst(origin: THREE.Vector3, colorHex: string, count: number) {
    const geo = new THREE.SphereGeometry(0.065, 8, 8)
    const mat = clayMat(colorHex, 0.45)
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat)
      m.position.copy(origin)
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5
      const speed = 1.0 + Math.random() * 1.4
      this.activeGroup.add(m)
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(angle) * speed, 1.8 + Math.random() * 1.4, Math.sin(angle) * speed),
        life: 0,
        maxLife: 0.55 + Math.random() * 0.25,
        gravity: 5.5,
        scale0: 0.7 + Math.random() * 0.6,
        fadeOut: true,
      })
    }
  }

  private onPointerDown = (ev: PointerEvent) => {
    sfx.unlock()
    this.updatePointer(ev)
    this.raycaster.setFromCamera(this.pointer, this.camera)

    if (this.mode === 'hub' && this.hubGroup) {
      const hits = this.raycaster.intersectObjects(this.hubGroup.children, true)
      for (const hit of hits) {
        let obj: THREE.Object3D | null = hit.object
        while (obj) {
          if (obj.userData.dishId) {
            sfx.playPop()
            this.callbacks.onHubDishClick?.(obj.userData.dishId as DishId)
            return
          }
          obj = obj.parent
        }
      }
      return
    }

    if (this.mode === 'eat' && this.builtDish) {
      const hits = this.raycaster.intersectObject(this.builtDish.group, true)
      if (hits.length > 0) {
        this.takeBite()
      }
      return
    }

    if (this.mode === 'plate') {
      // Hit check garnish meshes for smooth dragging
      const list = Array.from(this.garnishMeshes.values())
      const hits = this.raycaster.intersectObjects(list, true)
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object
        while (obj && !obj.userData.garnishUid) obj = obj.parent
        if (obj && obj.userData.garnishUid) {
          const uid = obj.userData.garnishUid as string
          this.dragTarget = obj
          this.isDragging = true
          this.selectedGarnishUid = uid
          sfx.playClink()
          this.callbacks.onGarnishSelect?.(uid)
          return
        }
      }
      this.callbacks.onGarnishSelect?.(null)
      this.selectedGarnishUid = null
      return
    }

    if (this.mode === 'cook' && this.currentStep && !this.stepCompleted) {
      const action = this.currentStep.action
      if (action === 'chop') {
        const next = this.chopTargets.find((c) => !c.userData.chopped)
        if (next) this.chopPiece(next)
      } else if (action === 'pour' && this.pourBottle) {
        this.isDragging = true
        this.dragTarget = this.pourBottle
      } else if (action === 'drop') {
        const activeMeshes = this.dropPieces.filter((p) => !p.dropped).map((p) => p.obj)
        const hits = this.raycaster.intersectObjects(activeMeshes, true)
        if (hits.length > 0) {
          let obj: THREE.Object3D | null = hits[0].object
          while (obj && obj.userData.dropIndex === undefined) obj = obj.parent
          if (obj) {
            this.isDragging = true
            this.dragTarget = obj
            sfx.playPop()
          }
        }
      } else if (action === 'stir' || action === 'whisk') {
        this.isDragging = true
        this.lastPointerAngle = Math.atan2(this.pointer.y, this.pointer.x)
      } else if (action === 'heat') {
        this.isDragging = true
        sfx.playPop()
      } else if (action === 'flip') {
        this.triggerFlip()
      }
    }
  }

  private onPointerMove = (ev: PointerEvent) => {
    this.updatePointer(ev)
    if (!this.isDragging) return

    this.raycaster.setFromCamera(this.pointer, this.camera)
    this.raycaster.ray.intersectPlane(this.dragPlane, this.lastHitPoint)

    if (this.mode === 'plate' && this.dragTarget && this.builtDish) {
      const r = this.builtDish.maxRadius
      let x = this.lastHitPoint.x
      let z = this.lastHitPoint.z
      const dist = Math.hypot(x, z)
      if (dist > r) {
        x = (x / dist) * r
        z = (z / dist) * r
      }
      this.dragTarget.position.set(x, this.builtDish.surfaceY + 0.08, z)
      const uid = this.dragTarget.userData.garnishUid as string
      this.callbacks.onGarnishMove?.(uid, x, z)
      return
    }

    if (this.mode !== 'cook' || !this.currentStep || this.stepCompleted) return
    const action = this.currentStep.action

    if (action === 'pour' && this.pourBottle) {
      const x = THREE.MathUtils.clamp(this.lastHitPoint.x, -2.2, 1.4)
      const z = THREE.MathUtils.clamp(this.lastHitPoint.z, -1.0, 1.0)
      this.pourBottle.position.set(x, 1.25, z)
      const overPot = Math.hypot(x, z - 0.28) < 1.2
      this.pourBottle.rotation.z = THREE.MathUtils.lerp(
        this.pourBottle.rotation.z,
        overPot ? -1.42 : 0,
        0.22,
      )
      if (this.pourStream) {
        this.pourStream.visible = overPot
        this.pourStream.position.set(x + 0.72, 0.78, z)
      }
    } else if (action === 'drop' && this.dragTarget) {
      this.dragTarget.position.set(
        THREE.MathUtils.clamp(this.lastHitPoint.x, -2.2, 2.2),
        0.95,
        THREE.MathUtils.clamp(this.lastHitPoint.z, -1.2, 2.0),
      )
    } else if (action === 'stir' || action === 'whisk') {
      const ang = Math.atan2(this.pointer.y, this.pointer.x)
      let delta = ang - this.lastPointerAngle
      if (delta > Math.PI) delta -= Math.PI * 2
      if (delta < -Math.PI) delta += Math.PI * 2
      this.lastPointerAngle = ang
      this.swirlAccum += Math.abs(delta)
      const nextStepProg = Math.min(this.currentStep.target, Math.floor(this.swirlAccum / 3.8))
      if (nextStepProg > this.stepProgress) {
        this.stepProgress = nextStepProg
        sfx.playSwirl()
        this.callbacks.onStepProgress?.(this.stepProgress, this.currentStep.target)
        if (this.stepProgress >= this.currentStep.target) {
          this.completeStep()
        }
      }
    }
  }

  private onPointerUp = () => {
    if (!this.isDragging) return
    if (this.mode === 'cook' && this.currentStep?.action === 'drop' && this.dragTarget) {
      const idx = this.dragTarget.userData.dropIndex as number
      const dp = this.dropPieces[idx]
      if (dp && !dp.dropped) {
        const dist = Math.hypot(
          this.dragTarget.position.x - this.dropPotPos.x,
          this.dragTarget.position.z - this.dropPotPos.z,
        )
        if (dist < 1.35) {
          dp.dropped = true
          dp.animatingTo = this.dropPotPos
            .clone()
            .add(new THREE.Vector3((Math.random() - 0.5) * 0.65, -0.18, (Math.random() - 0.5) * 0.65))
          dp.animT = 0
          sfx.playPlop(true)
          this.spawnBurst(this.dropPotPos, this.dishId === 'adobo' ? '#7a3f22' : '#e0a960', 6)
          this.stepProgress++
          this.callbacks.onStepProgress?.(this.stepProgress, this.currentStep.target)
          if (this.stepProgress >= this.currentStep.target) {
            this.completeStep()
          }
        } else {
          // Spring back home
          dp.animatingTo = dp.home.clone()
          dp.animT = 0
        }
      }
    }
    this.isDragging = false
    this.dragTarget = null
    if (this.pourStream) this.pourStream.visible = false
  }

  public captureThumbnail(): string | undefined {
    try {
      this.renderer.render(this.scene, this.camera)
      return this.renderer.domElement.toDataURL('image/jpeg', 0.72)
    } catch {
      return undefined
    }
  }

  private loop = () => {
    if (this.disposed) return
    this.rafId = requestAnimationFrame(this.loop)
    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime

    // Smooth camera lerp
    this.camera.position.lerp(this.camPosTarget, Math.min(1, dt * 4.5))
    this.camLookCurrent.lerp(this.camLookTarget, Math.min(1, dt * 4.5))
    this.camera.lookAt(this.camLookCurrent)

    // Gentle idle presentation in serve/eat modes
    if (this.mode === 'serve' && this.builtDish) {
      this.dishSpinTarget += dt * 0.25
      this.builtDish.group.rotation.y = Math.sin(this.dishSpinTarget) * 0.22
    }
    if (this.biteBounce > 0 && this.builtDish) {
      this.biteBounce = Math.max(0, this.biteBounce - dt * 4)
      const s = 1 + Math.sin(this.biteBounce * Math.PI) * 0.07
      this.builtDish.group.scale.set(s, 1 / Math.sqrt(s), s)
    }

    // Knife chop swing spring
    if (this.knifeObj) {
      if (this.knifeSwing > 0) this.knifeSwing = Math.max(0, this.knifeSwing - dt * 5.2)
      const down = Math.sin(this.knifeSwing * Math.PI)
      this.knifeObj.position.y = 1.15 - down * 0.65
      this.knifeObj.rotation.z = -0.12 - down * 0.28
    }

    // Pour bottle filling progress
    if (this.currentStep?.action === 'pour' && this.pourStream?.visible && !this.stepCompleted) {
      this.pourProgress = Math.min(1, this.pourProgress + dt * 0.55)
      if (this.pourLiquidFill) {
        this.pourLiquidFill.scale.y = 0.08 + this.pourProgress * 1.1
      }
      this.pourSfxTimer -= dt
      if (this.pourSfxTimer <= 0) {
        this.pourSfxTimer = 0.16
        sfx.playPour(0.85 + this.pourProgress * 0.45)
      }
      if (this.pourProgress >= 1) {
        this.completeStep()
      }
    }

    // Drop piece settle arcs
    for (const dp of this.dropPieces) {
      if (dp.animatingTo) {
        dp.animT = Math.min(1, dp.animT + dt * 3.8)
        dp.obj.position.lerp(dp.animatingTo, 0.22)
        if (dp.animT >= 1) dp.animatingTo = undefined
      }
    }

    // Stir/Whisk visual animation
    if (this.stirTool && (this.currentStep?.action === 'stir' || this.currentStep?.action === 'whisk')) {
      const rate = this.isDragging ? 6.5 : 1.1
      this.stirTool.position.x = Math.cos(t * rate) * 0.52
      this.stirTool.position.z = Math.sin(t * rate) * 0.52
      this.stirTool.rotation.y = -t * rate
      if (this.stirBowlContent) {
        this.stirBowlContent.rotation.y += dt * (this.isDragging ? 2.6 : 0.35)
      }
    }

    // Heat dial progression (Leche flan steaming!)
    if (this.currentStep?.action === 'heat' && this.stoveDial && this.stoveRing) {
      if (this.isDragging && !this.stepCompleted) {
        this.heatProgress = Math.min(1, this.heatProgress + dt * 0.42)
        this.steamActive = this.heatProgress > 0.22
        this.simmerBubbleTimer -= dt
        if (this.simmerBubbleTimer <= 0) {
          this.simmerBubbleTimer = 0.35
          sfx.playBubble()
        }
        const prog = Math.min(this.currentStep.target, Math.floor(this.heatProgress * (this.currentStep.target + 0.01)))
        if (prog !== this.stepProgress) {
          this.stepProgress = prog
          this.callbacks.onStepProgress?.(prog, this.currentStep.target)
        }
        if (this.heatProgress >= 1) this.completeStep()
      }
      this.stoveDial.rotation.z = -this.heatProgress * Math.PI * 1.35
      const ringMat = this.stoveRing.material as THREE.MeshStandardMaterial
      ringMat.emissiveIntensity = this.heatProgress * 1.2
    }

    // Leche flan tin lift + jiggly custard wobble!
    if (this.flipGroup) {
      const cap = this.flipGroup.getObjectByName('llaneraCap')
      if (this.flipAnimating) {
        this.flipProgress = Math.min(1, this.flipProgress + dt * 1.35)
        if (cap) {
          cap.position.y = 0.88 + Math.pow(this.flipProgress, 0.7) * 2.35
          cap.rotation.z = this.flipProgress * 0.35
          if (this.flipProgress >= 0.99) {
            cap.visible = false
            this.flipAnimating = false
            this.wobbleTime = 1.4
            this.completeStep()
          }
        }
      }
      if (this.wobbleTime > 0) {
        this.wobbleTime = Math.max(0, this.wobbleTime - dt)
        const w = Math.sin(this.wobbleTime * 16) * 0.08 * (this.wobbleTime / 1.4)
        this.flipGroup.scale.set(1 + w, 1 - w * 1.2, 1 + w)
      } else {
        this.flipGroup.scale.set(1, 1, 1)
      }
    }

    // Update burst particles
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
      if (p.fadeOut) {
        const k = 1 - p.life / p.maxLife
        p.mesh.scale.setScalar(p.scale0 * k)
      }
    }

    // Update soft steam wisps
    for (const wisp of this.steam) {
      if (!this.steamActive) {
        wisp.sprite.material.opacity = THREE.MathUtils.lerp(wisp.sprite.material.opacity, 0, dt * 3)
        continue
      }
      wisp.age += dt
      if (wisp.age >= wisp.life) {
        wisp.age = 0
        wisp.origin.copy(this.steamOrigin)
        wisp.origin.x += (Math.random() - 0.5) * 0.55
        wisp.origin.z += (Math.random() - 0.5) * 0.45
      }
      const p = wisp.age / wisp.life
      const isHub = this.mode === 'hub'
      wisp.sprite.position.set(
        wisp.origin.x + wisp.drift * p * (isHub ? 0.5 : 1.1) + Math.sin(t * 2 + wisp.drift * 10) * 0.04,
        wisp.origin.y + p * (isHub ? 0.72 : 1.2),
        wisp.origin.z,
      )
      const s = (isHub ? 0.18 : 0.34) + p * (isHub ? 0.28 : 0.62)
      wisp.sprite.scale.set(s, s, 1)
      wisp.sprite.material.opacity = Math.sin(p * Math.PI) * (isHub ? 0.34 : 0.46)
    }

    this.renderer.render(this.scene, this.camera)
  }

  public dispose() {
    this.disposed = true
    cancelAnimationFrame(this.rafId)
    const dom = this.renderer.domElement
    dom.removeEventListener('pointerdown', this.onPointerDown)
    window.removeEventListener('pointermove', this.onPointerMove)
    window.removeEventListener('pointerup', this.onPointerUp)
    window.removeEventListener('resize', this.onResize)
    this.renderer.dispose()
    if (dom.parentNode === this.container) {
      this.container.removeChild(dom)
    }
  }
}
