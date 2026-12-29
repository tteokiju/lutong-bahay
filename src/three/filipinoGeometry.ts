import * as THREE from 'three'
import { createFilipinoMaterial } from './filipinoFoodPresets'
import { applyOrganicDisplacement } from './proceduralGeometry'
import { createRealisticFoodMaterial } from './stylizedFoodMaterials'

let sharedRiceGrainGeo: THREE.BufferGeometry | null = null
function getRiceGrainGeo(): THREE.BufferGeometry {
  if (sharedRiceGrainGeo) return sharedRiceGrainGeo
  const geo = new THREE.SphereGeometry(0.024, 6, 5)
  geo.scale(0.86, 0.56, 2.38)
  geo.userData.shared = true
  sharedRiceGrainGeo = geo
  return geo
}

function seededRng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * HIGH-PRIORITY Textured Rice Mound (`createTexturedRiceMound`).
 * Replaces the smooth white dome with an instanced cluster of 420+ individual tapered
 * oblong rice grains layered over an AO-darkened displaced base mound so every grain
 * reads clearly up close with pearlescent-matte roughness (0.55–0.78) and gap occlusion.
 */
export function createTexturedRiceMound(opts: {
  garlic?: boolean
  grainCount?: number
  radius?: number
  seed?: number
} = {}): THREE.Group {
  const { garlic = false, grainCount = 440, radius = 0.55, seed = garlic ? 91 : 47 } = opts
  const rng = seededRng(seed)
  const g = new THREE.Group()
  g.name = garlic ? 'garlic_sinangag_mound' : 'steamed_rice_mound'

  // 1. Displaced inner core dome shaded slightly darker so gaps between grains have real AO!
  const coreGeo = new THREE.SphereGeometry(radius * 0.94, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)
  coreGeo.scale(1, 0.7, 1)
  applyOrganicDisplacement(coreGeo, { amplitude: 0.018, frequency: 11, octaves: 3, asymmetry: 0.04, seed })
  const coreMat = createFilipinoMaterial(garlic ? 'garlicRiceGrain' : 'riceGrain', {
    color: garlic ? '#ccb480' : '#d6d0c4',
  })
  const core = new THREE.Mesh(coreGeo, coreMat)
  core.castShadow = true
  core.receiveShadow = true
  g.add(core)

  // 2. InstancedMesh of hundreds of individual tapered rice grains packed tightly across the dome!
  const grainMat = createFilipinoMaterial(garlic ? 'garlicRiceGrain' : 'riceGrain')
  const inst = new THREE.InstancedMesh(getRiceGrainGeo(), grainMat, grainCount)
  inst.castShadow = true
  inst.receiveShadow = true

  const dummy = new THREE.Object3D()
  const c = new THREE.Color()
  const goldenAngle = Math.PI * (3 - Math.sqrt(5))

  for (let i = 0; i < grainCount; i++) {
    // Stratified Fibonacci distribution over upper hemisphere + slight outer layer jitter
    const t = (i + 0.5) / grainCount
    const phi = Math.acos(1 - t * 0.92) // 0 at apex -> ~1.49 rad near rim
    const theta = i * goldenAngle + (rng() - 0.5) * 0.22

    const layerOffset = (i % 3 === 0 ? 1.02 : 0.985) + (rng() - 0.5) * 0.04
    const rx = Math.sin(phi) * Math.cos(theta) * radius * layerOffset
    const ry = Math.cos(phi) * radius * 0.72 * layerOffset + 0.018
    const rz = Math.sin(phi) * Math.sin(theta) * radius * layerOffset

    dummy.position.set(rx, Math.max(0.022, ry), rz)
    // Tangential organic grain orientation with realistic tumble variance
    dummy.rotation.set(
      (rng() - 0.5) * 0.85,
      rng() * Math.PI * 2,
      (rng() - 0.5) * 0.85,
    )
    const sx = 0.84 + rng() * 0.36
    const sy = 0.82 + rng() * 0.34
    const sz = 0.88 + rng() * 0.36
    dummy.scale.set(sx, sy, sz)
    dummy.updateMatrix()
    inst.setMatrixAt(i, dummy.matrix)

    // Subtle per-grain tint variance (pearlescent ivory for steamed; golden-toasted for sinangag)
    if (garlic) {
      const toast = rng()
      c.set(toast > 0.72 ? '#e3b55a' : toast > 0.3 ? '#f3e1b4' : '#fbf2d6')
    } else {
      const shade = 0.91 + rng() * 0.1
      c.setRGB(shade, shade * 0.992, shade * 0.975)
    }
    inst.setColorAt(i, c)
  }
  inst.instanceMatrix.needsUpdate = true
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true
  g.add(inst)

  // 3. For garlic sinangag, scatter toasted crispy garlic bits & fine green scallion flecks on top!
  if (garlic) {
    const chipMat = createFilipinoMaterial('turonWrapper', { color: '#c4832d' })
    const scallionMat = createFilipinoMaterial('leafKangkong')
    for (let i = 0; i < 16; i++) {
      const a = rng() * Math.PI * 2
      const phi = 0.12 + rng() * 0.72
      const r = radius * 1.02
      const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.014, 8), i % 4 === 0 ? scallionMat : chipMat)
      chip.position.set(Math.sin(phi) * Math.cos(a) * r, Math.cos(phi) * r * 0.73 + 0.022, Math.sin(phi) * Math.sin(a) * r)
      chip.rotation.set((rng() - 0.5) * 0.6, rng() * Math.PI, (rng() - 0.5) * 0.6)
      chip.castShadow = true
      g.add(chip)
    }
  }

  return g
}

