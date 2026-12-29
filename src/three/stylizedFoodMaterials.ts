import * as THREE from 'three'
import { syncFilipinoMaterialsQuality } from './filipinoFoodPresets'

export type GraphicsQuality = 'high' | 'medium'

/**
 * Tactile, anti-plastic realistic food material presets calibrated for Three.js r188.
 * Every preset pairs a 512x512 baked procedural normalMap + explicit roughnessMap
 * (with base `roughness: 1.0` so the roughnessMap controls exact micro-surface ranges)
 * + mottled AO-baked albedo.
 */
export type FoodMaterialPreset =
  | 'bakedCrust'       // Dry toasted bread/buns/garlic skin: roughness 0.78–0.96, clearcoat 0
  | 'friedBatter'      // Craggy fried chicken/lumpia: roughness 0.45–0.75 (greasy peaks, matte crevices)
  | 'glazedSauce'      // Localized glossy glazes, piped ketchup/mayo, adobo reduction: roughness 0.18–0.36
  | 'caramelDrip'      // Deep amber glossy caramel syrup: roughness 0.14–0.28, clearcoat 0.50
  | 'brothLiquid'      // Rich soup/stew broth surface: roughness 0.16–0.30, clearcoat 0.48
  | 'powderyDust'      // Matte dusted powders, flour, rice, dry bone: roughness 0.84–0.96, clearcoat 0
  | 'plumpProduce'     // Organic tomatoes, chilis, onion skin: roughness 0.34–0.62, subtle wax sheen
  | 'moistInterior'    // Freshly cut tomato/onion/corn pith/mushroom interior: roughness 0.18–0.38, clearcoat 0.32
  | 'leafyGreen'       // Veined matte-waxy leafy greens: roughness 0.62–0.84, clearcoat 0
  | 'eggWhite'         // Soft satin cooked egg white: roughness 0.42–0.62, clearcoat 0.16
  | 'eggYolk'          // Translucent glossy golden yolk: roughness 0.18–0.30, clearcoat 0.46
  | 'creamyCustard'    // Silky flan custard, ube cream, melted cheese folds: roughness 0.32–0.48
  | 'bakedCheeseCorn'  // Bubbly browned cheese-corn crust: roughness 0.38–0.72
  | 'meatSavory'       // Braised/seared pork, beef shank, oxtail with marbling: roughness 0.48–0.80
  | 'noodleStrand'     // Wavy satin-matte egg/rice noodles: roughness 0.52–0.74
  | 'crinkledFoil'     // Crinkled aluminum foil trays & llanera tin: metalness 0.88
  | 'ceramicDish'      // Stoneware plates & banded ceramic bowls: roughness 0.28–0.44
  | 'checkeredWrap'    // Matte pastel parchment/cloth checkered wrap: roughness 0.84–0.96, clearcoat 0
  | 'woodBoard'        // End-grain / warm butcher-block wooden cutting board: roughness 0.78–0.94, clearcoat 0
  | 'cornKernel'       // Plump sweet yellow corn kernels: roughness 0.26–0.44, clearcoat 0.24
  | 'cornCore'         // Dry fibrous pale inner corn cob core: roughness 0.80–0.95, clearcoat 0
  | 'pancakeStack'     // Airy golden-cream griddle pancake surface: roughness 0.78–0.94, clearcoat 0

export interface StylizedFoodMatOptions {
  color?: THREE.ColorRepresentation
  secondaryColor?: THREE.ColorRepresentation
  roughness?: number
  clearcoat?: number
  normalStrength?: number
  bumpScale?: number
  opacity?: number
  vertexColors?: boolean
  side?: THREE.Side
  map?: THREE.Texture | null
  cookedColor?: string
}

interface CachedMapSet {
  albedo?: THREE.CanvasTexture
  roughness: THREE.CanvasTexture
  normal: THREE.CanvasTexture
}

let currentQuality: GraphicsQuality = 'high'
const mapCache = new Map<string, CachedMapSet>()
const materialRegistry = new Set<{
  mat: THREE.MeshPhysicalMaterial
  preset: FoodMaterialPreset
  baseClearcoat: number
  baseNormalScale: number
}>()

export function getGraphicsQuality(): GraphicsQuality {
  return currentQuality
}

