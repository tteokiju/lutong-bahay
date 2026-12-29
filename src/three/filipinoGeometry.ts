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
  // Solid bottom cap closing the rice mound so it is watertight from every angle
  const coreCap = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.94, 24), coreMat)
  coreCap.rotation.x = Math.PI / 2
  coreCap.position.y = 0.002
  coreCap.userData.isInteriorCap = true
  g.add(coreCap)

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


/**
 * Organic sculpted Pork Belly cut (eliminates blocky stacked bricks & UV grid seams!).
 * Uses a single high-subdivision organically sculpted cut with undulating muscle/fat
 * marbling layers painted smoothly via vertex colors + multi-octave fBM/ridge displacement.
 */
export function createOrganicPorkBelly(opts: { raw?: boolean; slab?: boolean } = {}): THREE.Group {
  const { raw = false, slab = false } = opts
  const g = new THREE.Group()
  const w = slab ? 0.88 : 0.6
  const h = 0.34
  const d = slab ? 0.54 : 0.44

  const geo = new THREE.BoxGeometry(w, h, d, 18, 12, 14)
  const pos = geo.attributes.position
  const cols = new Float32Array(pos.count * 3)

  const leanCol = new THREE.Color(raw ? '#df9188' : '#7a3519')
  const fatCol = new THREE.Color(raw ? '#f7eee2' : '#d6a46e')
  const rindCol = new THREE.Color(raw ? '#ebd2be' : '#4a1b08')
  const tmp = new THREE.Color()

  // Round corners organically (no hard brick edges) + paint natural undulating lean/fat/rind strata!
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i)
    let y = pos.getY(i)
    let z = pos.getZ(i)

    // Normalize coordinates [-1..1] and pinch/round corners smoothly like hand-cut butcher pork
    const nx = x / (w * 0.5)
    const ny = y / (h * 0.5)
    const nz = z / (d * 0.5)
    const cornerPinch = 1 - 0.16 * (nx * nx * nz * nz) - 0.12 * (ny * ny * (nx * nx + nz * nz) * 0.5)
    x *= cornerPinch
    y *= 1 - 0.08 * (nx * nx + nz * nz) * 0.5
    z *= cornerPinch
    // Organic butcher-slice gentle taper along length
    const taper = 1 + nx * 0.08
    z *= taper
    pos.setXYZ(i, x, y, z)

    const wave = Math.sin(x * 7.2 + z * 5.4) * 0.09 + Math.cos(z * 9.1 - x * 3.8) * 0.05
    const hNorm = THREE.MathUtils.clamp((y + h * 0.5) / h + wave, 0, 1)
    if (hNorm < 0.46) {
      tmp.copy(leanCol)
    } else if (hNorm < 0.78) {
      const f = THREE.MathUtils.smoothstep(hNorm, 0.44, 0.56)
      tmp.copy(leanCol).lerp(fatCol, f)
    } else {
      const f = THREE.MathUtils.smoothstep(hNorm, 0.74, 0.88)
      tmp.copy(fatCol).lerp(rindCol, f)
    }
    cols[i * 3] = tmp.r
    cols[i * 3 + 1] = tmp.g
    cols[i * 3 + 2] = tmp.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))

  applyOrganicDisplacement(geo, {
    amplitude: raw ? 0.026 : 0.032,
    frequency: raw ? 8.2 : 9.6,
    octaves: 4,
    ridgeWeight: raw ? 0.28 : 0.46,
    asymmetry: 0.08,
    seed: raw ? 511 : 523,
  })

  const mat = createFilipinoMaterial(raw ? 'porkRawLean' : 'porkBraisedGlaze', {
    vertexColors: true,
    cookedColor: raw ? '#7a3519' : undefined,
  })
  const cut = new THREE.Mesh(geo, mat)
  cut.position.y = h * 0.5 + 0.01
  cut.castShadow = true
  cut.receiveShadow = true
  g.add(cut)
  return g
}