/**
 * Tangled, tapered, micro-kinked wavy noodles (avoiding uniform smooth cylinders)
 * with soy-browned color mottling, localized wok-oil sheen & shredded canton veggies.
 */
export function createWavyNoodleNest(style: 'canton' | 'palabok' = 'canton'): THREE.Group {
  const g = new THREE.Group()
  const rng = seededRng(style === 'canton' ? 131 : 211)
  const isPal = style === 'palabok'
  const mats = isPal
    ? [
        createFilipinoMaterial('noodlePalabok'),
        createFilipinoMaterial('noodlePalabok', { color: '#ece0c6' }),
      ]
    : [
        createFilipinoMaterial('noodleSoy'),
        createFilipinoMaterial('noodleSoy', { color: '#b57b2e' }),
        createFilipinoMaterial('noodleSoy', { color: '#e2b666' }),
      ]

  const strandCount = isPal ? 16 : 18
  for (let i = 0; i < strandCount; i++) {
    const baseA = (i / strandCount) * Math.PI * 2 + (rng() - 0.5) * 0.4
    const pts: THREE.Vector3[] = []
    const segs = 7
    for (let k = 0; k < segs; k++) {
      const frac = k / (segs - 1)
      const ang = baseA + frac * (1.8 + rng() * 1.4)
      const rad = 0.1 + Math.sin(frac * Math.PI) * (0.28 + rng() * 0.16) + (rng() - 0.5) * 0.08
      const kinkY = 0.045 + Math.sin(frac * Math.PI * 2.5 + i) * 0.075 + (i % 3) * 0.032 + Math.sin(k * 3.1) * 0.018
      pts.push(new THREE.Vector3(Math.cos(ang) * rad, Math.max(0.032, kinkY), Math.sin(ang) * rad))
    }
    const curve = new THREE.CatmullRomCurve3(pts)
    const geo = new THREE.TubeGeometry(curve, 22, isPal ? 0.022 : 0.028, 7, false)
    // Flatten & micro-kink vertices so noodles read as organic wavy strands, never smooth hoses!
    const pos = geo.attributes.position
    for (let v = 0; v < pos.count; v++) {
      pos.setY(v, pos.getY(v) * 0.82)
    }
    applyOrganicDisplacement(geo, { amplitude: 0.006, frequency: 18, octaves: 2, seed: 40 + i })
    const m = new THREE.Mesh(geo, mats[i % mats.length])
    m.castShadow = true
    m.receiveShadow = true
    g.add(m)
  }

  // Finely shredded cabbage, carrot & sitaw strips tossed right into Pancit Canton!
  if (!isPal) {
    const cabMat = createFilipinoMaterial('leafCabbage')
    const carMat = createFilipinoMaterial('carrotRings')
    const sitawMat = createFilipinoMaterial('podSitaw')
    for (let i = 0; i < 12; i++) {
      const a = rng() * Math.PI * 2
      const r = 0.08 + rng() * 0.34
      const mat = i % 3 === 0 ? carMat : i % 3 === 1 ? cabMat : sitawMat
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.038, 3, 1, 1), mat)
      strip.position.set(Math.cos(a) * r, 0.14 + rng() * 0.09, Math.sin(a) * r)
      strip.rotation.set((rng() - 0.5) * 0.6, rng() * Math.PI, (rng() - 0.5) * 0.5)
      strip.castShadow = true
      g.add(strip)
    }
  }
  return g
}