export function setGraphicsQuality(quality: GraphicsQuality) {
  currentQuality = quality
  syncFilipinoMaterialsQuality(quality)
  for (const entry of materialRegistry) {
    if (quality === 'medium') {
      entry.mat.clearcoat = entry.baseClearcoat * 0.35
      entry.mat.normalScale.setScalar(entry.baseNormalScale * 0.65)
      entry.mat.envMapIntensity = 0.28
    } else {
      entry.mat.clearcoat = entry.baseClearcoat
      entry.mat.normalScale.setScalar(entry.baseNormalScale)
      entry.mat.envMapIntensity = 0.42
    }
    entry.mat.needsUpdate = true
  }
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  return [c, c.getContext('2d')!]
}

/** Deterministic PRNG for repeatable baked PBR maps. */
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

/**
 * Converts a grayscale height canvas into a true tangent-space RGB Normal Map
 * using a 3x3 Sobel filter so light shatters cleanly across pores, crust blisters,
 * wood grain, and fried batter ridges.
 */
function heightCanvasToNormalTexture(heightCanvas: HTMLCanvasElement, strength = 2.6): THREE.CanvasTexture {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const hCtx = heightCanvas.getContext('2d')!
  const src = hCtx.getImageData(0, 0, w, h).data

  const [nCanvas, nCtx] = makeCanvas(w)
  const dst = nCtx.createImageData(w, h)
  const out = dst.data

  const sample = (x: number, y: number) => {
    const wx = ((x % w) + w) % w
    const wy = ((y % h) + h) % h
    return src[(wy * w + wx) * 4] / 255
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1)
      const t = sample(x, y - 1)
      const tr = sample(x + 1, y - 1)
      const l = sample(x - 1, y)
      const r = sample(x + 1, y)
      const bl = sample(x - 1, y + 1)
      const b = sample(x, y + 1)
      const br = sample(x + 1, y + 1)

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength
      const dz = 1.0
      const inv = 1 / Math.hypot(dx, dy, dz)

      const idx = (y * w + x) * 4
      out[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255)
      out[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255)
      out[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255)
      out[idx + 3] = 255
    }
  }
  nCtx.putImageData(dst, 0, 0)

  const tex = new THREE.CanvasTexture(nCanvas)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

/** Writes high-frequency per-pixel micro-grain into a roughness canvas clamped to [minR, maxR]. */
function fillRoughnessRange(
  ctx: CanvasRenderingContext2D,
  size: number,
  minR: number,
  maxR: number,
  rng: () => number,
  blotchCount = 110,
) {
  const minB = Math.round(minR * 255)
  const maxB = Math.round(maxR * 255)
  const midB = Math.round(((minR + maxR) * 0.5) * 255)

  const img = ctx.createImageData(size, size)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.min(maxB, Math.max(minB, Math.round(midB + (rng() - 0.5) * (maxB - minB) * 0.72)))
    d[i] = d[i + 1] = d[i + 2] = v
    d[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)

  for (let i = 0; i < blotchCount; i++) {
    const x = rng() * size
    const y = rng() * size
    const rad = 10 + rng() * 38
    const v = Math.round(minB + rng() * (maxB - minB))
    const g = ctx.createRadialGradient(x, y, 2, x, y, rad)
    g.addColorStop(0, `rgba(${v},${v},${v},0.52)`)
    g.addColorStop(1, `rgba(${midB},${midB},${midB},0)`)
    ctx.fillStyle = g
    ctx.fillRect(0, 0, size, size)
  }
}

