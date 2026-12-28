import * as THREE from 'three'

export type GraphicsQuality = 'high' | 'medium'

/**
 * Food material presets modeled directly after tactile, stylized-realistic
 * collectible food photography (anti-plastic, high roughness variance, porous/craggy relief).
 */
export type FoodMaterialPreset =
  | 'bakedCrust'       // Toasted bread/buns, golden-amber-to-cream gradients, porous bump
  | 'friedBatter'      // Craggy fried chicken/lumpia/turon/chicharon crust, warm amber subsurface glow
  | 'glazedSauce'      // Localized glossy glazes, piped ketchup/mayo/mustard, caramelized bacon/adobo
  | 'caramelDrip'      // Deep amber transparent-sheen caramel glaze
  | 'brothLiquid'      // Rich soup/stew broth surface
  | 'powderyDust'      // Matte dusted powders, berry dust, rice, garlic chips, herb flecks
  | 'plumpProduce'     // Waxy cherry tomatoes, chilis, calamansi, dimpled produce
  | 'leafyGreen'       // Undulating veined greens (kangkong, pechay, cabbage, malunggay)
  | 'eggWhite'         // Soft satin poached/fried egg white
  | 'eggYolk'          // Translucent glossy golden yolk
  | 'creamyCustard'    // Silky flan custard, ube cream, melted cheese folds
  | 'bakedCheeseCorn'  // Bubbly browned baked cheese-corn surface
  | 'meatSavory'       // Braised/grilled pork, beef shank, oxtail, tapa with seared marbling
  | 'noodleStrand'     // Wavy satin-matte egg/rice noodles
  | 'crinkledFoil'     // Crinkled aluminum foil trays & llanera tin
  | 'ceramicDish'      // Subtle glazed stoneware plates & banded bowls
  | 'checkeredWrap'    // Matte pastel parchment/cloth checkered wrap

export interface StylizedFoodMatOptions {
  color?: THREE.ColorRepresentation
  secondaryColor?: THREE.ColorRepresentation
  roughness?: number
  clearcoat?: number
  bumpScale?: number
  fleckColor?: string
  fleckDensity?: number
  opacity?: number
  vertexColors?: boolean
  side?: THREE.Side
  map?: THREE.Texture | null
  cookedColor?: string
}

interface CachedMapSet {
  albedo?: THREE.CanvasTexture
  roughness: THREE.CanvasTexture
  bump: THREE.CanvasTexture
}

let currentQuality: GraphicsQuality = 'high'
const mapCache = new Map<string, CachedMapSet>()
const materialRegistry = new Set<{ mat: THREE.MeshPhysicalMaterial; preset: FoodMaterialPreset; baseClearcoat: number }>()

export function getGraphicsQuality(): GraphicsQuality {
  return currentQuality
}

export function setGraphicsQuality(quality: GraphicsQuality) {
  currentQuality = quality
  for (const entry of materialRegistry) {
    if (quality === 'medium') {
      entry.mat.clearcoat = entry.baseClearcoat * 0.35
      entry.mat.bumpScale = Math.min(entry.mat.bumpScale, 0.018)
      entry.mat.envMapIntensity = 0.38
    } else {
      entry.mat.clearcoat = entry.baseClearcoat
      entry.mat.envMapIntensity = 0.56
    }
    entry.mat.needsUpdate = true
  }
}

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  return [c, c.getContext('2d')!]
}

