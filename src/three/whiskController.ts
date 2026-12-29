import * as THREE from 'three'
import { sfx } from '../audio/soundEngine'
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
  liquidSurfaceY: number
  isWhisk: boolean
  palette: WhiskMixPalette
  onProgress?: (circlesDone: number, requiredCircles: number) => void
  onComplete?: () => void
  onTrauma?: (amount: number) => void
}

/**
 * Submerged Whisking / Stirring Controller (`WhiskController`):
 * - Tool rests completely flat beside the right side of the mixing bowl until clicked.
 * - Click-to-grab gate (never follows the cursor before explicit click!). Supports
 *   both click-then-move and click-drag stirring effortlessly.
 * - When grabbed, the wire balloon whisk tilts at a natural wrist angle with its wires
 *   physically submerged below `liquidSurfaceY` and above `bowlBottomY`, strictly clamped
 *   inside `bowlInnerRadius - whiskHeadRadius - wallPadding` so wires never pierce walls.
 * - Randomized 3–5 full circular rotations (`3 + Math.random() * 2`) tracked by cumulative
 *   angular sweep (`Δθ`), ignoring back-and-forth noise.
 * - Drives a deformable swirling liquid surface with wake cresting behind the whisk and
 *   continuously blends a dynamic 256×256 CanvasTexture from unmixed yolk/milk streaks
 *   into a velvety uniform custard/sauce!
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

  // Randomized 3 to 5 full rotations!
  private readonly requiredCirclesFloat: number
  private readonly requiredCirclesInt: number
  private angleAccum = 0
  private lastAngle = 0
  private hasLastAngle = false
  private lastReported = 0

  // Kinematics & swirl wave simulation
  private toolX = 0
  private toolZ = 0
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

  // Deformable liquid volume + unmixed-to-mixed dynamic CanvasTexture
  private liquidMesh: THREE.Mesh
  private basePos: Float32Array
  private liquidBottomY: number
  private liquidTopY: number
  private mixCanvas: HTMLCanvasElement
  private mixCtx: CanvasRenderingContext2D
  private mixTex: THREE.CanvasTexture
  private lastMixPainted = -1

  constructor(opts: WhiskControllerOptions) {
    this.opts = opts
    this.requiredCirclesFloat = 3 + Math.random() * 2
    this.requiredCirclesInt = Math.ceil(this.requiredCirclesFloat)

    // Whisk head radius ≈ 0.22; wall padding ≈ 0.14 so wires never clip ceramic bowl wall!
    this.maxOrbitR = Math.max(0.22, opts.bowlInnerRadius - 0.22 - 0.14)
    // Wire balloon bottom in buildWhisk() is ~ -0.04; keep cleanly above bowlBottomY & below surface
    this.submergedY = Math.max(opts.bowlBottomY + 0.08, opts.liquidSurfaceY - 0.24)

    // 1. Dynamic 256×256 unmixed-streaks → uniform velvety CanvasTexture
    this.mixCanvas = document.createElement('canvas')
    this.mixCanvas.width = 256
    this.mixCanvas.height = 256
    this.mixCtx = this.mixCanvas.getContext('2d')!
    this.mixTex = new THREE.CanvasTexture(this.mixCanvas)
    this.mixTex.colorSpace = THREE.SRGBColorSpace
    this.paintMixTexture(0, 0)

    // 2. Subdivided deformable liquid volume replacing static stage vesselLiquid (zero z-fighting!)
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
      map: this.mixTex,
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

    // 3. Whisk / wooden spoon parked flat beside the right side of the mixing bowl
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

    const prevX = this.toolX
    const prevZ = this.toolZ
    this.toolX = THREE.MathUtils.lerp(this.toolX, tx, 0.56)
    this.toolZ = THREE.MathUtils.lerp(this.toolZ, tz, 0.56)

    const mvX = this.toolX - prevX
    const mvZ = this.toolZ - prevZ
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

    // Velocity-scaled wet whisking Foley swish
    if (speed > 0.022 && this.whiskSfxTimer <= 0) {
      this.whiskSfxTimer = 0.095
      sfx.whiskSwish(Math.min(1, speed * 9.5))
    }
  }

  public releasePointer() {
    // Allow click-then-move stirring cleanly; reset angle jump anchor on pointer up
    this.hasLastAngle = false
  }

  public autoComplete() {
    if (this.finished) return
    this.angleAccum = this.requiredCirclesFloat * Math.PI * 2
    this.lastReported = this.requiredCirclesInt
    this.paintMixTexture(1, this.wavePhase)
    this.opts.onProgress?.(this.requiredCirclesInt, this.requiredCirclesInt)
    this.finish()
  }

  private finish() {
    if (this.finished) return
    this.finished = true
    this.grabbed = false
    this.hovered = false
    this.paintMixTexture(1, this.wavePhase)
    this.opts.onComplete?.()
  }

  private paintMixTexture(mixFrac: number, swirlAngle: number) {
    const ctx = this.mixCtx
    const S = 256
    const cx = S * 0.5
    const cy = S * 0.5
    const p = Math.max(0, Math.min(1, mixFrac))

    const baseCol = new THREE.Color(this.opts.palette.unmixedBase).lerp(
      new THREE.Color(this.opts.palette.mixedUniform),
      p,
    )
    ctx.fillStyle = `#${baseCol.getHexString()}`
    ctx.fillRect(0, 0, S, S)

    // Unmixed ribbons (egg yolk + milk swirls + subtle foam flecks) fade smoothly into uniform custard!
    const streakAlpha = Math.pow(1 - p, 1.35)
    if (streakAlpha > 0.02) {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(swirlAngle * 0.45)

      ctx.lineCap = 'round'
      // Rich yolk / amber ribbons
      ctx.strokeStyle = this.opts.palette.streakA
      ctx.globalAlpha = streakAlpha * 0.82
      for (let i = 0; i < 6; i++) {
        ctx.lineWidth = 10 + (i % 3) * 6
        ctx.beginPath()
        for (let t = 0; t <= 22; t++) {
          const u = t / 22
          const ang = (i / 6) * Math.PI * 2 + u * 2.4 + p * 3.8
          const rad = 14 + u * 94
          const px = Math.cos(ang) * rad
          const py = Math.sin(ang) * rad
          if (t === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()
      }

      // Creamy pale milk swirls
      ctx.strokeStyle = this.opts.palette.streakB
      ctx.globalAlpha = streakAlpha * 0.72
      for (let i = 0; i < 5; i++) {
        ctx.lineWidth = 8 + (i % 2) * 5
        ctx.beginPath()
        for (let t = 0; t <= 18; t++) {
          const u = t / 18
          const ang = (i / 5) * Math.PI * 2 + 0.55 + u * 2.1 + p * 4.4
          const rad = 20 + u * 86
          const px = Math.cos(ang) * rad
          const py = Math.sin(ang) * rad
          if (t === 0) ctx.moveTo(px, py)
          else ctx.lineTo(px, py)
        }
        ctx.stroke()
      }
      ctx.restore()
    }

    // Subtle velvety micro-bubbles near the rim (feel alive even after mixing!)
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + swirlAngle * 0.2
      const r = 74 + ((i * 19) % 34)
      ctx.beginPath()
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2 + (i % 3), 0, Math.PI * 2)
      ctx.fill()
    }

    this.mixTex.needsUpdate = true
  }

  public update(dt: number) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05)
    this.whiskSfxTimer = Math.max(0, this.whiskSfxTimer - safeDt)
    this.clinkCooldown = Math.max(0, this.clinkCooldown - safeDt)
    this.wavePhase += safeDt * (2.6 + this.swirlEnergy * 6.5) * this.swirlDir
    this.swirlEnergy = Math.max(0, this.swirlEnergy - safeDt * 0.72)

    // Smooth whisk pose (submerged inside liquid when grabbed, resting flat beside bowl otherwise)
    if (this.grabbed && !this.finished) {
      this.tool.position.x = THREE.MathUtils.lerp(this.tool.position.x, this.toolX, 0.45)
      this.tool.position.y = THREE.MathUtils.lerp(this.tool.position.y, this.submergedY, 0.35)
      this.tool.position.z = THREE.MathUtils.lerp(this.tool.position.z, this.toolZ, 0.45)
      this.tool.rotation.x = THREE.MathUtils.lerp(this.tool.rotation.x, this.tiltX, 0.25)
      this.tool.rotation.y = THREE.MathUtils.lerp(this.tool.rotation.y, this.wavePhase * 0.14, 0.15)
      this.tool.rotation.z = THREE.MathUtils.lerp(this.tool.rotation.z, this.tiltZ, 0.25)
      this.tiltX = THREE.MathUtils.lerp(this.tiltX, 0.14, safeDt * 5)
      this.tiltZ = THREE.MathUtils.lerp(this.tiltZ, -0.16, safeDt * 5)
    } else {
      const targetY = this.restPos.y + (this.hovered ? 0.08 : 0)
      this.tool.position.x = THREE.MathUtils.lerp(this.tool.position.x, this.restPos.x, safeDt * 8)
      this.tool.position.y = THREE.MathUtils.lerp(this.tool.position.y, targetY, safeDt * 10)
      this.tool.position.z = THREE.MathUtils.lerp(this.tool.position.z, this.restPos.z, safeDt * 8)
      this.tool.rotation.x = THREE.MathUtils.lerp(this.tool.rotation.x, this.restRot.x, safeDt * 8)
      this.tool.rotation.y = THREE.MathUtils.lerp(this.tool.rotation.y, this.restRot.y, safeDt * 8)
      this.tool.rotation.z = THREE.MathUtils.lerp(this.tool.rotation.z, this.restRot.z, safeDt * 8)
    }

    // Repaint dynamic CanvasTexture smoothly as the batter swirls from streaky → velvety uniform
    const mixFrac = Math.min(1, this.angleAccum / (this.requiredCirclesFloat * Math.PI * 2))
    if (this.swirlEnergy > 0.05 || Math.abs(mixFrac - this.lastMixPainted) > 0.012 || this.lastMixPainted < 0) {
      this.lastMixPainted = mixFrac
      this.paintMixTexture(mixFrac, this.wavePhase)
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
          Math.sin(ang * 2 - this.wavePhase * 1.45 + radial * 4.5) * (0.008 + this.swirlEnergy * 0.042)
        const ripple = Math.sin(radial * 12 - this.wavePhase * 2.1) * (0.005 + this.swirlEnergy * 0.022)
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
    this.mixTex.dispose()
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
