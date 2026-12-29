import * as THREE from 'three'
import { createRealisticFoodMaterial } from './stylizedFoodMaterials'

/**
 * Deterministic 3D value noise + fBM + ridge noise for real geometry breakup.
 * Used to physically displace subdivided food meshes so silhouettes never look
 * like smooth plastic spheres or cylinders.
 */
function hash3(x: number, y: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) + Math.imul(seed, 1597334677)
  n = (n ^ (n >>> 13)) | 0
  n = Math.imul(n, 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10)
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

export function valueNoise3D(x: number, y: number, z: number, seed = 13): number {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const zi = Math.floor(z)
  const xf = x - xi
  const yf = y - yi
  const zf = z - zi
  const u = fade(xf)
  const v = fade(yf)
  const w = fade(zf)

  const n000 = hash3(xi, yi, zi, seed)
  const n100 = hash3(xi + 1, yi, zi, seed)
  const n010 = hash3(xi, yi + 1, zi, seed)
  const n110 = hash3(xi + 1, yi + 1, zi, seed)
  const n001 = hash3(xi, yi, zi + 1, seed)
  const n101 = hash3(xi + 1, yi, zi + 1, seed)
  const n011 = hash3(xi, yi + 1, zi + 1, seed)
  const n111 = hash3(xi + 1, yi + 1, zi + 1, seed)

  const x00 = lerp(n000, n100, u)
  const x10 = lerp(n010, n110, u)
  const x01 = lerp(n001, n101, u)
  const x11 = lerp(n011, n111, u)

  const y0 = lerp(x00, x10, v)
  const y1 = lerp(x01, x11, v)
  return lerp(y0, y1, w) * 2 - 1
}

export function fbm3D(x: number, y: number, z: number, octaves = 4, seed = 13): number {
  let sum = 0
  let amp = 0.5
  let freq = 1
  let norm = 0
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise3D(x * freq, y * freq, z * freq, seed + i * 31) * amp
    norm += amp
    amp *= 0.5
    freq *= 2.08
  }
  return sum / Math.max(0.0001, norm)
}

export function ridgeNoise3D(x: number, y: number, z: number, octaves = 3, seed = 41): number {
  let sum = 0
  let amp = 0.55
  let freq = 1
  let norm = 0
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(valueNoise3D(x * freq, y * freq, z * freq, seed + i * 29))
    sum += n * n * amp
    norm += amp
    amp *= 0.48
    freq *= 2.15
  }
  return (sum / Math.max(0.0001, norm)) * 2 - 1
}

export interface OrganicDisplacementOptions {
  /** Base fBM displacement amplitude along vertex normals. */
  amplitude?: number
  /** Spatial frequency of primary organic noise. */
  frequency?: number
  /** Number of fBM octaves (3–5 recommended). */
  octaves?: number
  /** Blend factor [0..1] for sharp crispy ridge peaks (fried batter, crispy crust). */
  ridgeWeight?: number
  /** Subtle asymmetric squashing/lobing factor (prevents perfect primitive spheres). */
  asymmetry?: number
  /** Extra cragginess on the bottom rim (torn bread crust, irregular base). */
  bottomTear?: number
  /** Optional stem dimple depth at top (+Y) of produce (tomatoes, onions, apples). */
  topIndent?: number
  /** Seed for deterministic repeatable results. */
  seed?: number
  /** When true, writes baked cavity/height vertex AO into `color` attribute. */
  bakeCavityAO?: boolean
}

/**
 * Mandatory organic vertex displacement for procedural food meshes and GLB fallbacks.
 * Displaces subdivided vertices along normals using multi-octave 3D fBM + ridge noise,
 * breaks primitive symmetry, and recomputes normals so light shatters across micro-facets.
 */
