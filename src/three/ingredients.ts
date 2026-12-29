import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { IngredientId, PourDef, VesselKind } from '../types'
import { createFilipinoMaterial } from './filipinoFoodPresets'
import {
  createBoiledEggHalfRealistic,
  createBukoMacapunoRibbons,
  createCaramelDrizzleRibbons,
  createCaramelizedTuron,
  createCrispySunnyEgg,
  createCurledBeefTapa,
  createGrilledPorkChop,
  createLangkaStrands,
  createMaraschinoCherry,
  createOrganicPorkBelly,
  createOrganicPorkRib,
  createRealisticCalamansi,
  createShreddedCheesePile,
  createSisigMincedPile,
  createSweetenedSabaSlices,
  createTexturedRiceMound,
  createToastedPinipigFlakes,
  createTortangTalongPatty,
  createTsokolateMug,
  createUbeHalayaScoop,
  createVeinedLeafBlade,
  createWavyNoodleNest,
} from './filipinoGeometry'
import { buildHybridFoodMesh } from './foodAssetLoader'
import { buildSloshingDrink } from './liquidSlosh'
import { castIron, ceramic, glassMat, glossy, gradientY, matte, mesh, metal, shade, toy, wobble } from './materials'
import { applyOrganicDisplacement, createCrustyMesh, createWholeCornCobWithKernels } from './proceduralGeometry'
import { buildCappedLatheWedge, buildLayeredCrossSectionCap } from './solidBiteGeometry'
import { createRealisticFoodMaterial, createStylizedFoodMaterial } from './stylizedFoodMaterials'
import {
  createBlueSpecklePlateTexture,
  createBraisedMeatTexture,
  createFriedPastryTexture,
  createLabelTexture,
  createRattanTexture,
  createSinigangPacketTexture,
  createSpeckleTexture,
  createTomatoFaceTexture,
  createWoodTexture,
} from './textures'

const tex = {
  tomato: null as THREE.Texture | null,
  wood: null as THREE.Texture | null,
  specklePlate: null as THREE.Texture | null,
  clayTerra: null as THREE.Texture | null,
  clayWhite: null as THREE.Texture | null,
  packet: null as THREE.Texture | null,
  pastry: null as THREE.Texture | null,
  rattan: null as THREE.Texture | null,
  meat: new Map<string, THREE.Texture>(),
}

const getTomato = () => (tex.tomato ||= createTomatoFaceTexture())
export const getWood = () => (tex.wood ||= createWoodTexture('#e8dac6', '#c5a582'))
export const getSpecklePlate = () => (tex.specklePlate ||= createBlueSpecklePlateTexture())
const getClayTerra = () => (tex.clayTerra ||= createSpeckleTexture('#c77548', 420, 0.08))
const getClayWhite = () => (tex.clayWhite ||= createSpeckleTexture('#faf8f5', 320, 0.04))
const getPacketTex = () => (tex.packet ||= createSinigangPacketTexture())
const getPastry = () => (tex.pastry ||= createFriedPastryTexture())
const getRattan = () => (tex.rattan ||= createRattanTexture())
const getMeatTex = (hex: string) => {
  let t = tex.meat.get(hex)
  if (!t) {
    t = createBraisedMeatTexture(hex)
    tex.meat.set(hex, t)
  }
  return t
}

