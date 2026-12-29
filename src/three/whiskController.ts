import * as THREE from 'three'
import { sfx } from '../audio/soundEngine'
import type { BowlMixtureState } from './bowlMixtureState'
import { groundObjectToY } from './grounding'
import { buildWhisk, buildWoodenSpoon } from './ingredients'

export interface WhiskMixPalette {
  unmixedBase: string
  streakA: string
  streakB: string
  mixedUniform: string
}

export interface WhiskControllerOptions {
  bowlCenter: THREE.Vector3
  bowlInnerRadius: number
  bowlOuterRadius: number
  bowlBottomY: number
  bowlTopY?: number
  liquidSurfaceY: number
  isWhisk: boolean
  palette: WhiskMixPalette
  /** Optional persistent cumulative bowl mixture buffer (eliminates pop-in swirl!). */
  bowlMixture?: BowlMixtureState
  onProgress?: (circlesDone: number, requiredCircles: number) => void
  onComplete?: () => void
  onTrauma?: (amount: number) => void
}

/**
 * Submerged Whisking / Stirring Controller (`WhiskController`):
 * - Tool rests completely flat beside the right side of the mixing bowl until clicked.
 * - Click-to-grab gate (never follows the cursor before explicit click!). Supports
 *   both click-then-move and click-drag stirring effortlessly.
 * - When `bowlMixture` is passed, attaches and advects the EXACT cumulative live
 *   offscreen buffer accumulated from prior egg-cracking & milk-pouring steps —
 *   physically breaking intact 3D yolk domes and swirling real milk pools together
 *   with ZERO pop-in spiral texture!
 * - Randomized 3–5 full circular rotations (`3 + Math.random() * 2`), velocity-scaled
 *   whisking Foley audio, and subtle rim clinks when grazing the inner bowl wall.
 */
export class WhiskController {
  public readonly group = new THREE.Group()
  private opts: WhiskControllerOptions
  private tool: THREE.Group
  private restPos = new THREE.Vector3()
  private restRot = new THREE.Euler(Math.PI / 2, 0, -0.18)

  private grabbed = false
  private hovered = false
  private finished = false

  private readonly requiredCirclesFloat: number
  private readonly requiredCirclesInt: number
  private angleAccum = 0
  private lastAngle = 0
  private hasLastAngle = false
  private lastReported = 0

  private toolX = 0
  private toolZ = 0
  private prevToolX = 0
  private prevToolZ = 0
  private velX = 0
  private velZ = 0
  private swirlEnergy = 0
  private swirlDir = 1
  private wavePhase = 0
  private tiltX = 0
  private tiltZ = 0
  private whiskSfxTimer = 0
  private clinkCooldown = 0
  private readonly maxOrbitR: number
  private readonly submergedY: number

  private liquidMesh: THREE.Mesh
  private basePos: Float32Array
  private liquidBottomY: number
  private liquidTopY: number
  private bowlMixture?: BowlMixtureState

  // Fallback canvas used only when no persistent BowlMixtureState is attached
  private fallbackTex?: THREE.CanvasTexture
  private fallbackCanvas?: HTMLCanvasElement
  private fallbackCtx?: CanvasRenderingContext2D