function buildPBRMapsForPreset(preset: FoodMaterialPreset): CachedMapSet {
  const cached = mapCache.get(preset)
  if (cached) return cached

  const size = 512
  const rng = mulberry32(preset.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 29))

  const [hCanvas, hCtx] = makeCanvas(size)
  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, size, size)

  const [rCanvas, rCtx] = makeCanvas(size)
  let albedoTex: THREE.CanvasTexture | undefined
  let normalStrength = 2.6

  if (preset === 'friedBatter') {
    // Craggy fried chicken batter: sharp peaks with oilier sheen (0.45) vs darkened matte crevices (0.75)!
    normalStrength = 4.2
    fillRoughnessRange(rCtx, size, 0.58, 0.78, rng, 90)

    const [aCanvas, aCtx] = makeCanvas(size)
    aCtx.fillStyle = '#c88034'
    aCtx.fillRect(0, 0, size, size)

    for (let i = 0; i < 420; i++) {
      const x = rng() * size
      const y = rng() * size
      const rad = 6 + rng() * 28
      const isPeak = rng() > 0.42

      // Heightfield flake/crag
      const hg = hCtx.createRadialGradient(x, y, 1, x, y, rad)
      hg.addColorStop(0, isPeak ? 'rgba(255,255,255,0.72)' : 'rgba(12,12,12,0.74)')
      hg.addColorStop(1, 'rgba(128,128,128,0)')
      hCtx.fillStyle = hg
      hCtx.fillRect(0, 0, size, size)

      // Greasy specular highlights ONLY on raised peaks (0.45), matte troughs (0.75)
      const rg = rCtx.createRadialGradient(x, y, 1, x, y, rad * 0.9)
      rg.addColorStop(0, isPeak ? 'rgba(114,114,114,0.68)' : 'rgba(196,196,196,0.65)')
      rg.addColorStop(1, 'rgba(165,165,165,0)')
      rCtx.fillStyle = rg
      rCtx.fillRect(0, 0, size, size)

      // Albedo with baked crevice AO & warm golden fried flake mottling
      const ag = aCtx.createRadialGradient(x, y, 1, x, y, rad)
      ag.addColorStop(
        0,
        isPeak
          ? rng() > 0.45
            ? 'rgba(238, 188, 108, 0.42)'
            : 'rgba(216, 148, 62, 0.36)'
          : 'rgba(84, 38, 12, 0.42)',
      )
      ag.addColorStop(1, 'rgba(0,0,0,0)')
      aCtx.fillStyle = ag
      aCtx.fillRect(0, 0, size, size)
    }

    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
    albedoTex.anisotropy = 4
  } else if (preset === 'bakedCrust' || preset === 'pancakeStack') {
    // Dry porous bread/bun/pancake crust: strictly matte 0.78–0.96, zero plastic sheen!
    normalStrength = 3.4
    fillRoughnessRange(rCtx, size, 0.78, 0.96, rng, 130)

    for (let i = 0; i < 1400; i++) {
      const x = rng() * size
      const y = rng() * size
      const rad = 1.2 + rng() * 5.2
      hCtx.fillStyle = rng() > 0.32 ? 'rgba(32,32,32,0.58)' : 'rgba(220,220,220,0.42)'
      hCtx.beginPath()
      hCtx.arc(x, y, rad, 0, Math.PI * 2)
      hCtx.fill()
    }
    for (let i = 0; i < 95; i++) {
      const x = rng() * size
      const y = rng() * size
      const rad = 14 + rng() * 36
      const g = hCtx.createRadialGradient(x, y, 2, x, y, rad)
      g.addColorStop(0, rng() > 0.5 ? 'rgba(225,225,225,0.4)' : 'rgba(40,40,40,0.4)')
      g.addColorStop(1, 'rgba(128,128,128,0)')
      hCtx.fillStyle = g
      hCtx.fillRect(0, 0, size, size)
    }

    const [aCanvas, aCtx] = makeCanvas(size)
    const grad = aCtx.createLinearGradient(0, 0, 0, size)
    if (preset === 'pancakeStack') {
      grad.addColorStop(0, '#c67d34')
      grad.addColorStop(0.45, '#dfa156')
      grad.addColorStop(1, '#f4dfae')
    } else {
      grad.addColorStop(0, '#b56322')
      grad.addColorStop(0.28, '#d99044')
      grad.addColorStop(0.68, '#f0dbb2')
      grad.addColorStop(1, '#dfb982')
    }
    aCtx.fillStyle = grad
    aCtx.fillRect(0, 0, size, size)
    for (let i = 0; i < 650; i++) {
      aCtx.fillStyle = rng() > 0.48 ? 'rgba(110, 52, 16, 0.19)' : 'rgba(255, 246, 224, 0.22)'
      aCtx.beginPath()
      aCtx.arc(rng() * size, rng() * size, 1.5 + rng() * 4.5, 0, Math.PI * 2)
      aCtx.fill()
    }
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
    albedoTex.anisotropy = 4
  } else if (preset === 'woodBoard') {
    // Butcher-block hardwood grain with knife-score micro-grooves: matte 0.78–0.94!
    normalStrength = 3.2
    fillRoughnessRange(rCtx, size, 0.78, 0.94, rng, 90)
    const [aCanvas, aCtx] = makeCanvas(size)
    aCtx.fillStyle = '#d7b892'
    aCtx.fillRect(0, 0, size, size)
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin(y * 0.055) * 14 + Math.sin(y * 0.19) * 5
      const shade = Math.round(wave)
      aCtx.fillStyle = shade > 0 ? `rgba(148, 102, 58, ${0.08 + (shade / 24) * 0.12})` : `rgba(246, 226, 198, 0.09)`
      aCtx.fillRect(0, y, size, 2)
      hCtx.fillStyle = shade > 0 ? 'rgba(92,92,92,0.45)' : 'rgba(166,166,166,0.4)'
      hCtx.fillRect(0, y, size, 2)
    }
    // Subtle real knife marks across the board center
    for (let i = 0; i < 65; i++) {
      const x1 = 40 + rng() * (size - 80)
      const y1 = 60 + rng() * (size - 120)
      const len = 18 + rng() * 68
      const ang = (rng() - 0.5) * 0.45
      hCtx.strokeStyle = 'rgba(28,28,28,0.52)'
      hCtx.lineWidth = 1.2
      hCtx.beginPath()
      hCtx.moveTo(x1, y1)
      hCtx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len)
      hCtx.stroke()

      aCtx.strokeStyle = 'rgba(116, 80, 46, 0.22)'
      aCtx.lineWidth = 1
      aCtx.beginPath()
      aCtx.moveTo(x1, y1)
      aCtx.lineTo(x1 + Math.cos(ang) * len, y1 + Math.sin(ang) * len)
      aCtx.stroke()
    }
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
    albedoTex.anisotropy = 4
  } else if (preset === 'crinkledFoil') {
    normalStrength = 4.0
    fillRoughnessRange(rCtx, size, 0.2, 0.48, rng, 80)
    for (let i = 0; i < 220; i++) {
      const x = rng() * size
      const y = rng() * size
      const w = 18 + rng() * 52
      hCtx.fillStyle = rng() > 0.5 ? 'rgba(240,240,240,0.48)' : 'rgba(22,22,22,0.48)'
      hCtx.beginPath()
      hCtx.moveTo(x, y)
      hCtx.lineTo(x + w, y + (rng() - 0.5) * 38)
      hCtx.lineTo(x + w * 0.42, y + w * 0.72)
      hCtx.closePath()
      hCtx.fill()
    }
  } else if (preset === 'checkeredWrap') {
    normalStrength = 1.6
    fillRoughnessRange(rCtx, size, 0.84, 0.96, rng, 60)
    const [aCanvas, aCtx] = makeCanvas(size)
    aCtx.fillStyle = '#f8f2e4'
    aCtx.fillRect(0, 0, size, size)
    const step = 64
    aCtx.fillStyle = 'rgba(214, 152, 86, 0.34)'
    for (let x = 0; x < size; x += step * 2) aCtx.fillRect(x, 0, step, size)
    for (let y = 0; y < size; y += step * 2) aCtx.fillRect(0, y, size, step)
    // Cloth weave micro-bump
    for (let i = 0; i < size; i += 4) {
      hCtx.fillStyle = 'rgba(158,158,158,0.35)'
      hCtx.fillRect(i, 0, 1, size)
      hCtx.fillRect(0, i, size, 1)
    }
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
  } else if (preset === 'bakedCheeseCorn') {
    normalStrength = 3.5
    fillRoughnessRange(rCtx, size, 0.38, 0.74, rng, 110)
    const [aCanvas, aCtx] = makeCanvas(size)
    aCtx.fillStyle = '#edc65c'
    aCtx.fillRect(0, 0, size, size)
    for (let i = 0; i < 140; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 12 + rng() * 38
      const g = aCtx.createRadialGradient(x, y, 2, x, y, r)
      g.addColorStop(0, rng() > 0.42 ? 'rgba(168, 78, 18, 0.48)' : 'rgba(252, 232, 148, 0.44)')
      g.addColorStop(1, 'rgba(0,0,0,0)')
      aCtx.fillStyle = g
      aCtx.fillRect(0, 0, size, size)

      const hg = hCtx.createRadialGradient(x, y, 1, x, y, r * 0.85)
      hg.addColorStop(0, 'rgba(240,240,240,0.6)')
      hg.addColorStop(1, 'rgba(128,128,128,0)')
      hCtx.fillStyle = hg
      hCtx.fillRect(0, 0, size, size)
    }
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
  } else if (preset === 'leafyGreen') {
    normalStrength = 3.2
    fillRoughnessRange(rCtx, size, 0.62, 0.84, rng, 85)
    hCtx.strokeStyle = 'rgba(236,236,236,0.7)'
    hCtx.lineWidth = 10
    hCtx.beginPath()
    hCtx.moveTo(256, 512)
    hCtx.lineTo(256, 16)
    hCtx.stroke()
    hCtx.lineWidth = 5
    for (let y = 56; y < 480; y += 52) {
      hCtx.beginPath()
      hCtx.moveTo(256, y)
      hCtx.quadraticCurveTo(140, y - 26, 24, y - 62)
      hCtx.moveTo(256, y)
      hCtx.quadraticCurveTo(372, y - 26, 488, y - 62)
      hCtx.stroke()
    }
  } else if (preset === 'meatSavory') {
    normalStrength = 3.4
    fillRoughnessRange(rCtx, size, 0.48, 0.82, rng, 120)
    for (let i = 0; i < 240; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 8 + rng() * 34
      const g = hCtx.createRadialGradient(x, y, 1, x, y, r)
      g.addColorStop(0, rng() > 0.45 ? 'rgba(225,225,225,0.52)' : 'rgba(30,30,30,0.52)')
      g.addColorStop(1, 'rgba(128,128,128,0)')
      hCtx.fillStyle = g
      hCtx.fillRect(0, 0, size, size)
    }
  } else if (preset === 'cornCore') {
    // Fibrous pale inner corn cob with socket dimples left behind after kernels are shaved!
    normalStrength = 3.6
    fillRoughnessRange(rCtx, size, 0.8, 0.95, rng, 100)
    const [aCanvas, aCtx] = makeCanvas(size)
    aCtx.fillStyle = '#ede2be'
    aCtx.fillRect(0, 0, size, size)
    for (let y = 16; y < size; y += 32) {
      for (let x = 16; x < size; x += 32) {
        const jx = x + (rng() - 0.5) * 6
        const jy = y + (rng() - 0.5) * 6
        hCtx.fillStyle = 'rgba(38,38,38,0.68)'
        hCtx.beginPath()
        hCtx.ellipse(jx, jy, 11, 8, 0, 0, Math.PI * 2)
        hCtx.fill()
        aCtx.fillStyle = 'rgba(168, 146, 98, 0.34)'
        aCtx.beginPath()
        aCtx.ellipse(jx, jy, 10, 7, 0, 0, Math.PI * 2)
        aCtx.fill()
      }
    }
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
  } else if (preset === 'cornKernel') {
    normalStrength = 1.6
    fillRoughnessRange(rCtx, size, 0.28, 0.48, rng, 70)
    const [aCanvas, aCtx] = makeCanvas(size)
    const grad = aCtx.createLinearGradient(0, 0, 0, size)
    grad.addColorStop(0, '#f9dc66')
    grad.addColorStop(0.55, '#f2c134')
    grad.addColorStop(1, '#dc9d1e')
    aCtx.fillStyle = grad
    aCtx.fillRect(0, 0, size, size)
    for (let i = 0; i < 160; i++) {
      hCtx.fillStyle = rng() > 0.5 ? 'rgba(165,165,165,0.28)' : 'rgba(96,96,96,0.28)'
      hCtx.beginPath()
      hCtx.arc(rng() * size, rng() * size, 4 + rng() * 14, 0, Math.PI * 2)
      hCtx.fill()
    }
    albedoTex = new THREE.CanvasTexture(aCanvas)
    albedoTex.colorSpace = THREE.SRGBColorSpace
    albedoTex.wrapS = albedoTex.wrapT = THREE.RepeatWrapping
  } else if (preset === 'moistInterior') {
    // Freshly cut juicy cross-section (tomato, onion, mushroom cut, garlic slice): 0.18–0.38!
    normalStrength = 2.0
    fillRoughnessRange(rCtx, size, 0.18, 0.38, rng, 95)
    for (let i = 0; i < 280; i++) {
      hCtx.fillStyle = rng() > 0.5 ? 'rgba(195,195,195,0.34)' : 'rgba(65,65,65,0.34)'
      hCtx.beginPath()
      hCtx.arc(rng() * size, rng() * size, 2 + rng() * 9, 0, Math.PI * 2)
      hCtx.fill()
    }
  } else {
    // General organic grain map calibrated explicitly to preset's physical roughness range
    const img = hCtx.createImageData(size, size)
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 128 + (rng() - 0.5) * 110
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v
      img.data[i + 3] = 255
    }
    hCtx.putImageData(img, 0, 0)

    const ranges: Partial<Record<FoodMaterialPreset, [number, number]>> = {
      glazedSauce: [0.18, 0.36],
      caramelDrip: [0.14, 0.28],
      brothLiquid: [0.16, 0.3],
      powderyDust: [0.84, 0.96],
      plumpProduce: [0.34, 0.62],
      eggWhite: [0.42, 0.62],
      eggYolk: [0.18, 0.3],
      creamyCustard: [0.32, 0.48],
      noodleStrand: [0.54, 0.74],
      ceramicDish: [0.28, 0.44],
    }
    const [minR, maxR] = ranges[preset] ?? [0.58, 0.84]
    fillRoughnessRange(rCtx, size, minR, maxR, rng, 110)
    normalStrength = preset === 'powderyDust' ? 2.8 : 1.5
  }

  const normal = heightCanvasToNormalTexture(hCanvas, normalStrength)
  const roughness = new THREE.CanvasTexture(rCanvas)
  roughness.colorSpace = THREE.NoColorSpace
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping
  roughness.anisotropy = 4

  const result: CachedMapSet = { albedo: albedoTex, roughness, normal }
  mapCache.set(preset, result)
  return result
}

