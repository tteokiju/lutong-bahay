import * as THREE from 'three'
import { sfx } from '../audio/soundEngine'
import type { CrumbPool } from './crumbPool'
import { groundObjectToY } from './grounding'
import { buildCeramicBowl, buildCeramicPlate } from './ingredients'
import { mesh, toy } from './materials'

/**
 * Cooking Mama–inspired Egg Cracking Controller (`EggCrackController`):
 * - Seamless whole egg before rim tap: one continuous solid ovoid mesh with unified
 *   normals (zero dark equator line, zero crease).
 * - Subtle pale-ivory fracture edge during the 0.18s rim-crack hitstop (`#ece6da`,
 *   `castShadow: false`, `receiveShadow: false`).
 * - True thin-walled closed manifold shell halves (outer matte-satin shell + inset
 *   inward-facing clean off-white inner membrane + chalky-ivory stitched jagged rim,
 *   all `FrontSide` — zero dark gap or inverted backfaces).
 * - Physical rim contact gate (`|r - rimRadius| < 0.34`), hitstop recoil dip,
 *   grounded shell fragments, pouring yolk+white drop with wet plop SFX + ripple,
 *   live `onEggDeposit` hook into `BowlMixtureState`, and gentle saucer disposal.
 */

export interface EggCrackOptions {
  bowlCenter: THREE.Vector3
  bowlInnerRadius: number
  bowlOuterRadius: number
  bowlBottomY: number
  bowlTopY: number
  count: number
  sunnyMode?: boolean
  crumbPool: CrumbPool
  onProgress?: (done: number, target: number) => void
  onComplete?: () => void
  onSplash?: (worldPos: THREE.Vector3, color: string) => void
  onTrauma?: (amount: number) => void
  /** Called the instant each egg's yolk & albumen land in the bowl so `BowlMixtureState` accumulates live. */
  onEggDeposit?: (normX: number, normZ: number) => void
}

type EggState = 'tray' | 'dragging' | 'cracking' | 'pouring' | 'disposing' | 'discarded'

interface SplitEggEntity {
  idx: number
  root: THREE.Group
  wholeEgg: THREE.Mesh
  leftHalf: THREE.Group
  rightHalf: THREE.Group
  crackEdge: THREE.Mesh
  home: THREE.Vector3
  state: EggState
  stateTimer: number
  crackTarget: THREE.Vector3
  pourStart: THREE.Vector3
  pourOver: THREE.Vector3
  normDepositX: number
  normDepositZ: number
  discardTarget: THREE.Vector3
  discardTilt: THREE.Euler
  droppedContent: boolean
  yolkBody?: {
    group: THREE.Group
    velY: number
    restY: number
    landed: boolean
    bounce: number
  }
}

/**
 * Builds a closed thin-walled FrontSide-only half eggshell with matching jagged rims:
 * outer matte-satin shell + inward-wound clean off-white inner membrane + stitched ivory rim wall.
 */
