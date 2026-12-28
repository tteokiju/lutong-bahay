import * as THREE from 'three'
import { sfx } from '../audio/soundEngine'
import type { CookingStepDef, DishId, PlacedGarnish } from '../types'
import {
  buildCeramicBowl,
  buildChickenDrumstick,
  buildCuttingBoard,
  buildFinishedDish,
  buildGarlicClove,
  buildGarnishMesh,
  buildKitchenHub,
  buildKnife,
  buildLlaneraTin,
  buildPalayokPot,
  buildPourBottle,
  buildSinigangPacket,
  buildSingleBurner,
  buildWhisk,
  buildWholeTomato,
  buildWoodenSpoon,
  clayMat,
  glossyMat,
  type BuiltBottle,
  type BuiltDish,
  type BuiltPacket,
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

  private shadowPlane: THREE.Mesh
  private softBlob: THREE.Mesh

  private hubGroup: THREE.Group | null = null
  private kettleSpoutPos = new THREE.Vector3(0, 2, -2)
  private activeGroup = new THREE.Group()

  private camPosTarget = new THREE.Vector3(0, 2.55, 8.6)
  private camLookTarget = new THREE.Vector3(0, 1.05, -0.4)
  private camLookCurrent = new THREE.Vector3(0, 1.05, -0.4)

  private particles: Particle[] = []
  private steam: SteamWisp[] = []
  private steamActive = false
  private steamOrigin = new THREE.Vector3(0, 1.35, 0)
  private steamTex = createSteamSpriteTexture()

  private mode: StageViewMode = 'hub'
  private dishId: DishId = 'adobo'
  private variantId = 'chicken'
  private currentStep: CookingStepDef | null = null
  private stepProgress = 0
  private stepCompleted = false

  private raycaster = new THREE.Raycaster()
  private pointer = new THREE.Vector2()
  private dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.6)
  private isDragging = false
  private dragTarget: THREE.Object3D | null = null
  private lastHitPoint = new THREE.Vector3()
  private lastDragXZ = new THREE.Vector2()
  private dragTravelAccum = 0

  // Pouring physics handles — stream anchored to exact bottle.mouth world position!
  private builtBottle: BuiltBottle | null = null
  private pourStream: THREE.Mesh | null = null
  private pourRipple: THREE.Mesh | null = null
  private pourLiquidFill: THREE.Mesh | null = null
  private pourSurfaceBaseY = 0.24
  private pourSurfaceMaxRaise = 0.28
  private pourProgress = 0
  private pourMouthWorld = new THREE.Vector3()
  private pourPotCenter = new THREE.Vector2(0, 0.28)
  private pourSfxTimer = 0
  private splashTimer = 0

  // Sinigang Mix foil sachet tear-and-pour state
  private builtPacket: BuiltPacket | null = null
  private packetTorn = false
  private packetTearAnimating = false
  private packetTearT = 0
  private packetTearStartX = 0
  private packetProgress = 0
  private packetBrothMesh: THREE.Mesh | null = null
  private packetMouthWorld = new THREE.Vector3()
  private powderTimer = 0
  private powderSfxTimer = 0

  // Chopping
  private knifeObj: THREE.Group | null = null
  private chopTargets: THREE.Object3D[] = []
  private knifeSwing = 0

  // Dropping
  private dropPieces: DraggablePiece[] = []
  private dropPotPos = new THREE.Vector3(0, 0.9, 0)

  // Stirring / Whisking — strictly follows user mouse/touch!
  private stirTool: THREE.Group | null = null
  private stirBowlContent: THREE.Group | null = null
  private stirTiltX = 0
  private stirTiltZ = 0
  private stirSwirlVel = 0

  // Heat dial & flip
  private stoveDial: THREE.Object3D | null = null
  private stoveRing: THREE.Mesh | null = null
  private heatProgress = 0
  private heatDragStartX = 0
  private heatBaseProgress = 0
  private flipGroup: THREE.Group | null = null
  private flipProgress = 0
  private flipAnimating = false
  private wobbleTime = 0
  private simmerBubbleTimer = 0

  // Finished dish, plating & bite-mark eating!
  private builtDish: BuiltDish | null = null
  private garnishMeshes = new Map<string, THREE.Group>()
  private garnishBiteState = new Map<string, number>() // 0 fresh, 1 nibbled/bitten, 2 eaten
  private selectedGarnishUid: string | null = null
  private bitesTaken = 0
  private biteBounce = 0
  private dishSpinTarget = 0

  constructor(container: HTMLElement, callbacks: StageCallbacks) {
    this.container = container
    this.callbacks = callbacks

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#f8f7f5')

    const w = Math.max(container.clientWidth, 1)
    const h = Math.max(container.clientHeight, 1)
    this.camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 60)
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
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.08

    container.appendChild(this.renderer.domElement)

    // Balanced studio daylight + cool muted-blue shadow bounce
    const hemi = new THREE.HemisphereLight('#ffffff', '#b8c8d4', 1.12)
    this.scene.add(hemi)

    const key = new THREE.DirectionalLight('#fffaf2', 1.48)
    key.position.set(-4.8, 8.2, 4.6)
    key.castShadow = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.camera.near = 1
    key.shadow.camera.far = 24
    const d = 5.4
    key.shadow.camera.left = -d
    key.shadow.camera.right = d
    key.shadow.camera.top = d
    key.shadow.camera.bottom = -d
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.025
    this.scene.add(key)

    const rim = new THREE.DirectionalLight('#cfe1ed', 0.58)
    rim.position.set(5.8, 4.4, -3.8)
    this.scene.add(rim)

    this.shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 24),
      new THREE.ShadowMaterial({ color: '#587182', opacity: 0.24 }),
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
        drift: (Math.random() - 0.5) * 0.36,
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
    while (this.activeGroup.children.length > 0) {
      this.activeGroup.remove(this.activeGroup.children[0])
    }
    this.garnishMeshes.clear()
    this.garnishBiteState.clear()
    this.builtDish = null
    this.builtBottle = null
    this.builtPacket = null
    this.packetBrothMesh = null
    this.packetTorn = false
    this.packetTearAnimating = false
    this.packetTearT = 0
    this.packetProgress = 0
    this.pourStream = null
    this.pourRipple = null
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
    this.scene.background = new THREE.Color('#faf9f7')
    this.softBlob.visible = false

    if (!this.hubGroup) {
      const refs = buildKitchenHub()
      this.hubGroup = refs.group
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

  public showCookingStep(dishId: DishId, variantId: string, step: CookingStepDef) {
    this.mode = 'cook'
    this.dishId = dishId
    this.variantId = variantId
    this.currentStep = step
    this.stepProgress = 0
    this.stepCompleted = false
    this.pourProgress = 0
    this.dragTravelAccum = 0
    this.heatProgress = 0
    this.heatBaseProgress = 0
    this.flipProgress = 0
    this.flipAnimating = false
    this.wobbleTime = 0
    this.stirTiltX = 0
    this.stirTiltZ = 0
    this.stirSwirlVel = 0

    this.clearActiveGroup()
    this.scene.background = new THREE.Color('#f8f7f5')
    this.softBlob.visible = true
    this.softBlob.scale.setScalar(1.05)

    this.camPosTarget.set(0, 4.45, 5.45)
    this.camLookTarget.set(0, 0.45, 0.05)

    if (step.action === 'chop') this.buildChopScene(step)
    else if (step.action === 'pour') this.buildPourScene(step)
    else if (step.action === 'packet') this.buildPacketScene()
    else if (step.action === 'drop') this.buildDropScene(step)
    else if (step.action === 'stir' || step.action === 'whisk') this.buildStirScene(step)
    else if (step.action === 'heat') this.buildHeatScene()
    else if (step.action === 'flip') this.buildFlipScene()

    this.callbacks.onStepProgress?.(0, step.target)
  }

  private buildChopScene(_step: CookingStepDef) {
    const board = buildCuttingBoard()
    board.position.set(0, 0, 0)
    this.activeGroup.add(board)

    for (let i = 0; i < 5; i++) {
      let piece: THREE.Group
      if (this.dishId === 'adobo') {
        piece = buildGarlicClove()
        piece.scale.setScalar(1.12)
        piece.rotation.y = i * 0.8
      } else if (i % 2 === 0) {
        piece = buildWholeTomato()
        piece.scale.setScalar(0.95)
      } else {
        piece = buildGarnishMesh('radish')
        piece.scale.setScalar(1.18)
      }
      piece.position.set(-1.0 + i * 0.5, 0.28, i % 2 === 0 ? -0.18 : 0.16)
      piece.userData.chopped = false
      this.activeGroup.add(piece)
      this.chopTargets.push(piece)
    }

    const knife = buildKnife()
    knife.position.set(0.25, 1.05, -0.35)
    knife.rotation.set(0.14, -0.25, -0.08)
    this.activeGroup.add(knife)
    this.knifeObj = knife
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.65, 0))
  }

  private buildPourScene(step: CookingStepDef) {
    const isFlan = this.dishId === 'leche-flan'
    this.pourPotCenter.set(0, 0.28)
    if (isFlan) {
      const vessel = buildLlaneraTin(1.12)
      vessel.position.set(0, 0.02, 0.28)
      this.activeGroup.add(vessel)
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(0.92, 0.88, 0.24, 36),
        glossyMat(step.color || '#a35116', 0.1),
      )
      fill.scale.set(1.22, 0.08, 0.82)
      fill.position.set(0, 0.12, 0.28)
      this.activeGroup.add(fill)
      this.pourLiquidFill = fill
      this.pourSurfaceBaseY = 0.14
      this.pourSurfaceMaxRaise = 0.26
    } else {
      const vessel = buildPalayokPot(0.92)
      vessel.position.set(0, 0, 0.28)
      this.activeGroup.add(vessel)
      const fill = new THREE.Mesh(
        new THREE.CylinderGeometry(1.06, 1.0, 0.28, 36),
        glossyMat(step.color || '#512814', 0.14),
      )
      fill.scale.set(1, 0.08, 1)
      fill.position.set(0, 0.26, 0.28)
      this.activeGroup.add(fill)
      this.pourLiquidFill = fill
      this.pourSurfaceBaseY = 0.28
      this.pourSurfaceMaxRaise = 0.3
    }

    const label = this.dishId === 'adobo' ? 'TOYO' : this.dishId === 'sinigang' ? 'ASIM' : 'CARAMEL'
    const bottle = buildPourBottle(label, step.color || '#512814')
    bottle.group.position.set(-1.38, 0.22, 0.35)
    this.activeGroup.add(bottle.group)
    this.builtBottle = bottle

    if (this.dishId === 'adobo') {
      const suka = buildPourBottle('SUKA', '#ebe0be', '#fbf8f2', '#52616e')
      suka.group.scale.setScalar(0.86)
      suka.group.position.set(1.52, 0.18, 0.42)
      this.activeGroup.add(suka.group)
    }

    // Stream cylinder (unit height 1 so we scale Y accurately from mouth to liquid!)
    const streamGeo = new THREE.CylinderGeometry(0.036, 0.056, 1, 14)
    const stream = new THREE.Mesh(streamGeo, glossyMat(step.color || '#512814', 0.1))
    stream.visible = false
    this.activeGroup.add(stream)
    this.pourStream = stream

    // Splash ripple ring right where the stream strikes the liquid surface
    const ripple = new THREE.Mesh(
      new THREE.TorusGeometry(0.14, 0.018, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.72 }),
    )
    ripple.rotation.x = Math.PI / 2
    ripple.visible = false
    this.activeGroup.add(ripple)
    this.pourRipple = ripple

    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1.35, 0))
  }

  private buildPacketScene() {
    this.pourPotCenter.set(0, 0.22)
    const pot = buildPalayokPot(0.95)
    pot.position.set(0, 0, 0.22)
    this.activeGroup.add(pot)

    // Starts as clear warm water — turns golden-amber sour tamarind broth as powder pours in!
    const broth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.08, 0.96, 0.18, 40),
      new THREE.MeshPhysicalMaterial({
        color: '#dde6ea',
        roughness: 0.12,
        clearcoat: 0.8,
        transparent: true,
        opacity: 0.88,
      }),
    )
    broth.position.set(0, 0.62, 0.22)
    this.activeGroup.add(broth)
    this.packetBrothMesh = broth

    const packet = buildSinigangPacket()
    packet.group.position.set(-1.35, 0.38, 0.32)
    packet.group.rotation.y = 0.22
    this.activeGroup.add(packet.group)
    this.builtPacket = packet
    this.packetTorn = false
    this.packetTearAnimating = false
    this.packetTearT = 0
    this.packetProgress = 0
    this.steamActive = true
    this.steamOrigin.set(0, 1.25, 0.22)

    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 1.45, 0))
  }

  private triggerPacketTear() {
    if (!this.builtPacket || this.packetTorn || this.packetTearAnimating) return
    this.packetTearAnimating = true
    this.packetTearT = 0
    sfx.playTear()
    this.spawnBurst(
      this.builtPacket.group.position.clone().add(new THREE.Vector3(0, 1.25, 0)),
      '#e9cfa1',
      8,
    )
  }

  private buildDropScene(step: CookingStepDef) {
    const pot = buildPalayokPot(0.96)
    pot.position.set(0, 0, -0.2)
    this.activeGroup.add(pot)
    this.dropPotPos.set(0, 0.85, -0.2)

    const broth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.06, 0.94, 0.16, 36),
      glossyMat(this.dishId === 'adobo' ? '#582c17' : '#d59a4f', 0.14),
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
      if (this.dishId === 'adobo' && idx < 2) {
        m.clear()
        const drum = buildChickenDrumstick(glossyMat(this.variantId === 'pork' ? '#7a3e21' : '#a46134', 0.28))
        drum.position.y = 0.22
        m.add(drum)
      }
      m.scale.setScalar(step.action === 'drop' ? 1.04 : 1)
      const home = new THREE.Vector3(startXs[idx], 0.14, 1.24)
      m.position.copy(home)
      m.userData.dropIndex = idx
      this.activeGroup.add(m)
      this.dropPieces.push({ obj: m, home, dropped: false, animT: 0 })
    })
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.45, 0))
  }

  private buildStirScene(step: CookingStepDef) {
    const isWhisk = step.action === 'whisk'
    if (isWhisk) {
      this.activeGroup.add(buildCeramicBowl(1.42, 0.98, '#ffffff', '#8aa8ba'))
    } else {
      this.activeGroup.add(buildPalayokPot(0.98))
    }

    const content = new THREE.Group()
    const col = step.color || '#f2c14e'
    const surface = new THREE.Mesh(
      new THREE.CylinderGeometry(isWhisk ? 1.24 : 1.08, 0.95, 0.16, 40),
      glossyMat(col, isWhisk ? 0.22 : 0.14),
    )
    surface.position.y = isWhisk ? 0.68 : 0.66
    content.add(surface)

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
    tool.position.set(0.32, 0.72, 0.12)
    this.activeGroup.add(tool)
    this.stirTool = tool

    this.steamActive = !isWhisk
    this.steamOrigin.set(0, 1.35, 0)
    this.dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0.74, 0))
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
      new THREE.CylinderGeometry(0.92, 0.86, 0.4, 34),
      glossyMat(this.variantId === 'ube' ? '#9e75c2' : '#f2c14e', 0.22),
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
    this.scene.background = new THREE.Color('#f8f7f5')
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
    this.scene.background = new THREE.Color('#f8f7f5')
    this.softBlob.visible = true
    this.softBlob.scale.setScalar(1.12)

    this.builtDish = buildFinishedDish(dishId, variantId, 1.0)
    this.activeGroup.add(this.builtDish.group)
    this.syncGarnishes(garnishes)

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
    for (const [uid, mesh] of this.garnishMeshes.entries()) {
      if (!alive.has(uid)) {
        this.activeGroup.remove(mesh)
        this.garnishMeshes.delete(uid)
        this.garnishBiteState.delete(uid)
      }
    }
    for (const item of garnishes) {
      let mesh = this.garnishMeshes.get(item.uid)
      if (!mesh) {
        mesh = buildGarnishMesh(item.garnishId)
        mesh.userData.garnishUid = item.uid
        mesh.userData.baseScale = item.scale
        this.activeGroup.add(mesh)
        this.garnishMeshes.set(item.uid, mesh)
        this.garnishBiteState.set(item.uid, 0)
        this.spawnBurst(new THREE.Vector3(item.x, this.builtDish.surfaceY + 0.12, item.z), '#ffffff', 5)
      }
      const bState = this.garnishBiteState.get(item.uid) || 0
      if (bState >= 2) {
        mesh.visible = false
        continue
      }
      mesh.position.set(item.x, this.builtDish.surfaceY + 0.02, item.z)
      mesh.rotation.y = item.rotY
      const nibble = bState === 1 ? 0.62 : 1
      mesh.scale.setScalar(item.scale * nibble * (item.uid === this.selectedGarnishUid ? 1.12 : 1))
    }
  }

  public setSelectedGarnish(uid: string | null) {
    this.selectedGarnishUid = uid
    for (const [id, mesh] of this.garnishMeshes.entries()) {
      const base = (mesh.userData.baseScale as number) || 1
      mesh.scale.setScalar(base * (id === uid ? 1.12 : 1))
    }
  }

  /**
   * Take a bite! Removes the food portion, leaves realistic crumbs + a soft
   * bite-mark remnant on the plate, AND visibly nibbles/eats nearby toppings
   * so toppings always follow along and vanish cleanly by the last bite.
   */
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

    // Leave tiny crumbs & subtle bite-mark smudge right where the piece sat!
    const crumbColor =
      this.dishId === 'adobo' ? '#8c4b23' : this.dishId === 'sinigang' ? '#d9a157' : '#e5aa3b'
    const crumbGeo = new THREE.SphereGeometry(0.048, 8, 8)
    const crumbMat = clayMat(crumbColor, 0.72)
    for (let i = 0; i < 6; i++) {
      const c = new THREE.Mesh(crumbGeo, crumbMat)
      c.position.set(
        worldPos.x + (Math.random() - 0.5) * 0.42,
        this.builtDish.surfaceY - 0.04,
        worldPos.z + (Math.random() - 0.5) * 0.42,
      )
      c.scale.set(1.2, 0.55, 0.9)
      this.activeGroup.add(c)
    }

    // Eat nearby toppings with a visible 2-stage nibble / bite mark!
    const isFinalBite = this.bitesTaken >= total
    for (const [uid, gMesh] of this.garnishMeshes.entries()) {
      const state = this.garnishBiteState.get(uid) || 0
      if (state >= 2) continue
      const dist = Math.hypot(gMesh.position.x - worldPos.x, gMesh.position.z - worldPos.z)
      if (isFinalBite || dist < 1.08) {
        if (isFinalBite || state === 1) {
          // Fully eaten — disappear with matching crumbs!
          this.garnishBiteState.set(uid, 2)
          gMesh.visible = false
          this.spawnBurst(gMesh.position.clone(), '#efe4cf', 6)
        } else {
          // First bite mark: shrink asymmetrically & add colored bite crumbs + soft shadow notch
          this.garnishBiteState.set(uid, 1)
          const base = (gMesh.userData.baseScale as number) || 1
          gMesh.scale.set(base * 0.62, base * 0.78, base * 0.54)
          gMesh.rotation.y += 0.42
          const notchCol =
            this.dishId === 'adobo'
              ? '#5a2b14'
              : this.dishId === 'sinigang'
                ? '#c88e46'
                : '#a85216'
          const biteNotch = new THREE.Mesh(
            new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12),
            clayMat(notchCol, 0.6),
          )
          biteNotch.position.set(0.13, 0.08, 0.09)
          gMesh.add(biteNotch)
          this.spawnBurst(gMesh.position.clone(), crumbColor, 5)
        }
      }
    }

    if (this.builtDish.liquidMesh) {
      this.builtDish.liquidMesh.position.y = Math.max(0.28, 0.78 - this.bitesTaken * 0.095)
    }

    this.spawnBurst(worldPos, crumbColor, 9)
    sfx.playBite(this.dishId !== 'adobo')
    if (isFinalBite) {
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
    } else if (s.action === 'packet') {
      this.triggerPacketTear()
      this.packetTorn = true
      this.packetProgress = 1
      if (this.packetBrothMesh) {
        ;(this.packetBrothMesh.material as THREE.MeshPhysicalMaterial).color.set('#d59a4f')
      }
      this.callbacks.onStepProgress?.(2, 2)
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
    if (this.pourRipple) this.pourRipple.visible = false
    sfx.playChime(false)
    this.spawnBurst(new THREE.Vector3(0, 1.0, 0), '#d48d5d', 12)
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

    const pos = piece.position.clone()
    piece.scale.set(0.46, 0.46, 0.46)
    piece.position.x -= 0.14
    const clone = piece.clone()
    clone.position.set(pos.x + 0.18, pos.y + 0.06, pos.z + 0.08)
    this.activeGroup.add(clone)

    this.spawnBurst(pos, this.currentStep?.color || '#f4ead6', 6)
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
    const geo = new THREE.SphereGeometry(0.06, 8, 8)
    const mat = clayMat(colorHex, 0.42)
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat)
      m.position.copy(origin)
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5
      const speed = 0.9 + Math.random() * 1.35
      this.activeGroup.add(m)
      this.particles.push({
        mesh: m,
        vel: new THREE.Vector3(Math.cos(angle) * speed, 1.65 + Math.random() * 1.35, Math.sin(angle) * speed),
        life: 0,
        maxLife: 0.5 + Math.random() * 0.25,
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
    this.raycaster.ray.intersectPlane(this.dragPlane, this.lastHitPoint)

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
        // Chop nearest unchopped clove to cursor & move knife right above it!
        let best: THREE.Object3D | null = null
        let bestD = Infinity
        for (const c of this.chopTargets) {
          if (c.userData.chopped) continue
          const d = Math.hypot(c.position.x - this.lastHitPoint.x, c.position.z - this.lastHitPoint.z)
          if (d < bestD) {
            bestD = d
            best = c
          }
        }
        if (best) {
          if (this.knifeObj) {
            this.knifeObj.position.x = best.position.x + 0.42
            this.knifeObj.position.z = best.position.z
          }
          this.chopPiece(best)
        }
      } else if (action === 'pour' && this.builtBottle) {
        this.isDragging = true
        this.dragTarget = this.builtBottle.group
      } else if (action === 'packet' && this.builtPacket) {
        this.isDragging = true
        this.packetTearStartX = ev.clientX
        // Tapping near the top strip immediately tears the foil packet open!
        if (!this.packetTorn) {
          this.triggerPacketTear()
        } else {
          this.dragTarget = this.builtPacket.group
        }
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
      } else if ((action === 'stir' || action === 'whisk') && this.stirTool) {
        this.isDragging = true
        this.lastDragXZ.set(this.lastHitPoint.x, this.lastHitPoint.z)
        // Immediately snap tool toward touch point smoothly
        this.moveStirToolTo(this.lastHitPoint.x, this.lastHitPoint.z)
      } else if (action === 'heat') {
        this.isDragging = true
        this.heatDragStartX = ev.clientX
        this.heatBaseProgress = this.heatProgress
        sfx.playPop()
      } else if (action === 'flip') {
        this.triggerFlip()
      }
    }
  }

  private moveStirToolTo(wx: number, wz: number) {
    if (!this.stirTool) return
    const maxR = this.currentStep?.action === 'whisk' ? 0.92 : 0.78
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
    // Natural physical lean following drag velocity
    this.stirTiltZ = THREE.MathUtils.clamp(-dx * 0.45, -0.32, 0.32)
    this.stirTiltX = THREE.MathUtils.clamp(dz * 0.45, -0.32, 0.32)
    this.stirSwirlVel = Math.min(3.5, Math.hypot(dx, dz) * 14)
  }

  private onPointerMove = (ev: PointerEvent) => {
    this.updatePointer(ev)
    this.raycaster.setFromCamera(this.pointer, this.camera)
    this.raycaster.ray.intersectPlane(this.dragPlane, this.lastHitPoint)

    // Knife gently hovers & follows the cursor even before clicking during chop step!
    if (this.mode === 'cook' && this.currentStep?.action === 'chop' && this.knifeObj && !this.stepCompleted) {
      const tx = THREE.MathUtils.clamp(this.lastHitPoint.x + 0.42, -1.2, 1.8)
      const tz = THREE.MathUtils.clamp(this.lastHitPoint.z, -0.9, 0.9)
      this.knifeObj.position.x = THREE.MathUtils.lerp(this.knifeObj.position.x, tx, 0.35)
      this.knifeObj.position.z = THREE.MathUtils.lerp(this.knifeObj.position.z, tz, 0.35)
      return
    }

    if (!this.isDragging) return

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

    if (action === 'pour' && this.builtBottle) {
      const b = this.builtBottle.group
      const x = THREE.MathUtils.clamp(this.lastHitPoint.x, -2.0, 1.2)
      const z = THREE.MathUtils.clamp(this.lastHitPoint.z, -0.9, 1.1)
      b.position.x = THREE.MathUtils.lerp(b.position.x, x, 0.45)
      b.position.z = THREE.MathUtils.lerp(b.position.z, z, 0.45)
      b.position.y = THREE.MathUtils.lerp(b.position.y, 1.25, 0.25)
    } else if (action === 'packet' && this.builtPacket) {
      if (!this.packetTorn) {
        if (Math.abs(ev.clientX - this.packetTearStartX) > 36) {
          this.triggerPacketTear()
        }
      } else {
        const p = this.builtPacket.group
        const x = THREE.MathUtils.clamp(this.lastHitPoint.x, -1.9, 1.1)
        const z = THREE.MathUtils.clamp(this.lastHitPoint.z, -0.9, 1.0)
        p.position.x = THREE.MathUtils.lerp(p.position.x, x, 0.45)
        p.position.z = THREE.MathUtils.lerp(p.position.z, z, 0.45)
        p.position.y = THREE.MathUtils.lerp(p.position.y, 1.35, 0.25)
      }
    } else if (action === 'drop' && this.dragTarget) {
      this.dragTarget.position.set(
        THREE.MathUtils.clamp(this.lastHitPoint.x, -2.0, 2.0),
        0.95,
        THREE.MathUtils.clamp(this.lastHitPoint.z, -1.1, 1.8),
      )
    } else if ((action === 'stir' || action === 'whisk') && this.stirTool) {
      const moved = Math.hypot(this.lastHitPoint.x - this.lastDragXZ.x, this.lastHitPoint.z - this.lastDragXZ.y)
      this.lastDragXZ.set(this.lastHitPoint.x, this.lastHitPoint.z)
      this.moveStirToolTo(this.lastHitPoint.x, this.lastHitPoint.z)
      // Only progress when the user actually MOVES the tool across the bowl/pot!
      if (moved > 0.005) {
        this.dragTravelAccum += Math.min(moved, 0.35)
        const nextStepProg = Math.min(this.currentStep.target, Math.floor(this.dragTravelAccum / 1.85))
        if (nextStepProg > this.stepProgress) {
          this.stepProgress = nextStepProg
          sfx.playSwirl()
          this.callbacks.onStepProgress?.(this.stepProgress, this.currentStep.target)
          if (this.stepProgress >= this.currentStep.target) {
            this.completeStep()
          }
        }
      }
    } else if (action === 'heat') {
      // Dial tracks horizontal drag distance smoothly (long-press alone won't run away)
      const dx = ev.clientX - this.heatDragStartX
      const nextP = THREE.MathUtils.clamp(this.heatBaseProgress + dx / 180, 0, 1)
      this.heatProgress = nextP
      this.steamActive = this.heatProgress > 0.2
      const prog = Math.min(
        this.currentStep.target,
        Math.floor(this.heatProgress * (this.currentStep.target + 0.01)),
      )
      if (prog !== this.stepProgress) {
        this.stepProgress = prog
        sfx.playBubble()
        this.callbacks.onStepProgress?.(prog, this.currentStep.target)
      }
      if (this.heatProgress >= 0.98) this.completeStep()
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
          if (this.stepProgress >= this.currentStep.target) this.completeStep()
        } else {
          dp.animatingTo = dp.home.clone()
          dp.animT = 0
        }
      }
    }
    this.isDragging = false
    this.dragTarget = null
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

  private loop = () => {
    if (this.disposed) return
    this.rafId = requestAnimationFrame(this.loop)
    const dt = Math.min(this.clock.getDelta(), 0.05)
    const t = this.clock.elapsedTime

    this.camera.position.lerp(this.camPosTarget, Math.min(1, dt * 4.5))
    this.camLookCurrent.lerp(this.camLookTarget, Math.min(1, dt * 4.5))
    this.camera.lookAt(this.camLookCurrent)

    if (this.mode === 'serve' && this.builtDish) {
      this.dishSpinTarget += dt * 0.25
      this.builtDish.group.rotation.y = Math.sin(this.dishSpinTarget) * 0.22
    }
    if (this.biteBounce > 0 && this.builtDish) {
      this.biteBounce = Math.max(0, this.biteBounce - dt * 4)
      const s = 1 + Math.sin(this.biteBounce * Math.PI) * 0.07
      this.builtDish.group.scale.set(s, 1 / Math.sqrt(s), s)
    }

    if (this.knifeObj) {
      if (this.knifeSwing > 0) this.knifeSwing = Math.max(0, this.knifeSwing - dt * 5.2)
      const down = Math.sin(this.knifeSwing * Math.PI)
      this.knifeObj.position.y = 1.05 - down * 0.62
      this.knifeObj.rotation.z = -0.08 - down * 0.28
    }

    // Accurate pouring physics: stream ALWAYS originates from the exact world-space mouth!
    if (this.currentStep?.action === 'pour' && this.builtBottle && this.pourStream && !this.stepCompleted) {
      const b = this.builtBottle.group
      const distToPot = Math.hypot(b.position.x - this.pourPotCenter.x, b.position.z - this.pourPotCenter.y)
      const shouldPour = this.isDragging && distToPot < 1.35

      b.rotation.z = THREE.MathUtils.lerp(b.rotation.z, shouldPour ? -1.48 : 0, 0.18)
      b.updateMatrixWorld(true)

      if (shouldPour && b.rotation.z < -0.95) {
        this.builtBottle.mouth.getWorldPosition(this.pourMouthWorld)
        const liquidY = this.pourSurfaceBaseY + this.pourProgress * this.pourSurfaceMaxRaise
        const streamLen = Math.max(0.1, this.pourMouthWorld.y - liquidY)

        this.pourStream.visible = true
        this.pourStream.position.set(
          this.pourMouthWorld.x,
          liquidY + streamLen * 0.5,
          this.pourMouthWorld.z,
        )
        this.pourStream.scale.set(1, streamLen, 1)

        if (this.pourRipple) {
          this.pourRipple.visible = true
          this.pourRipple.position.set(this.pourMouthWorld.x, liquidY + 0.02, this.pourMouthWorld.z)
          const rp = 0.7 + ((t * 3.6) % 1.4)
          this.pourRipple.scale.setScalar(rp)
        }

        // Drain liquid inside bottle & fill vessel proportionally
        this.pourProgress = Math.min(1, this.pourProgress + dt * 0.52)
        this.builtBottle.liquid.scale.y = Math.max(0.08, 1 - this.pourProgress * 0.85)
        if (this.pourLiquidFill) {
          this.pourLiquidFill.scale.y = 0.08 + this.pourProgress * 1.15
        }

        this.pourSfxTimer -= dt
        if (this.pourSfxTimer <= 0) {
          this.pourSfxTimer = 0.15
          sfx.playPour(0.85 + this.pourProgress * 0.45)
        }
        this.splashTimer -= dt
        if (this.splashTimer <= 0) {
          this.splashTimer = 0.16
          this.spawnBurst(
            new THREE.Vector3(this.pourMouthWorld.x, liquidY + 0.03, this.pourMouthWorld.z),
            this.currentStep.color || '#6a361a',
            2,
          )
        }
        if (this.pourProgress >= 1) this.completeStep()
      } else {
        this.pourStream.visible = false
        if (this.pourRipple) this.pourRipple.visible = false
      }
    }

    // Sinigang Mix foil sachet tear animation + cascading powder particles turning water golden-amber!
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
        const distToPot = Math.hypot(p.position.x - this.pourPotCenter.x, p.position.z - this.pourPotCenter.y)
        const shouldPour = this.isDragging && distToPot < 1.35
        p.rotation.z = THREE.MathUtils.lerp(p.rotation.z, shouldPour ? -1.9 : 0, 0.16)
        p.updateMatrixWorld(true)

        if (shouldPour && p.rotation.z < -1.15) {
          this.builtPacket.mouth.getWorldPosition(this.packetMouthWorld)
          this.powderTimer -= dt
          if (this.powderTimer <= 0) {
            this.powderTimer = 0.032
            const grainGeo = new THREE.SphereGeometry(0.036, 6, 6)
            const grainMat = clayMat(Math.random() > 0.4 ? '#e0b777' : '#d69747', 0.9)
            for (let i = 0; i < 3; i++) {
              const g = new THREE.Mesh(grainGeo, grainMat)
              g.position.set(
                this.packetMouthWorld.x + (Math.random() - 0.5) * 0.14,
                this.packetMouthWorld.y,
                this.packetMouthWorld.z + (Math.random() - 0.5) * 0.08,
              )
              this.activeGroup.add(g)
              this.particles.push({
                mesh: g,
                vel: new THREE.Vector3((Math.random() - 0.5) * 0.25, -0.5, (Math.random() - 0.5) * 0.22),
                life: 0,
                maxLife: 0.55,
                gravity: 6.2,
                scale0: 0.8 + Math.random() * 0.5,
                fadeOut: false,
              })
            }
          }
          this.powderSfxTimer -= dt
          if (this.powderSfxTimer <= 0) {
            this.powderSfxTimer = 0.12
            sfx.playPowder()
          }
          this.packetProgress = Math.min(1, this.packetProgress + dt * 0.52)
          if (this.packetBrothMesh) {
            const c = new THREE.Color('#dde6ea').lerp(new THREE.Color('#d59a4f'), this.packetProgress)
            ;(this.packetBrothMesh.material as THREE.MeshPhysicalMaterial).color.copy(c)
          }
          if (this.packetProgress >= 1) {
            this.stepProgress = 2
            this.callbacks.onStepProgress?.(2, 2)
            this.completeStep()
          }
        }
      }
    }

    // Sinigang Mix foil sachet tear animation + cascading powder particles turning water golden-amber!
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
        const distToPot = Math.hypot(p.position.x - this.pourPotCenter.x, p.position.z - this.pourPotCenter.y)
        const shouldPour = this.isDragging && distToPot < 1.35
        p.rotation.z = THREE.MathUtils.lerp(p.rotation.z, shouldPour ? -1.9 : 0, 0.16)
        p.updateMatrixWorld(true)

        if (shouldPour && p.rotation.z < -1.15) {
          this.builtPacket.mouth.getWorldPosition(this.packetMouthWorld)
          this.powderTimer -= dt
          if (this.powderTimer <= 0) {
            this.powderTimer = 0.032
            const grainGeo = new THREE.SphereGeometry(0.036, 6, 6)
            const grainMat = clayMat(Math.random() > 0.4 ? '#e0b777' : '#d69747', 0.9)
            for (let i = 0; i < 3; i++) {
              const g = new THREE.Mesh(grainGeo, grainMat)
              g.position.set(
                this.packetMouthWorld.x + (Math.random() - 0.5) * 0.14,
                this.packetMouthWorld.y,
                this.packetMouthWorld.z + (Math.random() - 0.5) * 0.08,
              )
              this.activeGroup.add(g)
              this.particles.push({
                mesh: g,
                vel: new THREE.Vector3((Math.random() - 0.5) * 0.25, -0.5, (Math.random() - 0.5) * 0.22),
                life: 0,
                maxLife: 0.55,
                gravity: 6.2,
                scale0: 0.8 + Math.random() * 0.5,
                fadeOut: false,
              })
            }
          }
          this.powderSfxTimer -= dt
          if (this.powderSfxTimer <= 0) {
            this.powderSfxTimer = 0.12
            sfx.playPowder()
          }
          this.packetProgress = Math.min(1, this.packetProgress + dt * 0.52)
          if (this.packetBrothMesh) {
            const c = new THREE.Color('#dde6ea').lerp(new THREE.Color('#d59a4f'), this.packetProgress)
            ;(this.packetBrothMesh.material as THREE.MeshPhysicalMaterial).color.copy(c)
          }
          if (this.packetProgress >= 1) {
            this.stepProgress = 2
            this.callbacks.onStepProgress?.(2, 2)
            this.completeStep()
          }
        }
      }
    }

    for (const dp of this.dropPieces) {
      if (dp.animatingTo) {
        dp.animT = Math.min(1, dp.animT + dt * 3.8)
        dp.obj.position.lerp(dp.animatingTo, 0.22)
        if (dp.animT >= 1) dp.animatingTo = undefined
      }
    }

    // Stir/Whisk stays right where the user puts it — NO runaway auto-orbit!
    if (this.stirTool && (this.currentStep?.action === 'stir' || this.currentStep?.action === 'whisk')) {
      this.stirTiltX = THREE.MathUtils.lerp(this.stirTiltX, 0, dt * 7)
      this.stirTiltZ = THREE.MathUtils.lerp(this.stirTiltZ, 0, dt * 7)
      this.stirTool.rotation.x = this.stirTiltX
      this.stirTool.rotation.z = this.stirTiltZ
      this.stirSwirlVel = Math.max(0, this.stirSwirlVel - dt * 2.2)
      if (this.stirBowlContent && this.stirSwirlVel > 0.01) {
        this.stirBowlContent.rotation.y += dt * this.stirSwirlVel
      }
    }

    // Burner dial visual rotation
    if (this.currentStep?.action === 'heat' && this.stoveDial && this.stoveRing) {
      this.stoveDial.rotation.z = -this.heatProgress * Math.PI * 1.4
      const ringMat = this.stoveRing.material as THREE.MeshStandardMaterial
      ringMat.emissiveIntensity = this.heatProgress * 1.3
      if (this.heatProgress > 0.45) {
        this.simmerBubbleTimer -= dt
        if (this.simmerBubbleTimer <= 0) {
          this.simmerBubbleTimer = 0.5
          sfx.playBubble()
        }
      }
    }

    // Leche flan unmold & soft wobble
    if (this.flipGroup) {
      const cap = this.flipGroup.getObjectByName('llaneraCap')
      if (this.flipAnimating) {
        this.flipProgress = Math.min(1, this.flipProgress + dt * 1.35)
        if (cap) {
          cap.position.y = 0.94 + Math.pow(this.flipProgress, 0.7) * 2.4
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

    for (const wisp of this.steam) {
      if (!this.steamActive) {
        wisp.sprite.material.opacity = THREE.MathUtils.lerp(wisp.sprite.material.opacity, 0, dt * 3)
        continue
      }
      wisp.age += dt
      if (wisp.age >= wisp.life) {
        wisp.age = 0
        wisp.origin.copy(this.steamOrigin)
        wisp.origin.x += (Math.random() - 0.5) * 0.48
        wisp.origin.z += (Math.random() - 0.5) * 0.38
      }
      const p = wisp.age / wisp.life
      const isHub = this.mode === 'hub'
      wisp.sprite.position.set(
        wisp.origin.x + wisp.drift * p * (isHub ? 0.45 : 1.0) + Math.sin(t * 2 + wisp.drift * 10) * 0.04,
        wisp.origin.y + p * (isHub ? 0.72 : 1.15),
        wisp.origin.z,
      )
      const s = (isHub ? 0.17 : 0.32) + p * (isHub ? 0.28 : 0.58)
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