  constructor(opts: WhiskControllerOptions) {
    this.opts = opts
    this.bowlMixture = opts.bowlMixture
    this.requiredCirclesFloat = 3 + Math.random() * 2
    this.requiredCirclesInt = Math.ceil(this.requiredCirclesFloat)

    this.maxOrbitR = Math.max(0.22, opts.bowlInnerRadius - 0.22 - 0.14)

    if (this.bowlMixture) {
      // Seed organic pools ONLY if the player skipped/jumped directly into mixing with an empty bowl
      this.bowlMixture.targetMixedColor = opts.palette.mixedUniform
      this.bowlMixture.seedOrganicPoolsIfEmpty(
        opts.palette.unmixedBase,
        opts.palette.streakA,
        opts.palette.streakB,
      )
      const attached = this.bowlMixture.attachToBowl(
        this.group,
        opts.bowlCenter,
        opts.bowlInnerRadius,
        opts.bowlBottomY,
        opts.bowlTopY ?? Math.max(opts.liquidSurfaceY + 0.16, opts.bowlBottomY + 0.72),
      )
      this.liquidMesh = attached.liquidMesh
      this.basePos = attached.basePos
      this.liquidBottomY = attached.liquidBottomY
      this.liquidTopY = attached.liquidTopY
      this.submergedY = Math.max(opts.bowlBottomY + 0.08, attached.surfaceY - 0.24)
    } else {
      this.submergedY = Math.max(opts.bowlBottomY + 0.08, opts.liquidSurfaceY - 0.24)
      const fc = document.createElement('canvas')
      fc.width = 256
      fc.height = 256
      const fctx = fc.getContext('2d')!
      fctx.fillStyle = opts.palette.unmixedBase
      fctx.fillRect(0, 0, 256, 256)
      this.fallbackCanvas = fc
      this.fallbackCtx = fctx
      this.fallbackTex = new THREE.CanvasTexture(fc)
      this.fallbackTex.colorSpace = THREE.SRGBColorSpace

      const liqH = Math.max(0.14, opts.liquidSurfaceY - opts.bowlBottomY)
      this.liquidBottomY = 0
      this.liquidTopY = liqH
      const liqGeo = new THREE.CylinderGeometry(
        opts.bowlInnerRadius * 0.96,
        opts.bowlInnerRadius * 0.84,
        liqH,
        36,
        8,
      )
      liqGeo.translate(0, liqH * 0.5, 0)
      this.basePos = new Float32Array((liqGeo.attributes.position as THREE.BufferAttribute).array)
      const liqMat = new THREE.MeshPhysicalMaterial({
        map: this.fallbackTex,
        roughness: opts.isWhisk ? 0.26 : 0.34,
        metalness: 0,
        clearcoat: opts.isWhisk ? 0.42 : 0.28,
        clearcoatRoughness: 0.18,
        envMapIntensity: 0.48,
      })
      this.liquidMesh = new THREE.Mesh(liqGeo, liqMat)
      this.liquidMesh.position.set(opts.bowlCenter.x, opts.bowlBottomY, opts.bowlCenter.z)
      this.liquidMesh.receiveShadow = true
      this.group.add(this.liquidMesh)
    }

    // Whisk / wooden spoon parked flat beside the right side of the mixing bowl
    this.tool = opts.isWhisk ? buildWhisk() : buildWoodenSpoon(false)
    this.restPos.set(
      opts.bowlCenter.x + opts.bowlOuterRadius + 0.88,
      0.16,
      opts.bowlCenter.z + 0.08,
    )
    this.tool.position.copy(this.restPos)
    this.tool.rotation.copy(this.restRot)
    this.group.add(this.tool)
    groundObjectToY(this.tool, 0.004, 0.002)
    this.restPos.y = this.tool.position.y

    this.toolX = opts.bowlCenter.x + 0.24
    this.toolZ = opts.bowlCenter.z
    this.prevToolX = this.toolX
    this.prevToolZ = this.toolZ
  }

  public getProgress(): { done: number; target: number } {
    return { done: this.lastReported, target: this.requiredCirclesInt }
  }

  public isGrabbed(): boolean {
    return this.grabbed
  }

  public checkHover(raycaster: THREE.Raycaster): boolean {
    if (this.grabbed || this.finished) {
      this.hovered = false
      return false
    }
    const hits = raycaster.intersectObject(this.tool, true)
    this.hovered = hits.length > 0
    return this.hovered
  }

  public tryGrab(raycaster: THREE.Raycaster): boolean {
    if (this.finished) return false
    if (this.grabbed) return true
    const hits = raycaster.intersectObject(this.tool, true)
    if (hits.length === 0) return false
    this.grabbed = true
    this.hovered = false
    this.hasLastAngle = false
    sfx.clink()
    this.opts.onTrauma?.(0.05)
    return true
  }