function buildThinWallHalfShell(
  side: -1 | 1,
  outerMat: THREE.Material,
  innerMat: THREE.Material,
  rimMat: THREE.Material,
): THREE.Group {
  const half = new THREE.Group()
  const latSegs = 12
  const lonSegs = 22
  const outerR = 0.22
  const innerR = 0.204
  const scaleX = 0.88
  const scaleY = 1.15
  const scaleZ = 0.88

  const phiStart = side === -1 ? Math.PI : 0
  const jaggedOffset = (uFrac: number) =>
    Math.sin(uFrac * Math.PI * 10) * 0.011 + Math.cos(uFrac * Math.PI * 16) * 0.005

  const buildDomePositions = (r: number, inward: boolean): THREE.BufferGeometry => {
    const positions: number[] = []
    const indices: number[] = []
    const stride = lonSegs + 1

    for (let i = 0; i <= latSegs; i++) {
      const vFrac = i / latSegs // 0 = pole, 1 = equator cut
      const thetaBase = vFrac * (Math.PI * 0.5)
      for (let j = 0; j <= lonSegs; j++) {
        const uFrac = j / lonSegs
        const phi = phiStart + uFrac * Math.PI
        // Apply subtle jagged edge only right along the equatorial cut (theta -> PI/2)
        const theta = thetaBase + Math.pow(vFrac, 3) * jaggedOffset(uFrac) * side
        const x = r * Math.sin(theta) * Math.cos(phi) * scaleX
        const y = r * Math.cos(theta) * scaleY
        const z = r * Math.sin(theta) * Math.sin(phi) * scaleZ
        positions.push(x, y, z)
      }
    }

    for (let i = 0; i < latSegs; i++) {
      for (let j = 0; j < lonSegs; j++) {
        const a = i * stride + j
        const b = a + 1
        const c = (i + 1) * stride + j
        const d = c + 1
        if (inward) {
          indices.push(a, c, b, b, c, d)
        } else {
          indices.push(a, b, c, b, d, c)
        }
      }
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    return geo
  }

  // Rotate equator cut vertically along the X axis so left/right halves part sideways cleanly!
  const shell = mesh(buildDomePositions(outerR, false), outerMat)
  shell.rotation.z = side === -1 ? Math.PI / 2 : -Math.PI / 2
  half.add(shell)

  const membrane = new THREE.Mesh(buildDomePositions(innerR, true), innerMat)
  membrane.rotation.z = side === -1 ? Math.PI / 2 : -Math.PI / 2
  membrane.castShadow = false
  membrane.receiveShadow = true
  half.add(membrane)

  // Stitch the outer and inner jagged rims together into a solid pale chalky-ivory wall!
  const rimPos: number[] = []
  const rimIdx: number[] = []
  for (let j = 0; j <= lonSegs; j++) {
    const uFrac = j / lonSegs
    const phi = phiStart + uFrac * Math.PI
    const theta = Math.PI * 0.5 + jaggedOffset(uFrac) * side
    const ox = outerR * Math.sin(theta) * Math.cos(phi) * scaleX
    const oy = outerR * Math.cos(theta) * scaleY
    const oz = outerR * Math.sin(theta) * Math.sin(phi) * scaleZ
    const ix = innerR * Math.sin(theta) * Math.cos(phi) * scaleX
    const iy = innerR * Math.cos(theta) * scaleY
    const iz = innerR * Math.sin(theta) * Math.sin(phi) * scaleZ
    rimPos.push(ox, oy, oz, ix, iy, iz)
  }
  for (let j = 0; j < lonSegs; j++) {
    const a = j * 2
    const b = a + 1
    const c = a + 2
    const d = a + 3
    rimIdx.push(a, c, b, b, c, d)
  }
  const rimGeo = new THREE.BufferGeometry()
  rimGeo.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3))
  rimGeo.setIndex(rimIdx)
  rimGeo.computeVertexNormals()
  const rimWall = new THREE.Mesh(rimGeo, rimMat)
  rimWall.rotation.z = side === -1 ? Math.PI / 2 : -Math.PI / 2
  rimWall.castShadow = false
  rimWall.receiveShadow = false
  half.add(rimWall)

  return half
}

