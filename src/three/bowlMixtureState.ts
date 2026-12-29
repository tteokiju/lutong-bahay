import * as THREE from 'three'

export interface IntactYolkEntry {
  nx: number
  nz: number
  intact: number
  mesh?: THREE.Group
}

/**
 * Persistent Cumulative Bowl Mixture Buffer (`BowlMixtureState`).
 *
 * Eliminates the sudden "pop-in swirl texture" before mixing:
 * - Starts visually empty at the beginning of a recipe's bowl prep.
 * - Accumulates every cracked egg (translucent albumen + intact golden 3D yolk domes),
 *   condensed milk ribbons, evaporated milk perimeter wash, citrus drops & powders
 *   directly into one live 256×256 offscreen `CanvasTexture` + `fillLevel`.
 * - Hands that EXACT accumulated state straight into `WhiskController`, whose wires
 *   physically burst the 3D yolks, advect the live canvas around center, smear real
 *   ribbons behind the wires, and blend smoothly into uniform velvety custard/batter.
 */
export class BowlMixtureState {
  public readonly canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private scratch: HTMLCanvasElement
  private scratchCtx: CanvasRenderingContext2D
  public readonly texture: THREE.CanvasTexture

  public fillLevel = 0
  public mixProgress = 0
  public hasContents = false
  public vesselKind: string | null = null
  public targetMixedColor = '#f5d263'
  public intactYolks: IntactYolkEntry[] = []

  // Live mounted Three.js handles (rebuilt per step cleanly, sharing the persistent texture!)
  private mountGroup: THREE.Group | null = null
  private liquidMesh: THREE.Mesh | null = null
  private liquidMat: THREE.MeshPhysicalMaterial | null = null
  private basePos: Float32Array | null = null
  private liquidBottomY = 0
  private liquidTopY = 0.25
  private bowlCenter = new THREE.Vector3()
  private bowlInnerR = 1.05
  private bowlBottomY = 0.22
  private bowlTopY = 0.94

  constructor(size = 256) {
    this.canvas = document.createElement('canvas')
    this.canvas.width = size
    this.canvas.height = size
    this.ctx = this.canvas.getContext('2d')!

    this.scratch = document.createElement('canvas')
    this.scratch.width = size
    this.scratch.height = size
    this.scratchCtx = this.scratch.getContext('2d')!

    this.texture = new THREE.CanvasTexture(this.canvas)
    this.texture.colorSpace = THREE.SRGBColorSpace
  }