/**
 * Organic Pork Rib: exposed curved rib bone with bulbous joint/marrow ends
 * hugged naturally by displaced fibrous meat tissue & tender marbled fat!
 */
export function createOrganicPorkRib(): THREE.Group {
  const g = new THREE.Group()

  // 1. Curved exposed rib bone with realistic rounded joint ends
  const boneCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.38, 0.14, -0.05),
    new THREE.Vector3(-0.08, 0.17, 0.04),
    new THREE.Vector3(0.22, 0.15, 0.02),
    new THREE.Vector3(0.46, 0.13, -0.06),
  ])
  const boneGeo = new THREE.TubeGeometry(boneCurve, 20, 0.052, 12, false)
  applyOrganicDisplacement(boneGeo, { amplitude: 0.006, frequency: 10, octaves: 2, seed: 601 })
  const boneMat = createRealisticFoodMaterial('powderyDust', { color: '#efe6d5' })
  const bone = new THREE.Mesh(boneGeo, boneMat)
  bone.castShadow = true
  bone.receiveShadow = true
  g.add(bone)

  // Bulbous bone joint/marrow tips on exposed right end
  const marrowMat = createFilipinoMaterial('beefMarrow')
  for (const [dx, dz] of [[0.46, -0.08], [0.45, -0.03]] as const) {
    const knuckle = new THREE.Mesh(new THREE.SphereGeometry(0.054, 12, 10), boneMat)
    knuckle.position.set(dx, 0.13, dz)
    knuckle.castShadow = true
    g.add(knuckle)
  }
  const marrowTip = new THREE.Mesh(new THREE.CircleGeometry(0.036, 12), marrowMat)
  marrowTip.rotation.y = Math.PI / 2
  marrowTip.position.set(0.495, 0.13, -0.06)
  g.add(marrowTip)

  // 2. Irregular organic meat tissue hugging the rib curve (NO blocky brick!)
  const meatGeo = new THREE.IcosahedronGeometry(0.26, 3)
  meatGeo.scale(1.28, 0.72, 0.88)
  applyOrganicDisplacement(meatGeo, {
    amplitude: 0.042,
    frequency: 8.6,
    octaves: 4,
    ridgeWeight: 0.52,
    asymmetry: 0.12,
    seed: 607,
    bakeCavityAO: true,
  })
  const meat = new THREE.Mesh(meatGeo, createFilipinoMaterial('beefShankFibrous', { vertexColors: true }))
  meat.position.set(-0.08, 0.18, 0.02)
  meat.castShadow = true
  meat.receiveShadow = true
  g.add(meat)

  // Tender marbled fat cap hugging the upper curve
  const fatGeo = new THREE.SphereGeometry(0.21, 22, 16)
  fatGeo.scale(1.32, 0.34, 0.85)
  applyOrganicDisplacement(fatGeo, { amplitude: 0.02, frequency: 9, octaves: 3, seed: 613 })
  const fat = new THREE.Mesh(fatGeo, createFilipinoMaterial('beefMarrow', { color: '#e8d0b0' }))
  fat.position.set(-0.09, 0.3, 0.02)
  fat.castShadow = true
  g.add(fat)
  return g
}

/**
 * Grilled Pork (Inihaw / Sisig Slab): irregular seared & charred pork cut with
 * authentic curved dark grill-mark char bands, fat marbling, and crisp matte-satin contrast!
 */