function buildCrackedEggAssembly(): {
  root: THREE.Group
  wholeEgg: THREE.Mesh
  leftHalf: THREE.Group
  rightHalf: THREE.Group
  crackEdge: THREE.Mesh
} {
  const root = new THREE.Group()

  // Matte-satin seamless eggshell (roughness 0.72, clearcoat 0.05 — zero plastic glare!)
  const shellMat = new THREE.MeshPhysicalMaterial({
    color: '#efe3d1',
    roughness: 0.72,
    metalness: 0,
    clearcoat: 0.05,
    clearcoatRoughness: 0.55,
    envMapIntensity: 0.35,
  })
  // Clean off-white inner eggshell membrane (matte FrontSide)
  const innerMat = new THREE.MeshStandardMaterial({
    color: '#f8f4ec',
    roughness: 0.88,
    metalness: 0,
  })
  // Pale chalky-ivory fractured shell edge (NEVER dark black!)
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#ece6da',
    roughness: 0.9,
    metalness: 0,
  })

  // 1. One continuous seamless solid ovoid mesh (shown BEFORE splitting — zero seam!)
  const wholeGeo = new THREE.SphereGeometry(0.22, 28, 22)
  wholeGeo.scale(0.88, 1.15, 0.88)
  const wholeEgg = mesh(wholeGeo, shellMat)
  wholeEgg.position.y = 0.25
  root.add(wholeEgg)

  // 2. Subtle thin pale-ivory jagged fracture edge (shown only during 0.18s crack hitstop)
  const edgeGeo = new THREE.TorusGeometry(0.203, 0.0065, 5, 24)
  const pos = edgeGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i)
    pos.setZ(i, z + (i % 2 === 0 ? 1 : -1) * 0.012)
  }
  edgeGeo.computeVertexNormals()
  const crackEdge = new THREE.Mesh(
    edgeGeo,
    new THREE.MeshBasicMaterial({ color: '#f3ede2' }),
  )
  crackEdge.rotation.y = Math.PI / 2
  crackEdge.position.y = 0.25
  crackEdge.castShadow = false
  crackEdge.receiveShadow = false
  crackEdge.visible = false
  root.add(crackEdge)

  // 3. True thin-walled paired shell halves (hidden until egg begins pouring!)
  const leftHalf = buildThinWallHalfShell(-1, shellMat, innerMat, rimMat)
  const rightHalf = buildThinWallHalfShell(1, shellMat, innerMat, rimMat)
  leftHalf.position.y = 0.25
  rightHalf.position.y = 0.25
  leftHalf.visible = false
  rightHalf.visible = false
  root.add(leftHalf, rightHalf)

  return { root, wholeEgg, leftHalf, rightHalf, crackEdge }
}

function buildEggDropContent(sunnyMode: boolean): THREE.Group {
  const g = new THREE.Group()
  // Slightly wobbly glossy translucent albumen (egg white)
  const whiteGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.055, 22)
  const wPos = whiteGeo.attributes.position
  for (let i = 0; i < wPos.count; i++) {
    const ang = Math.atan2(wPos.getZ(i), wPos.getX(i))
    const wobble = 1 + Math.sin(ang * 3) * 0.1 + Math.cos(ang * 5) * 0.06
    wPos.setX(i, wPos.getX(i) * wobble)
    wPos.setZ(i, wPos.getZ(i) * wobble)
  }
  whiteGeo.computeVertexNormals()
  const whiteMat = new THREE.MeshPhysicalMaterial({
    color: sunnyMode ? '#fbfaf6' : '#f4f0e5',
    roughness: sunnyMode ? 0.24 : 0.14,
    metalness: 0,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: sunnyMode ? 0.96 : 0.56,
  })
  const white = mesh(whiteGeo, whiteMat)
  white.position.y = 0.03
  g.add(white)

  // Plump glossy domed yolk
  const yolkMat = new THREE.MeshPhysicalMaterial({
    color: '#f2a418',
    roughness: 0.14,
    metalness: 0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
    envMapIntensity: 0.55,
  })
  const yolk = mesh(new THREE.SphereGeometry(0.155, 22, 16), yolkMat)
  yolk.scale.set(1, 0.62, 1)
  yolk.position.y = 0.085
  g.add(yolk)

  return g
}

export class EggCrackController {
  public readonly group = new THREE.Group()
  private opts: EggCrackOptions
  private eggs: SplitEggEntity[] = []
  private rimGuide: THREE.Mesh
  private rimGuideMat: THREE.MeshBasicMaterial
  private discardCenter = new THREE.Vector3()
  private draggingEgg: SplitEggEntity | null = null
  private completedCount = 0
  private clock = 0
  private finished = false
  private nearRim = false