/** Build any Filipino ingredient in the smooth, glossy sculptural toy-food style. */
export function buildIngredient(id: IngredientId): THREE.Group {
  const g = new THREE.Group()
  switch (id) {
    case 'garlic': {
      g.add(buildHybridFoodMesh('garlic', () => createCrustyMesh('garlic', { seed: 11 })))
      break
    }

    case 'garlic-chips': {
      const m = glossy('#dfa756', 0.28)
      for (const [x, z, r] of [
        [0, 0, 0.12],
        [0.14, 0.08, 0.1],
        [-0.13, 0.1, 0.095],
        [0.04, -0.14, 0.1],
        [-0.12, -0.09, 0.08],
      ]) {
        const chip = mesh(new THREE.CylinderGeometry(r, r * 0.9, 0.045, 14), m)
        chip.position.set(x, 0.03, z)
        chip.rotation.y = Math.random() * Math.PI
        g.add(chip)
      }
      break
    }

    case 'tomato': {
      g.add(buildHybridFoodMesh('tomato', () => createCrustyMesh('tomato', { seed: 19 })))
      break
    }

    case 'tomato-wedge': {
      const face = toy('#ffffff', { map: getTomato(), rough: 0.24, clear: 0.7 })
      const w = mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.14, 22, 1, false, 0, Math.PI),
        [glossy('#dd4538', 0.16), face, face],
      )
      w.rotation.set(0, 0.35, Math.PI / 2)
      w.position.y = 0.06
      g.add(w)
      break
    }

    case 'onion': {
      g.add(buildHybridFoodMesh('onion', () => createCrustyMesh('onion', { seed: 27 })))
      break
    }

    case 'onion-half': {
      const outer = createRealisticFoodMaterial('bakedCrust', { color: '#9d4a6e', map: null })
      const geo = new THREE.SphereGeometry(0.26, 28, 18)
      geo.scale(1.05, 0.56, 1.05)
      applyOrganicDisplacement(geo, { amplitude: 0.012, frequency: 6, octaves: 3, seed: 33 })
      const body = mesh(geo, outer)
      body.position.y = 0.14
      g.add(body)
      const face = mesh(new THREE.CircleGeometry(0.26, 24), createRealisticFoodMaterial('moistInterior', { color: '#f7edf2' }))
      face.rotation.x = -Math.PI / 2
      face.position.y = 0.29
      g.add(face)
      const ring = mesh(new THREE.TorusGeometry(0.15, 0.015, 8, 22), createRealisticFoodMaterial('moistInterior', { color: '#c77ca0' }))
      ring.rotation.x = Math.PI / 2
      ring.position.y = 0.295
      g.add(ring)
      break
    }

    case 'onion-slices': {
      const m = glossy('#b86086', 0.24)
      for (let i = 0; i < 3; i++) {
        const arc = mesh(new THREE.TorusGeometry(0.14, 0.032, 10, 18, Math.PI * 1.25), m)
        arc.rotation.x = Math.PI / 2
        arc.rotation.z = i * 1.3
        arc.position.set((i - 1) * 0.08, 0.04 + i * 0.015, (i % 2) * 0.06)
        g.add(arc)
      }
      break
    }

    case 'carrot': {
      // Tapered root with subtle horizontal growth rings (0.78–0.88 matte orange skin) & moist cut stem top
      const geo = new THREE.CylinderGeometry(0.048, 0.145, 0.76, 28, 14)
      geo.rotateZ(Math.PI / 2)
      applyOrganicDisplacement(geo, { amplitude: 0.014, frequency: 8.5, octaves: 3, asymmetry: 0.06, seed: 41 })
      const c = mesh(geo, createFilipinoMaterial('carrotRings'))
      c.position.y = 0.14
      g.add(c)
      const cap = mesh(new THREE.CircleGeometry(0.135, 18), createRealisticFoodMaterial('moistInterior', { color: '#f48f36' }))
      cap.rotation.y = Math.PI / 2
      cap.position.set(0.382, 0.14, 0)
      g.add(cap)
      const leaf = mesh(new THREE.ConeGeometry(0.065, 0.18, 8), createFilipinoMaterial('leafKangkong'))
      leaf.rotation.z = -Math.PI / 2
      leaf.position.set(0.45, 0.14, 0)
      g.add(leaf)
      break
    }

    case 'carrot-bits': {
      const skin = createFilipinoMaterial('carrotRings')
      const cut = createRealisticFoodMaterial('moistInterior', { color: '#f48f36' })
      for (const [x, z, rot] of [[0, 0, 0.2], [0.14, 0.08, 1.1], [-0.12, 0.09, 2.0], [0.05, -0.13, 0.7], [-0.1, -0.09, 2.7]]) {
        const b = mesh(new THREE.CylinderGeometry(0.085, 0.092, 0.058, 16), [skin, cut, cut])
        b.position.set(x, 0.036, z)
        b.rotation.y = rot
        g.add(b)
      }
      break
    }

    case 'chicken-raw':
    case 'chicken': {
      const isRaw = id === 'chicken-raw'
      g.add(
        buildHybridFoodMesh(id, () =>
          createCrustyMesh('drumstick', {
            color: isRaw ? '#e3b2a0' : '#ffffff',
            map: isRaw ? null : getMeatTex('#a65c29'),
            cookedColor: isRaw ? '#b3662c' : undefined,
            seed: isRaw ? 15 : 37,
          }),
        ),
      )
      break
    }

    case 'pork-belly-raw':
    case 'pork-belly':
    case 'pork-slab': {
      g.add(createOrganicPorkBelly({ raw: id !== 'pork-belly', slab: id === 'pork-slab' }))
      break
    }

    case 'pork-grilled': {
      g.add(createGrilledPorkChop())
      break
    }

    case 'pork-rib': {
      g.add(createOrganicPorkRib())
      break
    }

    case 'beef-shank': {
      // Chunky bone-in beef shank: fibrous striated dark-red/brown meat + bone ring + creamy gelatinous marrow!
      const beefGeo = new THREE.CylinderGeometry(0.46, 0.49, 0.42, 36, 8)
      applyOrganicDisplacement(beefGeo, {
        amplitude: 0.044,
        frequency: 8.8,
        octaves: 4,
        ridgeWeight: 0.56,
        asymmetry: 0.1,
        seed: 73,
        bakeCavityAO: true,
      })
      const beef = mesh(beefGeo, createFilipinoMaterial('beefShankFibrous', { vertexColors: true }))
      beef.position.y = 0.22
      g.add(beef)
      const boneGeo = new THREE.CylinderGeometry(0.24, 0.245, 0.445, 28, 4)
      applyOrganicDisplacement(boneGeo, { amplitude: 0.012, frequency: 9, octaves: 2, asymmetry: 0.08, seed: 77 })
      const bone = mesh(boneGeo, createRealisticFoodMaterial('powderyDust', { color: '#f0e7d6' }))
      bone.position.y = 0.222
      g.add(bone)
      const marrowGeo = new THREE.CylinderGeometry(0.155, 0.155, 0.458, 24, 3)
      applyOrganicDisplacement(marrowGeo, { amplitude: 0.01, frequency: 10, octaves: 2, seed: 79 })
      const marrow = mesh(marrowGeo, createFilipinoMaterial('beefMarrow'))
      marrow.position.y = 0.225
      g.add(marrow)
      break
    }

    case 'oxtail': {
      const meatGeo = new THREE.CylinderGeometry(0.35, 0.38, 0.3, 30, 6)
      applyOrganicDisplacement(meatGeo, {
        amplitude: 0.036,
        frequency: 9.2,
        octaves: 4,
        ridgeWeight: 0.5,
        asymmetry: 0.11,
        seed: 81,
        bakeCavityAO: true,
      })
      const meat = mesh(meatGeo, createFilipinoMaterial('beefShankFibrous', { vertexColors: true }))
      meat.position.y = 0.16
      g.add(meat)
      const bone = mesh(new THREE.CylinderGeometry(0.14, 0.145, 0.32, 20), createRealisticFoodMaterial('powderyDust', { color: '#efe6d5' }))
      bone.position.y = 0.165
      g.add(bone)
      const marrow = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.33, 14), createFilipinoMaterial('beefMarrow'))
      marrow.position.y = 0.168
      g.add(marrow)
      break
    }

    case 'pork-bits': {
      g.add(createSisigMincedPile())
      break
    }

    case 'ground-pork': {
      const m = createRealisticFoodMaterial('meatSavory', { color: '#d4867c' })
      const m2 = createRealisticFoodMaterial('meatSavory', { color: '#e2a396' })
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2
        const r = i === 0 ? 0 : 0.15 + (i % 2) * 0.08
        const geo = new THREE.IcosahedronGeometry(0.085, 2)
        applyOrganicDisplacement(geo, { amplitude: 0.02, frequency: 12, octaves: 3, seed: 20 + i })
        const b = mesh(geo, i % 2 === 0 ? m : m2)
        b.position.set(Math.cos(a) * r, 0.06 + (i % 3) * 0.035, Math.sin(a) * r)
        b.rotation.set(i * 0.3, i * 0.7, 0)
        g.add(b)
      }
      break
    }

    case 'shrimp': {
      // Curved segmented shell with translucent pink-orange gradient & crisp fanned tail (0.28–0.45 wet sheen)
      const shell = createFilipinoMaterial('shrimpShell')
      const band = createFilipinoMaterial('shrimpShell', { color: '#fad1be' })
      for (let i = 0; i < 7; i++) {
        const t = i / 6
        const ang = -0.6 + t * 2.85
        const rad = 0.21
        const sz = 0.128 - t * 0.044
        const segGeo = new THREE.SphereGeometry(sz, 18, 14)
        segGeo.scale(1.24, 0.84, 0.92)
        applyOrganicDisplacement(segGeo, { amplitude: 0.008, frequency: 11, octaves: 2, seed: 50 + i })
        const seg = mesh(segGeo, i % 2 === 0 ? shell : band)
        seg.position.set(Math.cos(ang) * rad, 0.11 + Math.sin(t * Math.PI) * 0.03, Math.sin(ang) * rad)
        seg.rotation.y = -ang
        g.add(seg)
      }
      const tailMat = createFilipinoMaterial('shrimpShell', { color: '#d94d32' })
      for (const side of [-1, 1]) {
        const finGeo = new THREE.ConeGeometry(0.072, 0.19, 10)
        finGeo.scale(1.15, 1, 0.35)
        const fin = mesh(finGeo, tailMat)
        fin.rotation.set(Math.PI / 2, 0, side * 0.48)
        fin.position.set(-0.19 + side * 0.035, 0.09, 0.24)
        g.add(fin)
      }
      break
    }

    case 'egg': {
      const e = mesh(new THREE.SphereGeometry(0.22, 24, 18), createRealisticFoodMaterial('powderyDust', { color: '#efe1cc' }))
      e.scale.set(0.88, 1.18, 0.88)
      e.position.y = 0.24
      g.add(e)
      break
    }

    case 'egg-yolk': {
      const y = mesh(new THREE.SphereGeometry(0.2, 26, 18), createFilipinoMaterial('rawEggYolk'))
      y.scale.set(1, 0.58, 1)
      y.position.y = 0.1
      g.add(y)
      break
    }

    case 'egg-half': {
      g.add(createBoiledEggHalfRealistic())
      break
    }

    case 'egg-sunny': {
      g.add(createCrispySunnyEgg())
      break
    }

    case 'bay-leaf':
    case 'mint': {
      g.add(createVeinedLeafBlade(id === 'bay-leaf'))
      break
    }

    case 'peppercorns': {
      const m = glossy('#352d2a', 0.32)
      for (const [x, z] of [[0, 0], [0.1, 0.08], [-0.1, 0.07], [0.05, -0.11], [-0.08, -0.09], [0.14, -0.03]]) {
        const p = mesh(new THREE.SphereGeometry(0.042, 10, 8), m)
        p.position.set(x, 0.04, z)
        g.add(p)
      }
      break
    }

    case 'chili':
    case 'chili-green': {
      // Slender curved tapered pods with waxy specular skin (0.30–0.45) & subtle longitudinal wrinkles
      const isRed = id === 'chili'
      const len = isRed ? 0.46 : 0.74
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-len * 0.5, 0.075, 0),
        new THREE.Vector3(-len * 0.1, 0.125, 0.075),
        new THREE.Vector3(len * 0.28, 0.095, 0.02),
        new THREE.Vector3(len * 0.5, 0.05, -0.05),
      ])
      const podGeo = new THREE.TubeGeometry(curve, 24, isRed ? 0.064 : 0.074, 14, false)
      // Taper cleanly toward the pointed chili tip!
      const pos = podGeo.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const frac = THREE.MathUtils.clamp((x + len * 0.5) / len, 0, 1)
        const taper = 1 - Math.pow(frac, 1.8) * 0.72
        const cy = 0.08
        pos.setY(i, cy + (pos.getY(i) - cy) * taper)
        pos.setZ(i, pos.getZ(i) * taper)
      }
      applyOrganicDisplacement(podGeo, { amplitude: 0.009, frequency: 11, octaves: 3, seed: isRed ? 22 : 29 })
      g.add(mesh(podGeo, createFilipinoMaterial(isRed ? 'chiliRedWaxy' : 'chiliGreenWaxy')))
      const stem = mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.16, 10), createFilipinoMaterial('leafKangkong'))
      stem.position.set(-len * 0.53, 0.11, 0)
      stem.rotation.z = 1.15
      g.add(stem)
      break
    }

    case 'chili-rings': {
      const rMat = createFilipinoMaterial('chiliRedWaxy')
      const gMat = createFilipinoMaterial('chiliGreenWaxy')
      const seedMat = createRealisticFoodMaterial('powderyDust', { color: '#f5df9c' })
      for (const [x, z, isR] of [[0, 0, true], [0.14, 0.08, false], [-0.13, 0.07, true], [0.03, -0.13, false]] as const) {
        const ring = mesh(new THREE.TorusGeometry(0.064, 0.022, 8, 18), isR ? rMat : gMat)
        ring.rotation.x = Math.PI / 2
        ring.position.set(x, 0.035, z)
        g.add(ring)
        // Bright pale seeds visible inside cut chili ring!
        for (const [sx, sz] of [[-0.018, 0.012], [0.02, -0.014]]) {
          const sd = mesh(new THREE.SphereGeometry(0.015, 6, 6), seedMat)
          sd.position.set(x + sx, 0.032, z + sz)
          g.add(sd)
        }
      }
      break
    }

    case 'scallions': {
      const m = glossy('#5da346', 0.28)
      for (const [x, z] of [[0, 0], [0.15, 0.09], [-0.14, 0.08], [0.02, -0.15]]) {
        const ring = mesh(new THREE.TorusGeometry(0.07, 0.026, 8, 16), m)
        ring.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.25
        ring.position.set(x, 0.04, z)
        g.add(ring)
      }
      break
    }

    case 'calamansi': {
      g.add(createRealisticCalamansi())
      break
    }

    case 'radish': {
      // Matte white-cream root rim + crisp translucent pale white-pink interior slice!
      const rimMat = createFilipinoMaterial('radishRoot')
      const sliceMat = createFilipinoMaterial('radishSlice')
      const geo = new THREE.CylinderGeometry(0.25, 0.245, 0.095, 28, 2)
      applyOrganicDisplacement(geo, { amplitude: 0.008, frequency: 8, octaves: 2, seed: 94 })
      const sl = mesh(geo, [rimMat, sliceMat, sliceMat])
      sl.position.y = 0.05
      g.add(sl)
      break
    }

    case 'okra': {
      // Fuzzy-matte 5-ribbed okra pod (0.78–0.92 roughness) with star-shaped cross-section & pale seeds!
      const podGeo = new THREE.CylinderGeometry(0.052, 0.096, 0.58, 5, 10)
      podGeo.rotateZ(Math.PI / 2)
      applyOrganicDisplacement(podGeo, { amplitude: 0.01, frequency: 11, octaves: 3, ridgeWeight: 0.3, seed: 66 })
      const body = mesh(podGeo, createFilipinoMaterial('podOkra'))
      body.position.y = 0.095
      g.add(body)
      const cap = mesh(new THREE.ConeGeometry(0.094, 0.14, 5), createFilipinoMaterial('podOkra', { color: '#457830' }))
      cap.rotation.z = -Math.PI / 2
      cap.position.set(0.34, 0.095, 0)
      g.add(cap)
      // Cut star cross-section showing pale okra seeds on the cut tip!
      const cutFace = mesh(new THREE.CircleGeometry(0.052, 5), createRealisticFoodMaterial('moistInterior', { color: '#cbe3ad' }))
      cutFace.rotation.y = -Math.PI / 2
      cutFace.position.set(-0.295, 0.095, 0)
      g.add(cutFace)
      const seedMat = createRealisticFoodMaterial('powderyDust', { color: '#f7f2df' })
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        const sd = mesh(new THREE.SphereGeometry(0.013, 6, 6), seedMat)
        sd.position.set(-0.3, 0.095 + Math.sin(a) * 0.025, Math.cos(a) * 0.025)
        g.add(sd)
      }
      break
    }

    case 'kangkong':
    case 'pechay':
    case 'cabbage': {
      // Thin undulating displaced leaf blades with raised vein normal maps (0.55–0.84) + crisp pale stems!
      const leafPreset = id === 'cabbage' ? 'leafCabbage' : id === 'pechay' ? 'leafPechay' : 'leafKangkong'
      const stalkCol = id === 'pechay' ? '#eaf4dc' : id === 'cabbage' ? '#dcebc9' : '#7cb55f'
      const lMat = createFilipinoMaterial(leafPreset, { side: THREE.DoubleSide })

      if (id === 'cabbage') {
        // Layered softly crinkled curved cabbage leaf shells with pale veins!
        for (let i = 0; i < 3; i++) {
          const shellGeo = new THREE.SphereGeometry(0.28 + i * 0.035, 22, 16, 0, Math.PI * 1.15, 0.25, Math.PI * 0.58)
          applyOrganicDisplacement(shellGeo, {
            amplitude: 0.034,
            frequency: 9.5,
            octaves: 4,
            ridgeWeight: 0.42,
            seed: 90 + i * 7,
          })
          const leaf = mesh(shellGeo, lMat)
          leaf.rotation.set(0.35 + i * 0.14, i * 1.9, (i - 1) * 0.22)
          leaf.position.set((i - 1) * 0.08, 0.12 + i * 0.03, (i % 2) * 0.06 - 0.04)
          g.add(leaf)
        }
      } else {
        const shape = new THREE.Shape()
        shape.moveTo(0, -0.22)
        shape.bezierCurveTo(-0.24, -0.1, -0.28, 0.12, -0.15, 0.34)
        shape.quadraticCurveTo(0, 0.46, 0.15, 0.34)
        shape.bezierCurveTo(0.28, 0.12, 0.24, -0.1, 0, -0.22)
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: 0.018,
          bevelEnabled: true,
          bevelThickness: 0.012,
          bevelSize: 0.012,
          bevelSegments: 2,
        })
        geo.rotateX(-Math.PI / 2)
        applyOrganicDisplacement(geo, { amplitude: 0.026, frequency: 8.5, octaves: 3, ridgeWeight: 0.3, seed: id === 'pechay' ? 42 : 24 })
        for (let i = 0; i < 3; i++) {
          const ang = (i - 1) * 0.58
          const l = mesh(geo, lMat)
          l.scale.setScalar(0.94)
          l.position.set(Math.sin(ang) * 0.15, 0.06 + i * 0.035, Math.cos(ang) * 0.06 - 0.1)
          l.rotation.set(-0.24, ang, (i - 1) * 0.2)
          g.add(l)
        }
      }
      // Crisp pale stem (slightly kinked for kangkong!)
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.02, 0.05, 0.34),
        new THREE.Vector3(id === 'kangkong' ? 0.05 : 0.01, 0.07, 0.12),
        new THREE.Vector3(0, 0.06, -0.08),
      ])
      const stem = mesh(new THREE.TubeGeometry(stemCurve, 14, id === 'pechay' ? 0.048 : 0.032, 10, false), createRealisticFoodMaterial('moistInterior', { color: stalkCol }))
      g.add(stem)
      break
    }

    case 'corn': {
      // Whole displaced sweet corn cob with individual golden kernels over fibrous core!
      const built = createWholeCornCobWithKernels({ length: 0.62, strips: 8, kernelsPerStrip: 8, seed: 44 })
      g.add(built.group)
      break
    }

    case 'eggplant-slice': {
      const skin = createFilipinoMaterial('eggplantWaxy')
      const flesh = createRealisticFoodMaterial('powderyDust', { color: '#e6dec5' })
      const slGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.12, 26, 2)
      applyOrganicDisplacement(slGeo, { amplitude: 0.01, frequency: 8, octaves: 2, seed: 71 })
      const sl = mesh(slGeo, [skin, flesh, flesh])
      sl.scale.set(1.12, 1, 0.88)
      sl.position.y = 0.06
      g.add(sl)
      break
    }

    case 'sitaw': {
      // Long slender slightly knobby ribbed string bean pods!
      const m = createFilipinoMaterial('podSitaw')
      for (const [dz, seed] of [[-0.08, 12], [0, 17], [0.08, 23]] as const) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.32, 0.045, dz),
          new THREE.Vector3(-0.06, 0.065, dz + (seed % 3 - 1) * 0.025),
          new THREE.Vector3(0.32, 0.045, dz - 0.015),
        ])
        const bGeo = new THREE.TubeGeometry(curve, 18, 0.032, 10, false)
        applyOrganicDisplacement(bGeo, { amplitude: 0.008, frequency: 14, octaves: 3, seed })
        g.add(mesh(bGeo, m))
      }
      break
    }

    case 'rice': {
      // HIGH-PRIORITY instanced 440-grain textured steamed rice mound (NO smooth white dome!)
      g.add(createTexturedRiceMound({ garlic: false, grainCount: 440, radius: 0.55 }))
      break
    }

    case 'lumpia-raw':
    case 'lumpia': {
      const isRaw = id === 'lumpia-raw'
      g.add(
        buildHybridFoodMesh(id, () => {
          const lg = createCrustyMesh('lumpia', {
            color: isRaw ? '#f4ebd6' : '#ffffff',
            map: isRaw ? null : getPastry(),
            cookedColor: isRaw ? '#c98034' : undefined,
            seed: isRaw ? 14 : 52,
          })
          if (!isRaw) {
            // Solid layered cross-section caps at BOTH ends (crispy wrapper + savory minced pork filling!)
            for (const side of [-1, 1] as const) {
              const endCap = buildLayeredCrossSectionCap('lumpia', 0.118, 0.118)
              endCap.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2
              endCap.position.set(side * 0.54, 0.16, 0)
              lg.add(endCap)
            }
          }
          return lg
        }),
      )
      break
    }

    case 'ice': {
      const m = glassMat('#e8f4fa', 0.72)
      const c = mesh(new RoundedBoxGeometry(0.32, 0.32, 0.32, 3, 0.06), m)
      c.position.y = 0.16
      g.add(c)
      break
    }

    case 'red-beans': {
      const m = glossy('#8c2e2d', 0.16)
      for (const [x, z] of [[0, 0], [0.12, 0.08], [-0.11, 0.09], [0.05, -0.11], [-0.1, -0.07]]) {
        const b = mesh(new THREE.CapsuleGeometry(0.055, 0.06, 6, 10), m)
        b.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI)
        b.position.set(x, 0.055, z)
        g.add(b)
      }
      break
    }

    case 'nata': {
      const m = createFilipinoMaterial('nataCube')
      for (const [x, z, rot] of [[0, 0, 0.3], [0.16, 0.08, 1.1], [-0.14, 0.06, 2.0], [0.02, -0.15, 0.7]]) {
        const c = mesh(new RoundedBoxGeometry(0.14, 0.12, 0.14, 3, 0.03), m)
        c.position.set(x, 0.07, z)
        c.rotation.y = rot
        g.add(c)
      }
      break
    }

    case 'kaong': {
      const m = createFilipinoMaterial('kaongBead')
      for (const [x, z] of [[0, 0], [0.14, 0.09], [-0.13, 0.07], [0.04, -0.13]]) {
        const p = mesh(new THREE.SphereGeometry(0.085, 14, 12), m)
        p.scale.set(1.18, 0.78, 0.9)
        p.position.set(x, 0.065, z)
        g.add(p)
      }
      break
    }

    case 'gulaman': {
      const m = createFilipinoMaterial('pandanJelly', { color: '#d95248', opacity: 0.84 })
      for (const [x, z, rot] of [[0, 0, 0.2], [0.15, 0.06, 1.0], [-0.13, 0.09, 2.1], [0.03, -0.14, 0.6]]) {
        const c = mesh(new RoundedBoxGeometry(0.14, 0.12, 0.14, 2, 0.025), m)
        c.position.set(x, 0.065, z)
        c.rotation.y = rot
        g.add(c)
      }
      break
    }

    case 'banana': {
      g.add(createSweetenedSabaSlices())
      break
    }

    case 'ube': {
      g.add(createUbeHalayaScoop())
      break
    }

    case 'flan-slice': {
      // Watertight solid flan slice wedge with creamy pale-gold custard interior caps!
      const sliceProfile = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.3, 0),
        new THREE.Vector2(0.28, 0.14),
        new THREE.Vector2(0.24, 0.2),
        new THREE.Vector2(0, 0.205),
      ]
      const { outerGeo, capGeo } = buildCappedLatheWedge(sliceProfile, 0, Math.PI * 0.7, 16, {
        concaveScoop: 0.008,
        topRindDarken: true,
        coreHex: '#faf0c8',
        rindHex: '#c97e2a',
        radialCols: 3,
      })
      gradientY(outerGeo, [
        [0, '#f7e5b4'],
        [0.65, '#f0b84a'],
        [1, '#a03812'],
      ])
      const body = mesh(outerGeo, createFilipinoMaterial('custardPored', { vertexColors: true }))
      g.add(body)
      const cap = mesh(capGeo, createFilipinoMaterial('custardInterior', { vertexColors: true }))
      cap.userData.isInteriorCap = true
      g.add(cap)
      break
    }

    case 'ice-cream': {
      const m = toy('#a474ce', { rough: 0.44, clear: 0.28, sheen: 0.35 })
      const scoop = mesh(wobble(new THREE.SphereGeometry(0.32, 24, 18), 0.02, 8, 5), m)
      scoop.position.y = 0.28
      g.add(scoop)
      const skirt = mesh(new THREE.TorusGeometry(0.26, 0.06, 10, 22), m)
      skirt.rotation.x = Math.PI / 2
      skirt.position.y = 0.08
      g.add(skirt)
      break
    }

    case 'pinipig': {
      g.add(createToastedPinipigFlakes())
      break
    }

    case 'peanuts': {
      const m = createRealisticFoodMaterial('bakedCrust', { color: '#c48d48', map: null })
      for (const [x, z, rot] of [[0, 0, 0.2], [0.13, 0.07, 1.1], [-0.12, 0.08, 2.0], [0.04, -0.12, 0.6], [-0.09, -0.09, 2.5], [0.15, -0.04, 1.6]]) {
        const n = mesh(new THREE.SphereGeometry(0.056, 10, 8), m)
        n.scale.set(1.3, 0.65, 0.85)
        n.position.set(x, 0.04, z)
        n.rotation.y = rot
        g.add(n)
      }
      break
    }

    case 'bagoong':
    case 'chili-sauce': {
      // Cute side ceramic dipping saucer (just like Reference Image 6!)
      const saucer = mesh(new THREE.CylinderGeometry(0.38, 0.28, 0.12, 26), ceramic('#ffffff'))
      saucer.position.y = 0.06
      g.add(saucer)
      const rim = mesh(new THREE.TorusGeometry(0.37, 0.018, 8, 26), toy('#8ba8ba'))
      rim.rotation.x = Math.PI / 2
      rim.position.y = 0.12
      g.add(rim)
      const sauceCol = id === 'bagoong' ? '#7a3536' : '#cf402c'
      const fill = mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.05, 22), glossy(sauceCol, 0.14))
      fill.position.y = 0.11
      g.add(fill)
      break
    }

    case 'caramel-drip': {
      g.add(createCaramelDrizzleRibbons())
      break
    }

    case 'langka': {
      g.add(createLangkaStrands())
      break
    }

    case 'macapuno': {
      g.add(createBukoMacapunoRibbons(true))
      break
    }

    case 'cherry': {
      g.add(createMaraschinoCherry())
      break
    }

    // ── Physically Responsive Sloshing 3D Filipino Drinks ──

    case 'iced-kape': {
      g.add(buildSloshingDrink('iced-kape'))
      break
    }

    case 'calamansi-juice': {
      g.add(buildSloshingDrink('calamansi-juice'))
      break
    }

    case 'sago-gulaman': {
      g.add(buildSloshingDrink('sago-gulaman'))
      break
    }

    case 'tsokolate': {
      g.add(createTsokolateMug())
      break
    }

    case 'buko-juice': {
      // Fresh young green coconut with white top & bamboo straw!
      const nut = mesh(new THREE.SphereGeometry(0.38, 24, 18), glossy('#72a84b', 0.28))
      nut.scale.set(1, 1.08, 1)
      nut.position.y = 0.38
      g.add(nut)
      const top = mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 20), toy('#f9f6ee', { rough: 0.48 }))
      top.position.y = 0.74
      g.add(top)
      const hole = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.03, 18), glossy('#eef4f7', 0.12))
      hole.position.y = 0.78
      g.add(hole)
      const straw = mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.65, 12), glossy('#d8a666', 0.32))
      straw.position.set(0.06, 0.92, 0)
      straw.rotation.z = -0.22
      g.add(straw)
      break
    }

    // ── Pinterest-inspired Cute Cozy Table Accessories ──

    case 'potted-plant': {
      // Cute terracotta pot with plump glossy succulent / monstera leaves
      const pot = mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.38, 24), toy('#cf7c4e', { rough: 0.54, clear: 0.22 }))
      pot.position.y = 0.19
      g.add(pot)
      const rim = mesh(new THREE.TorusGeometry(0.3, 0.045, 10, 24), toy('#cf7c4e', { rough: 0.52 }))
      rim.rotation.x = Math.PI / 2
      rim.position.y = 0.38
      g.add(rim)
      const soil = mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.04, 18), matte('#4c392b'))
      soil.position.y = 0.38
      g.add(soil)
      const leafMat = glossy('#5b9a54', 0.24)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        const leaf = mesh(new THREE.SphereGeometry(0.18, 16, 12), leafMat)
        leaf.scale.set(0.68, 0.26, 1.35)
        leaf.position.set(Math.cos(a) * 0.19, 0.5 + (i % 2) * 0.1, Math.sin(a) * 0.19)
        leaf.rotation.set(0.35, -a + Math.PI / 2, 0.2)
        g.add(leaf)
      }
      break
    }

    case 'scented-candle': {
      // Aesthetic ribbed pastel cream candle in ceramic jar with warm glowing flame!
      const jar = mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.42, 26), ceramic('#f6eee3'))
      jar.position.y = 0.21
      g.add(jar)
      const wax = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20), glossy('#fffaf0', 0.26))
      wax.position.y = 0.41
      g.add(wax)
      const wick = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), matte('#332c28'))
      wick.position.y = 0.47
      g.add(wick)
      const flame = mesh(
        new THREE.ConeGeometry(0.055, 0.16, 12),
        new THREE.MeshBasicMaterial({ color: '#ffb84d' }),
      )
      flame.position.y = 0.56
      flame.userData.flickerFlame = true
      g.add(flame)
      const inner = mesh(
        new THREE.SphereGeometry(0.036, 10, 8),
        new THREE.MeshBasicMaterial({ color: '#fff5c8' }),
      )
      inner.position.y = 0.52
      inner.userData.flickerFlame = true
      g.add(inner)
      break
    }

    case 'mini-vase': {
      // Minimalist muted-blue ceramic bud vase with sampaguita/daisy stem
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.18, 0),
        new THREE.Vector2(0.26, 0.22),
        new THREE.Vector2(0.18, 0.44),
        new THREE.Vector2(0.1, 0.58),
        new THREE.Vector2(0.13, 0.64),
      ]
      g.add(mesh(new THREE.LatheGeometry(pts, 28), ceramic('#9ab5c5')))
      const stem = mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.46, 8), toy('#568e4c'))
      stem.position.set(0.02, 0.78, 0)
      stem.rotation.z = -0.14
      g.add(stem)
      const center = mesh(new THREE.SphereGeometry(0.065, 12, 10), glossy('#f4c44e', 0.22))
      center.position.set(0.06, 0.99, 0)
      g.add(center)
      const petalMat = glossy('#ffffff', 0.22)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        const pet = mesh(new THREE.SphereGeometry(0.065, 10, 8), petalMat)
        pet.scale.set(1.2, 0.45, 0.75)
        pet.position.set(0.06 + Math.cos(a) * 0.1, 0.99, Math.sin(a) * 0.1)
        pet.rotation.y = -a
        g.add(pet)
      }
      break
    }

    case 'cutlery-set': {
      // Classic Filipino spoon & fork resting neatly side by side on a ceramic rest!
      const rest = mesh(new RoundedBoxGeometry(0.48, 0.06, 0.14, 2, 0.03), ceramic('#8ba8ba'))
      rest.position.set(0, 0.03, 0.16)
      g.add(rest)
      const steel = metal('#e2e7ec', 0.2)
      // Spoon
      const sHandle = mesh(new THREE.CylinderGeometry(0.028, 0.035, 0.85, 12), steel)
      sHandle.rotation.x = Math.PI / 2
      sHandle.position.set(-0.12, 0.08, 0.05)
      g.add(sHandle)
      const sBowl = mesh(new THREE.SphereGeometry(0.12, 16, 12), steel)
      sBowl.scale.set(0.85, 0.28, 1.35)
      sBowl.position.set(-0.12, 0.08, -0.45)
      g.add(sBowl)
      // Fork
      const fHandle = mesh(new THREE.CylinderGeometry(0.026, 0.034, 0.82, 12), steel)
      fHandle.rotation.x = Math.PI / 2
      fHandle.position.set(0.12, 0.08, 0.07)
      g.add(fHandle)
      for (const dx of [-0.048, 0, 0.048]) {
        const tine = mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.24, 8), steel)
        tine.rotation.x = Math.PI / 2
        tine.position.set(0.12 + dx, 0.08, -0.42)
        g.add(tine)
      }
      break
    }

    case 'linen-napkin': {
      // Folded gingham/cream linen napkin with muted-orange stitched band
      const cloth = mesh(new RoundedBoxGeometry(0.68, 0.08, 0.86, 3, 0.035), matte('#f8f2e7', 0.8))
      cloth.position.y = 0.04
      g.add(cloth)
      const band = mesh(new RoundedBoxGeometry(0.7, 0.09, 0.14, 2, 0.02), toy('#d48d5d', { rough: 0.65 }))
      band.position.y = 0.045
      g.add(band)
      break
    }

    case 'ceramic-coaster': {
      // Flat ceramic/wood coaster designed to sit right UNDER drinks!
      const base = mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.045, 32), ceramic('#f7f4ee'))
      base.position.y = 0.022
      g.add(base)
      const inlay = mesh(new THREE.TorusGeometry(0.37, 0.018, 8, 32), toy('#8ba8ba', { rough: 0.42 }))
      inlay.rotation.x = Math.PI / 2
      inlay.position.y = 0.046
      g.add(inlay)
      break
    }

    case 'woven-coaster': {
      // Hand-woven Philippine rattan coaster designed to sit UNDER drinks!
      const mat = matte('#ffffff', 0.86, { map: getRattan(), bumpScale: 0.024 })
      const disc = mesh(new THREE.CylinderGeometry(0.48, 0.49, 0.042, 32), mat)
      disc.position.y = 0.021
      g.add(disc)
      const braid = mesh(new THREE.TorusGeometry(0.47, 0.024, 10, 32), mat)
      braid.rotation.x = Math.PI / 2
      braid.position.y = 0.024
      g.add(braid)
      break
    }

    case 'salt-pepper': {
      // Cute paired ceramic salt & pepper shakers
      for (const [dx, col, cap] of [[-0.18, '#faf8f4', '#8ba8ba'], [0.18, '#4a545e', '#d48d5d']] as const) {
        const body = mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.34, 20), ceramic(col))
        body.position.set(dx, 0.17, 0)
        g.add(body)
        const dome = mesh(new THREE.SphereGeometry(0.11, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), metal(cap, 0.3))
        dome.position.set(dx, 0.34, 0)
        g.add(dome)
      }
      break
    }

    case 'soy-cruet': {
      // Classic Filipino table toyo glass bottle + tiny ceramic calamansi dish
      const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.17, 0.44, 22), glassMat('#ffffff', 0.42))
      bottle.position.set(-0.14, 0.22, 0)
      g.add(bottle)
      const soy = mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.28, 20), glossy('#3d1c0c', 0.22))
      soy.position.set(-0.14, 0.15, 0)
      g.add(soy)
      const cap = mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.12, 16), toy('#c84434'))
      cap.position.set(-0.14, 0.48, 0)
      g.add(cap)
      const dish = mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.06, 20), ceramic('#ffffff'))
      dish.position.set(0.18, 0.03, 0.06)
      g.add(dish)
      const cal = mesh(new THREE.SphereGeometry(0.08, 12, 10), matte('#6d9c3c'))
      cal.position.set(0.18, 0.1, 0.06)
      g.add(cal)
      break
    }

    case 'vintage-radio': {
      // Cozy pastel muted-blue retro tabletop radio with brass dial!
      const box = mesh(new RoundedBoxGeometry(0.68, 0.42, 0.28, 4, 0.06), toy('#8faec0', { rough: 0.45 }))
      box.position.y = 0.22
      g.add(box)
      const grille = mesh(new RoundedBoxGeometry(0.32, 0.26, 0.03, 2, 0.02), matte('#f4ede0'))
      grille.position.set(-0.12, 0.22, 0.14)
      g.add(grille)
      const dial = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.04, 18), metal('#e2b86b', 0.28))
      dial.rotation.x = Math.PI / 2
      dial.position.set(0.18, 0.24, 0.14)
      g.add(dial)
      const antenna = mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.42, 8), metal('#d4dade', 0.2))
      antenna.position.set(0.24, 0.56, -0.04)
      antenna.rotation.z = -0.22
      g.add(antenna)
      break
    }

    case 'polaroid-frame': {
      // Leaning mini Polaroid photo on a wooden block stand!
      const stand = mesh(new RoundedBoxGeometry(0.36, 0.09, 0.14, 2, 0.02), matte('#c99a6b', 0.78, { map: getWood() }))
      stand.position.y = 0.045
      g.add(stand)
      const card = mesh(new RoundedBoxGeometry(0.42, 0.5, 0.022, 2, 0.008), matte('#ffffff', 0.7))
      card.position.set(0, 0.31, -0.02)
      card.rotation.x = -0.14
      g.add(card)
      const pic = mesh(new THREE.PlaneGeometry(0.34, 0.34), matte('#9ab5c5', 0.5))
      pic.position.set(0, 0.35, -0.006)
      pic.rotation.x = -0.14
      g.add(pic)
      const sun = mesh(new THREE.CircleGeometry(0.06, 14), matte('#f2c05c', 0.5))
      sun.position.set(0.08, 0.42, -0.004)
      sun.rotation.x = -0.14
      g.add(sun)
      break
    }

    // ── Intricate Realistic Filipino Ingredients for 10 New Classics ──

    case 'ginger': {
      // Knobby branched organic ginger root with papery wrinkled skin (0.80–0.94) & fibrous cut tip!
      const gMat = createFilipinoMaterial('gingerSkin')
      const mainGeo = new THREE.CapsuleGeometry(0.11, 0.38, 12, 20)
      mainGeo.rotateZ(Math.PI / 2 - 0.15)
      applyOrganicDisplacement(mainGeo, { amplitude: 0.028, frequency: 8.5, octaves: 4, ridgeWeight: 0.35, seed: 31 })
      const main = mesh(mainGeo, gMat)
      main.position.y = 0.13
      g.add(main)
      const knob1Geo = new THREE.CapsuleGeometry(0.082, 0.2, 10, 16)
      applyOrganicDisplacement(knob1Geo, { amplitude: 0.022, frequency: 9, octaves: 3, seed: 35 })
      const knob1 = mesh(knob1Geo, gMat)
      knob1.rotation.set(0.25, 0.6, 0.8)
      knob1.position.set(0.14, 0.18, 0.11)
      g.add(knob1)
      const knob2Geo = new THREE.SphereGeometry(0.098, 18, 14)
      applyOrganicDisplacement(knob2Geo, { amplitude: 0.02, frequency: 9, octaves: 3, seed: 39 })
      const knob2 = mesh(knob2Geo, gMat)
      knob2.position.set(-0.18, 0.14, -0.08)
      g.add(knob2)
      const cutTip = mesh(new THREE.CircleGeometry(0.082, 14), createFilipinoMaterial('gingerFlesh'))
      cutTip.rotation.y = Math.PI / 2
      cutTip.position.set(0.28, 0.16, 0.02)
      g.add(cutTip)
      break
    }

    case 'ginger-slices': {
      const flesh = createFilipinoMaterial('gingerFlesh')
      const rim = createFilipinoMaterial('gingerSkin')
      for (const [x, z, rot] of [[-0.12, 0.05, 0.2], [0.1, -0.04, 1.1], [0.02, 0.12, 2.0]]) {
        const sl = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 18), [rim, flesh, flesh])
        sl.scale.set(1.2, 1, 0.82)
        sl.position.set(x, 0.03, z)
        sl.rotation.y = rot
        g.add(sl)
      }
      break
    }

    case 'papaya':
    case 'papaya-wedge': {
      const skin = createFilipinoMaterial('papayaRind')
      const flesh = createFilipinoMaterial('papayaFlesh')
      if (id === 'papaya') {
        const bodyGeo = new THREE.SphereGeometry(0.28, 32, 22)
        bodyGeo.scale(1.38, 0.85, 0.92)
        // Subtle longitudinal green papaya ridges!
        const pos = bodyGeo.attributes.position
        for (let i = 0; i < pos.count; i++) {
          const y = pos.getY(i)
          const z = pos.getZ(i)
          const ang = Math.atan2(z, y)
          const r = 1 + Math.sin(ang * 5) * 0.04
          pos.setY(i, y * r)
          pos.setZ(i, z * r)
        }
        applyOrganicDisplacement(bodyGeo, { amplitude: 0.015, frequency: 5.5, octaves: 3, seed: 52 })
        const body = mesh(bodyGeo, skin)
        body.position.y = 0.23
        g.add(body)
      } else {
        const w = mesh(
          new THREE.CylinderGeometry(0.26, 0.26, 0.14, 22, 1, false, 0, Math.PI * 0.65),
          [skin, flesh, flesh],
        )
        w.rotation.z = Math.PI / 2
        w.position.y = 0.11
        g.add(w)
      }
      break
    }

    case 'potato':
    case 'potato-cube': {
      const skin = createFilipinoMaterial('potatoSkin')
      if (id === 'potato') {
        const pGeo = new THREE.SphereGeometry(0.26, 32, 22)
        pGeo.scale(1.32, 0.84, 0.96)
        applyOrganicDisplacement(pGeo, { amplitude: 0.032, frequency: 5.2, octaves: 4, asymmetry: 0.12, seed: 64 })
        const p = mesh(pGeo, skin)
        p.position.y = 0.21
        g.add(p)
      } else {
        const flesh = createFilipinoMaterial('potatoFlesh')
        for (const [x, z, rot] of [[-0.1, 0.04, 0.3], [0.12, -0.05, 1.4], [0.02, 0.13, 2.2]]) {
          const cGeo = new RoundedBoxGeometry(0.18, 0.16, 0.18, 4, 0.035)
          applyOrganicDisplacement(cGeo, { amplitude: 0.015, frequency: 9, octaves: 3, seed: 68 })
          const c = mesh(cGeo, flesh)
          c.position.set(x, 0.085, z)
          c.rotation.y = rot
          g.add(c)
        }
      }
      break
    }

    case 'bell-pepper':
    case 'bell-pepper-strip': {
      const pMat = createFilipinoMaterial('bellPepperWaxy')
      if (id === 'bell-pepper') {
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2
          const lGeo = new THREE.SphereGeometry(0.165, 22, 16)
          lGeo.scale(1, 1.32, 1)
          applyOrganicDisplacement(lGeo, { amplitude: 0.012, frequency: 5, octaves: 2, seed: 10 + i })
          const lobe = mesh(lGeo, pMat)
          lobe.position.set(Math.cos(a) * 0.082, 0.21, Math.sin(a) * 0.082)
          g.add(lobe)
        }
        const stem = mesh(new THREE.CylinderGeometry(0.024, 0.042, 0.12, 10), createFilipinoMaterial('leafKangkong'))
        stem.position.y = 0.42
        g.add(stem)
      } else {
        const gMat = createFilipinoMaterial('chiliGreenWaxy')
        const pith = createFilipinoMaterial('potatoFlesh', { color: '#f4ebe1' })
        for (const [dx, dz, isR] of [[-0.1, 0.04, true], [0.1, -0.04, false], [0, 0.1, true]] as const) {
          const st = mesh(new RoundedBoxGeometry(0.28, 0.055, 0.08, 2, 0.02), [
            isR ? pMat : gMat,
            isR ? pMat : gMat,
            pith,
            isR ? pMat : gMat,
            isR ? pMat : gMat,
            isR ? pMat : gMat,
          ])
          st.position.set(dx, 0.04, dz)
          st.rotation.y = dx * 3
          g.add(st)
        }
      }
      break
    }

    case 'eggplant-whole':
    case 'eggplant-charred': {
      const isChar = id === 'eggplant-charred'
      const bodyMat = isChar
        ? createFilipinoMaterial('eggplantCharred', { vertexColors: true })
        : createFilipinoMaterial('eggplantWaxy', { cookedColor: '#332420' })
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.44, 0.19, 0.02),
        new THREE.Vector3(-0.1, 0.2, -0.04),
        new THREE.Vector3(0.22, 0.19, -0.02),
        new THREE.Vector3(0.42, 0.22, 0.03),
      ])
      const bodyGeo = new THREE.TubeGeometry(curve, 28, 0.175, 20, false)
      // Natural slender teardrop taper toward stem!
      const pos = bodyGeo.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const frac = THREE.MathUtils.clamp((x + 0.44) / 0.86, 0, 1)
        const taper = 1.08 - frac * 0.48
        pos.setY(i, 0.19 + (pos.getY(i) - 0.19) * taper)
        pos.setZ(i, pos.getZ(i) * taper)
      }
      applyOrganicDisplacement(bodyGeo, {
        amplitude: isChar ? 0.032 : 0.015,
        frequency: isChar ? 10 : 6,
        octaves: 4,
        ridgeWeight: isChar ? 0.62 : 0.15,
        seed: isChar ? 88 : 82,
        bakeCavityAO: isChar,
      })
      const body = mesh(bodyGeo, bodyMat)
      g.add(body)
      const cap = mesh(new THREE.ConeGeometry(0.11, 0.16, 6), createFilipinoMaterial('leafKangkong', { color: '#456b30' }))
      cap.rotation.z = -Math.PI / 2
      cap.position.set(0.47, 0.22, 0.03)
      g.add(cap)
      break
    }

    case 'eggplant-omelet': {
      g.add(createTortangTalongPatty())
      break
    }

    case 'saba-whole': {
      // Chunky slightly angular curved saba banana with 5 longitudinal ridges & matte-waxy flecked peel!
      const skin = createFilipinoMaterial('sabaPeel')
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, 0.13, 0.05),
        new THREE.Vector3(0, 0.2, -0.05),
        new THREE.Vector3(0.34, 0.12, 0.05),
      ])
      const sGeo = new THREE.TubeGeometry(curve, 22, 0.115, 5, false)
      applyOrganicDisplacement(sGeo, { amplitude: 0.014, frequency: 7.5, octaves: 3, ridgeWeight: 0.25, seed: 47 })
      g.add(mesh(sGeo, skin))
      const tipMat = createFilipinoMaterial('eggplantCharred')
      for (const tx of [-0.35, 0.35]) {
        const t = mesh(new THREE.SphereGeometry(0.038, 8, 6), tipMat)
        t.position.set(tx, 0.125, 0.05)
        g.add(t)
      }
      break
    }

    case 'beef-tapa-raw':
    case 'beef-tapa': {
      g.add(createCurledBeefTapa(id === 'beef-tapa-raw'))
      break
    }

    case 'beef-cube-raw':
    case 'beef-cube': {
      const isRaw = id === 'beef-cube-raw'
      const mat = createFilipinoMaterial('beefShankFibrous', {
        color: isRaw ? '#9e473f' : '#ffffff',
        cookedColor: isRaw ? '#6b361e' : undefined,
        vertexColors: true,
      })
      const cGeo = new RoundedBoxGeometry(0.38, 0.3, 0.36, 5, 0.07)
      applyOrganicDisplacement(cGeo, {
        amplitude: 0.032,
        frequency: 8.5,
        octaves: 4,
        ridgeWeight: 0.45,
        seed: 57,
        bakeCavityAO: true,
      })
      const cube = mesh(cGeo, mat)
      cube.position.y = 0.16
      g.add(cube)
      break
    }

    case 'chicharon': {
      const mat = createRealisticFoodMaterial('friedBatter', { color: '#e2b268' })
      for (const [x, z, r, rot] of [[0, 0, 0.14, 0.3], [0.16, 0.08, 0.11, 1.2], [-0.14, 0.1, 0.12, 2.1], [0.05, -0.15, 0.11, 0.8]]) {
        const crGeo = new THREE.DodecahedronGeometry(r, 2)
        applyOrganicDisplacement(crGeo, { amplitude: 0.036, frequency: 12, octaves: 3, ridgeWeight: 0.72, seed: 33 })
        const cr = mesh(crGeo, mat)
        cr.scale.set(1.25, 0.55, 0.95)
        cr.position.set(x, 0.06, z)
        cr.rotation.y = rot
        g.add(cr)
      }
      break
    }

    case 'malunggay': {
      // Tiny clustered oval leaflets along slender branching stems with translucent green sheen!
      const leafMat = createFilipinoMaterial('leafMalunggay', { side: THREE.DoubleSide })
      const stemMat = createFilipinoMaterial('podSitaw')
      const stem = mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.62, 8), stemMat)
      stem.rotation.z = Math.PI / 2
      stem.position.y = 0.06
      g.add(stem)
      for (let i = -2; i <= 2; i++) {
        for (const side of [-1, 1]) {
          const twig = mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.13, 6), stemMat)
          twig.rotation.x = side * Math.PI * 0.45
          twig.position.set(i * 0.11, 0.062, side * 0.06)
          g.add(twig)
          const lf = mesh(new THREE.SphereGeometry(0.062, 12, 8), leafMat)
          lf.scale.set(1.25, 0.18, 0.85)
          lf.position.set(i * 0.11, 0.072, side * 0.12)
          lf.rotation.set(side * 0.15, side * 0.4, 0.1)
          g.add(lf)
        }
      }
      break
    }

    case 'garlic-rice': {
      // Golden garlic sinangag with 440 individual displaced grains + garlic chips & scallion flecks!
      g.add(createTexturedRiceMound({ garlic: true, grainCount: 440, radius: 0.55 }))
      break
    }

    case 'turon-raw':
    case 'turon': {
      g.add(createCaramelizedTuron(id === 'turon-raw'))
      break
    }

    case 'canton-noodles':
    case 'palabok-noodles': {
      g.add(createWavyNoodleNest(id === 'palabok-noodles' ? 'palabok' : 'canton'))
      break
    }

    case 'pandan-jelly': {
      const m = createFilipinoMaterial('pandanJelly')
      for (const [x, z, rot] of [[0, 0, 0.4], [0.16, 0.08, 1.3], [-0.14, 0.07, 2.2], [0.04, -0.15, 0.8]]) {
        const c = mesh(new RoundedBoxGeometry(0.15, 0.14, 0.15, 3, 0.025), m)
        c.position.set(x, 0.075, z)
        c.rotation.y = rot
        g.add(c)
      }
      break
    }

    case 'buko-strips': {
      g.add(createBukoMacapunoRibbons(false))
      break
    }

    case 'brown-sugar': {
      const m = matte('#8c5326', 0.9)
      const pile = mesh(new THREE.ConeGeometry(0.24, 0.16, 18), m)
      pile.position.y = 0.08
      g.add(pile)
      break
    }

    case 'cheese-grated': {
      g.add(createShreddedCheesePile())
      break
    }
  }
  return shade(g)
}