/**
 * Thin, organically curled, fibrous cured beef tapa slices with dark soy-garlic
 * caramelized edges (NOT thick blocks!).
 */
export function createCurledBeefTapa(raw = false): THREE.Group {
  const g = new THREE.Group()
  const mat = createFilipinoMaterial('beefTapaFibrous', {
    color: raw ? '#96493e' : '#ffffff',
    cookedColor: raw ? '#562614' : undefined,
  })
  const slices: Array<[number, number, number, number]> = [
    [-0.14, 0.04, -0.02, 0.18],
    [0.02, 0.065, 0.1, -0.14],
    [0.14, 0.05, -0.08, 0.32],
  ]
  slices.forEach(([dz, y, dx, rotY], idx) => {
    const geo = new THREE.BoxGeometry(0.64, 0.038, 0.22, 16, 2, 6)
    // Curl edges naturally upward like pan-seared cured beef strips!
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const curl = Math.pow(Math.abs(x) / 0.32, 2) * 0.075 + Math.sin(x * 9 + idx * 2) * 0.018
      const twist = z * Math.sin(x * 5 + idx) * 0.18
      pos.setY(i, pos.getY(i) + curl + twist)
    }
    applyOrganicDisplacement(geo, {
      amplitude: 0.016,
      frequency: 11,
      octaves: 4,
      ridgeWeight: 0.55,
      asymmetry: 0.08,
      seed: 63 + idx * 9,
      bakeCavityAO: true,
    })
    const m = new THREE.Mesh(geo, mat)
    m.position.set(dx, y, dz)
    m.rotation.y = rotY
    m.castShadow = true
    m.receiveShadow = true
    g.add(m)
  })
  return g
}

/**
 * Tortang Talong patty: collapsed, wrinkled charred eggplant core + calyx/stem
 * enveloped in a puffy, uneven golden-brown pan-fried egg-batter skirt with
 * blistered air bubbles and crisp matte-oily ruffled edges!
 */
export function createTortangTalongPatty(): THREE.Group {
  const g = new THREE.Group()

  // 1. Puffy uneven blistered golden-brown egg batter skirt
  const skirtGeo = new THREE.CylinderGeometry(0.46, 0.52, 0.11, 36, 4)
  skirtGeo.scale(1.42, 1, 0.78)
  applyOrganicDisplacement(skirtGeo, {
    amplitude: 0.042,
    frequency: 9.5,
    octaves: 4,
    ridgeWeight: 0.58,
    asymmetry: 0.11,
    bottomTear: 0.035,
    seed: 109,
    bakeCavityAO: true,
  })
  const skirtMat = createFilipinoMaterial('eggBatterSkirt', { vertexColors: true })
  const skirt = new THREE.Mesh(skirtGeo, skirtMat)
  skirt.position.y = 0.065
  skirt.castShadow = true
  skirt.receiveShadow = true
  g.add(skirt)

  // 2. Collapsed wrinkled charred eggplant peeking through the center of the omelet
  const coreGeo = new THREE.CapsuleGeometry(0.14, 0.72, 10, 22)
  coreGeo.rotateZ(Math.PI / 2)
  coreGeo.scale(1.0, 0.58, 1.05)
  applyOrganicDisplacement(coreGeo, {
    amplitude: 0.024,
    frequency: 11,
    octaves: 4,
    ridgeWeight: 0.62,
    seed: 117,
  })
  const core = new THREE.Mesh(coreGeo, createFilipinoMaterial('eggplantCharred'))
  core.position.set(-0.04, 0.095, 0)
  core.castShadow = true
  core.receiveShadow = true
  g.add(core)

  // 3. Charred eggplant calyx & green stem extending naturally from the right tip
  const calyxMat = createFilipinoMaterial('leafKangkong', { color: '#4c6e34' })
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 6), calyxMat)
  cap.rotation.z = -Math.PI / 2
  cap.position.set(0.62, 0.09, 0)
  cap.castShadow = true
  g.add(cap)
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.042, 0.24, 10), calyxMat)
  stem.rotation.z = Math.PI / 2 - 0.14
  stem.position.set(0.76, 0.1, 0)
  stem.castShadow = true
  g.add(stem)
  return g
}