  constructor(opts: EggCrackOptions) {
    this.opts = opts

    // 1. Ceramic front egg tray positioned well in front of the mixing bowl (zero clipping!)
    const trayZ = opts.bowlCenter.z + opts.bowlOuterRadius + 0.82
    const tray = buildCeramicPlate(0.95, false)
    tray.scale.set(1.52, 0.68, 0.66)
    tray.position.set(opts.bowlCenter.x, 0, trayZ)
    this.group.add(tray)
    groundObjectToY(tray, 0.004, 0.002)

    // 2. Small ceramic side discard saucer to the right of the bowl for empty shell halves!
    this.discardCenter.set(
      opts.bowlCenter.x + opts.bowlOuterRadius + 0.94,
      0.004,
      opts.bowlCenter.z - 0.06,
    )
    const saucer = buildCeramicBowl(0.68, 0.24, '#faf7f1', '#d48d5d')
    saucer.position.set(this.discardCenter.x, 0, this.discardCenter.z)
    this.group.add(saucer)
    groundObjectToY(saucer, 0.004, 0.002)

    // 3. Subtle pulsing torus rim guide (only visible while dragging an egg!)
    this.rimGuideMat = new THREE.MeshBasicMaterial({
      color: '#f2b86d',
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
    this.rimGuide = new THREE.Mesh(
      new THREE.TorusGeometry(opts.bowlOuterRadius - 0.03, 0.028, 10, 48),
      this.rimGuideMat,
    )
    this.rimGuide.rotation.x = Math.PI / 2
    this.rimGuide.position.set(opts.bowlCenter.x, opts.bowlTopY + 0.015, opts.bowlCenter.z)
    this.group.add(this.rimGuide)

    // 4. Spawn selectable seamless whole eggs resting neatly inside the front tray
    const count = Math.max(1, opts.count)
    const span = Math.min(2.1, Math.max(0.55, (count - 1) * 0.62))
    for (let i = 0; i < count; i++) {
      const built = buildCrackedEggAssembly()
      built.root.scale.setScalar(1.06)
      built.root.userData.crackEggIdx = i
      const x = count === 1 ? opts.bowlCenter.x : opts.bowlCenter.x - span * 0.5 + (i / (count - 1)) * span
      const z = trayZ + (i % 2 === 0 ? -0.04 : 0.04)
      built.root.position.set(x, 0.14, z)
      this.group.add(built.root)
      groundObjectToY(built.root, 0.09, 0.004)

      const dAng = (i / Math.max(1, count)) * Math.PI * 2 + 0.4
      const dRad = 0.08 + (i % 2) * 0.12
      const spreadAng = i * 2.1 + 0.4
      const normR = count === 1 ? 0 : 0.46
      const normDepositX = Math.cos(spreadAng) * normR
      const normDepositZ = Math.sin(spreadAng) * normR

      this.eggs.push({
        idx: i,
        root: built.root,
        wholeEgg: built.wholeEgg,
        leftHalf: built.leftHalf,
        rightHalf: built.rightHalf,
        crackEdge: built.crackEdge,
        home: built.root.position.clone(),
        state: 'tray',
        stateTimer: 0,
        crackTarget: new THREE.Vector3(),
        pourStart: new THREE.Vector3(),
        pourOver: new THREE.Vector3(),
        normDepositX,
        normDepositZ,
        discardTarget: new THREE.Vector3(
          this.discardCenter.x + Math.cos(dAng) * dRad,
          0.1,
          this.discardCenter.z + Math.sin(dAng) * dRad,
        ),
        // Gentle flat natural tilt so discarded halves rest comfortably inside saucer
        discardTilt: new THREE.Euler(0.24 + (i % 2) * 0.12, dAng, (i % 2 === 0 ? 1 : -1) * 0.2),
        droppedContent: false,
      })
    }
  }

  public getHoverCandidates(): THREE.Object3D[] {
    return this.eggs.filter((e) => e.state === 'tray').map((e) => e.root)
  }

  public isDragging(): boolean {
    return this.draggingEgg !== null
  }

  public tryGrab(raycaster: THREE.Raycaster): boolean {
    if (this.finished || this.draggingEgg) return false
    const list = this.getHoverCandidates()
    if (list.length === 0) return false
    const hits = raycaster.intersectObjects(list, true)
    if (hits.length === 0) return false
    let obj: THREE.Object3D | null = hits[0].object
    while (obj && obj.userData.crackEggIdx === undefined) obj = obj.parent
    if (!obj) return false
    const ent = this.eggs[obj.userData.crackEggIdx as number]
    if (!ent || ent.state !== 'tray') return false
    ent.state = 'dragging'
    this.draggingEgg = ent
    sfx.tap()
    return true
  }

  public dragTo(worldPt: THREE.Vector3) {
    const egg = this.draggingEgg
    if (!egg || egg.state !== 'dragging') return
    const tx = THREE.MathUtils.clamp(worldPt.x, -2.55, 2.55)
    const tz = THREE.MathUtils.clamp(worldPt.z, -1.35, 2.45)
    const dist = Math.hypot(tx - this.opts.bowlCenter.x, tz - this.opts.bowlCenter.z)
    const rimDelta = Math.abs(dist - this.opts.bowlOuterRadius)
    this.nearRim = rimDelta < 0.36

    const targetY = this.nearRim ? this.opts.bowlTopY + 0.08 : this.opts.bowlTopY + 0.42
    egg.root.position.set(
      THREE.MathUtils.lerp(egg.root.position.x, tx, 0.55),
      THREE.MathUtils.lerp(egg.root.position.y, targetY, 0.35),
      THREE.MathUtils.lerp(egg.root.position.z, tz, 0.55),
    )

    if (rimDelta < 0.25 && dist > this.opts.bowlInnerRadius * 0.72) {
      this.triggerRimCrack(egg)
    }
  }

  public release() {
    const egg = this.draggingEgg
    if (!egg) return
    if (egg.state === 'dragging') {
      const dist = Math.hypot(
        egg.root.position.x - this.opts.bowlCenter.x,
        egg.root.position.z - this.opts.bowlCenter.z,
      )
      const rimDelta = Math.abs(dist - this.opts.bowlOuterRadius)
      if (rimDelta < 0.42) {
        this.triggerRimCrack(egg)
        return
      }
      egg.state = 'tray'
      egg.root.position.copy(egg.home)
      sfx.tok()
    }
    this.draggingEgg = null
    this.nearRim = false
  }

  private triggerRimCrack(egg: SplitEggEntity) {
    this.draggingEgg = null
    this.nearRim = false
    egg.state = 'cracking'
    egg.stateTimer = 0

    const dx = egg.root.position.x - this.opts.bowlCenter.x
    const dz = egg.root.position.z - this.opts.bowlCenter.z
    const ang = Math.hypot(dx, dz) > 0.01 ? Math.atan2(dz, dx) : 0
    egg.crackTarget.set(
      this.opts.bowlCenter.x + Math.cos(ang) * this.opts.bowlOuterRadius,
      this.opts.bowlTopY + 0.02,
      this.opts.bowlCenter.z + Math.sin(ang) * this.opts.bowlOuterRadius,
    )
    egg.root.position.copy(egg.crackTarget)
    // Show only the subtle pale-ivory fracture edge during the brief crack hitstop
    egg.crackEdge.visible = true

    const spreadR = this.opts.bowlInnerRadius * 0.68
    egg.pourOver.set(
      this.opts.bowlCenter.x + egg.normDepositX * spreadR,
      this.opts.bowlTopY + 0.56,
      this.opts.bowlCenter.z + egg.normDepositZ * spreadR,
    )

    sfx.eggCrack()
    this.opts.onTrauma?.(0.18)

    // Tiny eggshell fragments grounded flush on counter
    this.opts.crumbPool.spawn({
      origin: egg.crackTarget.clone().add(new THREE.Vector3(0, 0.06, 0)),
      color: '#f2eadc',
      floorY: 0.008,
      centerX: egg.crackTarget.x,
      centerZ: egg.crackTarget.z,
      maxR: 0.45,
      count: 3,
    })
  }

  public autoCompleteAll() {
    for (const egg of this.eggs) {
      if (egg.state === 'tray' || egg.state === 'dragging') {
        const ang = -0.3 + egg.idx * 0.6
        egg.root.position.set(
          this.opts.bowlCenter.x + Math.cos(ang) * this.opts.bowlOuterRadius,
          this.opts.bowlTopY + 0.02,
          this.opts.bowlCenter.z + Math.sin(ang) * this.opts.bowlOuterRadius,
        )
        this.triggerRimCrack(egg)
        this.finishEggPour(egg, true)
      }
    }
  }

  private finishEggPour(egg: SplitEggEntity, instant = false) {
    if (!egg.droppedContent) {
      egg.droppedContent = true
      if (instant && this.opts.onEggDeposit) {
        this.opts.onEggDeposit(egg.normDepositX, egg.normDepositZ)
      } else {
        const content = buildEggDropContent(Boolean(this.opts.sunnyMode))
        content.position.set(egg.pourOver.x, instant ? this.opts.bowlBottomY + 0.055 : egg.pourOver.y - 0.14, egg.pourOver.z)
        this.group.add(content)
        egg.yolkBody = {
          group: content,
          velY: instant ? 0 : -1.2,
          restY: this.opts.bowlBottomY + 0.055 + egg.idx * 0.008,
          landed: instant,
          bounce: 0,
        }
      }
    }
    if (instant) {
      egg.state = 'discarded'
      egg.wholeEgg.visible = false
      egg.crackEdge.visible = false
      egg.leftHalf.visible = true
      egg.rightHalf.visible = true
      egg.leftHalf.position.set(-0.09, 0.15, 0)
      egg.rightHalf.position.set(0.09, 0.15, 0)
      egg.leftHalf.rotation.z = 0.55
      egg.rightHalf.rotation.z = -0.55
      egg.root.position.copy(egg.discardTarget)
      egg.root.rotation.copy(egg.discardTilt)
      groundObjectToY(egg.root, 0.072, 0.004)
      this.completedCount++
      this.opts.onProgress?.(this.completedCount, this.eggs.length)
      if (this.completedCount >= this.eggs.length && !this.finished) {
        this.finished = true
        this.opts.onComplete?.()
      }
    }
  }

  public update(dt: number) {
    this.clock += dt

    const targetOpacity = this.draggingEgg ? (this.nearRim ? 0.85 : 0.42 + Math.sin(this.clock * 7) * 0.14) : 0
    this.rimGuideMat.opacity = THREE.MathUtils.lerp(this.rimGuideMat.opacity, targetOpacity, Math.min(1, dt * 12))
    this.rimGuideMat.color.set(this.nearRim ? '#ff9d3b' : '#f0c27d')

    for (const egg of this.eggs) {
      if (egg.state === 'tray') {
        egg.root.position.y = egg.home.y + Math.sin(this.clock * 2.4 + egg.idx * 1.1) * 0.012
      } else if (egg.state === 'cracking') {
        egg.stateTimer += dt
        const p = Math.min(1, egg.stateTimer / 0.18)
        const dip = Math.sin(p * Math.PI) * 0.1
        egg.root.position.y = egg.crackTarget.y - dip
        egg.root.rotation.z = Math.sin(p * Math.PI) * 0.24
        if (egg.stateTimer >= 0.18) {
          egg.state = 'pouring'
          egg.stateTimer = 0
          egg.pourStart.copy(egg.root.position)
          // Swap seamlessly from whole egg -> paired thin-wall shell halves right as splitting starts!
          egg.wholeEgg.visible = false
          egg.crackEdge.visible = false
          egg.leftHalf.visible = true
          egg.rightHalf.visible = true
        }
      } else if (egg.state === 'pouring') {
        egg.stateTimer += dt
        const p = Math.min(1, egg.stateTimer / 0.48)
        const arc = Math.sin(Math.min(1, p * 1.7) * Math.PI) * 0.28
        const moveT = Math.min(1, p * 1.65)
        egg.root.position.lerpVectors(egg.pourStart, egg.pourOver, moveT)
        egg.root.position.y += arc
        egg.root.rotation.z = THREE.MathUtils.lerp(0.24, 0, moveT)

        const splitP = THREE.MathUtils.clamp((p - 0.18) / 0.58, 0, 1)
        const ease = 1 - Math.pow(1 - splitP, 2)
        egg.leftHalf.position.x = -ease * 0.15
        egg.rightHalf.position.x = ease * 0.15
        egg.leftHalf.rotation.z = ease * 0.56
        egg.rightHalf.rotation.z = -ease * 0.56

        if (p >= 0.42 && !egg.droppedContent) {
          this.finishEggPour(egg, false)
        }
        if (p >= 1) {
          egg.state = 'disposing'
          egg.stateTimer = 0
          egg.pourStart.copy(egg.root.position)
        }
      } else if (egg.state === 'disposing') {
        egg.stateTimer += dt
        const p = Math.min(1, egg.stateTimer / 0.46)
        const ease = 1 - Math.pow(1 - p, 2.2)
        egg.root.position.lerpVectors(egg.pourStart, egg.discardTarget, ease)
        egg.root.position.y += Math.sin(p * Math.PI) * 0.68
        egg.root.rotation.x = THREE.MathUtils.lerp(0, egg.discardTilt.x, ease)
        egg.root.rotation.y = THREE.MathUtils.lerp(0, egg.discardTilt.y, ease)
        egg.root.rotation.z = THREE.MathUtils.lerp(0, egg.discardTilt.z, ease)
        if (p >= 1) {
          egg.state = 'discarded'
          egg.root.position.copy(egg.discardTarget)
          egg.root.rotation.copy(egg.discardTilt)
          groundObjectToY(egg.root, 0.072, 0.004)
          sfx.clink()
          this.completedCount++
          this.opts.onProgress?.(this.completedCount, this.eggs.length)
          if (this.completedCount >= this.eggs.length && !this.finished) {
            this.finished = true
            this.opts.onComplete?.()
          }
        }
      }

      const yb = egg.yolkBody
      if (yb && !yb.landed) {
        yb.velY -= 14.5 * dt
        yb.group.position.y += yb.velY * dt
        if (yb.group.position.y <= yb.restY) {
          yb.group.position.y = yb.restY
          yb.landed = true
          yb.bounce = 1
          sfx.eggPlop()
          this.opts.onSplash?.(yb.group.position.clone(), '#f2a418')
          this.opts.onTrauma?.(0.08)
          if (this.opts.onEggDeposit) {
            // Hand ownership over to live `BowlMixtureState` (avoids duplicate yolk domes!)
            this.group.remove(yb.group)
            egg.yolkBody = undefined
            this.opts.onEggDeposit(egg.normDepositX, egg.normDepositZ)
          }
        }
      } else if (yb && yb.bounce > 0) {
        yb.bounce = Math.max(0, yb.bounce - dt * 5.2)
        const s = Math.sin(yb.bounce * Math.PI) * 0.16
        yb.group.scale.set(1 + s, Math.max(0.7, 1 - s * 1.1), 1 + s)
      }
    }
  }

  public dispose() {
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh
        m.geometry?.dispose()
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose())
        else m.material?.dispose()
      }
    })
  }
}

export const EGG_TRAY_DEFAULT_COLOR = toy('#f5f1e8', { rough: 0.55 })
