import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { createFilipinoMaterial } from './filipinoFoodPresets'
import { applyOrganicDisplacement } from './proceduralGeometry'
import { createRealisticFoodMaterial } from './stylizedFoodMaterials'

export type SloshDrinkKind = 'iced-kape' | 'calamansi-juice' | 'sago-gulaman'

interface FloaterItem {
  mesh: THREE.Object3D
  baseX: number
  baseZ: number
  radius: number
  buoyancyOffset: number
  phase: number
  submerged?: boolean
  baseY?: number
}

interface SloshInstance {
  root: THREE.Object3D
  liquidMesh: THREE.Mesh
  basePositions: Float32Array
  liquidBottomY: number
  liquidTopY: number
  maxWallY: number
  innerRadiusTop: number
  innerRadiusBot: number
  floaters: FloaterItem[]
  tiltX: number
  tiltZ: number
  velX: number
  velZ: number
  wavePhase: number
  prevWorldPos: THREE.Vector3
  prevWorldVel: THREE.Vector3
  prevRotY: number
  initialized: boolean
}

const activeSloshers = new Set<SloshInstance>()
const tmpWorldPos = new THREE.Vector3()
const tmpWorldVel = new THREE.Vector3()
const tmpQuat = new THREE.Quaternion()
const tmpEuler = new THREE.Euler()

/**
 * Global spring-damper liquid slosh physics controller (`LiquidSloshController`).
 * Drives realistic "slish-sloshing" for Iced Kape, Calamansi Drink, and Sago't Gulaman:
 * - Reacts to drag/pick-up acceleration, dish rotation, counter reroll bounce, or gallery spin
 * - Deforms the liquid top meniscus + secondary wave harmonics clamped strictly inside the glass
 * - Couples buoyant ice cubes, calamansi slice garnishes, and submerged sago pearls to the live wave
 */