export interface BuiltVessel {
  group: THREE.Group
  innerRadius: number
  baseY: number
  topY: number
}

export function buildVessel(kind: VesselKind): BuiltVessel {
  const g = new THREE.Group()
  if (kind === 'palayok') {
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.68, 0),
      new THREE.Vector2(1.24, 0.34),
      new THREE.Vector2(1.4, 0.8),
      new THREE.Vector2(1.22, 1.14),
      new THREE.Vector2(1.36, 1.28),
      new THREE.Vector2(1.26, 1.34),
      new THREE.Vector2(1.08, 1.14),
      new THREE.Vector2(1.2, 0.72),
      new THREE.Vector2(0.96, 0.2),
      new THREE.Vector2(0, 0.18),
    ]
    const mat = toy('#c77548', { map: getClayTerra(), rough: 0.62, clear: 0.16 })
    g.add(mesh(new THREE.LatheGeometry(pts, 48), mat))
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.TorusGeometry(0.24, 0.085, 12, 24), mat)
      ear.position.set(s * 1.38, 0.96, 0)
      ear.rotation.y = Math.PI / 2
      g.add(ear)
    }
    return { group: shade(g), innerRadius: 1.06, baseY: 0.24, topY: 1.18 }
  }

  if (kind === 'stockpot' || kind === 'pot') {
    const bodyMat = kind === 'stockpot' ? ceramic('#f7f4ee', getClayWhite()) : metal('#d7dde2', 0.26)
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.18, 0),
      new THREE.Vector2(1.28, 0.18),
      new THREE.Vector2(1.32, 1.18),
      new THREE.Vector2(1.38, 1.24),
      new THREE.Vector2(1.22, 1.24),
      new THREE.Vector2(1.18, 0.18),
      new THREE.Vector2(0, 0.16),
    ]
    g.add(mesh(new THREE.LatheGeometry(pts, 48), bodyMat))
    const rim = mesh(new THREE.TorusGeometry(1.3, 0.04, 12, 48), toy('#8ba8ba', { rough: 0.38 }))
    rim.rotation.x = Math.PI / 2
    rim.position.y = 1.22
    g.add(rim)
    for (const s of [-1, 1]) {
      const h = mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 22, Math.PI), bodyMat)
      h.position.set(s * 1.32, 0.96, 0)
      h.rotation.z = -s * Math.PI / 2
      g.add(h)
    }
    return { group: shade(g), innerRadius: 1.14, baseY: 0.22, topY: 1.18 }
  }

  if (kind === 'pan' || kind === 'wok') {
    const isWok = kind === 'wok'
    const r = isWok ? 1.5 : 1.4
    const h = isWok ? 0.78 : 0.42
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(r * 0.65, 0),
      new THREE.Vector2(r, h),
      new THREE.Vector2(r * 0.94, h + 0.04),
      new THREE.Vector2(r * 0.62, 0.12),
      new THREE.Vector2(0, 0.12),
    ]
    g.add(mesh(new THREE.LatheGeometry(pts, 48), castIron()))
    if (isWok) {
      // Authentic Filipino kawali twin side loop ears
      for (const s of [-1, 1]) {
        const ear = mesh(new THREE.TorusGeometry(0.24, 0.055, 10, 22, Math.PI), castIron())
        ear.position.set(s * (r - 0.04), h - 0.04, 0)
        ear.rotation.z = -s * Math.PI / 2
        g.add(ear)
      }
    } else {
      const handle = mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.45, 16), toy('#b87c4b', { rough: 0.55 }))
      handle.rotation.z = Math.PI / 2 - 0.18
      handle.position.set(r + 0.56, h + 0.12, 0)
      g.add(handle)
    }
    return { group: shade(g), innerRadius: r * 0.78, baseY: 0.16, topY: h }
  }

  if (kind === 'grill') {
    const base = mesh(new RoundedBoxGeometry(3.2, 0.34, 2.3, 4, 0.12), castIron())
    base.position.y = 0.17
    g.add(base)
    const glow = mesh(
      new THREE.BoxGeometry(2.6, 0.06, 1.7),
      new THREE.MeshBasicMaterial({ color: '#d45420' }),
    )
    glow.position.y = 0.26
    g.add(glow)
    const barMat = metal('#50565c', 0.4)
    for (let z = -0.82; z <= 0.85; z += 0.28) {
      const bar = mesh(new THREE.CylinderGeometry(0.036, 0.036, 2.85, 10), barMat)
      bar.rotation.z = Math.PI / 2
      bar.position.set(0, 0.37, z)
      g.add(bar)
    }
    return { group: shade(g), innerRadius: 1.15, baseY: 0.41, topY: 0.45 }
  }

  if (kind === 'sizzling') {
    // Matte heat-darkened cast-iron oval sizzling platter with faint grease sheen on warm wood underliner!
    const wood = mesh(
      new THREE.CylinderGeometry(1.68, 1.75, 0.16, 44),
      createRealisticFoodMaterial('woodBoard', { color: '#c48a55' }),
    )
    wood.scale.set(1.24, 1, 0.86)
    wood.position.y = 0.08
    g.add(wood)
    const ironMat = createFilipinoMaterial('castIronGreasy')
    const iron = mesh(new THREE.CylinderGeometry(1.42, 1.32, 0.16, 44), ironMat)
    iron.scale.set(1.24, 1, 0.86)
    iron.position.y = 0.22
    g.add(iron)
    const rim = mesh(new THREE.TorusGeometry(1.4, 0.055, 12, 44), ironMat)
    rim.rotation.x = Math.PI / 2
    rim.scale.set(1.24, 0.86, 1)
    rim.position.y = 0.31
    g.add(rim)
    return { group: shade(g), innerRadius: 1.12, baseY: 0.31, topY: 0.36 }
  }

  if (kind === 'glass') {
    // Tall flared Halo-Halo parfait glass!
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.62, 0),
      new THREE.Vector2(0.56, 0.16),
      new THREE.Vector2(0.76, 1.05),
      new THREE.Vector2(0.94, 1.98),
      new THREE.Vector2(0.89, 2.02),
      new THREE.Vector2(0.71, 1.05),
      new THREE.Vector2(0.5, 0.22),
      new THREE.Vector2(0, 0.22),
    ]
    const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 44), glassMat('#eef6fa', 0.34))
    g.add(glass)
    // Rim highlight ring
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.915, 0.022, 10, 44), glassMat('#ffffff', 0.55))
    rim.rotation.x = Math.PI / 2
    rim.position.y = 2.0
    g.add(rim)
    return { group: g, innerRadius: 0.68, baseY: 0.26, topY: 1.92 }
  }

  if (kind === 'steamer') {
    // Authentic Filipino brushed aluminum steamer pot + perforated rack + seated oval llanera!
    const potMat = metal('#cfd6dc', 0.34)
    const pts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.26, 0),
      new THREE.Vector2(1.36, 0.16),
      new THREE.Vector2(1.4, 0.92),
      new THREE.Vector2(1.46, 0.98),
      new THREE.Vector2(1.3, 0.98),
      new THREE.Vector2(1.26, 0.2),
      new THREE.Vector2(0, 0.18),
    ]
    g.add(mesh(new THREE.LatheGeometry(pts, 48), potMat))
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.TorusGeometry(0.24, 0.055, 10, 22, Math.PI), potMat)
      ear.position.set(s * 1.4, 0.76, 0)
      ear.rotation.z = -s * Math.PI / 2
      g.add(ear)
    }
    const rack = mesh(new THREE.CylinderGeometry(1.24, 1.24, 0.05, 36), metal('#b9c2ca', 0.38))
    rack.position.y = 0.44
    g.add(rack)
    const tin = buildLlaneraTin(0.84)
    tin.position.y = 0.47
    g.add(tin)
    return { group: shade(g), innerRadius: 0.78, baseY: 0.56, topY: 0.96 }
  }

  if (kind === 'llanera') {
    const tin = buildLlaneraTin(1.06)
    g.add(tin)
    return { group: g, innerRadius: 0.9, baseY: 0.14, topY: 0.52 }
  }

  // Default: plump footed ceramic bowl (matching Reference Image 2 & 4!)
  const bowl = buildCeramicBowl(1.4, 0.98, '#ffffff', '#8ba8ba')
  g.add(bowl)
  return { group: g, innerRadius: 1.12, baseY: 0.22, topY: 0.94 }
}

