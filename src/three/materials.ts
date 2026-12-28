import * as THREE from 'three'
import { createOrganicBumpMap } from './textures'

let sharedOrganicBump: THREE.Texture | null = null
const getOrganicBump = () => (sharedOrganicBump ||= createOrganicBumpMap(95, 256))

export interface ToyOpts {
  rough?: number
  clear?: number
  sheen?: number
  glow?: number
  metal?: number
  opacity?: number
  vertexColors?: boolean
  side?: THREE.Side
  map?: THREE.Texture | null
  bumpMap?: THREE.Texture | null
  bumpScale?: number
}

export function toy(color: THREE.ColorRepresentation, o: ToyOpts = {}): THREE.MeshPhysicalMaterial {
  const c = new THREE.Color(color)
  const m = new THREE.MeshPhysicalMaterial({
    color: o.vertexColors ? 0xffffff : c,
    roughness: o.rough ?? 0.66,
    metalness: o.metal ?? 0,
    clearcoat: o.clear ?? 0.06,
    clearcoatRoughness: 0.42,
    reflectivity: 0.35,
    vertexColors: !!o.vertexColors,
    side: o.side ?? THREE.FrontSide,
    map: o.map ?? null,
    bumpMap: o.bumpMap === undefined ? getOrganicBump() : o.bumpMap,
    bumpScale: o.bumpScale ?? 0.014,
  })
  if (o.sheen) {
    m.sheen = o.sheen
    m.sheenRoughness = 0.62
    m.sheenColor = c.clone().lerp(new THREE.Color('#ffffff'), 0.45)
  }
  if (o.glow) {
    m.emissive = c.clone()
    m.emissiveIntensity = o.glow
  }
  if (o.opacity !== undefined && o.opacity < 1) {
    m.transparent = true
    m.opacity = o.opacity
    m.depthWrite = o.opacity > 0.6
  }
  return m
}

/** Wet, saucy, caramelized surfaces — realistic appetizing glaze without plastic glare. */
export const glossy = (c: THREE.ColorRepresentation, rough = 0.28, o: ToyOpts = {}) =>
  toy(c, { rough: Math.max(0.22, rough), clear: 0.48, bumpScale: 0.012, glow: 0.015, ...o })

/** Dry, textured surfaces: rice, leaves, raw produce, wrappers, bread, noodles. */
export const matte = (c: THREE.ColorRepresentation, rough = 0.84, o: ToyOpts = {}) =>
  toy(c, { rough, clear: 0, sheen: 0.22, bumpScale: 0.018, ...o })

/** Glazed ceramic stoneware. */
export const ceramic = (c: THREE.ColorRepresentation, map: THREE.Texture | null = null) =>
  toy(c, { rough: 0.32, clear: 0.46, bumpScale: 0.004, map })

/** Brushed steel / aluminium. */
export const metal = (c: THREE.ColorRepresentation = '#cfd5da', rough = 0.32) =>
  new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.85, roughness: rough, clearcoat: 0.2 })

/** Dark seasoned cast iron with subtle hammered bump texture. */
export const castIron = () =>
  new THREE.MeshPhysicalMaterial({
    color: '#2a2e33',
    metalness: 0.48,
    roughness: 0.56,
    clearcoat: 0.2,
    bumpMap: getOrganicBump(),
    bumpScale: 0.018,
  })

/** Clear glass (halo-halo glass, bottles). */
export function glassMat(tint: THREE.ColorRepresentation = '#ffffff', opacity = 0.32) {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    roughness: 0.04,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    transparent: true,
    opacity,
    depthWrite: false,
    side: THREE.DoubleSide,
    specularIntensity: 1,
  })
}

/** Liquids: broths, sauces, milk — organic surface relief without self-lit plastic washout. */
export function liquidMat(c: THREE.ColorRepresentation, opacity = 1) {
  return new THREE.MeshPhysicalMaterial({
    color: c,
    roughness: 0.22,
    metalness: 0,
    clearcoat: 0.45,
    clearcoatRoughness: 0.18,
    bumpMap: getOrganicBump(),
    bumpScale: 0.008,
    transparent: opacity < 1,
    opacity,
    depthWrite: opacity >= 0.95,
    envMapIntensity: 0.55,
  })
}

/** Marks a material as cookable — fry/grill steps lerp it to `cooked`. */
export function cookable<T extends THREE.MeshPhysicalMaterial>(m: T, cooked: string): T {
  m.userData.raw = '#' + m.color.getHexString()
  m.userData.cooked = cooked
  return m
}

/** Vertical colour gradient baked into vertex colours (flan, lumpia, rice). */
export function gradientY(
  geo: THREE.BufferGeometry,
  stops: Array<[number, string]>,
  axis: 'x' | 'y' | 'z' = 'y',
): THREE.BufferGeometry {
  geo.computeBoundingBox()
  const bb = geo.boundingBox!
  const pos = geo.attributes.position
  const min = bb.min[axis]
  const span = Math.max(1e-6, bb.max[axis] - min)
  const colors = new Float32Array(pos.count * 3)
  const cs = stops.map(([t, c]) => [t, new THREE.Color(c)] as const)
  const tmp = new THREE.Color()
  for (let i = 0; i < pos.count; i++) {
    const v = axis === 'x' ? pos.getX(i) : axis === 'y' ? pos.getY(i) : pos.getZ(i)
    const t = (v - min) / span
    let k = 0
    while (k < cs.length - 2 && t > cs[k + 1][0]) k++
    const [t0, c0] = cs[k]
    const [t1, c1] = cs[Math.min(k + 1, cs.length - 1)]
    const f = THREE.MathUtils.clamp((t - t0) / Math.max(1e-6, t1 - t0), 0, 1)
    tmp.copy(c0).lerp(c1, f)
    colors[i * 3] = tmp.r
    colors[i * 3 + 1] = tmp.g
    colors[i * 3 + 2] = tmp.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  return geo
}

/** Soft organic jitter for vertex positions (keeps toy smoothness, breaks CG perfection). */
export function wobble(geo: THREE.BufferGeometry, amount = 0.02, freq = 6, seed = Math.random() * 10) {
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const n =
      Math.sin(x * freq + seed) * Math.cos(z * freq * 1.3 + seed * 0.7) * Math.sin(y * freq * 0.8 + seed * 1.9)
    const len = Math.hypot(x, y, z) || 1
    const k = 1 + n * amount / Math.max(0.2, len)
    pos.setXYZ(i, x * k, y * k, z * k)
  }
  geo.computeVertexNormals()
  return geo
}

export function shade<T extends THREE.Object3D>(obj: T, cast = true, receive = true): T {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast
      c.receiveShadow = receive
    }
  })
  return obj
}

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[]) {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = true
  m.receiveShadow = true
  return m
}