export function createGrilledPorkChop(): THREE.Group {
  const g = new THREE.Group()

  const geo = new THREE.IcosahedronGeometry(0.36, 4)
  geo.scale(1.36, 0.44, 0.92)
  const pos = geo.attributes.position
  const cols = new Float32Array(pos.count * 3)

  const searCol = new THREE.Color('#8c4924')
  const fatCol = new THREE.Color('#deb782')
  const charCol = new THREE.Color('#1a0c06')
  const tmp = new THREE.Color()

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    // Diagonal dark grill-mark bands seared across the top surface!
    const diag = x * 0.86 + z * 0.51
    const band = Math.abs(Math.sin(diag * 11.5))
    const isTop = y > 0.02
    const grillMark = isTop && band < 0.24
    const fatEdge = Math.hypot(x * 0.7, z) > 0.26 && y > -0.02

    if (grillMark) {
      tmp.copy(charCol)
      // Slight sear indentation along the grill grate lines!
      pos.setY(i, y - 0.012)
    } else if (fatEdge) {
      tmp.copy(fatCol)
    } else {
      tmp.copy(searCol)
    }
    cols[i * 3] = tmp.r
    cols[i * 3 + 1] = tmp.g
    cols[i * 3 + 2] = tmp.b
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3))

  applyOrganicDisplacement(geo, {
    amplitude: 0.032,
    frequency: 10.5,
    octaves: 4,
    ridgeWeight: 0.65,
    asymmetry: 0.1,
    seed: 641,
  })

  const chop = new THREE.Mesh(geo, createFilipinoMaterial('porkGrilledChar', { vertexColors: true }))
  chop.position.y = 0.18
  chop.castShadow = true
  chop.receiveShadow = true
  g.add(chop)
  return g
}

/**
 * Realistic Calamansi Half:
 * - Bumpy oil-gland dimpled citrus rind (mottled lime-green to yellow-green)
 * - Ragged off-white fibrous pith rim
 * - 8 raised 3D wet-glossy pulp segment wedges + tiny cream citrus seeds
 */
export function createRealisticCalamansi(): THREE.Group {
  const g = new THREE.Group()
  const wrap = new THREE.Group()

  // 1. Bumpy oil-gland citrus rind hemisphere
  const rindGeo = new THREE.SphereGeometry(0.245, 34, 20, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5)
  applyOrganicDisplacement(rindGeo, { amplitude: 0.012, frequency: 14, octaves: 3, ridgeWeight: 0.22, asymmetry: 0.05, seed: 701 })
  const rind = new THREE.Mesh(rindGeo, createFilipinoMaterial('citrusRind'))
  rind.position.y = 0.24
  rind.castShadow = true
  rind.receiveShadow = true
  wrap.add(rind)

  // 2. Ragged fibrous off-white inner pith border
  const pithGeo = new THREE.TorusGeometry(0.224, 0.022, 10, 32)
  pithGeo.rotateX(Math.PI / 2)
  applyOrganicDisplacement(pithGeo, { amplitude: 0.007, frequency: 14, octaves: 3, seed: 709 })
  const pithMat = createRealisticFoodMaterial('powderyDust', { color: '#f2f0df' })
  const pith = new THREE.Mesh(pithGeo, pithMat)
  pith.position.y = 0.242
  wrap.add(pith)

  const pithBase = new THREE.Mesh(new THREE.CircleGeometry(0.22, 24), pithMat)
  pithBase.rotation.x = -Math.PI / 2
  pithBase.position.y = 0.236
  wrap.add(pithBase)

  // 3. 8 real raised 3D juice-wet translucent citrus pulp wedges!
  const pulpMat = createFilipinoMaterial('citrusPulp')
  const segCount = 8
  for (let i = 0; i < segCount; i++) {
    const a0 = (i / segCount) * Math.PI * 2 + 0.07
    const a1 = ((i + 1) / segCount) * Math.PI * 2 - 0.07
    const sh = new THREE.Shape()
    sh.moveTo(Math.cos((a0 + a1) * 0.5) * 0.032, Math.sin((a0 + a1) * 0.5) * 0.032)
    sh.lineTo(Math.cos(a0) * 0.195, Math.sin(a0) * 0.195)
    sh.quadraticCurveTo(Math.cos((a0 + a1) * 0.5) * 0.215, Math.sin((a0 + a1) * 0.5) * 0.215, Math.cos(a1) * 0.195, Math.sin(a1) * 0.195)
    sh.closePath()
    const wedgeGeo = new THREE.ExtrudeGeometry(sh, {
      depth: 0.018,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    })
    wedgeGeo.rotateX(-Math.PI / 2)
    const wedge = new THREE.Mesh(wedgeGeo, pulpMat)
    wedge.position.y = 0.238
    wedge.receiveShadow = true
    wrap.add(wedge)
  }

  // 4. Tiny pointed cream citrus seeds nestled near the pith center
  const seedMat = createRealisticFoodMaterial('creamyCustard', { color: '#f5eac6' })
  for (const [sx, sz, rot] of [[0.045, 0.03, 0.6], [-0.042, -0.025, 2.5]] as const) {
    const seed = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), seedMat)
    seed.scale.set(1.45, 0.68, 0.85)
    seed.position.set(sx, 0.262, sz)
    seed.rotation.y = rot
    wrap.add(seed)
  }

  wrap.rotation.x = 0.42
  wrap.position.y = 0.04
  g.add(wrap)
  return g
}