export function buildCeramicPlate(radius = 1.65, speckled = true): THREE.Group {
  const g = new THREE.Group()
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.62, 0),
    new THREE.Vector2(radius * 0.66, 0.05),
    new THREE.Vector2(radius * 0.93, 0.16),
    new THREE.Vector2(radius, 0.22),
    new THREE.Vector2(radius * 0.955, 0.25),
    new THREE.Vector2(radius * 0.68, 0.11),
    new THREE.Vector2(0, 0.11),
  ]
  const mat = ceramic('#ffffff', speckled ? getSpecklePlate() : getClayWhite())
  g.add(mesh(new THREE.LatheGeometry(pts, 56), mat))
  const rim = mesh(new THREE.TorusGeometry(radius * 0.962, 0.015, 10, 56), toy('#8ba8ba', { rough: 0.38 }))
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.238
  g.add(rim)
  return shade(g)
}

export function buildCeramicBowl(radius = 1.38, height = 0.98, tint = '#ffffff', accent = '#8ba8ba'): THREE.Group {
  const g = new THREE.Group()
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.44, 0),
    new THREE.Vector2(radius * 0.5, 0.11),
    new THREE.Vector2(radius * 0.86, height * 0.44),
    new THREE.Vector2(radius, height * 0.95),
    new THREE.Vector2(radius * 0.93, height),
    new THREE.Vector2(radius * 0.78, height * 0.48),
    new THREE.Vector2(radius * 0.42, 0.16),
    new THREE.Vector2(0, 0.16),
  ]
  g.add(mesh(new THREE.LatheGeometry(pts, 56), ceramic(tint, getClayWhite())))
  const stripe = mesh(new THREE.TorusGeometry(radius * 0.965, 0.025, 10, 56), toy(accent, { rough: 0.35 }))
  stripe.rotation.x = Math.PI / 2
  stripe.position.y = height * 0.86
  g.add(stripe)
  const stripe2 = mesh(new THREE.TorusGeometry(radius * 0.87, 0.013, 8, 52), toy('#d48d5d', { rough: 0.38 }))
  stripe2.rotation.x = Math.PI / 2
  stripe2.position.y = height * 0.62
  g.add(stripe2)
  return shade(g)
}