/** Seeded deterministic pseudo-random so textures look consistent and never flicker on rebuild. */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function buildPBRMapsForPreset(preset: FoodMaterialPreset): CachedMapSet {
  const cached = mapCache.get(preset)
  if (cached) return cached

  const size = 256
  const rng = mulberry32(preset.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17))

  // 1. Linear bump map (height/pores/crags/veins)
  const [bCanvas, bCtx] = makeCanvas(size)
  bCtx.fillStyle = '#808080'
  bCtx.fillRect(0, 0, size, size)

  // 2. Linear roughness variance map (anti-plastic breakup!)
  const [rCanvas, rCtx] = makeCanvas(size)
  rCtx.fillStyle = '#b8b8b8'
  rCtx.fillRect(0, 0, size, size)

  let albedoTex: THREE.CanvasTexture | undefined

  if (preset === 'friedBatter') {
    // Craggy fried chicken crust: clustered irregular sharp ridges + slightly oilier peaks (darker roughness)
    for (let i = 0; i < 160; i++) {
      const x = rng() * size
      const y = rng() * size
      const rad = 5 + rng() * 19
      const bright = rng() > 0.38
      const g = bCtx.createRadialGradient(x, y, 1, x, y, rad)
      g.addColorStop(0, bright ? 'rgba(250,250,250,0.65)' : 'rgba(20,20,20,0.65)')
      g.addColorStop(1, 'rgba(128,128,128,0)')
      bCtx.fillStyle = g
      bCtx.fillRect(0, 0, size, size)

      // Peaks are slightly oilier (lower roughness ~0.38), crevices stay matte (~0.84)
      const rg = rCtx.createRadialGradient(x, y, 1, x, y, rad)
      rg.addColorStop(0, bright ? 'rgba(92,92,92,0.55)' : 'rgba(220,220,220,0.6)')
      rg.addColorStop(1, 'rgba(170,170,170,0)')
      rCtx.fillStyle = rg
      rCtx.fillRect(0, 0, size, size)
    }
    const [aCanvas, aCtx] = makeCanvas(size)
    aCtx.fillStyle = '#d48d3f'
    aCtx.fillRect(0, 0, size, size)
    for (let i = 0; i < 190; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 4 + rng() * 18
      const g = aCtx.createRadialGradient(x, y, 1, x, y, r)
      const mode = rng()
      g.addColorStop(
        0,
        mode > 0.62
          ? 'rgba(246, 204, 126, 0.36)'
          : mode > 0.25
            ? 'rgba(156, 78, 22, 0.34)'
            : 'rgba(96, 42, 12, 0.3)',
      )
      g.addColorStop(1, 'rgba(0,0,0,0)')
      aCtx.fillStyle = g
      aCtx.fillRect(0, 0, size, size)
    }
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
  } else if (preset === 'bakedCrust') {
    // Toasted bread/buns: porous crumb pits + warm amber-to-cream baking gradient
    for (let i = 0; i < 420; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 1 + rng() * 3.6
      bCtx.fillStyle = rng() > 0.35 ? 'rgba(42,42,42,0.52)' : 'rgba(215,215,215,0.38)'
      bCtx.beginPath()
      bCtx.arc(x, y, r, 0, Math.PI * 2)
      bCtx.fill()
    }
    for (let i = 0; i < 65; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 12 + rng() * 28
      const rg = rCtx.createRadialGradient(x, y, 1, x, y, r)
      rg.addColorStop(0, rng() > 0.5 ? 'rgba(155,155,155,0.5)' : 'rgba(225,225,225,0.55)')
      rg.addColorStop(1, 'rgba(190,190,190,0)')
      rCtx.fillStyle = rg
      rCtx.fillRect(0, 0, size, size)
    }
    const [aCanvas, aCtx] = makeCanvas(size)
    const grad = aCtx.createLinearGradient(0, 0, 0, size)
    grad.addColorStop(0, '#c6732d')
    grad.addColorStop(0.28, '#e39e52')
    grad.addColorStop(0.65, '#f6e4bf')
    grad.addColorStop(1, '#ebd09a')
    aCtx.fillStyle = grad
    aCtx.fillRect(0, 0, size, size)
    for (let i = 0; i < 240; i++) {
      aCtx.fillStyle = rng() > 0.5 ? 'rgba(130, 68, 22, 0.16)' : 'rgba(255, 248, 232, 0.2)'
      aCtx.beginPath()
      aCtx.arc(rng() * size, rng() * size, 1 + rng() * 2.8, 0, Math.PI * 2)
      aCtx.fill()
    }
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
  } else if (preset === 'crinkledFoil') {
    // High-contrast crinkled aluminum foil facets
    for (let i = 0; i < 95; i++) {
      const x = rng() * size
      const y = rng() * size
      const w = 14 + rng() * 34
      bCtx.fillStyle = rng() > 0.5 ? 'rgba(235,235,235,0.45)' : 'rgba(35,35,35,0.45)'
      bCtx.beginPath()
      bCtx.moveTo(x, y)
      bCtx.lineTo(x + w, y + (rng() - 0.5) * 26)
      bCtx.lineTo(x + w * 0.4, y + w * 0.7)
      bCtx.closePath()
      bCtx.fill()

      rCtx.fillStyle = rng() > 0.5 ? 'rgba(42,42,42,0.55)' : 'rgba(128,128,128,0.45)'
      rCtx.fillRect(x - 6, y - 6, w * 0.7, w * 0.7)
    }
  } else if (preset === 'checkeredWrap') {
    const [aCanvas, aCtx] = makeCanvas(size)
    aCtx.fillStyle = '#fcf7eb'
    aCtx.fillRect(0, 0, size, size)
    const step = 32
    aCtx.fillStyle = 'rgba(222, 166, 98, 0.35)'
    for (let x = 0; x < size; x += step * 2) aCtx.fillRect(x, 0, step, size)
    for (let y = 0; y < size; y += step * 2) aCtx.fillRect(0, y, size, step)
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
    rCtx.fillStyle = '#dcdcdc'
    rCtx.fillRect(0, 0, size, size)
  } else if (preset === 'bakedCheeseCorn') {
    const [aCanvas, aCtx] = makeCanvas(size)
    aCtx.fillStyle = '#f2cf68'
    aCtx.fillRect(0, 0, size, size)
    for (let i = 0; i < 60; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 10 + rng() * 26
      const g = aCtx.createRadialGradient(x, y, 2, x, y, r)
      g.addColorStop(0, rng() > 0.45 ? 'rgba(182, 92, 24, 0.46)' : 'rgba(252, 232, 152, 0.4)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      aCtx.fillStyle = g
      aCtx.fillRect(0, 0, size, size)

      const bg = bCtx.createRadialGradient(x, y, 1, x, y, r * 0.8)
      bg.addColorStop(0, 'rgba(235,235,235,0.55)')
      bg.addColorStop(1, 'rgba(128,128,128,0)')
      bCtx.fillStyle = bg
      bCtx.fillRect(0, 0, size, size)
    }
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
  } else if (preset === 'leafyGreen') {
    // Organic leaf vein relief + soft waxy-to-matte roughness breakup
    bCtx.strokeStyle = 'rgba(230,230,230,0.65)'
    bCtx.lineWidth = 6
    bCtx.beginPath()
    bCtx.moveTo(128, 256)
    bCtx.lineTo(128, 8)
    bCtx.stroke()
    bCtx.lineWidth = 3
    for (let y = 32; y < 240; y += 28) {
      bCtx.beginPath()
      bCtx.moveTo(128, y)
      bCtx.quadraticCurveTo(72, y - 14, 14, y - 34)
      bCtx.moveTo(128, y)
      bCtx.quadraticCurveTo(184, y - 14, 242, y - 34)
      bCtx.stroke()
    }
    rCtx.fillStyle = '#a8a8a8'
    rCtx.fillRect(0, 0, size, size)
    for (let i = 0; i < 40; i++) {
      rCtx.fillStyle = rng() > 0.5 ? 'rgba(145,145,145,0.4)' : 'rgba(195,195,195,0.4)'
      rCtx.beginPath()
      rCtx.arc(rng() * size, rng() * size, 10 + rng() * 20, 0, Math.PI * 2)
      rCtx.fill()
    }
  } else if (preset === 'meatSavory') {
    // Sear patches, muscle grain, peppercorn/herb micro-bump & localized rendered fat gloss
    for (let i = 0; i < 120; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 6 + rng() * 22
      const g = bCtx.createRadialGradient(x, y, 1, x, y, r)
      g.addColorStop(0, rng() > 0.45 ? 'rgba(220,220,220,0.48)' : 'rgba(40,40,40,0.48)')
      g.addColorStop(1, 'rgba(128,128,128,0)')
      bCtx.fillStyle = g
      bCtx.fillRect(0, 0, size, size)

      const rg = rCtx.createRadialGradient(x, y, 1, x, y, r)
      rg.addColorStop(0, rng() > 0.55 ? 'rgba(85,85,85,0.52)' : 'rgba(215,215,215,0.55)')
      rg.addColorStop(1, 'rgba(165,165,165,0)')
      rCtx.fillStyle = rg
      rCtx.fillRect(0, 0, size, size)
    }
  } else {
    // General granular organic food bump + anti-plastic roughness modulation
    const img = bCtx.createImageData(size, size)
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (rng() - 0.5) * 115
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = 255
    }
    bCtx.putImageData(img, 0, 0)

    const rBase =
      preset === 'glazedSauce' || preset === 'caramelDrip' || preset === 'eggYolk' || preset === 'brothLiquid'
        ? 64
        : preset === 'powderyDust'
          ? 222
          : 162
    rCtx.fillStyle = `rgb(${rBase},${rBase},${rBase})`
    rCtx.fillRect(0, 0, size, size)
    for (let i = 0; i < 85; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 8 + rng() * 24
      const v = Math.min(245, Math.max(25, Math.round(rBase + (rng() - 0.5) * 75)))
      const rg = rCtx.createRadialGradient(x, y, 1, x, y, r)
      rg.addColorStop(0, `rgba(${v},${v},${v},0.48)`)
      rg.addColorStop(1, `rgba(${rBase},${rBase},${rBase},0)`)
      rCtx.fillStyle = rg
      rCtx.fillRect(0, 0, size, size)
    }
  }

  const bump = new THREE.CanvasTexture(bCanvas)
  bump.colorSpace = THREE.NoColorSpace
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping

  const roughness = new THREE.CanvasTexture(rCanvas)
  roughness.colorSpace = THREE.NoColorSpace
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping

  const result: CachedMapSet = { albedo: albedoTex, roughness, bump }
  mapCache.set(preset, result)
  return result
}