/**
 * Sunny-side-up egg with wavy translucent-satin white, lightly crisped brown lacy
 * outer edges, and a plump domed translucent amber-orange yolk (roughness 0.12–0.22).
 */
export function createCrispySunnyEgg(): THREE.Group {
  const g = new THREE.Group()
  const whiteGeo = new THREE.CylinderGeometry(0.47, 0.52, 0.052, 40, 3)
  // Organic wavy irregular egg-white rim!
  const pos = whiteGeo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const ang = Math.atan2(z, x)
    const r = Math.hypot(x, z)
    if (r > 0.2) {
      const wave = 1 + Math.sin(ang * 5 + 0.8) * 0.09 + Math.cos(ang * 9) * 0.045
      pos.setX(i, x * wave)
      pos.setZ(i, z * wave)
      if (r > 0.4) pos.setY(i, pos.getY(i) + Math.abs(Math.sin(ang * 13)) * 0.022)
    }
  }
  applyOrganicDisplacement(whiteGeo, { amplitude: 0.012, frequency: 11, octaves: 3, ridgeWeight: 0.35, seed: 83 })
  const white = new THREE.Mesh(whiteGeo, createFilipinoMaterial('eggWhiteCrispy'))
  white.position.y = 0.032
  white.castShadow = true
  white.receiveShadow = true
  g.add(white)

  // Translucent glossy domed amber-orange yolk
  const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.185, 28, 20), createFilipinoMaterial('rawEggYolk'))
  yolk.scale.set(1, 0.66, 1)
  yolk.position.set(0.03, 0.11, -0.02)
  yolk.castShadow = true
  yolk.receiveShadow = true
  g.add(yolk)
  return g
}

/**
 * Boiled egg half: matte smooth-satin pale egg white with a recessed center
 * holding a chalky-matte golden yellow yolk (0.80–0.92 roughness + micro-crumbly bump).
 */
export function createBoiledEggHalfRealistic(): THREE.Group {
  const g = new THREE.Group()
  const whiteGeo = new THREE.SphereGeometry(0.32, 28, 18, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)
  whiteGeo.scale(0.94, 0.58, 1.24)
  applyOrganicDisplacement(whiteGeo, { amplitude: 0.006, frequency: 7, octaves: 2, seed: 39 })
  const whiteMat = createFilipinoMaterial('eggWhiteSatin')
  const white = new THREE.Mesh(whiteGeo, whiteMat)
  white.position.y = 0.18
  white.castShadow = true
  white.receiveShadow = true
  g.add(white)

  const cutFace = new THREE.Mesh(new THREE.CircleGeometry(0.31, 28), whiteMat)
  cutFace.rotation.x = -Math.PI / 2
  cutFace.scale.set(0.94, 1.24, 1)
  cutFace.position.y = 0.175
  cutFace.receiveShadow = true
  g.add(cutFace)

  // Chalky-matte micro-crumbly golden yolk (0.80–0.92 roughness!)
  const yolkGeo = new THREE.SphereGeometry(0.162, 24, 16)
  yolkGeo.scale(1, 0.52, 1.06)
  applyOrganicDisplacement(yolkGeo, { amplitude: 0.012, frequency: 14, octaves: 3, ridgeWeight: 0.3, seed: 55 })
  const yolk = new THREE.Mesh(yolkGeo, createFilipinoMaterial('boiledYolkChalky'))
  yolk.position.set(0, 0.175, 0.03)
  yolk.castShadow = true
  yolk.receiveShadow = true
  g.add(yolk)
  return g
}