export function buildLlaneraTin(scale = 1): THREE.Group {
  const g = new THREE.Group()
  const silver = createStylizedFoodMaterial('crinkledFoil')
  const outer = mesh(wobble(new THREE.CylinderGeometry(0.96, 0.78, 0.54, 42, 3), 0.015, 18, 2), silver)
  outer.scale.set(1.28, 1, 0.86)
  outer.position.y = 0.27
  g.add(outer)
  const rim = mesh(wobble(new THREE.TorusGeometry(0.96, 0.048, 14, 44), 0.018, 22, 4), silver)
  rim.rotation.x = Math.PI / 2
  rim.scale.set(1.28, 0.86, 1)
  rim.position.y = 0.54
  g.add(rim)
  const inner = mesh(new THREE.CylinderGeometry(0.88, 0.72, 0.44, 36), createStylizedFoodMaterial('crinkledFoil', { color: '#bfc6cd' }))
  inner.scale.set(1.24, 1, 0.82)
  inner.position.y = 0.31
  g.add(inner)
  g.scale.setScalar(scale)
  return shade(g)
}

export interface BuiltPourContainer {
  group: THREE.Group
  mouth: THREE.Object3D
  liquid: THREE.Mesh
  def: PourDef
}

export function buildPourContainer(def: PourDef): BuiltPourContainer {
  const g = new THREE.Group()
  const labelTex = createLabelTexture(def.label, '#fbf8f2', '#3c4752')
  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.82 })
  let liquid: THREE.Mesh
  const mouth = new THREE.Object3D()

  if (def.kind === 'can') {
    const can = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.94, 32), metal('#dfe4e8', 0.25))
    can.position.y = 0.47
    g.add(can)
    const band = mesh(new THREE.CylinderGeometry(0.428, 0.428, 0.58, 32, 1, true, -Math.PI * 0.5, Math.PI), labelMat)
    band.position.y = 0.47
    g.add(band)
    const geo = new THREE.CylinderGeometry(0.36, 0.36, 0.72, 20)
    geo.translate(0, 0.36, 0)
    liquid = mesh(geo, glossy(def.color, 0.14))
    liquid.position.y = 0.1
    g.add(liquid)
    mouth.position.set(0.32, 0.95, 0)
    g.add(mouth)
  } else if (def.kind === 'jar') {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.88, 28), glassMat('#ffffff', 0.48))
    jar.position.y = 0.44
    g.add(jar)
    const geo = new THREE.CylinderGeometry(0.39, 0.39, 0.7, 24)
    geo.translate(0, 0.35, 0)
    liquid = mesh(geo, glossy(def.color, 0.2))
    liquid.position.y = 0.08
    g.add(liquid)
    const band = mesh(new THREE.CylinderGeometry(0.448, 0.448, 0.42, 28, 1, true, -Math.PI * 0.48, Math.PI * 0.96), labelMat)
    band.position.y = 0.46
    g.add(band)
    const rim = mesh(new THREE.TorusGeometry(0.36, 0.04, 10, 24), toy('#d48d5d', { rough: 0.45 }))
    rim.rotation.x = Math.PI / 2
    rim.position.y = 0.9
    g.add(rim)
    mouth.position.set(0.32, 0.92, 0)
    g.add(mouth)
  } else if (def.kind === 'bowl') {
    g.add(buildCeramicBowl(0.56, 0.42, '#ffffff', '#d48d5d'))
    const geo = new THREE.CylinderGeometry(0.45, 0.32, 0.22, 24)
    geo.translate(0, 0.11, 0)
    liquid = mesh(geo, glossy(def.color, 0.12))
    liquid.position.y = 0.12
    g.add(liquid)
    mouth.position.set(0.5, 0.42, 0)
    g.add(mouth)
  } else {
    // Glass bottle
    const glass = glassMat('#ffffff', 0.48)
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.43, 1.1, 28), glass)
    body.position.y = 0.55
    g.add(body)
    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.4, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5),
      glass,
    )
    shoulder.scale.set(1, 0.62, 1)
    shoulder.position.y = 1.1
    g.add(shoulder)
    const geo = new THREE.CylinderGeometry(0.34, 0.37, 0.82, 24)
    geo.translate(0, 0.41, 0)
    liquid = mesh(geo, glossy(def.color, 0.14))
    liquid.position.y = 0.08
    g.add(liquid)
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.38, 22), glass)
    neck.position.y = 1.38
    g.add(neck)
    const lip = mesh(new THREE.TorusGeometry(0.145, 0.026, 10, 22), toy('#8ba8ba'))
    lip.rotation.x = Math.PI / 2
    lip.position.y = 1.57
    g.add(lip)
    const band = mesh(new THREE.CylinderGeometry(0.425, 0.43, 0.5, 28, 1, true, -Math.PI * 0.48, Math.PI * 0.96), labelMat)
    band.position.y = 0.58
    g.add(band)
    mouth.position.set(0, 1.58, 0)
    g.add(mouth)
  }
  return { group: shade(g), mouth, liquid, def }
}