export function applyOrganicDisplacement(
  geo: THREE.BufferGeometry,
  opts: OrganicDisplacementOptions = {},
): THREE.BufferGeometry {
  const {
    amplitude = 0.036,
    frequency = 4.8,
    octaves = 4,
    ridgeWeight = 0,
    asymmetry = 0.06,
    bottomTear = 0,
    topIndent = 0,
    seed = 17,
    bakeCavityAO = false,
  } = opts

  geo.computeBoundingBox()
  geo.computeVertexNormals()
  const box = geo.boundingBox!
  const minY = box.min.y
  const maxY = box.max.y
  const spanY = Math.max(0.001, maxY - minY)

  const pos = geo.attributes.position
  const norm = geo.attributes.normal
  const colors = bakeCavityAO ? new Float32Array(pos.count * 3) : null

  // Weld normals across coincident seam vertices (BoxGeometry / IcosahedronGeometry / Lathe seams)
  // so adjacent faces displace along the EXACT same vector -> 100% watertight, ZERO white seam cracks!
  const keyOf = (x: number, y: number, z: number) => `${Math.round(x * 1000)},${Math.round(y * 1000)},${Math.round(z * 1000)}`
  const weldedNormals = new Map<string, THREE.Vector3>()
  const v = new THREE.Vector3()
  const n = new THREE.Vector3()

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    n.fromBufferAttribute(norm, i)
    const k = keyOf(v.x, v.y, v.z)
    const acc = weldedNormals.get(k)
    if (acc) acc.add(n)
    else weldedNormals.set(k, n.clone())
  }
  for (const wn of weldedNormals.values()) {
    if (wn.lengthSq() > 1e-8) wn.normalize()
    else wn.set(0, 1, 0)
  }

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    const wn = weldedNormals.get(keyOf(v.x, v.y, v.z))!
    n.copy(wn)

    const ny = (v.y - minY) / spanY

    // Break perfect rotational/spherical symmetry
    if (asymmetry > 0) {
      const asym = fbm3D(v.x * 1.6 + 2.1, v.y * 1.4, v.z * 1.6 - 1.3, 2, seed + 7)
      v.x *= 1 + asym * asymmetry
      v.z *= 1 - asym * asymmetry * 0.85
    }

    const baseN = fbm3D(v.x * frequency, v.y * frequency, v.z * frequency, octaves, seed)
    const ridgeN = ridgeWeight > 0 ? ridgeNoise3D(v.x * frequency * 1.45, v.y * frequency * 1.45, v.z * frequency * 1.45, 3, seed + 53) : 0
    let disp = lerp(baseN, ridgeN, ridgeWeight) * amplitude

    // Torn/craggy bottom crust edge for buns, bread slices & pastries
    if (bottomTear > 0 && ny < 0.28) {
      const weight = 1 - ny / 0.28
      const tear = ridgeNoise3D(v.x * frequency * 2.1, v.y * 4, v.z * frequency * 2.1, 3, seed + 97)
      disp += tear * bottomTear * weight
    }

    // Stem indentation on top of tomatoes/produce
    if (topIndent > 0 && ny > 0.72) {
      const radial = Math.hypot(v.x, v.z)
      const rim = Math.exp(-radial * radial * 24)
      v.y -= rim * topIndent * ((ny - 0.72) / 0.28)
    }

    v.addScaledVector(n, disp)
    pos.setXYZ(i, v.x, v.y, v.z)

    if (colors) {
      // Darken recessed crevices subtly (cavity AO) while keeping raised peaks warm & bright
      const h = THREE.MathUtils.clamp(0.84 + (disp / Math.max(0.001, amplitude)) * 0.22, 0.66, 1.04)
      colors[i * 3] = h
      colors[i * 3 + 1] = h * 0.98
      colors[i * 3 + 2] = h * 0.94
    }
  }

  if (colors) {
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()

  // Smooth-weld recomputed normals on non-indexed geometries (IcosahedronGeometry) to eliminate triangle facet lines!
  if (!geo.index) {
    const postNormals = new Map<string, THREE.Vector3>()
    const pNorm = geo.attributes.normal
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      n.fromBufferAttribute(pNorm, i)
      const k = keyOf(v.x, v.y, v.z)
      const acc = postNormals.get(k)
      if (acc) acc.add(n)
      else postNormals.set(k, n.clone())
    }
    for (const wn of postNormals.values()) {
      if (wn.lengthSq() > 1e-8) wn.normalize()
    }
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i)
      const wn = postNormals.get(keyOf(v.x, v.y, v.z))
      if (wn) pNorm.setXYZ(i, wn.x, wn.y, wn.z)
    }
    pNorm.needsUpdate = true
  }
  return geo
}

