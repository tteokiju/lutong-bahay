import * as THREE from 'three'
import type { BuiltDish } from './dishes'
import { createFilipinoMaterial } from './filipinoFoodPresets'

export type BiteInteriorKind = 'custard' | 'lumpia' | 'turon' | 'meat' | 'omelet' | 'crumb'

export interface CappedWedgeOptions {
  /** Subtle spoon-bite concavity depth on radial cut planes (0 = flat). */
  concaveScoop?: number
  /** Bake ambient darkening near the top caramel rind on interior vertex colors. */
  topRindDarken?: boolean
  /** Core interior color when vertex colors are enabled. */
  coreHex?: string
  /** Top rim edge tint when `topRindDarken` is enabled. */
  rindHex?: string
  /** Radial subdivision columns across each cap plane (for smooth spoon scoop). */
  radialCols?: number
}

function pushOutwardTriangle(
  positions: number[],
  uvs: number[],
  colors: number[] | null,
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  ua: [number, number],
  ub: [number, number],
  uc: [number, number],
  ca: THREE.Color | null,
  cb: THREE.Color | null,
  cc: THREE.Color | null,
  outwardNormal: THREE.Vector3,
) {
  const e1 = new THREE.Vector3().subVectors(b, a)
  const e2 = new THREE.Vector3().subVectors(c, a)
  const cross = new THREE.Vector3().crossVectors(e1, e2)
  const flip = cross.dot(outwardNormal) < 0

  if (!flip) {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z)
    uvs.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1])
    if (colors && ca && cb && cc) {
      colors.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b)
    }
  } else {
    positions.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z)
    uvs.push(ua[0], ua[1], uc[0], uc[1], ub[0], ub[1])
    if (colors && ca && cb && cc) {
      colors.push(ca.r, ca.g, ca.b, cc.r, cc.g, cc.b, cb.r, cb.g, cb.b)
    }
  }
}

/**
 * Builds a closed, watertight lathe wedge with explicit outward-normal radial cut caps.
 * Never fakes solid food with `THREE.DoubleSide`!
 */
export function buildCappedLatheWedge(
  profilePts: THREE.Vector2[],
  phiStart: number,
  phiLength: number,
  radialSegments = 20,
  opts: CappedWedgeOptions = {},
): { outerGeo: THREE.LatheGeometry; capGeo: THREE.BufferGeometry } {
  const outerGeo = new THREE.LatheGeometry(profilePts, radialSegments, phiStart, phiLength)

  const concaveScoop = opts.concaveScoop ?? 0
  const useColors = Boolean(opts.topRindDarken)
  const coreCol = new THREE.Color(opts.coreHex ?? '#faf0c8')
  const rindCol = new THREE.Color(opts.rindHex ?? '#d49038')
  const cols = Math.max(1, opts.radialCols ?? (concaveScoop > 0 ? 4 : 1))

  let minY = Infinity
  let maxY = -Infinity
  let maxR = 0.001
  for (const p of profilePts) {
    if (p.y < minY) minY = p.y
    if (p.y > maxY) maxY = p.y
    if (p.x > maxR) maxR = p.x
  }
  const spanY = Math.max(0.001, maxY - minY)

  const positions: number[] = []
  const uvs: number[] = []
  const colors: number[] | null = useColors ? [] : null

  const buildPlane = (phi: number, sideSign: -1 | 1) => {
    const sinP = Math.sin(phi)
    const cosP = Math.cos(phi)
    // Match Three.js LatheGeometry: vertex(r, y, phi) = (r * sin(phi), y, r * cos(phi))
    // Outward normal for phiStart (sideSign = -1) is (-cosP, 0, sinP)
    // Outward normal for phiEnd   (sideSign = +1) is (+cosP, 0, -sinP)
    const outward = new THREE.Vector3(sideSign * cosP, 0, -sideSign * sinP)
    // Inward direction into the wedge body for subtle spoon-bite concavity
    const inward = outward.clone().negate()

    const pointAt = (r: number, y: number): { v: THREE.Vector3; uv: [number, number]; col: THREE.Color | null } => {
      const rFrac = r / maxR
      const yFrac = (y - minY) / spanY
      // Gentle scoop depression strongest mid-radius & mid-height (zero at outer rim & center axis so seam stays watertight!)
      const scoop =
        concaveScoop *
        Math.sin(Math.min(1, rFrac) * Math.PI) *
        Math.sin(Math.min(1, yFrac) * Math.PI)
      const v = new THREE.Vector3(r * sinP, y, r * cosP).addScaledVector(inward, scoop)
      let col: THREE.Color | null = null
      if (useColors) {
        // Subtle ambient darkening near the top caramel rind & outer crust border
        const topBias = Math.pow(THREE.MathUtils.clamp((yFrac - 0.62) / 0.38, 0, 1), 1.65)
        const rimBias = Math.pow(THREE.MathUtils.clamp((rFrac - 0.78) / 0.22, 0, 1), 2.0) * 0.28
        col = coreCol.clone().lerp(rindCol, Math.min(1, topBias * 0.85 + rimBias))
      }
      return { v, uv: [rFrac, yFrac], col }
    }

    for (let i = 0; i < profilePts.length - 1; i++) {
      const p0 = profilePts[i]
      const p1 = profilePts[i + 1]
      if (p0.x < 1e-4 && p1.x < 1e-4) continue

      for (let c = 0; c < cols; c++) {
        const f0 = c / cols
        const f1 = (c + 1) / cols

        const r00 = p0.x * f0
        const r01 = p0.x * f1
        const r10 = p1.x * f0
        const r11 = p1.x * f1

        const a = pointAt(r00, p0.y)
        const b = pointAt(r01, p0.y)
        const d = pointAt(r10, p1.y)
        const e = pointAt(r11, p1.y)

        if (r01 > 1e-4 || r11 > 1e-4) {
          pushOutwardTriangle(positions, uvs, colors, a.v, b.v, e.v, a.uv, b.uv, e.uv, a.col, b.col, e.col, outward)
          pushOutwardTriangle(positions, uvs, colors, a.v, e.v, d.v, a.uv, e.uv, d.uv, a.col, e.col, d.col, outward)
        }
      }
    }
  }

  buildPlane(phiStart, -1)
  buildPlane(phiStart + phiLength, 1)

  const capGeo = new THREE.BufferGeometry()
  capGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  capGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  if (colors) capGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  capGeo.computeVertexNormals()
  capGeo.userData.isInteriorCap = true

  return { outerGeo, capGeo }
}