const PRESET_DEFAULTS: Record<
  FoodMaterialPreset,
  {
    color: string
    roughness: number
    metalness: number
    clearcoat: number
    clearcoatRoughness: number
    bumpScale: number
    sheen: number
    glow: number
  }
> = {
  bakedCrust: { color: '#e3a862', roughness: 0.82, metalness: 0, clearcoat: 0.04, clearcoatRoughness: 0.55, bumpScale: 0.024, sheen: 0.25, glow: 0.01 },
  friedBatter: { color: '#d48d3f', roughness: 0.72, metalness: 0, clearcoat: 0.22, clearcoatRoughness: 0.34, bumpScale: 0.036, sheen: 0.16, glow: 0.04 },
  glazedSauce: { color: '#8a2f15', roughness: 0.24, metalness: 0, clearcoat: 0.62, clearcoatRoughness: 0.18, bumpScale: 0.008, sheen: 0.05, glow: 0.03 },
  caramelDrip: { color: '#7e200a', roughness: 0.16, metalness: 0, clearcoat: 0.78, clearcoatRoughness: 0.1, bumpScale: 0.004, sheen: 0, glow: 0.03 },
  brothLiquid: { color: '#d89b4b', roughness: 0.18, metalness: 0, clearcoat: 0.68, clearcoatRoughness: 0.12, bumpScale: 0.005, sheen: 0, glow: 0.04 },
  powderyDust: { color: '#f7f3ea', roughness: 0.92, metalness: 0, clearcoat: 0, clearcoatRoughness: 0.8, bumpScale: 0.022, sheen: 0.35, glow: 0 },
  plumpProduce: { color: '#dd4638', roughness: 0.44, metalness: 0, clearcoat: 0.28, clearcoatRoughness: 0.28, bumpScale: 0.012, sheen: 0.12, glow: 0.01 },
  leafyGreen: { color: '#569444', roughness: 0.74, metalness: 0, clearcoat: 0.08, clearcoatRoughness: 0.45, bumpScale: 0.022, sheen: 0.28, glow: 0.01 },
  eggWhite: { color: '#fcfaf5', roughness: 0.5, metalness: 0, clearcoat: 0.18, clearcoatRoughness: 0.34, bumpScale: 0.007, sheen: 0.18, glow: 0.01 },
  eggYolk: { color: '#f59f1d', roughness: 0.2, metalness: 0, clearcoat: 0.66, clearcoatRoughness: 0.14, bumpScale: 0.004, sheen: 0.06, glow: 0.06 },
  creamyCustard: { color: '#f6df96', roughness: 0.38, metalness: 0, clearcoat: 0.32, clearcoatRoughness: 0.26, bumpScale: 0.008, sheen: 0.22, glow: 0.03 },
  bakedCheeseCorn: { color: '#ecc862', roughness: 0.46, metalness: 0, clearcoat: 0.36, clearcoatRoughness: 0.24, bumpScale: 0.026, sheen: 0.14, glow: 0.03 },
  meatSavory: { color: '#874824', roughness: 0.62, metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.35, bumpScale: 0.028, sheen: 0.14, glow: 0.02 },
  noodleStrand: { color: '#edd28c', roughness: 0.64, metalness: 0, clearcoat: 0.12, clearcoatRoughness: 0.42, bumpScale: 0.014, sheen: 0.22, glow: 0.01 },
  crinkledFoil: { color: '#dde2e7', roughness: 0.28, metalness: 0.88, clearcoat: 0.22, clearcoatRoughness: 0.22, bumpScale: 0.032, sheen: 0, glow: 0 },
  ceramicDish: { color: '#faf8f4', roughness: 0.32, metalness: 0, clearcoat: 0.42, clearcoatRoughness: 0.22, bumpScale: 0.004, sheen: 0.06, glow: 0 },
  checkeredWrap: { color: '#ffffff', roughness: 0.88, metalness: 0, clearcoat: 0, clearcoatRoughness: 0.8, bumpScale: 0.014, sheen: 0.32, glow: 0 },
}