export const LiquidSloshController = {
  /** Inject an external slosh impulse (e.g., pointer shake, counter reroll drop, click bounce). */
  impulseAll(ix: number, iz: number) {
    for (const s of activeSloshers) {
      if (!s.root.parent) continue
      s.velX = THREE.MathUtils.clamp(s.velX + ix, -6.5, 6.5)
      s.velZ = THREE.MathUtils.clamp(s.velZ + iz, -6.5, 6.5)
    }
  },

  /** Inject an impulse on any sloshable drink under `targetRoot`. */
  impulseUnder(targetRoot: THREE.Object3D, ix: number, iz: number) {
    for (const s of activeSloshers) {
      let cur: THREE.Object3D | null = s.root
      while (cur) {
        if (cur === targetRoot) {
          s.velX = THREE.MathUtils.clamp(s.velX + ix, -6.5, 6.5)
          s.velZ = THREE.MathUtils.clamp(s.velZ + iz, -6.5, 6.5)
          break
        }
        cur = cur.parent
      }
    }
  },

  /** Step every live drink's slosh spring-damper, meniscus vertex wave & coupled floaters. */
  step(dt: number) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05)

    for (const s of activeSloshers) {
      // Prune detached instances automatically
      if (!s.root.parent) {
        activeSloshers.delete(s)
        continue
      }

      s.root.getWorldPosition(tmpWorldPos)
      s.root.getWorldQuaternion(tmpQuat)
      tmpEuler.setFromQuaternion(tmpQuat, 'YXZ')

      if (!s.initialized) {
        s.prevWorldPos.copy(tmpWorldPos)
        s.prevWorldVel.set(0, 0, 0)
        s.prevRotY = tmpEuler.y
        s.initialized = true
      } else {
        // World-space linear acceleration + rotational spin -> slosh excitation!
        tmpWorldVel.subVectors(tmpWorldPos, s.prevWorldPos).divideScalar(safeDt)
        const ax = THREE.MathUtils.clamp((tmpWorldVel.x - s.prevWorldVel.x) * 0.085, -3.2, 3.2)
        const az = THREE.MathUtils.clamp((tmpWorldVel.z - s.prevWorldVel.z) * 0.085, -3.2, 3.2)
        let dRot = tmpEuler.y - s.prevRotY
        if (dRot > Math.PI) dRot -= Math.PI * 2
        if (dRot < -Math.PI) dRot += Math.PI * 2
        const spinKick = THREE.MathUtils.clamp(dRot / safeDt, -5, 5) * 0.22

        s.velX -= ax
        s.velZ -= az
        if (Math.abs(spinKick) > 0.06) {
          s.velX += Math.cos(s.wavePhase * 1.4) * spinKick * safeDt * 6.5
          s.velZ += Math.sin(s.wavePhase * 1.4) * spinKick * safeDt * 6.5
        }
        s.prevWorldPos.copy(tmpWorldPos)
        s.prevWorldVel.copy(tmpWorldVel)
        s.prevRotY = tmpEuler.y
      }

      // Gentle living micro-slosh so drinks feel liquid and alive, never frozen blocks!
      s.wavePhase += safeDt * 4.4
      const ambientX = Math.sin(s.wavePhase * 0.72) * 0.032
      const ambientZ = Math.cos(s.wavePhase * 0.58) * 0.028

      // Spring-damper harmonic integration (natural slosh frequency ~2.4 Hz)
      const k = 34.0
      const damping = 3.4
      const accX = -k * (s.tiltX - ambientX) - damping * s.velX
      const accZ = -k * (s.tiltZ - ambientZ) - damping * s.velZ
      s.velX += accX * safeDt
      s.velZ += accZ * safeDt
      s.tiltX = THREE.MathUtils.clamp(s.tiltX + s.velX * safeDt, -0.34, 0.34)
      s.tiltZ = THREE.MathUtils.clamp(s.tiltZ + s.velZ * safeDt, -0.34, 0.34)

      // Deform liquid mesh top surface + wall meniscus strictly inside glass wall!
      const pos = s.liquidMesh.geometry.attributes.position as THREE.BufferAttribute
      const base = s.basePositions
      const spanY = Math.max(0.05, s.liquidTopY - s.liquidBottomY)
      const sloshEnergy = Math.hypot(s.tiltX, s.tiltZ)

      for (let i = 0; i < pos.count; i++) {
        const bx = base[i * 3]
        const by = base[i * 3 + 1]
        const bz = base[i * 3 + 2]
        // Weight deformation smoothly from 0 at glass bottom -> 1 at liquid surface!
        const fracY = THREE.MathUtils.clamp((by - s.liquidBottomY) / spanY, 0, 1)
        const topW = fracY * fracY

        if (topW > 0.01) {
          const tiltOffset = (bx * s.tiltX + bz * s.tiltZ) * 0.85
          const radial = Math.hypot(bx, bz)
          const ripple = Math.sin(radial * 16 - s.wavePhase * 1.9) * (0.008 + sloshEnergy * 0.042)
          const meniscus = Math.pow(THREE.MathUtils.clamp(radial / Math.max(0.1, s.innerRadiusTop), 0, 1), 3) * 0.014
          const ny = Math.min(s.maxWallY, by + (tiltOffset + ripple + meniscus) * topW)
          pos.setY(i, ny)
        }
      }
      pos.needsUpdate = true
      s.liquidMesh.geometry.computeVertexNormals()

      // Couple buoyant ice cubes, calamansi slice & submerged sago pearls to liquid wave!
      for (const fl of s.floaters) {
        if (fl.submerged) {
          // Subtle lateral inertia sway inside lower glass for sago pearls / gulaman cubes!
          const maxR = Math.max(0.04, s.innerRadiusBot - fl.radius - 0.02)
          let nx = fl.baseX - s.tiltX * 0.12 + Math.sin(s.wavePhase + fl.phase) * 0.006
          let nz = fl.baseZ - s.tiltZ * 0.12 + Math.cos(s.wavePhase * 0.9 + fl.phase) * 0.006
          const d = Math.hypot(nx, nz)
          if (d > maxR && d > 0.0001) {
            nx = (nx / d) * maxR
            nz = (nz / d) * maxR
          }
          fl.mesh.position.x = nx
          fl.mesh.position.z = nz
          fl.mesh.position.y = (fl.baseY ?? 0.14) + Math.sin(s.wavePhase * 0.8 + fl.phase) * 0.006
        } else {
          // Buoyant ice cubes & citrus slices float, bob & tilt on the sloshing top meniscus!
          const maxR = Math.max(0.04, s.innerRadiusTop - fl.radius - 0.025)
          let nx = fl.baseX + s.tiltX * 0.18
          let nz = fl.baseZ + s.tiltZ * 0.18
          const d = Math.hypot(nx, nz)
          if (d > maxR && d > 0.0001) {
            nx = (nx / d) * maxR
            nz = (nz / d) * maxR
          }
          const surfY =
            s.liquidMesh.position.y +
            s.liquidTopY +
            (nx * s.tiltX + nz * s.tiltZ) * 0.82 +
            Math.sin(s.wavePhase * 1.4 + fl.phase) * (0.008 + sloshEnergy * 0.02)
          fl.mesh.position.set(nx, Math.min(s.liquidMesh.position.y + s.maxWallY, surfY + fl.buoyancyOffset), nz)
          fl.mesh.rotation.x = THREE.MathUtils.lerp(fl.mesh.rotation.x, s.tiltZ * 0.85 + Math.sin(s.wavePhase + fl.phase) * 0.06, 0.25)
          fl.mesh.rotation.z = THREE.MathUtils.lerp(fl.mesh.rotation.z, -s.tiltX * 0.85 + Math.cos(s.wavePhase + fl.phase) * 0.06, 0.25)
        }
      }
    }
  },
}