/**
 * Builds a closed layered cross-section cap exposing distinct outer crust/wrapper
 * ring and appetizing inner filling/crumb/meat core for multi-bite food pieces.
 */
export function buildLayeredCrossSectionCap(
  kind: BiteInteriorKind,
  radiusX = 0.16,
  radiusY = 0.14,
): THREE.Group {
  const g = new THREE.Group()
  g.name = `interior_cap_${kind}`
  g.userData.isInteriorCap = true

  let outerMat: THREE.Material
  let coreMat: THREE.Material

  if (kind === 'lumpia') {
    outerMat = createFilipinoMaterial('turonWrapper', { color: '#c87f35' })
    coreMat = createFilipinoMaterial('lumpiaFillingInterior')
  } else if (kind === 'turon') {
    outerMat = createFilipinoMaterial('turonWrapper', { color: '#a85a20' })
    coreMat = createFilipinoMaterial('sabaFlesh')
  } else if (kind === 'omelet') {
    outerMat = createFilipinoMaterial('eggBatterSkirt')
    coreMat = createFilipinoMaterial('eggplantInterior')
  } else if (kind === 'meat') {
    outerMat = createFilipinoMaterial('porkBraisedGlaze')
    coreMat = createFilipinoMaterial('meatFibrousInterior')
  } else if (kind === 'custard') {
    outerMat = createFilipinoMaterial('caramelPool')
    coreMat = createFilipinoMaterial('custardInterior')
  } else {
    outerMat = createFilipinoMaterial('turonWrapper', { color: '#b57b3c' })
    coreMat = createFilipinoMaterial('crumbInterior')
  }

  // Thin solid outer crust/wrapper bevel ring
  const ringGeo = new THREE.TorusGeometry(radiusX * 0.9, Math.max(0.014, radiusX * 0.13), 8, 22)
  ringGeo.scale(1, radiusY / Math.max(0.05, radiusX), 0.7)
  const ring = new THREE.Mesh(ringGeo, outerMat)
  ring.userData.isInteriorCap = true
  g.add(ring)

  // Solid closed inner core disc (slightly convex outward so normals wrap softly)
  const coreGeo = new THREE.CircleGeometry(radiusX * 0.88, 22)
  coreGeo.scale(1, radiusY / Math.max(0.05, radiusX), 1)
  const core = new THREE.Mesh(coreGeo, coreMat)
  core.position.z = 0.008
  core.userData.isInteriorCap = true
  core.receiveShadow = true
  g.add(core)

  // Small visible filling accents (carrot/scallion flecks) inside lumpia cross-section!
  if (kind === 'lumpia') {
    const carMat = createFilipinoMaterial('carrotRings')
    const grnMat = createFilipinoMaterial('leafKangkong')
    for (const [fx, fy, isCar] of [
      [-0.036, 0.022, true],
      [0.032, -0.028, false],
      [0.016, 0.04, true],
      [-0.024, -0.034, false],
    ] as const) {
      const speck = new THREE.Mesh(new THREE.SphereGeometry(0.02, 7, 6), isCar ? carMat : grnMat)
      speck.scale.set(1.1, 0.85, 0.45)
      speck.position.set(fx * (radiusX / 0.14), fy * (radiusY / 0.14), 0.012)
      speck.userData.isInteriorCap = true
      g.add(speck)
    }
  }

  return g
}

interface SavedBiteTransform {
  pos: THREE.Vector3
  scale: THREE.Vector3
  rot: THREE.Euler
  liquidY?: number
}