export interface BuiltPacket {
  group: THREE.Group
  tearStrip: THREE.Group
  mouth: THREE.Object3D
}

export function buildSinigangPacket(): BuiltPacket {
  const g = new THREE.Group()
  const foilFront = new THREE.MeshStandardMaterial({ map: getPacketTex(), roughness: 0.3, metalness: 0.22 })
  const foilEdge = new THREE.MeshStandardMaterial({ color: '#6c9157', roughness: 0.3, metalness: 0.34 })
  const body = mesh(new THREE.BoxGeometry(1.12, 1.24, 0.18), [
    foilEdge,
    foilEdge,
    matte('#e6c998'),
    foilEdge,
    foilFront,
    foilFront,
  ])
  body.position.y = 0.62
  g.add(body)
  const bot = mesh(new THREE.BoxGeometry(1.14, 0.09, 0.05), foilEdge)
  bot.position.y = 0.04
  g.add(bot)

  const tearStrip = new THREE.Group()
  const topStrip = mesh(new THREE.BoxGeometry(1.14, 0.26, 0.09), foilEdge)
  topStrip.position.y = 0.13
  tearStrip.add(topStrip)
  const tab = mesh(new THREE.BoxGeometry(0.16, 0.08, 0.11), toy('#d48d5d'))
  tab.position.set(-0.56, 0.03, 0)
  tearStrip.add(tab)
  tearStrip.position.set(0, 1.24, 0)
  g.add(tearStrip)

  const mouth = new THREE.Object3D()
  mouth.position.set(0.38, 1.25, 0)
  g.add(mouth)
  return { group: shade(g), tearStrip, mouth }
}