/**
 * Reusable stylized-realistic PBR food material builder.
 * Combines cached procedural roughness/bump maps with anti-plastic roughness contrast
 * and automatic High/Medium quality scaling.
 */
export function createStylizedFoodMaterial(
  preset: FoodMaterialPreset,
  opts: StylizedFoodMatOptions = {},
): THREE.MeshPhysicalMaterial {
  const def = PRESET_DEFAULTS[preset]
  const maps = buildPBRMapsForPreset(preset)
  const color = new THREE.Color(opts.color ?? def.color)
  const baseClearcoat = opts.clearcoat ?? def.clearcoat

  const mat = new THREE.MeshPhysicalMaterial({
    color: opts.vertexColors ? 0xffffff : color,
    map: opts.map !== undefined ? opts.map : maps.albedo ?? null,
    roughness: opts.roughness ?? def.roughness,
    roughnessMap: maps.roughness,
    metalness: def.metalness,
    clearcoat: currentQuality === 'medium' ? baseClearcoat * 0.35 : baseClearcoat,
    clearcoatRoughness: def.clearcoatRoughness,
    bumpMap: maps.bump,
    bumpScale: opts.bumpScale ?? def.bumpScale,
    vertexColors: Boolean(opts.vertexColors),
    side: opts.side ?? THREE.FrontSide,
    envMapIntensity: currentQuality === 'medium' ? 0.38 : 0.56,
  })

  if (def.sheen > 0) {
    mat.sheen = def.sheen
    mat.sheenRoughness = 0.62
    mat.sheenColor = color.clone().lerp(new THREE.Color('#fff9ef'), 0.45)
  }
  if (def.glow > 0) {
    mat.emissive = color.clone()
    mat.emissiveIntensity = def.glow
  }
  if (opts.opacity !== undefined && opts.opacity < 1) {
    mat.transparent = true
    mat.opacity = opts.opacity
    mat.depthWrite = opts.opacity > 0.6
  }
  if (opts.cookedColor) {
    mat.userData.raw = '#' + color.getHexString()
    mat.userData.cooked = opts.cookedColor
  }

  materialRegistry.add({ mat, preset, baseClearcoat })
  return mat
}