  public movePointerTo(worldPt: THREE.Vector3) {
    if (!this.grabbed || this.finished) return
    const dxCenter = worldPt.x - this.opts.bowlCenter.x
    const dzCenter = worldPt.z - this.opts.bowlCenter.z
    const dist = Math.hypot(dxCenter, dzCenter)

    let tx = worldPt.x
    let tz = worldPt.z
    let hitWall = false
    if (dist > this.maxOrbitR) {
      tx = this.opts.bowlCenter.x + (dxCenter / dist) * this.maxOrbitR
      tz = this.opts.bowlCenter.z + (dzCenter / dist) * this.maxOrbitR
      hitWall = true
    }

    this.prevToolX = this.toolX
    this.prevToolZ = this.toolZ
    this.toolX = THREE.MathUtils.lerp(this.toolX, tx, 0.56)
    this.toolZ = THREE.MathUtils.lerp(this.toolZ, tz, 0.56)

    const mvX = this.toolX - this.prevToolX
    const mvZ = this.toolZ - this.prevToolZ
    const speed = Math.hypot(mvX, mvZ)
    this.velX = mvX * 52
    this.velZ = mvZ * 52

    if (hitWall && speed > 0.03 && this.clinkCooldown <= 0) {
      this.clinkCooldown = 0.28
      sfx.rimClink()
    }

    this.tiltZ = THREE.MathUtils.clamp(-mvX * 1.45 - 0.16, -0.42, 0.34)
    this.tiltX = THREE.MathUtils.clamp(mvZ * 1.45 + 0.14, -0.34, 0.42)
    this.swirlEnergy = Math.min(1, this.swirlEnergy + speed * 4.5)

    // Track cumulative circular angular sweep around the bowl center (ignores jitter!)
    const orbitR = Math.hypot(this.toolX - this.opts.bowlCenter.x, this.toolZ - this.opts.bowlCenter.z)
    if (orbitR > 0.16) {
      const ang = Math.atan2(this.toolZ - this.opts.bowlCenter.z, this.toolX - this.opts.bowlCenter.x)
      if (this.hasLastAngle) {
        let delta = ang - this.lastAngle
        if (delta > Math.PI) delta -= Math.PI * 2
        if (delta < -Math.PI) delta += Math.PI * 2
        const absD = Math.abs(delta)
        if (absD > 0.012 && absD < 1.25) {
          this.swirlDir = delta >= 0 ? 1 : -1
          this.angleAccum += absD
          const frac = Math.min(1, this.angleAccum / (this.requiredCirclesFloat * Math.PI * 2))
          const stepDone = Math.min(this.requiredCirclesInt, Math.floor(frac * this.requiredCirclesInt + 0.001))
          if (stepDone > this.lastReported) {
            this.lastReported = stepDone
            this.opts.onProgress?.(stepDone, this.requiredCirclesInt)
          }
          if (this.angleAccum >= this.requiredCirclesFloat * Math.PI * 2) {
            this.finish()
          }
        }
      }
      this.lastAngle = ang
      this.hasLastAngle = true
    }

    if (speed > 0.022 && this.whiskSfxTimer <= 0) {
      this.whiskSfxTimer = 0.095
      sfx.whiskSwish(Math.min(1, speed * 9.5))
    }
  }

  public releasePointer() {
    this.hasLastAngle = false
  }

  public autoComplete() {
    if (this.finished) return
    this.angleAccum = this.requiredCirclesFloat * Math.PI * 2
    this.lastReported = this.requiredCirclesInt
    this.bowlMixture?.finalizeUniform()
    this.opts.onProgress?.(this.requiredCirclesInt, this.requiredCirclesInt)
    this.finish()
  }

  private finish() {
    if (this.finished) return
    this.finished = true
    this.grabbed = false
    this.hovered = false
    this.bowlMixture?.finalizeUniform()
    this.opts.onComplete?.()
  }