/**
 * Thin, curved, translucent-white fibrous ribbons for Young Coconut Strips & Macapuno Strings
 * (completely replaces thick grey macaroni torus tubes!).
 */
export function createBukoMacapunoRibbons(isMacapuno = false): THREE.Group {
  const g = new THREE.Group()
  const rng = seededRng(isMacapuno ? 751 : 733)
  const mat = createFilipinoMaterial('bukoStrip', {
    color: isMacapuno ? '#fbfaf4' : '#f4f6ee',
    side: THREE.DoubleSide,
    opacity: isMacapuno ? 0.96 : 0.9,
  })
  const count = isMacapuno ? 7 : 6

  for (let i = 0; i < count; i++) {
    const len = isMacapuno ? 0.34 + rng() * 0.1 : 0.32 + rng() * 0.1
    const width = isMacapuno ? 0.042 : 0.072
    const geo = new THREE.PlaneGeometry(len, width, 14, 3)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    const curlAmp = isMacapuno ? 0.085 : 0.055
    const bendDir = i % 2 === 0 ? 1 : -1
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k)
      const z = pos.getZ(k)
      const t = x / (len * 0.5) // -1..1
      // Taper both ribbon ends gracefully & arch into an organic curved coconut curl!
      const taper = Math.max(0.28, 1 - t * t * 0.65)
      const archY = Math.cos(t * Math.PI * 0.5) * curlAmp + Math.sin(t * 4 + i) * 0.012
      const curveZ = z * taper + t * t * 0.065 * bendDir
      pos.setXYZ(k, x, archY, curveZ)
    }
    geo.computeVertexNormals()
    const rib = new THREE.Mesh(geo, mat)
    const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.4
    const rad = i === 0 ? 0 : 0.07 + rng() * 0.1
    rib.position.set(Math.cos(ang) * rad, 0.018 + (i % 3) * 0.014, Math.sin(ang) * rad)
    rib.rotation.y = ang + 0.6
    rib.castShadow = true
    rib.receiveShadow = true
    g.add(rib)
  }
  return g
}

/**
 * Sweetened Saba Banana: 4 curved, slightly tapered oval diagonal slices with
 * caramelized amber edges & fibrous golden interior (replaces flat wooden discs!).
 */