export type CrustyMeshKind =
  | 'drumstick'
  | 'bun'
  | 'tomato'
  | 'mushroom'
  | 'meatChunk'
  | 'lumpia'
  | 'cheeseCorn'
  | 'onion'
  | 'garlic'

export interface CrustyMeshOptions {
  color?: THREE.ColorRepresentation
  cookedColor?: string
  scale?: number
  seed?: number
  map?: THREE.Texture | null
}

/**
 * High-subdivision displaced procedural food mesh builder (`createCrustyMesh`).
 * Ensures silhouettes have genuine physical relief (craggy fried batter flakes,
 * blistered bread crusts, lobed tomatoes with stem dimples, organic mushroom caps).
 */
export function createCrustyMesh(kind: CrustyMeshKind, opts: CrustyMeshOptions = {}): THREE.Group {
  const g = new THREE.Group()
  const seed = opts.seed ?? 23
  const sc = opts.scale ?? 1

  if (kind === 'drumstick') {
    const pts = [
      new THREE.Vector2(0, -0.45),
      new THREE.Vector2(0.18, -0.41),
      new THREE.Vector2(0.34, -0.2),
      new THREE.Vector2(0.36, 0.04),
      new THREE.Vector2(0.26, 0.25),
      new THREE.Vector2(0.12, 0.37),
      new THREE.Vector2(0, 0.44),
    ]
    // High-density 48-segment lathe so crispy fried batter ridges visibly shatter the silhouette!
    const geo = new THREE.LatheGeometry(pts, 48)
    applyOrganicDisplacement(geo, {
      amplitude: 0.064,
      frequency: 8.8,
      octaves: 4,
      ridgeWeight: 0.78,
      asymmetry: 0.08,
      seed,
      bakeCavityAO: true,
    })
    const mat = createRealisticFoodMaterial('friedBatter', {
      color: opts.color ?? '#ffffff',
      map: opts.map,
      cookedColor: opts.cookedColor,
      vertexColors: true,
    })
    const meat = new THREE.Mesh(geo, mat)
    meat.rotation.z = -Math.PI / 2
    meat.scale.set(0.84, 1, 0.92)
    meat.position.y = 0.28
    meat.castShadow = true
    meat.receiveShadow = true
    g.add(meat)

    const boneMat = createRealisticFoodMaterial('powderyDust', { color: '#efe7d6' })
    const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.058, 0.32, 16), boneMat)
    bone.rotation.z = Math.PI / 2
    bone.position.set(0.47, 0.26, 0)
    bone.castShadow = true
    bone.receiveShadow = true
    g.add(bone)
    for (const dz of [-0.04, 0.04]) {
      const k = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), boneMat)
      k.position.set(0.62, 0.26, dz)
      k.castShadow = true
      g.add(k)
    }
  } else if (kind === 'bun') {
    const geo = new THREE.SphereGeometry(0.42, 40, 28)
    geo.scale(1.18, 0.68, 0.96)
    applyOrganicDisplacement(geo, {
      amplitude: 0.032,
      frequency: 5.2,
      octaves: 4,
      ridgeWeight: 0.22,
      asymmetry: 0.09,
      bottomTear: 0.048,
      seed,
      bakeCavityAO: true,
    })
    const mat = createRealisticFoodMaterial('bakedCrust', {
      color: opts.color ?? '#ffffff',
      vertexColors: true,
    })
    const m = new THREE.Mesh(geo, mat)
    m.position.y = 0.26
    m.castShadow = true
    m.receiveShadow = true
    g.add(m)
  } else if (kind === 'tomato') {
    const geo = new THREE.SphereGeometry(0.29, 36, 26)
    geo.scale(1.08, 0.84, 1.08)
    // Add natural 5-lobe tomato ribs + stem indentation
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const ang = Math.atan2(z, x)
      const lobe = 1 + Math.sin(ang * 5 + seed) * 0.035
      pos.setX(i, x * lobe)
      pos.setZ(i, z * lobe)
    }
    applyOrganicDisplacement(geo, {
      amplitude: 0.014,
      frequency: 4.5,
      octaves: 3,
      asymmetry: 0.05,
      topIndent: 0.058,
      seed,
    })
    const body = new THREE.Mesh(geo, createRealisticFoodMaterial('plumpProduce', { color: opts.color ?? '#d93f32' }))
    body.position.y = 0.24
    body.castShadow = true
    body.receiveShadow = true
    g.add(body)

    const calyxMat = createRealisticFoodMaterial('leafyGreen', { color: '#4c7a36' })
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      const sep = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.14, 7), calyxMat)
      sep.rotation.z = Math.PI * 0.44
      sep.rotation.y = a
      sep.position.set(Math.cos(a) * 0.068, 0.43, Math.sin(a) * 0.068)
      sep.castShadow = true
      g.add(sep)
    }
  } else if (kind === 'mushroom') {
    const capGeo = new THREE.SphereGeometry(0.25, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.58)
    capGeo.scale(1.12, 0.72, 1.05)
    applyOrganicDisplacement(capGeo, { amplitude: 0.018, frequency: 6, octaves: 3, asymmetry: 0.07, seed })
    const cap = new THREE.Mesh(capGeo, createRealisticFoodMaterial('bakedCrust', { color: '#9c7858', map: null }))
    cap.position.y = 0.24
    cap.castShadow = true
    cap.receiveShadow = true
    g.add(cap)

    const stalkGeo = new THREE.CylinderGeometry(0.095, 0.12, 0.24, 20, 6)
    applyOrganicDisplacement(stalkGeo, { amplitude: 0.012, frequency: 7, octaves: 2, seed: seed + 5 })
    const stalk = new THREE.Mesh(stalkGeo, createRealisticFoodMaterial('powderyDust', { color: '#ece3d3' }))
    stalk.position.y = 0.12
    stalk.castShadow = true
    g.add(stalk)
  } else if (kind === 'meatChunk') {
    const geo = new THREE.IcosahedronGeometry(0.32, 3)
    geo.scale(1.22, 0.72, 0.94)
    applyOrganicDisplacement(geo, {
      amplitude: 0.044,
      frequency: 6.4,
      octaves: 4,
      ridgeWeight: 0.45,
      asymmetry: 0.1,
      seed,
      bakeCavityAO: true,
    })
    const m = new THREE.Mesh(
      geo,
      createRealisticFoodMaterial('meatSavory', {
        color: opts.color ?? '#8b4a26',
        cookedColor: opts.cookedColor,
        map: opts.map,
        vertexColors: true,
      }),
    )
    m.position.y = 0.22
    m.castShadow = true
    m.receiveShadow = true
    g.add(m)
  } else if (kind === 'lumpia') {
    const geo = new THREE.CapsuleGeometry(0.145, 0.92, 14, 28)
    geo.rotateZ(Math.PI / 2)
    applyOrganicDisplacement(geo, {
      amplitude: 0.022,
      frequency: 11.5,
      octaves: 3,
      ridgeWeight: 0.58,
      asymmetry: 0.04,
      seed,
      bakeCavityAO: true,
    })
    const m = new THREE.Mesh(
      geo,
      createRealisticFoodMaterial('friedBatter', {
        color: opts.color ?? '#ffffff',
        map: opts.map,
        cookedColor: opts.cookedColor,
        vertexColors: true,
      }),
    )
    m.position.y = 0.16
    m.castShadow = true
    m.receiveShadow = true
    g.add(m)
  } else if (kind === 'cheeseCorn') {
    const geo = new THREE.SphereGeometry(0.38, 36, 24)
    geo.scale(1.25, 0.56, 1.05)
    applyOrganicDisplacement(geo, {
      amplitude: 0.042,
      frequency: 8.2,
      octaves: 4,
      ridgeWeight: 0.5,
      asymmetry: 0.06,
      seed,
      bakeCavityAO: true,
    })
    const m = new THREE.Mesh(
      geo,
      createRealisticFoodMaterial('bakedCheeseCorn', { color: opts.color ?? '#ffffff', vertexColors: true }),
    )
    m.position.y = 0.22
    m.castShadow = true
    m.receiveShadow = true
    g.add(m)
  } else if (kind === 'onion') {
    const geo = new THREE.SphereGeometry(0.27, 32, 22)
    geo.scale(1.06, 0.92, 1.04)
    // Longitudinal papery ridges
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const ang = Math.atan2(z, x)
      const rib = 1 + Math.sin(ang * 14) * 0.018
      pos.setX(i, x * rib)
      pos.setZ(i, z * rib)
    }
    applyOrganicDisplacement(geo, { amplitude: 0.015, frequency: 5.5, octaves: 3, asymmetry: 0.06, seed })
    const mat = createRealisticFoodMaterial('bakedCrust', { color: opts.color ?? '#9d4a6e', map: null })
    const body = new THREE.Mesh(geo, mat)
    body.position.y = 0.24
    body.castShadow = true
    body.receiveShadow = true
    g.add(body)
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 12), mat)
    tip.position.y = 0.48
    tip.castShadow = true
    g.add(tip)
  } else if (kind === 'garlic') {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.18, 0.03),
      new THREE.Vector2(0.26, 0.14),
      new THREE.Vector2(0.2, 0.29),
      new THREE.Vector2(0.065, 0.41),
      new THREE.Vector2(0, 0.45),
    ]
    const geo = new THREE.LatheGeometry(pts, 32)
    // Clove lobes around circumference!
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const ang = Math.atan2(z, x)
      const clove = 1 + Math.abs(Math.sin(ang * 4)) * 0.085
      pos.setX(i, x * clove)
      pos.setZ(i, z * clove)
    }
    applyOrganicDisplacement(geo, { amplitude: 0.014, frequency: 6.5, octaves: 3, asymmetry: 0.05, seed })
    const mat = createRealisticFoodMaterial('powderyDust', { color: opts.color ?? '#f3ead9' })
    const bulb = new THREE.Mesh(geo, mat)
    bulb.castShadow = true
    bulb.receiveShadow = true
    g.add(bulb)
    const root = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.09, 0.04, 14),
      createRealisticFoodMaterial('woodBoard', { color: '#b89b78', map: null }),
    )
    root.position.y = 0.018
    g.add(root)
  }

  if (sc !== 1) g.scale.setScalar(sc)
  return g
}