  public update(dt: number) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05)
    this.whiskSfxTimer = Math.max(0, this.whiskSfxTimer - safeDt)
    this.clinkCooldown = Math.max(0, this.clinkCooldown - safeDt)
    this.wavePhase += safeDt * (2.6 + this.swirlEnergy * 6.5) * this.swirlDir
    this.swirlEnergy = Math.max(0, this.swirlEnergy - safeDt * 0.72)

    if (this.grabbed && !this.finished) {
      this.tool.position.x = THREE.MathUtils.lerp(this.tool.position.x, this.toolX, 0.45)
      this.tool.position.y = THREE.MathUtils.lerp(this.tool.position.y, this.submergedY, 0.35)
      this.tool.position.z = THREE.MathUtils.lerp(this.tool.position.z, this.toolZ, 0.45)
      this.tool.rotation.x = THREE.MathUtils.lerp(this.tool.rotation.x, this.tiltX, 0.25)
      this.tool.rotation.y = THREE.MathUtils.lerp(this.tool.rotation.y, this.wavePhase * 0.14, 0.15)
      this.tool.rotation.z = THREE.MathUtils.lerp(this.tool.rotation.z, this.tiltZ, 0.25)
      this.tiltX = THREE.MathUtils.lerp(this.tiltX, 0.14, safeDt * 5)
      this.tiltZ = THREE.MathUtils.lerp(this.tiltZ, -0.16, safeDt * 5)

      const mixFrac = Math.min(1, this.angleAccum / (this.requiredCirclesFloat * Math.PI * 2))
      const speedMag = Math.hypot(this.velX, this.velZ) * safeDt
      if (this.bowlMixture && speedMag > 0.003) {
        this.bowlMixture.advectWithWhisk(
          this.tool.position.x - this.opts.bowlCenter.x,
          this.tool.position.z - this.opts.bowlCenter.z,
          this.prevToolX - this.opts.bowlCenter.x,
          this.prevToolZ - this.opts.bowlCenter.z,
          this.swirlDir,
          speedMag,
          mixFrac,
          safeDt,
        )
      } else if (this.fallbackCtx && this.fallbackTex && this.fallbackCanvas) {
        const c = new THREE.Color(this.opts.palette.unmixedBase).lerp(
          new THREE.Color(this.opts.palette.mixedUniform),
          mixFrac,
        )
        this.fallbackCtx.fillStyle = `#${c.getHexString()}`
        this.fallbackCtx.fillRect(0, 0, 256, 256)
        this.fallbackTex.needsUpdate = true
      }
    } else {
      const targetY = this.restPos.y + (this.hovered ? 0.08 : 0)
      this.tool.position.x = THREE.MathUtils.lerp(this.tool.position.x, this.restPos.x, safeDt * 8)
      this.tool.position.y = THREE.MathUtils.lerp(this.tool.position.y, targetY, safeDt * 10)
      this.tool.position.z = THREE.MathUtils.lerp(this.tool.position.z, this.restPos.z, safeDt * 8)
      this.tool.rotation.x = THREE.MathUtils.lerp(this.tool.rotation.x, this.restRot.x, safeDt * 8)
      this.tool.rotation.y = THREE.MathUtils.lerp(this.tool.rotation.y, this.restRot.y, safeDt * 8)
      this.tool.rotation.z = THREE.MathUtils.lerp(this.tool.rotation.z, this.restRot.z, safeDt * 8)
    }

    // Deform liquid surface with swirl waves + localized cresting wake behind the whisk wires!
    const pos = this.liquidMesh.geometry.attributes.position as THREE.BufferAttribute
    const base = this.basePos
    const spanY = Math.max(0.05, this.liquidTopY - this.liquidBottomY)
    const wxLocal = this.tool.position.x - this.opts.bowlCenter.x
    const wzLocal = this.tool.position.z - this.opts.bowlCenter.z
    const speedMag = Math.min(1.5, Math.hypot(this.velX, this.velZ) * 0.25)

    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3]
      const by = base[i * 3 + 1]
      const bz = base[i * 3 + 2]
      const fy = THREE.MathUtils.clamp((by - this.liquidBottomY) / spanY, 0, 1)
      const topW = fy * fy
      if (topW > 0.01) {
        const radial = Math.hypot(bx, bz)
        const ang = Math.atan2(bz, bx)
        const swirl =
          Math.sin(ang * 2 - this.wavePhase * 1.45 + radial * 4.5) * (0.006 + this.swirlEnergy * 0.042)
        const ripple = Math.sin(radial * 12 - this.wavePhase * 2.1) * (0.004 + this.swirlEnergy * 0.022)
        let wake = 0
        if (this.grabbed && !this.finished) {
          const dW = Math.hypot(bx - wxLocal, bz - wzLocal)
          wake = Math.exp(-dW * dW * 12) * -0.042 + Math.exp(-Math.pow(dW - 0.26, 2) * 18) * (0.02 + speedMag * 0.03)
        }
        pos.setY(i, by + (swirl + ripple + wake) * topW)
      }
    }
    pos.needsUpdate = true
    this.liquidMesh.geometry.computeVertexNormals()
    this.velX *= 0.85
    this.velZ *= 0.85
  }

  public dispose() {
    this.bowlMixture?.detachMount()
    this.fallbackTex?.dispose()
    this.group.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh
        if (m !== this.liquidMesh || !this.bowlMixture) {
          m.geometry?.dispose()
        }
        if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose())
        else m.material?.dispose()
      }
    })
  }
}