/**
 * Organic multi-octave craggy vertex displacement (great for fried chicken batter crust,
 * chicharon, crispy pastries, braised meat chunks & hand-sculpted produce!).
 */
export function displaceCraggy(
  geo: THREE.BufferGeometry,
  amplitude = 0.045,
  freq = 9.5,
  ridgeSharpness = 1.6,
  seed = 4.2,
): THREE.BufferGeometry {
  const pos = geo.attributes.position
  const v = new THREE.Vector3()
  const n = new THREE.Vector3()
  geo.computeVertexNormals()
  const norm = geo.attributes.normal

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i)
    n.fromBufferAttribute(norm, i)
    const o1 = Math.sin(v.x * freq + seed) * Math.cos(v.y * freq * 1.17 + seed) * Math.sin(v.z * freq * 0.93 - seed)
    const o2 = Math.sin(v.x * freq * 2.3 - seed * 1.4) * Math.sin(v.z * freq * 2.1 + v.y * freq * 1.8)
    const ridge = Math.pow(Math.abs(o1 * 0.65 + o2 * 0.35), ridgeSharpness) * (o1 >= 0 ? 1 : -0.45)
    v.addScaledVector(n, ridge * amplitude)
    pos.setXYZ(i, v.x, v.y, v.z)
  }
  geo.computeVertexNormals()
  return geo
}