export interface BuiltCornCob {
  group: THREE.Group
  coreMesh: THREE.Mesh
  /** Organized by longitudinal strips (rows around circumference) so shaving peels realistic strips off! */
  kernelStrips: THREE.Mesh[][]
  shavedStrips: Set<number>
}

// Shared displaced kernel geometry for instancing/reuse across whole cobs and loose shaved kernels
let cachedKernelGeo: THREE.BufferGeometry | null = null
export function getDisplacedCornKernelGeometry(): THREE.BufferGeometry {
  if (cachedKernelGeo) return cachedKernelGeo
  const geo = new THREE.SphereGeometry(0.048, 10, 8)
  geo.scale(1.08, 0.84, 0.94)
  applyOrganicDisplacement(geo, { amplitude: 0.008, frequency: 14, octaves: 2, asymmetry: 0.08, seed: 88 })
  cachedKernelGeo = geo
  return geo
}

/**
 * Builds a realistic whole sweet corn cob:
 * - Pale fibrous displaced inner core (exposed as the knife shaves kernels off!)
 * - 8 longitudinal strips × 11 organically displaced golden corn kernels with warm shade variation
 * - Fibrous husk base & pith cross-section ends
 */
export function createWholeCornCobWithKernels(
  opts: { length?: number; strips?: number; kernelsPerStrip?: number; seed?: number } = {},
): BuiltCornCob {
  const length = opts.length ?? 0.92
  const stripCount = opts.strips ?? 8
  const kernelsPerStrip = opts.kernelsPerStrip ?? 11
  const seed = opts.seed ?? 61

  const group = new THREE.Group()
  group.name = 'whole_corn_cob'

  // 1. Pale fibrous inner cob core (lies horizontally along X axis so you can shave right along it!)
  const coreGeo = new THREE.CylinderGeometry(0.118, 0.142, length, 24, 12)
  coreGeo.rotateZ(Math.PI / 2)
  applyOrganicDisplacement(coreGeo, {
    amplitude: 0.012,
    frequency: 9.5,
    octaves: 3,
    ridgeWeight: 0.35,
    asymmetry: 0.04,
    seed,
  })
  const coreMat = createRealisticFoodMaterial('cornCore', { color: '#efe5c2' })
  const coreMesh = new THREE.Mesh(coreGeo, coreMat)
  coreMesh.position.y = 0.185
  coreMesh.castShadow = true
  coreMesh.receiveShadow = true
  group.add(coreMesh)

  // Cut pith caps on both ends of the cob
  const capMat = createRealisticFoodMaterial('moistInterior', { color: '#f7f1d8' })
  for (const dir of [-1, 1]) {
    const cap = new THREE.Mesh(new THREE.CircleGeometry(dir < 0 ? 0.135 : 0.112, 18), capMat)
    cap.rotation.y = dir < 0 ? -Math.PI / 2 : Math.PI / 2
    cap.position.set(dir * (length * 0.5 + 0.004), 0.185, 0)
    group.add(cap)
  }

  // 2. Individual golden kernels arranged in longitudinal strips so shaving removes rows cleanly
  const kGeo = getDisplacedCornKernelGeometry()
  const kMats = [
    createRealisticFoodMaterial('cornKernel', { color: '#f4c73c' }),
    createRealisticFoodMaterial('cornKernel', { color: '#efc032' }),
    createRealisticFoodMaterial('cornKernel', { color: '#f8d55a' }),
  ]

  const kernelStrips: THREE.Mesh[][] = []
  for (let s = 0; s < stripCount; s++) {
    const strip: THREE.Mesh[] = []
    // Order strips starting from the top/front face where the knife shaves first!
    const angle = (s / stripCount) * Math.PI * 2 + Math.PI * 0.25
    for (let k = 0; k < kernelsPerStrip; k++) {
      const frac = (k + 0.5) / kernelsPerStrip // 0..1 along length
      const x = (frac - 0.5) * (length * 0.88)
      const taperR = THREE.MathUtils.lerp(0.168, 0.144, frac)
      const jitterA = ((s * 7 + k * 13) % 5 - 2) * 0.025
      const a = angle + jitterA
      const m = new THREE.Mesh(kGeo, kMats[(s + k) % kMats.length])
      m.position.set(x, 0.185 + Math.sin(a) * taperR, Math.cos(a) * taperR)
      m.rotation.set(a, 0, ((k % 3) - 1) * 0.08)
      m.castShadow = true
      m.receiveShadow = true
      group.add(m)
      strip.push(m)
    }
    kernelStrips.push(strip)
  }

  const built: BuiltCornCob = {
    group,
    coreMesh,
    kernelStrips,
    shavedStrips: new Set<number>(),
  }
  group.userData.cornCob = built
  return built
}