const PRESET_DEFAULTS: Record<
  FoodMaterialPreset,
  {
    color: string
    metalness: number
    clearcoat: number
    clearcoatRoughness: number
    normalScale: number
    sheen: number
    glow: number
  }
> = {
  bakedCrust: { color: '#e2a45c', metalness: 0, clearcoat: 0, clearcoatRoughness: 0.9, normalScale: 1.25, sheen: 0.28, glow: 0 },
  pancakeStack: { color: '#e6b26a', metalness: 0, clearcoat: 0, clearcoatRoughness: 0.9, normalScale: 1.15, sheen: 0.3, glow: 0 },
  friedBatter: { color: '#d48d3f', metalness: 0, clearcoat: 0.08, clearcoatRoughness: 0.48, normalScale: 1.4, sheen: 0.14, glow: 0.02 },
  glazedSauce: { color: '#8a2f15', metalness: 0, clearcoat: 0.42, clearcoatRoughness: 0.2, normalScale: 0.45, sheen: 0.06, glow: 0.02 },
  caramelDrip: { color: '#7e200a', metalness: 0, clearcoat: 0.5, clearcoatRoughness: 0.14, normalScale: 0.25, sheen: 0, glow: 0.02 },
  brothLiquid: { color: '#d89b4b', metalness: 0, clearcoat: 0.48, clearcoatRoughness: 0.16, normalScale: 0.3, sheen: 0, glow: 0.02 },
  powderyDust: { color: '#f5f0e5', metalness: 0, clearcoat: 0, clearcoatRoughness: 0.95, normalScale: 1.05, sheen: 0.36, glow: 0 },
  plumpProduce: { color: '#dd4638', metalness: 0, clearcoat: 0.14, clearcoatRoughness: 0.38, normalScale: 0.72, sheen: 0.16, glow: 0 },
  moistInterior: { color: '#f4dfd8', metalness: 0, clearcoat: 0.34, clearcoatRoughness: 0.24, normalScale: 0.82, sheen: 0.14, glow: 0.01 },
  leafyGreen: { color: '#569444', metalness: 0, clearcoat: 0, clearcoatRoughness: 0.7, normalScale: 1.15, sheen: 0.3, glow: 0 },
  eggWhite: { color: '#fcfaf5', metalness: 0, clearcoat: 0.14, clearcoatRoughness: 0.38, normalScale: 0.4, sheen: 0.2, glow: 0 },
  eggYolk: { color: '#f59f1d', metalness: 0, clearcoat: 0.46, clearcoatRoughness: 0.16, normalScale: 0.22, sheen: 0.08, glow: 0.04 },
  creamyCustard: { color: '#f6df96', metalness: 0, clearcoat: 0.22, clearcoatRoughness: 0.3, normalScale: 0.4, sheen: 0.22, glow: 0.02 },
  bakedCheeseCorn: { color: '#ecc862', metalness: 0, clearcoat: 0.2, clearcoatRoughness: 0.32, normalScale: 1.2, sheen: 0.14, glow: 0.02 },
  meatSavory: { color: '#874824', metalness: 0, clearcoat: 0.08, clearcoatRoughness: 0.44, normalScale: 1.25, sheen: 0.16, glow: 0.01 },
  noodleStrand: { color: '#edd28c', metalness: 0, clearcoat: 0.06, clearcoatRoughness: 0.5, normalScale: 0.75, sheen: 0.22, glow: 0 },
  crinkledFoil: { color: '#dde2e7', metalness: 0.88, clearcoat: 0.12, clearcoatRoughness: 0.28, normalScale: 1.35, sheen: 0, glow: 0 },
  ceramicDish: { color: '#faf8f4', metalness: 0, clearcoat: 0.28, clearcoatRoughness: 0.26, normalScale: 0.22, sheen: 0.05, glow: 0 },
  checkeredWrap: { color: '#ffffff', metalness: 0, clearcoat: 0, clearcoatRoughness: 0.95, normalScale: 0.85, sheen: 0.34, glow: 0 },
  woodBoard: { color: '#e6d3b8', metalness: 0, clearcoat: 0, clearcoatRoughness: 0.95, normalScale: 1.2, sheen: 0.22, glow: 0 },
  cornKernel: { color: '#f5c73d', metalness: 0, clearcoat: 0.24, clearcoatRoughness: 0.28, normalScale: 0.65, sheen: 0.14, glow: 0.01 },
  cornCore: { color: '#efe5c2', metalness: 0, clearcoat: 0, clearcoatRoughness: 0.95, normalScale: 1.25, sheen: 0.3, glow: 0 },
}