/** Manual Halo-Halo ice shaver with crank arm! */
export function buildIceShaver(): { group: THREE.Group; crank: THREE.Group } {
  const g = new THREE.Group()
  const blue = toy('#8faec0', { rough: 0.36, clear: 0.45 })
  const head = mesh(new RoundedBoxGeometry(1.3, 0.56, 1.15, 4, 0.14), blue)
  head.position.set(0, 2.55, 0)
  g.add(head)
  const chute = mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.26, 24), metal('#dce1e6', 0.28))
  chute.position.set(0, 2.18, 0)
  g.add(chute)
  const iceBlock = mesh(new RoundedBoxGeometry(0.75, 0.55, 0.75, 3, 0.08), glassMat('#e3f4fc', 0.78))
  iceBlock.position.set(0, 3.05, 0)
  g.add(iceBlock)
  const cap = mesh(new THREE.CylinderGeometry(0.45, 0.48, 0.14, 24), toy('#d48d5d'))
  cap.position.set(0, 3.36, 0)
  g.add(cap)

  const crank = new THREE.Group()
  const arm = mesh(new THREE.BoxGeometry(0.78, 0.08, 0.1), metal('#ced4da'))
  arm.position.x = 0.38
  crank.add(arm)
  const knob = mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.24, 16), toy('#d48d5d'))
  knob.position.set(0.74, 0.12, 0)
  crank.add(knob)
  crank.position.set(0, 3.45, 0)
  g.add(crank)
  return { group: shade(g), crank }
}

export function buildCuttingBoard(): THREE.Group {
  const g = new THREE.Group()
  const board = mesh(
    new RoundedBoxGeometry(3.85, 0.24, 2.35, 4, 0.14),
    createRealisticFoodMaterial('woodBoard', { color: '#ffffff' }),
  )
  board.position.y = 0.12
  g.add(board)
  const hole = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 22), matte('#cfd6dc'))
  hole.position.set(-1.58, 0.13, 0)
  hole.castShadow = false
  g.add(hole)
  return shade(g)
}

/** Shallow ceramic prep dock positioned directly below the cutting board for selectable raw ingredients. */
export function buildPrepTray(): THREE.Group {
  const g = new THREE.Group()
  const tray = mesh(new RoundedBoxGeometry(4.4, 0.1, 1.05, 3, 0.04), createStylizedFoodMaterial('ceramicDish', { color: '#f7f5f0' }))
  tray.position.y = 0.05
  g.add(tray)
  const lip = mesh(new RoundedBoxGeometry(4.46, 0.05, 1.11, 2, 0.02), createStylizedFoodMaterial('ceramicDish', { color: '#8ba8ba' }))
  lip.position.y = 0.025
  g.add(lip)
  return shade(g)
}

/** Side ceramic prep bowl where auto-stowed chopped ingredients land neatly! */
export function buildSidePrepBowl(): THREE.Group {
  const g = buildCeramicBowl(0.85, 0.44, '#faf8f4', '#d48d5d')
  return shade(g)
}