export function createSweetenedSabaSlices(): THREE.Group {
  const g = new THREE.Group()
  const rimMat = createFilipinoMaterial('turonCaramel', { color: '#a85a1c' })
  const fleshMat = createFilipinoMaterial('sabaFlesh')
  const spots: Array<[number, number, number, number]> = [
    [-0.14, 0.04, 0.05, 0.3],
    [0.04, 0.055, -0.07, -0.5],
    [0.14, 0.042, 0.08, 1.1],
    [-0.03, 0.072, 0.12, 0.7],
  ]
  spots.forEach(([x, y, z, rot], idx) => {
    const geo = new THREE.CylinderGeometry(0.115, 0.125, 0.048, 22, 2)
    geo.scale(1.38, 1, 0.82)
    // Gentle curved diagonal saba cup & organic taper
    const pos = geo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i)
      pos.setY(i, pos.getY(i) + Math.pow(px / 0.16, 2) * 0.018)
    }
    applyOrganicDisplacement(geo, { amplitude: 0.007, frequency: 10, octaves: 2, seed: 770 + idx })
    const sl = new THREE.Mesh(geo, [rimMat, fleshMat, fleshMat])
    sl.position.set(x, y, z)
    sl.rotation.set(0.12 * (idx % 2 === 0 ? 1 : -1), rot, 0.08)
    sl.castShadow = true
    sl.receiveShadow = true
    g.add(sl)
  })
  return g
}

/**
 * Toasted Pinipig: 22 flaky, overlapping paper-thin flattened pounded-rice grains
 * with toasted tan/cream/amber variation (replaces 6 fat smooth pebbles!).
 */
export function createToastedPinipigFlakes(): THREE.Group {
  const g = new THREE.Group()
  const rng = seededRng(787)
  const mats = [
    createFilipinoMaterial('pinipigFlake', { color: '#efe2b8' }),
    createFilipinoMaterial('pinipigFlake', { color: '#d8b46c' }),
    createFilipinoMaterial('pinipigFlake', { color: '#b5843c' }),
  ]

  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + (rng() - 0.5) * 0.5
    const r = i < 4 ? rng() * 0.06 : 0.05 + rng() * 0.17
    const geo = new THREE.PlaneGeometry(0.092 + rng() * 0.036, 0.042 + rng() * 0.018, 4, 2)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    for (let k = 0; k < pos.count; k++) {
      const px = pos.getX(k)
      const pz = pos.getZ(k)
      const t = px / 0.055
      pos.setZ(k, pz * Math.max(0.35, 1 - t * t * 0.6))
      pos.setY(k, t * t * 0.012) // slight crispy flake curl!
    }
    geo.computeVertexNormals()
    const fl = new THREE.Mesh(geo, mats[i % mats.length])
    fl.material.side = THREE.DoubleSide
    fl.position.set(Math.cos(a) * r, 0.012 + (i % 4) * 0.009, Math.sin(a) * r)
    fl.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI * 2, (rng() - 0.5) * 0.35)
    fl.castShadow = true
    fl.receiveShadow = true
    g.add(fl)
  }
  return g
}

/**
 * Langka (Jackfruit) Strips: 9 irregular fibrous golden-yellow torn jackfruit strands
 * (replaces 3 fat smooth yellow sausages!).
 */
export function createLangkaStrands(): THREE.Group {
  const g = new THREE.Group()
  const rng = seededRng(811)
  const mat = createFilipinoMaterial('langkaStrand', { side: THREE.DoubleSide })

  for (let i = 0; i < 9; i++) {
    const len = 0.28 + rng() * 0.14
    const geo = new THREE.PlaneGeometry(len, 0.052 + rng() * 0.022, 12, 2)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k)
      const z = pos.getZ(k)
      const t = x / (len * 0.5)
      // Jagged torn fibrous strand taper + wave
      const taper = Math.max(0.22, 1 - Math.abs(t) * 0.72)
      pos.setZ(k, z * taper + Math.sin(t * 4.5 + i) * 0.018)
      pos.setY(k, Math.sin(t * Math.PI * 0.8 + i) * 0.02 + 0.018)
    }
    applyOrganicDisplacement(geo, { amplitude: 0.008, frequency: 14, octaves: 2, seed: 820 + i })
    const strand = new THREE.Mesh(geo, mat)
    const ang = (i / 9) * Math.PI * 2
    strand.position.set(Math.cos(ang) * (0.04 + rng() * 0.09), 0.016 + (i % 3) * 0.012, Math.sin(ang) * (0.04 + rng() * 0.09))
    strand.rotation.y = (rng() - 0.5) * 1.4
    strand.castShadow = true
    strand.receiveShadow = true
    g.add(strand)
  }
  return g
}