/**
 * Canonical anti-plastic PBR food material builder (`createRealisticFoodMaterial`).
 * Uses base `roughness: 1.0` multiplied by an explicitly calibrated `roughnessMap`
 * plus a Sobel-generated tangent-space `normalMap` so matte crusts stay truly matte
 * while moist cut faces & fried peaks catch believable localized highlights.
 */
export function createRealisticFoodMaterial(
  preset: FoodMaterialPreset,
  opts: StylizedFoodMatOptions = {},
): THREE.MeshPhysicalMaterial {
  const def = PRESET_DEFAULTS[preset]
  const maps = buildPBRMapsForPreset(preset)
  const color = new THREE.Color(opts.color ?? def.color)
  const baseClearcoat = opts.clearcoat ?? def.clearcoat
  const baseNormalScale = opts.normalStrength ?? def.normalScale

  const mat = new THREE.MeshPhysicalMaterial({
    color: opts.vertexColors ? 0xffffff : color,
    map: opts.map !== undefined ? opts.map : maps.albedo ?? null,
    // Always 1.0 when roughnessMap is present so the map drives exact [minR, maxR] ranges!
    roughness: opts.roughness !== undefined ? opts.roughness : 1.0,
    roughnessMap: maps.roughness,
    metalness: def.metalness,
    clearcoat: currentQuality === 'medium' ? baseClearcoat * 0.35 : baseClearcoat,
    clearcoatRoughness: def.clearcoatRoughness,
    normalMap: maps.normal,
    normalScale: new THREE.Vector2(
      currentQuality === 'medium' ? baseNormalScale * 0.65 : baseNormalScale,
      currentQuality === 'medium' ? baseNormalScale * 0.65 : baseNormalScale,
    ),
    vertexColors: Boolean(opts.vertexColors),
    side: opts.side ?? THREE.FrontSide,
    envMapIntensity: currentQuality === 'medium' ? 0.28 : 0.42,
  })

  if (def.sheen > 0) {
    mat.sheen = def.sheen
    mat.sheenRoughness = 0.72
    mat.sheenColor = color.clone().lerp(new THREE.Color('#fff9ef'), 0.42)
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

  materialRegistry.add({ mat, preset, baseClearcoat, baseNormalScale })
  return mat
}

/** Backward-compatible alias for existing callers. */
export const createStylizedFoodMaterial = createRealisticFoodMaterial

/**
 * Unifies materials on an imported CC0 photogrammetry `.glb`/`.gltf` scan so it matches
 * the kitchen's anti-plastic PBR lighting, preserves any embedded scan diffuse/normal maps,
 * removes plastic global sheen, and registers for live High/Medium quality toggles.
 */
export function normalizeImportedFoodMaterials(
  root: THREE.Object3D,
  preset: FoodMaterialPreset,
) {
  const def = PRESET_DEFAULTS[preset]
  const fallbackMaps = buildPBRMapsForPreset(preset)

  root.traverse((node) => {
    const m = node as THREE.Mesh
    if (!m.isMesh) return
    m.castShadow = true
    m.receiveShadow = true

    const mats = Array.isArray(m.material) ? m.material : [m.material]
    const upgraded = mats.map((rawMat) => {
      const std = rawMat as THREE.MeshStandardMaterial
      const phys = new THREE.MeshPhysicalMaterial({
        name: rawMat?.name || `scan_${preset}`,
        color: std?.color ? std.color.clone() : new THREE.Color('#ffffff'),
        map: std?.map ?? fallbackMaps.albedo ?? null,
        normalMap: std?.normalMap ?? fallbackMaps.normal,
        normalScale: new THREE.Vector2(def.normalScale, def.normalScale),
        roughness: 1.0,
        roughnessMap: std?.roughnessMap ?? fallbackMaps.roughness,
        metalness: std?.metalnessMap ? std.metalness : def.metalness,
        metalnessMap: std?.metalnessMap ?? null,
        aoMap: std?.aoMap ?? null,
        aoMapIntensity: 0.85,
        clearcoat: currentQuality === 'medium' ? def.clearcoat * 0.35 : def.clearcoat,
        clearcoatRoughness: def.clearcoatRoughness,
        envMapIntensity: currentQuality === 'medium' ? 0.28 : 0.42,
      })
      if (phys.map) phys.map.colorSpace = THREE.SRGBColorSpace
      if (def.sheen > 0) {
        phys.sheen = def.sheen
        phys.sheenRoughness = 0.72
      }
      materialRegistry.add({
        mat: phys,
        preset,
        baseClearcoat: def.clearcoat,
        baseNormalScale: def.normalScale,
      })
      rawMat?.dispose?.()
      return phys
    })
    m.material = Array.isArray(m.material) ? upgraded : upgraded[0]
  })
}

/**
 * Legacy-compatible quick craggy vertex displacement helper.
 * For rich multi-octave fBM/ridge sculpting, prefer `applyOrganicDisplacement` in proceduralGeometry.ts.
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

/** All preset samples exposed in the side-by-side Material Studio debug view. */
export const ALL_FOOD_PRESETS: Array<{
  preset: FoodMaterialPreset
  label: string
  sampleShape: 'drumstick' | 'bun' | 'corn' | 'tomato' | 'donut' | 'box' | 'sphere'
}> = [
  { preset: 'friedBatter', label: 'Fried Batter', sampleShape: 'drumstick' },
  { preset: 'bakedCrust', label: 'Toasted Crust', sampleShape: 'bun' },
  { preset: 'cornKernel', label: 'Whole Corn Cob', sampleShape: 'corn' },
  { preset: 'moistInterior', label: 'Moist Cut Face', sampleShape: 'tomato' },
  { preset: 'glazedSauce', label: 'Glazed Sauce', sampleShape: 'donut' },
  { preset: 'meatSavory', label: 'Seared Meat', sampleShape: 'box' },
  { preset: 'bakedCheeseCorn', label: 'Cheese Corn', sampleShape: 'sphere' },
  { preset: 'leafyGreen', label: 'Leafy Greens', sampleShape: 'donut' },
  { preset: 'woodBoard', label: 'Cutting Board', sampleShape: 'box' },
  { preset: 'eggYolk', label: 'Glossy Yolk', sampleShape: 'sphere' },
  { preset: 'powderyDust', label: 'Powdery / Rice', sampleShape: 'sphere' },
  { preset: 'crinkledFoil', label: 'Crinkled Foil', sampleShape: 'box' },
]