export function buildKnife(): THREE.Group {
  const g = new THREE.Group()
  const handle = mesh(new RoundedBoxGeometry(0.98, 0.17, 0.22, 3, 0.06), toy('#b87849', { rough: 0.5 }))
  handle.position.set(0.9, 0.02, 0)
  g.add(handle)
  const rivetMat = metal('#dce1e6', 0.2)
  const bolster = mesh(new THREE.BoxGeometry(0.16, 0.2, 0.23), rivetMat)
  bolster.position.set(0.38, 0.03, 0)
  g.add(bolster)
  const shape = new THREE.Shape()
  shape.moveTo(-1.18, 0.16)
  shape.lineTo(0.34, 0.16)
  shape.lineTo(0.34, -0.26)
  shape.quadraticCurveTo(-0.4, -0.28, -1.18, 0.16)
  const blade = mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.038, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }),
    metal('#e8edf1', 0.18),
  )
  blade.position.set(0, -0.02, -0.02)
  g.add(blade)
  return shade(g)
}

export function buildWoodenSpoon(slotted = false): THREE.Group {
  const g = new THREE.Group()
  const wood = toy('#ba824d', { map: getWood(), rough: 0.52, clear: 0.28 })
  const handle = mesh(new THREE.CylinderGeometry(0.052, 0.068, 1.48, 16), wood)
  handle.rotation.z = 0.28
  handle.position.set(0.24, 0.78, 0)
  g.add(handle)
  const headMat = slotted ? metal('#d3d9de', 0.25) : wood
  const bowl = mesh(new THREE.SphereGeometry(0.32, 22, 16), headMat)
  bowl.scale.set(0.98, 0.34, 1.3)
  bowl.position.set(0, 0.08, 0)
  g.add(bowl)
  return shade(g)
}

export function buildWhisk(): THREE.Group {
  const g = new THREE.Group()
  const handle = mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.84, 18), toy('#8ba8ba', { rough: 0.44, clear: 0.38 }))
  handle.position.y = 0.92
  g.add(handle)
  const wireMat = metal('#d6dce0', 0.2)
  for (let i = 0; i < 6; i++) {
    const loop = mesh(new THREE.TorusGeometry(0.2, 0.016, 8, 24), wireMat)
    loop.scale.set(0.88, 1.48, 1)
    loop.rotation.y = (i * Math.PI) / 6
    loop.position.y = 0.26
    g.add(loop)
  }
  return shade(g)
}

export function buildTongs(): THREE.Group {
  const g = new THREE.Group()
  const steel = metal('#d3dae0', 0.28)
  const gripMat = toy('#c77a47', { rough: 0.62 })
  for (const s of [-1, 1]) {
    const arm = mesh(new RoundedBoxGeometry(1.38, 0.055, 0.09, 2, 0.02), steel)
    arm.position.set(0, 0.09, s * 0.12)
    arm.rotation.y = s * -0.14
    g.add(arm)
    const tip = mesh(new THREE.SphereGeometry(0.11, 14, 10), steel)
    tip.scale.set(1.25, 0.45, 0.72)
    tip.position.set(-0.68, 0.09, s * 0.04)
    g.add(tip)
    const grip = mesh(new RoundedBoxGeometry(0.46, 0.075, 0.11, 2, 0.02), gripMat)
    grip.position.set(0.32, 0.09, s * 0.15)
    grip.rotation.y = s * -0.14
    g.add(grip)
  }
  const hinge = mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 16), steel)
  hinge.position.set(0.68, 0.09, 0)
  g.add(hinge)
  return shade(g)
}

export function buildStrainer(): THREE.Group {
  const g = new THREE.Group()
  const rimMat = metal('#cfd6dc', 0.28)
  const meshMat = metal('#a8b3bc', 0.48)
  const rim = mesh(new THREE.TorusGeometry(0.56, 0.036, 12, 36), rimMat)
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.34
  g.add(rim)
  const basket = mesh(new THREE.SphereGeometry(0.55, 24, 16, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), meshMat)
  basket.scale.set(1, 0.62, 1)
  basket.position.y = 0.34
  g.add(basket)
  const handle = mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.05, 14), toy('#b9824f', { rough: 0.58 }))
  handle.rotation.z = Math.PI / 2 - 0.12
  handle.position.set(1.02, 0.4, 0)
  g.add(handle)
  return shade(g)
}

/**
 * Tactile 3D physical recipe booklet resting on the counter (matte linen cardstock cover,
 * visible stacked cream paper page block with fine horizontal page grain, curved spine,
 * and a warm woven bookmark ribbon). Zero gloss/plastic sheen (`roughness: 0.86`, `clearcoat: 0`).
 */
let _bookCoverTex: THREE.CanvasTexture | null = null
let _bookPagesTex: THREE.CanvasTexture | null = null

function getBookTextures(): { cover: THREE.CanvasTexture; pages: THREE.CanvasTexture } {
  if (!_bookCoverTex) {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 320
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#f6efe3'
    ctx.fillRect(0, 0, 256, 320)
    // Subtle woven linen grain
    for (let y = 0; y < 320; y += 3) {
      ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 114, 94, 0.05)' : 'rgba(255,255,255,0.06)'
      ctx.fillRect(0, y, 256, 1)
    }
    for (let x = 0; x < 256; x += 4) {
      ctx.fillStyle = 'rgba(130, 114, 94, 0.035)'
      ctx.fillRect(x, 0, 1, 320)
    }
    // Muted blue cloth spine wrap on left edge
    ctx.fillStyle = '#6f93a8'
    ctx.fillRect(0, 0, 38, 320)
    ctx.fillStyle = 'rgba(42, 62, 76, 0.18)'
    ctx.fillRect(36, 0, 3, 320)
    // Minimal blind-debossed frame border + subtle geometric emblem (no text/watermarks)
    ctx.strokeStyle = 'rgba(122, 108, 92, 0.28)'
    ctx.lineWidth = 2.5
    ctx.strokeRect(54, 26, 178, 268)
    // Warm stylized dome emblem (flan silhouette)
    ctx.fillStyle = '#d89b62'
    ctx.beginPath()
    ctx.moveTo(116, 168)
    ctx.lineTo(124, 138)
    ctx.quadraticCurveTo(143, 132, 162, 138)
    ctx.lineTo(170, 168)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#a85a2b'
    ctx.beginPath()
    ctx.moveTo(124, 138)
    ctx.quadraticCurveTo(143, 132, 162, 138)
    ctx.lineTo(164, 146)
    ctx.quadraticCurveTo(143, 150, 122, 146)
    ctx.closePath()
    ctx.fill()
    // Subtle decorative horizontal rule lines
    ctx.strokeStyle = 'rgba(111, 147, 168, 0.42)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(100, 192)
    ctx.lineTo(186, 192)
    ctx.moveTo(114, 206)
    ctx.lineTo(172, 206)
    ctx.stroke()

    _bookCoverTex = new THREE.CanvasTexture(c)
    _bookCoverTex.colorSpace = THREE.SRGBColorSpace
  }

  if (!_bookPagesTex) {
    const c = document.createElement('canvas')
    c.width = 128
    c.height = 128
    const ctx = c.getContext('2d')!
    ctx.fillStyle = '#f8f2e4'
    ctx.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 128; y += 4) {
      ctx.fillStyle = y % 8 === 0 ? 'rgba(148, 130, 108, 0.24)' : 'rgba(176, 158, 136, 0.14)'
      ctx.fillRect(0, y, 128, 1.5)
    }
    _bookPagesTex = new THREE.CanvasTexture(c)
    _bookPagesTex.colorSpace = THREE.SRGBColorSpace
  }

  return { cover: _bookCoverTex, pages: _bookPagesTex }
}

export function buildRecipeBooklet3D(): THREE.Group {
  const g = new THREE.Group()
  const { cover, pages } = getBookTextures()

  const coverMat = new THREE.MeshPhysicalMaterial({
    map: cover,
    roughness: 0.88,
    metalness: 0,
    clearcoat: 0,
  })
  const backMat = new THREE.MeshPhysicalMaterial({
    color: '#efe6d7',
    roughness: 0.9,
    metalness: 0,
    clearcoat: 0,
  })
  const spineMat = new THREE.MeshPhysicalMaterial({
    color: '#6b8fa4',
    roughness: 0.84,
    metalness: 0,
    clearcoat: 0,
  })
  const pageBlockMat = new THREE.MeshPhysicalMaterial({
    map: pages,
    roughness: 0.92,
    metalness: 0,
    clearcoat: 0,
  })

  // Back cover seated flush on counter
  const backCover = mesh(new RoundedBoxGeometry(0.96, 0.032, 1.24, 2, 0.012), backMat)
  backCover.position.set(0, 0.016, 0)
  g.add(backCover)

  // Stacked paper page block recessed neatly inside covers
  const pageBlock = mesh(new RoundedBoxGeometry(0.89, 0.105, 1.17, 2, 0.01), pageBlockMat)
  pageBlock.position.set(0.018, 0.082, 0)
  g.add(pageBlock)

  // Front linen cover with textured top face
  const topCover = mesh(new RoundedBoxGeometry(0.96, 0.034, 1.24, 2, 0.012), coverMat)
  topCover.position.set(0, 0.148, 0)
  g.add(topCover)

  // Curved cloth spine along left edge
  const spine = mesh(new THREE.CylinderGeometry(0.082, 0.082, 1.235, 16, 1, false, Math.PI, Math.PI), spineMat)
  spine.rotation.x = Math.PI / 2
  spine.position.set(-0.468, 0.082, 0)
  g.add(spine)

  // Subtle terracotta fabric bookmark ribbon peeking out bottom edge
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: '#cf7440',
    roughness: 0.86,
    metalness: 0,
    clearcoat: 0,
    side: THREE.DoubleSide,
  })
  const ribbon = mesh(new THREE.BoxGeometry(0.075, 0.008, 0.24), ribbonMat)
  ribbon.position.set(0.16, 0.018, 0.68)
  ribbon.rotation.y = 0.16
  g.add(ribbon)

  return shade(g)
}

export function buildSingleBurner(): { group: THREE.Group; dial: THREE.Object3D; ring: THREE.Mesh } {
  const g = new THREE.Group()
  const body = mesh(new RoundedBoxGeometry(3.6, 0.38, 3.05, 4, 0.16), ceramic('#ffffff', getClayWhite()))
  body.position.y = 0.19
  g.add(body)
  const ring = mesh(
    new THREE.CylinderGeometry(1.1, 1.14, 0.05, 44),
    new THREE.MeshStandardMaterial({
      color: '#464d54',
      roughness: 0.62,
      emissive: new THREE.Color('#de7d42'),
      emissiveIntensity: 0,
    }),
  )
  ring.position.y = 0.4
  g.add(ring)
  const dialGroup = new THREE.Group()
  const knob = mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.16, 28), toy('#8ba8ba', { rough: 0.42 }))
  knob.rotation.x = Math.PI / 2
  dialGroup.add(knob)
  const tick = mesh(new THREE.BoxGeometry(0.05, 0.16, 0.08), toy('#ffffff'))
  tick.position.set(0, 0.08, 0.07)
  dialGroup.add(tick)
  dialGroup.position.set(1.12, 0.2, 1.56)
  g.add(dialGroup)
  return { group: shade(g), dial: dialGroup, ring }
}