let condensationTexCache: THREE.CanvasTexture | null = null
function getCondensationRoughnessMap(): THREE.CanvasTexture {
  if (condensationTexCache) return condensationTexCache
  const size = 256
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  const ctx = c.getContext('2d')!
  // Clear top rim, subtly frosted cold condensation mist & tiny droplets on lower 70% of glass!
  const grad = ctx.createLinearGradient(0, 0, 0, size)
  grad.addColorStop(0, '#141414')
  grad.addColorStop(0.26, '#262626')
  grad.addColorStop(0.45, '#686868')
  grad.addColorStop(1, '#7c7c7c')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  let s = 77
  const rng = () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
  for (let i = 0; i < 160; i++) {
    const x = rng() * size
    const y = size * 0.28 + rng() * size * 0.68
    const r = 1.5 + rng() * 5
    // Clear shiny condensation beads contrasting against misty frosted glass
    ctx.fillStyle = rng() > 0.35 ? 'rgba(18,18,18,0.85)' : 'rgba(145,145,145,0.45)'
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  condensationTexCache = tex
  return tex
}

function createColdGlassMaterial(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#eef6fa',
    roughness: 1.0,
    roughnessMap: getCondensationRoughnessMap(),
    metalness: 0,
    clearcoat: 0.9,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    side: THREE.DoubleSide,
    envMapIntensity: 0.85,
  })
}

function createIceCubeMesh(): THREE.Mesh {
  const geo = new RoundedBoxGeometry(0.115, 0.105, 0.115, 3, 0.028)
  applyOrganicDisplacement(geo, { amplitude: 0.008, frequency: 12, octaves: 2, seed: 31 })
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#e5f5fc',
    roughness: 0.14,
    metalness: 0,
    clearcoat: 0.85,
    clearcoatRoughness: 0.08,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  })
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = false
  return m
}

/**
 * Builds Iced Kape, Calamansi Drink, or Sago't Gulaman with a deformable sloshing
 * liquid volume, cold condensation glass thickness, aligned straw, and coupled
 * buoyant ice cubes / citrus slice / sago pearls registered with `LiquidSloshController`.
 */