/**
 * Deterministic, fully reversible bite-stage applier shared between gameplay eating
 * and the `/admin/gallery` Bite Stage QA stepper (`0 -> totalBites`).
 */
export function applyDishBiteStage(builtDish: BuiltDish, bitesTaken: number, totalBites: number) {
  const parts = builtDish.biteParts
  if (!parts || parts.length === 0) return

  const safeTotal = Math.max(1, totalBites)
  const safeBites = THREE.MathUtils.clamp(bitesTaken, 0, safeTotal)
  const frac = safeBites / safeTotal
  const isFinal = safeBites >= safeTotal
  const hiddenCount = isFinal ? parts.length : Math.floor(frac * parts.length)
  const subFrac = frac * parts.length - hiddenCount

  // Save initial transforms once so stepping forward or backward stays exact
  for (const part of parts) {
    if (!part.userData._biteInit) {
      part.userData._biteInit = {
        pos: part.position.clone(),
        scale: part.scale.clone(),
        rot: part.rotation.clone(),
      } satisfies SavedBiteTransform
    }
    const init = part.userData._biteInit as SavedBiteTransform
    part.visible = true
    part.position.copy(init.pos)
    part.scale.copy(init.scale)
    part.rotation.copy(init.rot)

    const cap = part.userData._biteCap as THREE.Group | undefined
    if (cap) cap.visible = false
  }

  if (builtDish.liquidMesh) {
    if (builtDish.liquidMesh.userData._biteInitY === undefined) {
      builtDish.liquidMesh.userData._biteInitY = builtDish.liquidMesh.position.y
      builtDish.liquidMesh.userData._biteInitFloorY = builtDish.floorY
    }
    const initLiqY = builtDish.liquidMesh.userData._biteInitY as number
    const initFloorY = builtDish.liquidMesh.userData._biteInitFloorY as number
    const drop = frac * 0.42
    builtDish.liquidMesh.position.y = initLiqY - drop
    builtDish.floorY = Math.max(0.22, initFloorY - drop)
  }

  // Hide eaten parts strictly in order
  for (let i = 0; i < parts.length; i++) {
    if (i < hiddenCount || isFinal) {
      parts[i].visible = false
    }
  }

  // Apply solid layered nibble cap on the active partially-eaten piece (for non-wedge solid items)
  if (!isFinal && hiddenCount < parts.length && safeBites > 0 && subFrac > 0.08) {
    const active = parts[hiddenCount]
    const kind = active.userData.biteInteriorKind as BiteInteriorKind | undefined
    // Wedges (Leche Flan) already have real built-in watertight radial custard caps!
    if (kind && kind !== 'custard') {
      const init = active.userData._biteInit as SavedBiteTransform
      const shrink = THREE.MathUtils.lerp(0.84, 0.56, Math.min(1, subFrac))
      active.scale.set(init.scale.x * shrink, init.scale.y, init.scale.z)

      let cap = active.userData._biteCap as THREE.Group | undefined
      if (!cap) {
        active.updateMatrixWorld(true)
        const box = new THREE.Box3().setFromObject(active)
        const size = new THREE.Vector3()
        box.getSize(size)
        const rx = THREE.MathUtils.clamp(size.z * 0.42, 0.09, 0.24)
        const ry = THREE.MathUtils.clamp(size.y * 0.42, 0.08, 0.2)
        cap = buildLayeredCrossSectionCap(kind, rx, ry)
        cap.rotation.y = Math.PI / 2
        cap.position.set(size.x * 0.34 / Math.max(0.2, active.scale.x), size.y * 0.42 / Math.max(0.2, active.scale.y), 0)
        active.add(cap)
        active.userData._biteCap = cap
      }
      cap.visible = true
    }
  }
}

export interface WatertightAuditReport {
  ok: boolean
  inspectedMeshes: number
  interiorCapCount: number
  warnings: string[]
}

/**
 * QA sanity check used by `/admin/gallery` to confirm edible dishes have zero
 * `THREE.DoubleSide` hollow-shell workarounds and include solid interior caps.
 */
export function auditDishWatertightness(root: THREE.Object3D): WatertightAuditReport {
  const warnings: string[] = []
  let inspectedMeshes = 0
  let interiorCapCount = 0

  root.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return
    const m = obj as THREE.Mesh
    inspectedMeshes++
    if (m.userData.isInteriorCap) interiorCapCount++

    const mats = Array.isArray(m.material) ? m.material : [m.material]
    for (const mat of mats) {
      if (!mat) continue
      const std = mat as THREE.MeshStandardMaterial
      // Ignore transparent glass / broth / meniscus / leaves
      if (std.transparent && std.opacity < 0.72) continue
      if (/glass|ice|leaf|petal/i.test(m.name || '')) continue
      if (std.side === THREE.DoubleSide) {
        warnings.push(`${m.name || m.uuid.slice(0, 6)}: uses DoubleSide on opaque mesh`)
      }
    }
  })

  return {
    ok: warnings.length === 0,
    inspectedMeshes,
    interiorCapCount,
    warnings,
  }
}