  public reset(vesselKind: string | null = null, targetMixedColor = '#f5d263') {
    this.vesselKind = vesselKind
    this.targetMixedColor = targetMixedColor
    this.fillLevel = 0
    this.mixProgress = 0
    this.hasContents = false
    this.intactYolks = []
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height)
    this.texture.needsUpdate = true
    this.detachMount()
  }

  public detachMount() {
    if (this.mountGroup && this.mountGroup.parent) {
      this.mountGroup.parent.remove(this.mountGroup)
    }
    if (this.liquidMesh) {
      this.liquidMesh.geometry.dispose()
    }
    for (const y of this.intactYolks) {
      y.mesh = undefined
    }
    this.mountGroup = null
    this.liquidMesh = null
    this.liquidMat = null
    this.basePos = null
  }

  private toCanvasXY(nx: number, nz: number): [number, number] {
    const S = this.canvas.width
    const px = S * 0.5 + THREE.MathUtils.clamp(nx, -0.88, 0.88) * (S * 0.44)
    const py = S * 0.5 + THREE.MathUtils.clamp(nz, -0.88, 0.88) * (S * 0.44)
    return [px, py]
  }

  /** Deposits a cracked egg: translucent pale egg-white pool + intact golden yolk dome! */
  public depositEgg(nx: number, nz: number) {
    this.hasContents = true
    this.fillLevel = Math.min(0.7, Math.max(0.14, this.fillLevel + 0.055))
    const [cx, cy] = this.toCanvasXY(nx, nz)
    const ctx = this.ctx

    // Soft pale albumen pool
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 58)
    grad.addColorStop(0, 'rgba(246, 240, 224, 0.88)')
    grad.addColorStop(0.65, 'rgba(242, 234, 214, 0.62)')
    grad.addColorStop(1, 'rgba(242, 234, 214, 0)')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(cx, cy, 58, 0, Math.PI * 2)
    ctx.fill()

    // Golden yolk base blot painted under the 3D dome so breaking it reveals rich amber streaks
    const yg = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22)
    yg.addColorStop(0, '#f4a91a')
    yg.addColorStop(0.75, '#e89212')
    yg.addColorStop(1, 'rgba(232, 146, 18, 0)')
    ctx.fillStyle = yg
    ctx.beginPath()
    ctx.arc(cx, cy, 22, 0, Math.PI * 2)
    ctx.fill()

    this.intactYolks.push({ nx, nz, intact: 1 })
    this.texture.needsUpdate = true
    this.syncMountedFillHeight()
  }

  /**
   * Accumulates a real liquid pour stream directly at `(nx, nz)`:
   * - `thick === true` (condensed milk): dense viscous pale-ivory ribbons & puddle.
   * - `thick === false` (evap milk): thinner off-white wash spreading gently around the bowl.
   */
  public depositLiquidStream(nx: number, nz: number, colorHex: string, thick: boolean, dt: number) {
    this.hasContents = true
    this.fillLevel = Math.min(0.68, this.fillLevel + dt * (thick ? 0.14 : 0.16))
    const [cx, cy] = this.toCanvasXY(nx, nz)
    const ctx = this.ctx
    const col = new THREE.Color(colorHex)

    if (thick) {
      // Viscous thick condensed milk puddle that pools visibly where it lands
      const rad = 28 + Math.random() * 14
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad)
      g.addColorStop(0, `rgba(${Math.round(col.r * 255)}, ${Math.round(col.g * 255)}, ${Math.round(col.b * 255)}, 0.55)`)
      g.addColorStop(0.65, `rgba(${Math.round(col.r * 255)}, ${Math.round(col.g * 255)}, ${Math.round(col.b * 255)}, 0.28)`)
      g.addColorStop(1, `rgba(${Math.round(col.r * 255)}, ${Math.round(col.g * 255)}, ${Math.round(col.b * 255)}, 0)`)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, rad, 0, Math.PI * 2)
      ctx.fill()
    } else {
      // Thinner evap milk washing softly around the perimeter while letting dense pools peek through
      const S = this.canvas.width
      const rg = ctx.createRadialGradient(S * 0.5, S * 0.5, 10, S * 0.5, S * 0.5, S * 0.52)
      rg.addColorStop(0, `rgba(${Math.round(col.r * 255)}, ${Math.round(col.g * 255)}, ${Math.round(col.b * 255)}, ${Math.min(0.08, dt * 0.48)})`)
      rg.addColorStop(0.7, `rgba(${Math.round(col.r * 255)}, ${Math.round(col.g * 255)}, ${Math.round(col.b * 255)}, ${Math.min(0.16, dt * 0.95)})`)
      rg.addColorStop(1, `rgba(${Math.round(col.r * 255)}, ${Math.round(col.g * 255)}, ${Math.round(col.b * 255)}, ${Math.min(0.18, dt * 1.05)})`)
      ctx.fillStyle = rg
      ctx.fillRect(0, 0, S, S)
    }

    this.texture.needsUpdate = true
    this.syncMountedFillHeight()
  }

  /** Deposits bright citrus zest flecks & juice droplets onto the existing mixture. */
  public depositCitrusDrops(nx: number, nz: number, colorHex = '#f4de62') {
    this.hasContents = true
    const [cx, cy] = this.toCanvasXY(nx, nz)
    const ctx = this.ctx
    ctx.fillStyle = colorHex
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2
      const r = 6 + Math.random() * 28
      ctx.globalAlpha = 0.55 + Math.random() * 0.35
      ctx.beginPath()
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3 + Math.random() * 4, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    this.texture.needsUpdate = true
  }

  /** Deposits dissolving powder seasoning grains onto the live broth buffer. */
  public depositPowder(nx: number, nz: number, colorHex: string) {
    this.hasContents = true
    const [cx, cy] = this.toCanvasXY(nx, nz)
    const ctx = this.ctx
    ctx.fillStyle = colorHex
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2
      const r = Math.random() * 26
      ctx.globalAlpha = 0.38
      ctx.beginPath()
      ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.5 + Math.random() * 3.5, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    this.texture.needsUpdate = true
  }

  /**
   * Used ONLY if the user jumps into a stir/whisk step with zero prior additions.
   * Paints organic layered pools — never a fake pre-baked spiral!
   */
  public seedOrganicPoolsIfEmpty(baseHex: string, poolA: string, poolB: string) {
    if (this.hasContents) return
    this.hasContents = true
    this.fillLevel = 0.58
    const S = this.canvas.width
    const ctx = this.ctx
    ctx.fillStyle = baseHex
    ctx.fillRect(0, 0, S, S)
    for (const [ox, oy, rad, col] of [
      [-0.28, -0.18, 56, poolA],
      [0.26, 0.2, 62, poolB],
      [-0.14, 0.3, 46, poolA],
      [0.22, -0.24, 48, poolB],
    ] as const) {
      const [cx, cy] = this.toCanvasXY(ox, oy)
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad)
      g.addColorStop(0, col)
      g.addColorStop(1, 'rgba(255,255,255,0)')
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(cx, cy, rad, 0, Math.PI * 2)
      ctx.fill()
    }
    this.texture.needsUpdate = true
  }

  /**
   * Mounts the live cumulative liquid volume + any still-intact 3D golden yolk domes
   * onto `parent` for the current step's bowl.
   */
  public attachToBowl(
    parent: THREE.Object3D,
    bowlCenter: THREE.Vector3,
    bowlInnerR: number,
    bowlBottomY: number,
    bowlTopY: number,
  ): { liquidMesh: THREE.Mesh; basePos: Float32Array; liquidBottomY: number; liquidTopY: number; surfaceY: number } {
    this.detachMount()
    this.bowlCenter.copy(bowlCenter)
    this.bowlInnerR = bowlInnerR
    this.bowlBottomY = bowlBottomY
    this.bowlTopY = bowlTopY

    const mg = new THREE.Group()
    mg.name = 'bowl_mixture_mount'
    parent.add(mg)
    this.mountGroup = mg

    const effectiveLevel = Math.max(0.14, this.fillLevel)
    const liqH = Math.max(0.1, (bowlTopY - bowlBottomY) * effectiveLevel)
    const geo = new THREE.CylinderGeometry(bowlInnerR * 0.96, bowlInnerR * 0.84, liqH, 36, 8)
    geo.translate(0, liqH * 0.5, 0)
    this.basePos = new Float32Array((geo.attributes.position as THREE.BufferAttribute).array)
    this.liquidBottomY = 0
    this.liquidTopY = liqH

    const mat = new THREE.MeshPhysicalMaterial({
      map: this.texture,
      color: '#ffffff',
      roughness: THREE.MathUtils.lerp(0.22, 0.3, this.mixProgress),
      metalness: 0,
      clearcoat: THREE.MathUtils.lerp(0.45, 0.32, this.mixProgress),
      clearcoatRoughness: 0.18,
      // Stay transparent so unwritten canvas regions reveal the clean white ceramic bowl
      // instead of rendering as a dark charcoal circle around egg whites!
      transparent: true,
      opacity: this.hasContents ? 1 : 0,
      depthWrite: false,
      envMapIntensity: 0.45,
    })
    const liq = new THREE.Mesh(geo, mat)
    liq.position.set(bowlCenter.x, bowlBottomY, bowlCenter.z)
    liq.receiveShadow = true
    liq.visible = this.hasContents
    mg.add(liq)

    this.liquidMesh = liq
    this.liquidMat = mat

    // Mount glossy 3D intact yolk domes floating cleanly on top of the live liquid surface!
    const surfY = bowlBottomY + liqH
    const yolkMat = new THREE.MeshPhysicalMaterial({
      color: '#f2a418',
      roughness: 0.14,
      metalness: 0,
      clearcoat: 0.82,
      clearcoatRoughness: 0.1,
      envMapIntensity: 0.55,
    })
    for (const yEntry of this.intactYolks) {
      if (yEntry.intact <= 0.05) continue
      const yg = new THREE.Group()
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.155, 22, 16), yolkMat)
      dome.scale.set(1, 0.56, 1)
      dome.position.y = 0.035
      yg.add(dome)
      yg.position.set(
        bowlCenter.x + yEntry.nx * (bowlInnerR * 0.72),
        surfY - 0.012,
        bowlCenter.z + yEntry.nz * (bowlInnerR * 0.72),
      )
      yg.scale.set(1 + (1 - yEntry.intact) * 0.5, yEntry.intact, 1 + (1 - yEntry.intact) * 0.5)
      mg.add(yg)
      yEntry.mesh = yg
    }

    return {
      liquidMesh: liq,
      basePos: this.basePos,
      liquidBottomY: this.liquidBottomY,
      liquidTopY: this.liquidTopY,
      surfaceY: surfY,
    }
  }

  public getSurfaceY(): number {
    return this.bowlBottomY + Math.max(0.14, this.fillLevel) * (this.bowlTopY - this.bowlBottomY)
  }

  private syncMountedFillHeight() {
    if (!this.liquidMesh || !this.liquidMat) return
    this.liquidMesh.visible = this.hasContents
    if (this.hasContents) {
      // Keep transparent=true so alpha=0 canvas pixels never show dark RGB underneath egg whites!
      this.liquidMat.transparent = true
      this.liquidMat.opacity = 1
      this.liquidMat.depthWrite = this.fillLevel > 0.36
    }
    const baseH = Math.max(0.1, this.liquidTopY)
    const targetH = Math.max(0.1, (this.bowlTopY - this.bowlBottomY) * Math.max(0.14, this.fillLevel))
    this.liquidMesh.scale.y = targetH / baseH
    const surfY = this.bowlBottomY + targetH
    for (const yEntry of this.intactYolks) {
      if (yEntry.mesh && yEntry.intact > 0.05) {
        yEntry.mesh.position.y = surfY - 0.012
      }
    }
  }

  /**
   * Real-time whisk advection: physically breaks intact 3D yolk domes, swirls the
   * existing accumulated canvas via a cached scratch buffer, smears streaks behind
   * the whisk path, and smoothly blends toward uniform custard/batter (`mixFrac: 0->1`).
   */
  public advectWithWhisk(
    localX: number,
    localZ: number,
    prevX: number,
    prevZ: number,
    swirlDir: number,
    speed: number,
    mixFrac: number,
    dt: number,
  ) {
    this.mixProgress = Math.max(this.mixProgress, THREE.MathUtils.clamp(mixFrac, 0, 1))
    const S = this.canvas.width
    const cx = S * 0.5
    const cy = S * 0.5
    const ctx = this.ctx
    const sCtx = this.scratchCtx

    // 1. Gently rotate/advect the live canvas around the bowl center (no sudden spiral swap!)
    if (speed > 0.008) {
      sCtx.clearRect(0, 0, S, S)
      sCtx.drawImage(this.canvas, 0, 0)
      ctx.save()
      ctx.clearRect(0, 0, S, S)
      ctx.fillStyle = this.targetMixedColor
      ctx.globalAlpha = 0.08 + mixFrac * 0.05
      ctx.fillRect(0, 0, S, S)
      ctx.globalAlpha = 1
      ctx.translate(cx, cy)
      ctx.rotate(swirlDir * Math.min(0.09, speed * dt * 1.4))
      ctx.drawImage(this.scratch, -cx, -cy)
      ctx.restore()
    }

    // 2. Break any intact 3D yolk dome the whisk wires sweep through!
    const wnx = localX / Math.max(0.25, this.bowlInnerR * 0.85)
    const wnz = localZ / Math.max(0.25, this.bowlInnerR * 0.85)
    const [p0x, p0y] = this.toCanvasXY(prevX / Math.max(0.25, this.bowlInnerR * 0.85), prevZ / Math.max(0.25, this.bowlInnerR * 0.85))
    const [p1x, p1y] = this.toCanvasXY(wnx, wnz)

    for (const yEntry of this.intactYolks) {
      if (yEntry.intact <= 0.04) continue
      const d = Math.hypot(wnx - yEntry.nx, wnz - yEntry.nz)
      if (d < 0.42 || mixFrac > 0.45) {
        yEntry.intact = Math.max(0, yEntry.intact - Math.max(dt * 2.8, speed * 0.8))
        if (yEntry.mesh) {
          const flatten = 1 + (1 - yEntry.intact) * 0.65
          yEntry.mesh.scale.set(flatten, Math.max(0.02, yEntry.intact), flatten)
          if (yEntry.intact <= 0.04) yEntry.mesh.visible = false
        }
        // Paint real amber yolk ribbon dragged behind the whisk wire!
        ctx.save()
        ctx.strokeStyle = '#f2a418'
        ctx.lineCap = 'round'
        ctx.lineWidth = 18
        ctx.globalAlpha = 0.65
        ctx.beginPath()
        ctx.moveTo(p0x, p0y)
        ctx.lineTo(p1x, p1y)
        ctx.stroke()
        ctx.restore()
      }
    }

    // 3. Soft whisk smear trail blending existing pools toward velvety custard/batter
    if (speed > 0.01) {
      ctx.save()
      ctx.strokeStyle = this.targetMixedColor
      ctx.lineCap = 'round'
      ctx.lineWidth = 22
      ctx.globalAlpha = 0.12 + mixFrac * 0.24
      ctx.beginPath()
      ctx.moveTo(p0x, p0y)
      ctx.lineTo(p1x, p1y)
      ctx.stroke()
      ctx.restore()
    }

    // Smooth global homogenization as mix progress approaches 1.0
    if (mixFrac > 0.05) {
      ctx.save()
      ctx.fillStyle = this.targetMixedColor
      ctx.globalAlpha = Math.min(0.14, (mixFrac * mixFrac) * dt * 2.6)
      ctx.fillRect(0, 0, S, S)
      ctx.restore()
    }

    // Smoothly transition roughness from uneven glossy unmixed -> velvety custard
    if (this.liquidMat) {
      this.liquidMat.roughness = THREE.MathUtils.lerp(0.22, 0.3, this.mixProgress)
      this.liquidMat.clearcoat = THREE.MathUtils.lerp(0.45, 0.3, this.mixProgress)
    }

    this.texture.needsUpdate = true
  }

  public finalizeUniform() {
    this.mixProgress = 1
    this.ctx.fillStyle = this.targetMixedColor
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height)
    for (const yEntry of this.intactYolks) {
      yEntry.intact = 0
      if (yEntry.mesh) yEntry.mesh.visible = false
    }
    this.texture.needsUpdate = true
  }

  public dispose() {
    this.detachMount()
    this.texture.dispose()
  }
}