/** All preset names exposed for the Material Studio side-by-side debug inspector. */
export const ALL_FOOD_PRESETS: Array<{ preset: FoodMaterialPreset; label: string; sampleShape: 'sphere' | 'drumstick' | 'donut' | 'box' }> = [
  { preset: 'friedBatter', label: 'Fried Batter', sampleShape: 'drumstick' },
  { preset: 'bakedCrust', label: 'Toasted Crust', sampleShape: 'box' },
  { preset: 'glazedSauce', label: 'Glazed Sauce', sampleShape: 'donut' },
  { preset: 'caramelDrip', label: 'Caramel Glaze', sampleShape: 'sphere' },
  { preset: 'meatSavory', label: 'Seared Meat', sampleShape: 'box' },
  { preset: 'bakedCheeseCorn', label: 'Cheese Corn', sampleShape: 'sphere' },
  { preset: 'creamyCustard', label: 'Custard / Cream', sampleShape: 'sphere' },
  { preset: 'leafyGreen', label: 'Leafy Greens', sampleShape: 'donut' },
  { preset: 'plumpProduce', label: 'Plump Produce', sampleShape: 'sphere' },
  { preset: 'eggYolk', label: 'Glossy Yolk', sampleShape: 'sphere' },
  { preset: 'powderyDust', label: 'Powdery / Rice', sampleShape: 'sphere' },
  { preset: 'crinkledFoil', label: 'Crinkled Foil', sampleShape: 'box' },
]