/**
 * Maraschino Cherry: glossy ruby dome with authentic top stem indentation
 * and slender curved green stem seated cleanly inside the dimple!
 */
export function createMaraschinoCherry(): THREE.Group {
  const g = new THREE.Group()
  const geo = new THREE.SphereGeometry(0.17, 30, 22)
  geo.scale(1.04, 0.94, 1.02)
  applyOrganicDisplacement(geo, {
    amplitude: 0.007,
    frequency: 6,
    octaves: 2,
    asymmetry: 0.04,
    topIndent: 0.062,
    seed: 851,
  })
  const berry = new THREE.Mesh(geo, createFilipinoMaterial('cherryRuby'))
  berry.position.y = 0.165
  berry.castShadow = true
  berry.receiveShadow = true
  g.add(berry)

  // Slender curved green cherry stem seated right inside the top dimple!
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.285, 0),
    new THREE.Vector3(0.02, 0.39, 0.01),
    new THREE.Vector3(0.08, 0.47, 0.02),
    new THREE.Vector3(0.16, 0.495, 0.01),
  ])
  const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.012, 8, false), createFilipinoMaterial('podSitaw'))
  stem.castShadow = true
  g.add(stem)
  return g
}

/**
 * Authentic curved Pandan / Mint / Bay Leaf blade with central midrib ridge,
 * pointed tip, gentle natural arch & twist, and veined normal detail (NOT a flat green oval!).
 */
export function createVeinedLeafBlade(isBayLeaf = false): THREE.Group {
  const g = new THREE.Group()
  const len = isBayLeaf ? 0.58 : 0.5
  const maxW = isBayLeaf ? 0.22 : 0.25
  const geo = new THREE.PlaneGeometry(maxW, len, 10, 18)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const v = z / (len * 0.5) // -1 (tip) .. +1 (stem)
    const u = x / (maxW * 0.5) // -1 .. +1
    // Pointed leaf silhouette width envelope + subtle mint serration
    const env = Math.sin(THREE.MathUtils.clamp((v + 1) * 0.5, 0, 1) * Math.PI)
    const serrate = isBayLeaf ? 1 : 1 + Math.sin(v * 22) * 0.06
    const nx = x * Math.pow(env, 0.72) * serrate
    // V-trough fold along central midrib + graceful longitudinal arch + subtle organic twist
    const vFold = Math.abs(u) * 0.028 * env
    const arch = Math.cos(v * Math.PI * 0.48) * 0.055
    const twist = u * v * 0.018
    pos.setXYZ(i, nx, Math.max(0.012, arch + vFold + twist), z)
  }
  applyOrganicDisplacement(geo, { amplitude: 0.008, frequency: 11, octaves: 2, seed: isBayLeaf ? 871 : 883 })

  const leafMat = createFilipinoMaterial(isBayLeaf ? 'leafKangkong' : 'leafPechay', {
    color: isBayLeaf ? '#73915a' : '#58a84e',
    side: THREE.DoubleSide,
  })
  const blade = new THREE.Mesh(geo, leafMat)
  blade.castShadow = true
  blade.receiveShadow = true
  g.add(blade)

  // Raised central midrib & capped stem petiole
  const stemMat = createFilipinoMaterial('podSitaw')
  const ribCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.016, len * 0.56),
    new THREE.Vector3(0, 0.044, len * 0.2),
    new THREE.Vector3(0, 0.056, -len * 0.1),
    new THREE.Vector3(0, 0.02, -len * 0.46),
  ])
  const rib = new THREE.Mesh(new THREE.TubeGeometry(ribCurve, 14, 0.01, 6, false), stemMat)
  g.add(rib)
  const stemCap = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), stemMat)
  stemCap.position.set(0, 0.016, len * 0.56)
  g.add(stemCap)
  return g
}