/**
 * Caramelized Turon: rolled crispy wrapper with overlapping papery folded seam,
 * blister displacement, matte-crispy fried texture, and uneven glossy dark-amber
 * caramelized sugar glaze clinging to the wrapper edges!
 */
export function createCaramelizedTuron(raw = false): THREE.Group {
  const g = new THREE.Group()
  const geo = new THREE.CapsuleGeometry(0.162, 0.96, 14, 28)
  geo.rotateZ(Math.PI / 2)
  applyOrganicDisplacement(geo, {
    amplitude: raw ? 0.008 : 0.022,
    frequency: 12,
    octaves: 4,
    ridgeWeight: raw ? 0.15 : 0.58,
    asymmetry: 0.05,
    seed: 141,
    bakeCavityAO: !raw,
  })
  const wrapMat = createFilipinoMaterial('turonWrapper', {
    color: raw ? '#f4ebd6' : '#ffffff',
    cookedColor: raw ? '#b56a24' : undefined,
    vertexColors: !raw,
  })
  const roll = new THREE.Mesh(geo, wrapMat)
  roll.position.y = 0.17
  roll.castShadow = true
  roll.receiveShadow = true
  g.add(roll)

  // Overlapping papery folded wrapper seam ridge running along the top-side!
  const seamGeo = new THREE.BoxGeometry(0.94, 0.026, 0.065, 14, 1, 2)
  applyOrganicDisplacement(seamGeo, { amplitude: 0.008, frequency: 14, octaves: 2, seed: 149 })
  const seam = new THREE.Mesh(seamGeo, wrapMat)
  seam.position.set(0, 0.295, 0.075)
  seam.rotation.x = 0.42
  seam.castShadow = true
  g.add(seam)

  if (!raw) {
    // Uneven glossy dark-amber caramelized sugar trails clinging along the edges!
    const glazeMat = createFilipinoMaterial('turonCaramel')
    const drips = [
      [-0.3, 0.02, 0.2],
      [-0.08, -0.02, -0.15],
      [0.16, 0.03, 0.25],
      [0.34, -0.01, -0.2],
    ]
    drips.forEach(([dx, dz, tilt], idx) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx - 0.04, 0.33, -0.06 + dz),
        new THREE.Vector3(dx, 0.345, 0.06 + dz),
        new THREE.Vector3(dx + 0.03, 0.22, 0.16 + dz),
        new THREE.Vector3(dx + 0.02, 0.11, 0.155 + dz),
      ])
      const ribbonGeo = new THREE.TubeGeometry(curve, 14, 0.022 + (idx % 2) * 0.008, 8, false)
      applyOrganicDisplacement(ribbonGeo, { amplitude: 0.006, frequency: 14, octaves: 2, seed: 160 + idx })
      const rib = new THREE.Mesh(ribbonGeo, glazeMat)
      rib.rotation.z = tilt * 0.25
      rib.castShadow = true
      g.add(rib)
    })
  }
  return g
}

/**
 * Finely minced crispy/charred Sisig pork pile: 22 irregular ridge-displaced
 * grilled pork chunks (blackened edges + glossy fat specks), diced onions & chili flecks!
 */
export function createSisigMincedPile(): THREE.Group {
  const g = new THREE.Group()
  const rng = seededRng(233)
  const porkMat = createFilipinoMaterial('sisigGrilledPork', { vertexColors: true })
  const fatMat = createRealisticFoodMaterial('creamyCustard', { color: '#e6c18a' })
  const onionMat = createRealisticFoodMaterial('moistInterior', { color: '#f3e4ec' })
  const chiliRed = createFilipinoMaterial('chiliRedWaxy')
  const chiliGrn = createFilipinoMaterial('chiliGreenWaxy')

  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + (rng() - 0.5) * 0.4
    const r = i < 4 ? rng() * 0.12 : 0.1 + rng() * 0.24
    const geo = new THREE.IcosahedronGeometry(0.062 + rng() * 0.034, 2)
    geo.scale(1.15, 0.72, 0.92)
    applyOrganicDisplacement(geo, {
      amplitude: 0.022,
      frequency: 13,
      octaves: 3,
      ridgeWeight: 0.78,
      seed: 240 + i,
      bakeCavityAO: true,
    })
    const bit = new THREE.Mesh(geo, i % 6 === 0 ? fatMat : porkMat)
    bit.position.set(Math.cos(a) * r, 0.045 + (i < 6 ? 0.045 : 0) + rng() * 0.035, Math.sin(a) * r)
    bit.rotation.set(rng() * Math.PI, rng() * Math.PI, rng() * Math.PI)
    bit.castShadow = true
    bit.receiveShadow = true
    g.add(bit)
  }

  // Tiny diced onions & green/red chili flecks nestled in the sisig
  for (let i = 0; i < 9; i++) {
    const a = rng() * Math.PI * 2
    const r = 0.06 + rng() * 0.28
    const fleck = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.022, 0.038),
      i % 3 === 0 ? onionMat : i % 3 === 1 ? chiliRed : chiliGrn,
    )
    fleck.position.set(Math.cos(a) * r, 0.11 + rng() * 0.03, Math.sin(a) * r)
    fleck.rotation.set(rng(), rng() * Math.PI, rng())
    g.add(fleck)
  }
  return g
}

