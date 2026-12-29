import * as THREE from 'three'
import { sfx } from '../audio/soundEngine'
import type { CrumbPool } from './crumbPool'
import { groundObjectToY } from './grounding'
import { buildCeramicBowl, buildCeramicPlate } from './ingredients'
import { mesh, toy } from './materials'
import { createRealisticFoodMaterial } from './stylizedFoodMaterials'

/**
 * Cooking Mama–inspired gameplay feel design note:
 * - Physical rim sweet-spot: eggs MUST be dragged to the bowl's outer rim torus
 *   collider (`|r - rimRadius| < 0.34`), never cracked in mid-air.
 * - Forgiving tactile contact: a subtle pulsing rim guide appears while dragging,
 *   pairing realistic contact with clear visual affordance.
 * - Layered feedback on impact: brief ~70ms hitstop recoil dip, micro-camera shake,
 *   layered ceramic tick + eggshell fracture SFX, jagged crack seam, grounded shell chips.
 * - Physical disposal: after pouring a glossy yolk + translucent egg white into the
 *   bowl (with wet plop SFX + ripple), the two empty shell halves arc into a grounded
 *   side ceramic discard saucer with natural tilt and zero overlap.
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
}

type EggState = 'tray' | 'dragging' | 'cracking' | 'pouring' | 'disposing' | 'discarded'

interface SplitEggEntity {
  idx: number
  root: THREE.Group
  leftHalf: THREE.Group
  rightHalf: THREE.Group
  crackRing: THREE.Mesh
  home: THREE.Vector3
  state: EggState
  stateTimer: number
  crackTarget: THREE.Vector3
  pourStart: THREE.Vector3
  pourOver: THREE.Vector3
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

function buildHalfShell(side: -1 | 1, shellMat: THREE.Material): THREE.Group {
  const half = new THREE.Group()
  // Hemisphere along X axis with organic matte eggshell shading
  const phiStart = side === -1 ? Math.PI : 0
  const outerGeo = new THREE.SphereGeometry(0.22, 20, 14, phiStart, Math.PI)
  outerGeo.scale(0.88, 1.15, 0.88)
  const outer = mesh(outerGeo, shellMat)
  half.add(outer)

  // Matte pale inner membrane so parted shell halves look solid, never hollow backfaces
  const innerMat = new THREE.MeshStandardMaterial({
    color: '#fbf6ec',
    roughness: 0.72,
    metalness: 0,
    side: THREE.BackSide,
  })
  const innerGeo = new THREE.SphereGeometry(0.205, 16, 12, phiStart, Math.PI)
  innerGeo.scale(0.88, 1.15, 0.88)
  const inner = new THREE.Mesh(innerGeo, innerMat)
  half.add(inner)
  return half
}

function buildCrackedEggAssembly(): {
  root: THREE.Group
  leftHalf: THREE.Group
  rightHalf: THREE.Group
  crackRing: THREE.Mesh
} {
  const root = new THREE.Group()
  const shellMat = createRealisticFoodMaterial('powderyDust', {
    color: '#efe2ce',
    roughness: 0.86,
  })

  const leftHalf = buildHalfShell(-1, shellMat)
  const rightHalf = buildHalfShell(1, shellMat)
  leftHalf.position.y = 0.25
  rightHalf.position.y = 0.25
  root.add(leftHalf, rightHalf)

  // Jagged crack seam ring around the center equator (hidden until rim tap!)
  const ringGeo = new THREE.TorusGeometry(0.206, 0.013, 6, 20)
  const pos = ringGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i)
    pos.setZ(i, z + ((i % 2 === 0 ? 1 : -1) * 0.022))
  }
  ringGeo.computeVertexNormals()
  const crackRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: '#6b5c4d' }),
  )
  crackRing.rotation.y = Math.PI / 2
  crackRing.position.y = 0.25
  crackRing.visible = false
  root.add(crackRing)

  return { root, leftHalf, rightHalf, crackRing }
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

    // 4. Spawn selectable whole split-capable eggs resting neatly inside the front tray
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
      const dRad = 0.08 + (i % 2) * 0.14
      this.eggs.push({
        idx: i,
        root: built.root,
        leftHalf: built.leftHalf,
        rightHalf: built.rightHalf,
        crackRing: built.crackRing,
        home: built.root.position.clone(),
        state: 'tray',
        stateTimer: 0,
        crackTarget: new THREE.Vector3(),
        pourStart: new THREE.Vector3(),
        pourOver: new THREE.Vector3(),
        discardTarget: new THREE.Vector3(
          this.discardCenter.x + Math.cos(dAng) * dRad,
          0.11,
          this.discardCenter.z + Math.sin(dAng) * dRad,
        ),
        discardTilt: new THREE.Euler(0.32 + (i % 2) * 0.18, dAng, (i % 2 === 0 ? 1 : -1) * 0.44),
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

    // Slightly lift smoothly while dragging so egg clears tray and kisses bowl rim cleanly
    const targetY = this.nearRim ? this.opts.bowlTopY + 0.08 : this.opts.bowlTopY + 0.42
    egg.root.position.set(
      THREE.MathUtils.lerp(egg.root.position.x, tx, 0.55),
      THREE.MathUtils.lerp(egg.root.position.y, targetY, 0.35),
      THREE.MathUtils.lerp(egg.root.position.z, tz, 0.55),
    )

    // Auto-crack when the player firmly taps/swipes onto the bowl rim sweet spot!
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
      // Mid-air or far from rim -> gracefully return to tray! (No mid-air cracking!)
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

    // Snap contact precisely onto the nearest point of the bowl's outer rim torus!
    const dx = egg.root.position.x - this.opts.bowlCenter.x
    const dz = egg.root.position.z - this.opts.bowlCenter.z
    const ang = Math.hypot(dx, dz) > 0.01 ? Math.atan2(dz, dx) : 0
    egg.crackTarget.set(
      this.opts.bowlCenter.x + Math.cos(ang) * this.opts.bowlOuterRadius,
      this.opts.bowlTopY + 0.02,
      this.opts.bowlCenter.z + Math.sin(ang) * this.opts.bowlOuterRadius,
    )
    egg.root.position.copy(egg.crackTarget)
    egg.crackRing.visible = true

    // Spread poured yolks slightly inside the bowl so none overlap on the exact center pixel
    const spreadAng = egg.idx * 2.1 + 0.4
    const spreadR = this.opts.count === 1 ? 0 : Math.min(0.42, this.opts.bowlInnerRadius * 0.34)
    egg.pourOver.set(
      this.opts.bowlCenter.x + Math.cos(spreadAng) * spreadR,
      this.opts.bowlTopY + 0.56,
      this.opts.bowlCenter.z + Math.sin(spreadAng) * spreadR,
    )

    sfx.eggCrack()
    this.opts.onTrauma?.(0.18)

    // Emit 3 tiny eggshell fragments that fall and rest flush on the counter
    this.opts.crumbPool.spawn({
      origin: egg.crackTarget.clone().add(new THREE.Vector3(0, 0.06, 0)),
      color: '#f2e8d7',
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
    if (instant) {
      egg.state = 'discarded'
      egg.crackRing.visible = false
      egg.leftHalf.position.set(-0.08, 0.16, 0)
      egg.rightHalf.position.set(0.08, 0.16, 0)
      egg.leftHalf.rotation.z = 0.72
      egg.rightHalf.rotation.z = -0.72
      egg.root.position.copy(egg.discardTarget)
      egg.root.rotation.copy(egg.discardTilt)
      groundObjectToY(egg.root, 0.075, 0.004)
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

    // Subtle pulsing rim guide while dragging an egg
    const targetOpacity = this.draggingEgg ? (this.nearRim ? 0.85 : 0.42 + Math.sin(this.clock * 7) * 0.14) : 0
    this.rimGuideMat.opacity = THREE.MathUtils.lerp(this.rimGuideMat.opacity, targetOpacity, Math.min(1, dt * 12))
    this.rimGuideMat.color.set(this.nearRim ? '#ff9d3b' : '#f0c27d')

    for (const egg of this.eggs) {
      // Gentle living micro-bob on tray eggs
      if (egg.state === 'tray') {
        egg.root.position.y = egg.home.y + Math.sin(this.clock * 2.4 + egg.idx * 1.1) * 0.012
      } else if (egg.state === 'cracking') {
        // Brief ~180ms Cooking Mama rim-tap recoil dip + hitstop!
        egg.stateTimer += dt
        const p = Math.min(1, egg.stateTimer / 0.18)
        const dip = Math.sin(p * Math.PI) * 0.1
        egg.root.position.y = egg.crackTarget.y - dip
        egg.root.rotation.z = Math.sin(p * Math.PI) * 0.24
        if (egg.stateTimer >= 0.18) {
          egg.state = 'pouring'
          egg.stateTimer = 0
          egg.pourStart.copy(egg.root.position)
        }
      } else if (egg.state === 'pouring') {
        egg.stateTimer += dt
        const p = Math.min(1, egg.stateTimer / 0.48)
        const arc = Math.sin(Math.min(1, p * 1.7) * Math.PI) * 0.28
        const moveT = Math.min(1, p * 1.65)
        egg.root.position.lerpVectors(egg.pourStart, egg.pourOver, moveT)
        egg.root.position.y += arc
        egg.root.rotation.z = THREE.MathUtils.lerp(0.24, 0, moveT)

        // Separate shell halves smoothly to drop the yolk + egg white cleanly
        const splitP = THREE.MathUtils.clamp((p - 0.35) / 0.5, 0, 1)
        const ease = 1 - Math.pow(1 - splitP, 2)
        egg.leftHalf.position.x = -ease * 0.15
        egg.rightHalf.position.x = ease * 0.15
        egg.leftHalf.rotation.z = ease * 0.56
        egg.rightHalf.rotation.z = -ease * 0.56

        if (p >= 0.46 && !egg.droppedContent) {
          this.finishEggPour(egg, false)
        }
        if (p >= 1) {
          egg.state = 'disposing'
          egg.stateTimer = 0
          egg.pourStart.copy(egg.root.position)
          egg.crackRing.visible = false
        }
      } else if (egg.state === 'disposing') {
        egg.stateTimer += dt
        const p = Math.min(1, egg.stateTimer / 0.46)
        const ease = 1 - Math.pow(1 - p, 2.2)
        egg.root.position.lerpVectors(egg.pourStart, egg.discardTarget, ease)
        egg.root.position.y += Math.sin(p * Math.PI) * 0.72
        egg.root.rotation.x = THREE.MathUtils.lerp(0, egg.discardTilt.x, ease)
        egg.root.rotation.y = THREE.MathUtils.lerp(0, egg.discardTilt.y, ease)
        egg.root.rotation.z = THREE.MathUtils.lerp(0, egg.discardTilt.z, ease)
        if (p >= 1) {
          egg.state = 'discarded'
          egg.root.position.copy(egg.discardTarget)
          egg.root.rotation.copy(egg.discardTilt)
          groundObjectToY(egg.root, 0.075, 0.004)
          sfx.clink()
          this.completedCount++
          this.opts.onProgress?.(this.completedCount, this.eggs.length)
          if (this.completedCount >= this.eggs.length && !this.finished) {
            this.finished = true
            this.opts.onComplete?.()
          }
        }
      }

      // Update falling glossy yolk + egg white inside bowl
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

/** Convenience helper so stageController can verify rim distance color hints if desired. */
export const EGG_TRAY_DEFAULT_COLOR = toy('#f5f1e8', { rough: 0.55 })