/**
 * Grated Cheese: 26 fine, varied, slightly curled shredded cheddar strands
 * with matte-satin dairy roughness (replaces thick French-fry bars!).
 */
export function createShreddedCheesePile(): THREE.Group {
  const g = new THREE.Group()
  const rng = seededRng(907)
  const mats = [
    createFilipinoMaterial('cheeseCheddar'),
    createFilipinoMaterial('cheeseCheddar', { color: '#f5cf64' }),
  ]

  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2
    const r = rng() * 0.19
    const len = 0.14 + rng() * 0.12
    const dir = rng() * Math.PI * 2
    const cx = Math.cos(a) * r
    const cz = Math.sin(a) * r
    const cy = 0.016 + (i % 5) * 0.012
    const curl = (rng() - 0.5) * 0.055
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(cx - Math.cos(dir) * len * 0.5, cy, cz - Math.sin(dir) * len * 0.5),
      new THREE.Vector3(cx - Math.sin(dir) * curl, cy + 0.016 + rng() * 0.014, cz + Math.cos(dir) * curl),
      new THREE.Vector3(cx + Math.cos(dir) * len * 0.5, cy + 0.004, cz + Math.sin(dir) * len * 0.5),
    ])
    const sGeo = new THREE.TubeGeometry(curve, 10, 0.011 + rng() * 0.004, 5, false)
    const strand = new THREE.Mesh(sGeo, mats[i % mats.length])
    strand.castShadow = true
    strand.receiveShadow = true
    g.add(strand)
  }
  return g
}

/**
 * Caramel Drizzle: organic meandering glossy dark-amber mahogany syrup ribbons/threads
 * with variable pooling thickness & glossy droplets (replaces flat brown disc!).
 */
export function createCaramelDrizzleRibbons(): THREE.Group {
  const g = new THREE.Group()
  const mat = createFilipinoMaterial('caramelPool', { opacity: 0.94 })

  const paths = [
    [
      new THREE.Vector3(-0.32, 0.018, -0.14),
      new THREE.Vector3(-0.12, 0.022, -0.02),
      new THREE.Vector3(0.08, 0.02, -0.16),
      new THREE.Vector3(0.28, 0.018, -0.04),
    ],
    [
      new THREE.Vector3(-0.26, 0.02, 0.12),
      new THREE.Vector3(-0.04, 0.026, 0.02),
      new THREE.Vector3(0.14, 0.024, 0.16),
      new THREE.Vector3(0.32, 0.018, 0.08),
    ],
  ]
  paths.forEach((pts, idx) => {
    const r = 0.028 + idx * 0.006
    const curve = new THREE.CatmullRomCurve3(pts)
    const geo = new THREE.TubeGeometry(curve, 26, r, 10, false)
    geo.scale(1, 0.45, 1) // viscous flattened syrup ribbon resting flush on surface!
    const m = new THREE.Mesh(geo, mat)
    m.castShadow = false
    m.receiveShadow = true
    g.add(m)
    // Rounded glossy caramel beads capping both ends of each ribbon (zero hollow tube ends!)
    for (const endPt of [pts[0], pts[pts.length - 1]]) {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 1.08, 10, 8), mat)
      cap.scale.set(1, 0.45, 1)
      cap.position.set(endPt.x, endPt.y * 0.45, endPt.z)
      g.add(cap)
    }
  })

  // Glossy pooled caramel droplets along the drizzle path
  for (const [dx, dz, rad] of [[-0.22, -0.04, 0.052], [0.18, -0.12, 0.044], [0.02, 0.14, 0.056], [-0.1, 0.16, 0.036]] as const) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(rad, 14, 10), mat)
    drop.scale.set(1.18, 0.24, 0.94)
    drop.position.set(dx, 0.012, dz)
    g.add(drop)
  }
  return g
}