/** Dense creamy-grainy deep violet Ube Halaya scoop (soft satin 0.55–0.72, not mirror wet!). */
export function createUbeHalayaScoop(): THREE.Group {
  const g = new THREE.Group()
  const mat = createFilipinoMaterial('ubeHalaya', { vertexColors: true })
  const baseGeo = new THREE.SphereGeometry(0.24, 30, 20)
  baseGeo.scale(1.06, 0.68, 1.02)
  applyOrganicDisplacement(baseGeo, {
    amplitude: 0.024,
    frequency: 11,
    octaves: 4,
    ridgeWeight: 0.38,
    bottomTear: 0.028,
    seed: 311,
    bakeCavityAO: true,
  })
  const base = new THREE.Mesh(baseGeo, mat)
  base.position.y = 0.14
  base.castShadow = true
  base.receiveShadow = true
  g.add(base)

  const swirlGeo = new THREE.SphereGeometry(0.145, 22, 16)
  swirlGeo.scale(1.12, 0.72, 0.92)
  applyOrganicDisplacement(swirlGeo, { amplitude: 0.018, frequency: 12, octaves: 3, ridgeWeight: 0.4, seed: 319, bakeCavityAO: true })
  const swirl = new THREE.Mesh(swirlGeo, mat)
  swirl.position.set(0.02, 0.27, -0.01)
  swirl.castShadow = true
  g.add(swirl)
  return g
}

/** Heavy ceramic mug of thick tablea Tsokolate with gritty cocoa sediment & rim foam bubbles! */
export function createTsokolateMug(): THREE.Group {
  const g = new THREE.Group()
  const mugMat = createRealisticFoodMaterial('ceramicDish', { color: '#f4e7d0' })
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.31, 0.64, 32), mugMat)
  mug.position.y = 0.32
  mug.castShadow = true
  mug.receiveShadow = true
  g.add(mug)
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.032, 12, 32), mugMat)
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.64
  g.add(rim)
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.048, 12, 22, Math.PI), mugMat)
  handle.rotation.z = -Math.PI / 2
  handle.position.set(0.34, 0.34, 0)
  handle.castShadow = true
  g.add(handle)

  // Rich thick tablea chocolate surface with gritty cocoa sediment & foam bubbles near rim
  const cocoaGeo = new THREE.CylinderGeometry(0.31, 0.29, 0.06, 32)
  applyOrganicDisplacement(cocoaGeo, { amplitude: 0.008, frequency: 12, octaves: 3, seed: 401 })
  const cocoa = new THREE.Mesh(cocoaGeo, createFilipinoMaterial('tsokolateFoam'))
  cocoa.position.y = 0.595
  cocoa.receiveShadow = true
  g.add(cocoa)

  // Velvety matte-satin cocoa foam bubbles clustered along the inner rim!
  const foamMat = createFilipinoMaterial('tsokolateFoam', { color: '#b5845d' })
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (i % 3) * 0.2
    const rad = 0.2 + (i % 3) * 0.032
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.024 + (i % 3) * 0.012, 10, 8), foamMat)
    b.scale.set(1.1, 0.52, 1.1)
    b.position.set(Math.cos(a) * rad, 0.628, Math.sin(a) * rad)
    g.add(b)
  }
  return g
}