export function buildSloshingDrink(kind: SloshDrinkKind): THREE.Group {
  const g = new THREE.Group()
  g.name = `slosh_drink_${kind}`

  const height = kind === 'calamansi-juice' ? 0.88 : 0.94
  const topR = kind === 'calamansi-juice' ? 0.31 : 0.32
  const botR = kind === 'calamansi-juice' ? 0.24 : 0.25

  // 1. Thick clear cold glass with frosted condensation band & rounded lip
  const glassMat = createColdGlassMaterial()
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, height, 32, 1, true), glassMat)
  outer.position.y = height * 0.5
  g.add(outer)
  const baseGlass = new THREE.Mesh(new THREE.CylinderGeometry(botR, botR * 0.96, 0.075, 28), glassMat)
  baseGlass.position.y = 0.038
  g.add(baseGlass)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(topR - 0.008, 0.014, 10, 32), glassMat)
  rim.rotation.x = Math.PI / 2
  rim.position.y = height
  g.add(rim)

  // 2. Subdivided deformable liquid volume (base centered at y = 0.08 inside glass)
  const liqH = kind === 'calamansi-juice' ? 0.66 : 0.72
  const liqTopR = topR - 0.028
  const liqBotR = botR - 0.024
  const liqGeo = new THREE.CylinderGeometry(liqTopR, liqBotR, liqH, 28, 8)
  liqGeo.translate(0, liqH * 0.5, 0)

  // Add subtle layered color gradient for Iced Kape (dark coffee base -> creamy milk cloud top!)
  let liqMat: THREE.MeshPhysicalMaterial
  if (kind === 'iced-kape') {
    const pos = liqGeo.attributes.position
    const cols = new Float32Array(pos.count * 3)
    const cBot = new THREE.Color('#4a2714')
    const cMid = new THREE.Color('#9c643d')
    const cTop = new THREE.Color('#f4e6d2')
    const tmp = new THREE.Color()
    for (let i = 0; i < pos.count; i++) {
      const fy = THREE.MathUtils.clamp(pos.getY(i) / liqH, 0, 1)
      if (fy < 0.62) tmp.copy(cBot).lerp(cMid, fy / 0.62)
      else tmp.copy(cMid).lerp(cTop, (fy - 0.62) / 0.38)
      cols[i * 3] = tmp.r
      cols[i * 3 + 1] = tmp.g
      cols[i * 3 + 2] = tmp.b
    }
    liqGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3))
    liqMat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      vertexColors: true,
      roughness: 0.2,
      metalness: 0,
      clearcoat: 0.45,
      clearcoatRoughness: 0.16,
      transparent: true,
      opacity: 0.94,
    })
  } else if (kind === 'calamansi-juice') {
    liqMat = new THREE.MeshPhysicalMaterial({
      color: '#e8d054',
      roughness: 0.18,
      metalness: 0,
      clearcoat: 0.48,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.88,
    })
  } else {
    // Rich amber arnibal syrup for Sago't Gulaman
    liqMat = new THREE.MeshPhysicalMaterial({
      color: '#7d3b16',
      roughness: 0.16,
      metalness: 0,
      clearcoat: 0.52,
      clearcoatRoughness: 0.14,
      transparent: true,
      opacity: 0.82,
    })
  }

  const basePositions = new Float32Array((liqGeo.attributes.position as THREE.BufferAttribute).array)
  const liquidMesh = new THREE.Mesh(liqGeo, liqMat)
  liquidMesh.position.y = 0.075
  liquidMesh.castShadow = true
  liquidMesh.receiveShadow = true
  g.add(liquidMesh)

  // 3. Coupled buoyant ice cubes, citrus slice garnish & submerged sago/gulaman pearls!
  const floaters: FloaterItem[] = []
  const iceSpots: Array<[number, number, number]> =
    kind === 'iced-kape'
      ? [[-0.09, 0.06, 0.2], [0.09, -0.05, 1.8], [-0.01, -0.1, 3.1]]
      : [[-0.08, 0.05, 0.5], [0.08, -0.06, 2.2]]

  for (const [ix, iz, ph] of iceSpots) {
    const cube = createIceCubeMesh()
    cube.position.set(ix, 0.075 + liqH - 0.02, iz)
    cube.rotation.set(0.18, ph, 0.12)
    g.add(cube)
    floaters.push({ mesh: cube, baseX: ix, baseZ: iz, radius: 0.075, buoyancyOffset: -0.012, phase: ph })
  }

  if (kind === 'calamansi-juice') {
    // Floating bumpy calamansi wheel bobbing inside the juice!
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.028, 18),
      [
        createFilipinoMaterial('citrusRind'),
        createFilipinoMaterial('citrusPulp'),
        createFilipinoMaterial('citrusPulp'),
      ],
    )
    wheel.position.set(0.05, 0.075 + liqH, 0.07)
    g.add(wheel)
    floaters.push({ mesh: wheel, baseX: 0.05, baseZ: 0.07, radius: 0.11, buoyancyOffset: 0.008, phase: 1.1 })

    // Rim calamansi garnish notched onto glass rim
    const rimSlice = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.135, 0.036, 20),
      [
        createFilipinoMaterial('citrusRind'),
        createFilipinoMaterial('citrusPulp'),
        createFilipinoMaterial('citrusPulp'),
      ],
    )
    rimSlice.rotation.z = Math.PI / 2 - 0.3
    rimSlice.position.set(topR - 0.02, height - 0.02, 0)
    rimSlice.castShadow = true
    g.add(rimSlice)
  }

  if (kind === 'sago-gulaman') {
    // Coupled glossy tapioca sago pearls + translucent amber gulaman cubes at lower half of glass!
    const pearlMat = createRealisticFoodMaterial('caramelDrip', { color: '#2b140a' })
    const gulMat = createFilipinoMaterial('turonCaramel', { opacity: 0.85 })
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + (i % 2) * 0.35
      const rad = 0.06 + (i % 3) * 0.055
      const bx = Math.cos(a) * rad
      const bz = Math.sin(a) * rad
      const by = 0.13 + (i % 3) * 0.065
      const item =
        i % 3 === 0
          ? new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.08, 0.085, 2, 0.018), gulMat)
          : new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), pearlMat)
      item.position.set(bx, by, bz)
      g.add(item)
      floaters.push({
        mesh: item,
        baseX: bx,
        baseZ: bz,
        radius: 0.052,
        buoyancyOffset: 0,
        phase: i * 0.8,
        submerged: true,
        baseY: by,
      })
    }
  }

  // 4. Aligned straw seated cleanly against the inner rim & glass bottom!
  const strawCol = kind === 'iced-kape' ? '#d48d5d' : kind === 'calamansi-juice' ? '#6d94aa' : '#f2eadc'
  const strawR = kind === 'sago-gulaman' ? 0.034 : 0.024
  const straw = new THREE.Mesh(
    new THREE.CylinderGeometry(strawR, strawR, height + 0.24, 14),
    createRealisticFoodMaterial('ceramicDish', { color: strawCol }),
  )
  straw.position.set(kind === 'calamansi-juice' ? -0.08 : 0.09, height * 0.64, 0)
  straw.rotation.z = kind === 'calamansi-juice' ? 0.16 : -0.17
  straw.castShadow = true
  g.add(straw)

  // Register live slosh physics instance!
  activeSloshers.add({
    root: g,
    liquidMesh,
    basePositions,
    liquidBottomY: 0,
    liquidTopY: liqH,
    maxWallY: height - 0.075 - 0.04,
    innerRadiusTop: liqTopR,
    innerRadiusBot: liqBotR,
    floaters,
    tiltX: 0.05,
    tiltZ: -0.04,
    velX: 0.35,
    velZ: -0.25,
    wavePhase: Math.random() * Math.PI * 2,
    prevWorldPos: new THREE.Vector3(),
    prevWorldVel: new THREE.Vector3(),
    prevRotY: 0,
    initialized: false,
  })

  return g
}
