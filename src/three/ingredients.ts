import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import type { IngredientId, PourDef, VesselKind } from '../types'
import { castIron, ceramic, cookable, glassMat, glossy, gradientY, matte, mesh, metal, shade, toy, wobble } from './materials'
import { createStylizedFoodMaterial, displaceCraggy } from './stylizedFoodMaterials'
import {
  createBlueSpecklePlateTexture,
  createBraisedMeatTexture,
  createCalamansiFaceTexture,
  createCharredEggplantTexture,
  createFriedPastryTexture,
  createLabelTexture,
  createLeafTexture,
  createRadishFaceTexture,
  createRattanTexture,
  createRiceTexture,
  createRootSkinTexture,
  createSinigangPacketTexture,
  createSpeckleTexture,
  createTomatoFaceTexture,
  createWoodTexture,
} from './textures'

const tex = {
  rice: null as THREE.Texture | null,
  calamansi: null as THREE.Texture | null,
  tomato: null as THREE.Texture | null,
  radish: null as THREE.Texture | null,
  wood: null as THREE.Texture | null,
  specklePlate: null as THREE.Texture | null,
  clayTerra: null as THREE.Texture | null,
  clayWhite: null as THREE.Texture | null,
  packet: null as THREE.Texture | null,
  pastry: null as THREE.Texture | null,
  rattan: null as THREE.Texture | null,
  charEggplant: null as THREE.Texture | null,
  gingerSkin: null as THREE.Texture | null,
  potatoSkin: null as THREE.Texture | null,
  meat: new Map<string, THREE.Texture>(),
  leaf: new Map<string, THREE.Texture>(),
}

const getRice = () => (tex.rice ||= createRiceTexture())
const getCalamansi = () => (tex.calamansi ||= createCalamansiFaceTexture())
const getTomato = () => (tex.tomato ||= createTomatoFaceTexture())
const getRadish = () => (tex.radish ||= createRadishFaceTexture())
export const getWood = () => (tex.wood ||= createWoodTexture('#e8dac6', '#c5a582'))
export const getSpecklePlate = () => (tex.specklePlate ||= createBlueSpecklePlateTexture())
const getClayTerra = () => (tex.clayTerra ||= createSpeckleTexture('#c77548', 420, 0.08))
const getClayWhite = () => (tex.clayWhite ||= createSpeckleTexture('#faf8f5', 320, 0.04))
const getPacketTex = () => (tex.packet ||= createSinigangPacketTexture())
const getPastry = () => (tex.pastry ||= createFriedPastryTexture())
const getRattan = () => (tex.rattan ||= createRattanTexture())
const getCharEggplant = () => (tex.charEggplant ||= createCharredEggplantTexture())
const getGingerSkin = () => (tex.gingerSkin ||= createRootSkinTexture('#cfa870'))
const getPotatoSkin = () => (tex.potatoSkin ||= createRootSkinTexture('#d4b07e'))
const getMeatTex = (hex: string) => {
  let t = tex.meat.get(hex)
  if (!t) {
    t = createBraisedMeatTexture(hex)
    tex.meat.set(hex, t)
  }
  return t
}
const getLeafTex = (hex: string) => {
  let t = tex.leaf.get(hex)
  if (!t) {
    t = createLeafTexture(hex)
    tex.leaf.set(hex, t)
  }
  return t
}

/** Build any Filipino ingredient in the smooth, glossy sculptural toy-food style. */
export function buildIngredient(id: IngredientId): THREE.Group {
  const g = new THREE.Group()
  switch (id) {
    case 'garlic': {
      const pts = [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.16, 0.03),
        new THREE.Vector2(0.24, 0.14),
        new THREE.Vector2(0.18, 0.28),
        new THREE.Vector2(0.06, 0.39),
        new THREE.Vector2(0, 0.43),
      ]
      const clove = mesh(new THREE.LatheGeometry(pts, 20), toy('#f7efe0', { rough: 0.42, clear: 0.35 }))
      clove.scale.set(1.1, 1, 0.85)
      g.add(clove)
      const root = mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.04, 12), matte('#c9ab88'))
      root.position.y = 0.01
      g.add(root)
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
      const body = mesh(wobble(new THREE.SphereGeometry(0.29, 24, 18), 0.015, 5, 1), glossy('#e0483a', 0.14))
      body.scale.set(1.08, 0.84, 1.08)
      body.position.y = 0.23
      g.add(body)
      const calyx = toy('#4f823b', { rough: 0.5 })
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2
        const sep = mesh(new THREE.ConeGeometry(0.042, 0.15, 6), calyx)
        sep.rotation.z = Math.PI * 0.44
        sep.rotation.y = a
        sep.position.set(Math.cos(a) * 0.07, 0.46, Math.sin(a) * 0.07)
        g.add(sep)
      }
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

    case 'onion':
    case 'onion-half': {
      const outer = glossy('#a45175', 0.24)
      const body = mesh(new THREE.SphereGeometry(0.26, 22, 16), outer)
      body.scale.set(1.05, id === 'onion-half' ? 0.56 : 0.92, 1.05)
      body.position.y = id === 'onion-half' ? 0.14 : 0.22
      g.add(body)
      if (id === 'onion-half') {
        const face = mesh(new THREE.CircleGeometry(0.26, 22), toy('#f7edf2', { rough: 0.34, clear: 0.5 }))
        face.rotation.x = -Math.PI / 2
        face.position.y = 0.29
        g.add(face)
        const ring = mesh(new THREE.TorusGeometry(0.15, 0.015, 8, 22), toy('#c77ca0', { rough: 0.35 }))
        ring.rotation.x = Math.PI / 2
        ring.position.y = 0.295
        g.add(ring)
      } else {
        const tip = mesh(new THREE.ConeGeometry(0.08, 0.16, 12), outer)
        tip.position.y = 0.46
        g.add(tip)
      }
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
      const c = mesh(new THREE.ConeGeometry(0.14, 0.72, 18), glossy('#e67b32', 0.3))
      c.rotation.z = Math.PI / 2
      c.position.y = 0.14
      g.add(c)
      const leaf = mesh(new THREE.ConeGeometry(0.07, 0.18, 8), toy('#599444'))
      leaf.rotation.z = -Math.PI / 2
      leaf.position.set(0.42, 0.14, 0)
      g.add(leaf)
      break
    }

    case 'carrot-bits': {
      const m = glossy('#ea7f33', 0.28)
      for (const [x, z] of [[0, 0], [0.13, 0.08], [-0.11, 0.09], [0.05, -0.12], [-0.1, -0.08]]) {
        const b = mesh(new RoundedBoxGeometry(0.11, 0.09, 0.11, 2, 0.025), m)
        b.position.set(x, 0.05, z)
        b.rotation.y = Math.random()
        g.add(b)
      }
      break
    }

    case 'chicken-raw':
    case 'chicken': {
      // Craggy displaced drumstick matching reference image_c665bc.jpg!
      const isRaw = id === 'chicken-raw'
      const mat = isRaw
        ? createStylizedFoodMaterial('meatSavory', { color: '#e6b8a8', cookedColor: '#b3662c', roughness: 0.72 })
        : createStylizedFoodMaterial('friedBatter', { color: '#ffffff', map: getMeatTex('#a65c29'), bumpScale: 0.036 })
      const pts = [
        new THREE.Vector2(0, -0.44),
        new THREE.Vector2(0.19, -0.39),
        new THREE.Vector2(0.34, -0.18),
        new THREE.Vector2(0.35, 0.05),
        new THREE.Vector2(0.25, 0.25),
        new THREE.Vector2(0.11, 0.37),
        new THREE.Vector2(0, 0.43),
      ]
      const rawGeo = new THREE.LatheGeometry(pts, 32)
      const meatGeo = isRaw ? wobble(rawGeo, 0.02, 7, 2) : displaceCraggy(rawGeo, 0.052, 12.5, 1.45, 3.7)
      const meat = mesh(meatGeo, mat)
      meat.rotation.z = -Math.PI / 2
      meat.scale.set(0.84, 1, 0.92)
      meat.position.y = 0.26
      g.add(meat)
      const boneMat = createStylizedFoodMaterial('powderyDust', { color: '#f5efe2', roughness: 0.78 })
      const bone = mesh(new THREE.CylinderGeometry(0.048, 0.06, 0.32, 14), boneMat)
      bone.rotation.z = Math.PI / 2
      bone.position.set(0.47, 0.25, 0)
      g.add(bone)
      for (const dz of [-0.04, 0.04]) {
        const k = mesh(new THREE.SphereGeometry(0.062, 12, 10), boneMat)
        k.position.set(0.62, 0.25, dz)
        g.add(k)
      }
      break
    }

    case 'pork-belly-raw':
    case 'pork-belly':
    case 'pork-slab':
    case 'pork-grilled': {
      const isRaw = id === 'pork-belly-raw' || id === 'pork-slab'
      const leanMat = isRaw
        ? createStylizedFoodMaterial('meatSavory', { color: '#dd9488', cookedColor: '#7b4022', roughness: 0.7 })
        : createStylizedFoodMaterial('meatSavory', {
            color: '#ffffff',
            map: getMeatTex(id === 'pork-grilled' ? '#68341b' : '#854624'),
          })
      const fatMat = isRaw
        ? createStylizedFoodMaterial('creamyCustard', { color: '#faf1e6', cookedColor: '#e3be94', roughness: 0.56 })
        : createStylizedFoodMaterial('creamyCustard', { color: '#e3be94', roughness: 0.48 })
      const rindMat = isRaw
        ? createStylizedFoodMaterial('bakedCrust', { color: '#e8cbb8', cookedColor: '#542610' })
        : createStylizedFoodMaterial('glazedSauce', { color: '#582811', roughness: 0.3 })
      const w = id === 'pork-slab' || id === 'pork-grilled' ? 0.95 : 0.62
      const d = id === 'pork-slab' || id === 'pork-grilled' ? 0.56 : 0.48
      const lean = mesh(displaceCraggy(new RoundedBoxGeometry(w, 0.18, d, 4, 0.05), 0.022, 10, 1.3, 2.1), leanMat)
      lean.position.y = 0.09
      g.add(lean)
      const fat = mesh(wobble(new RoundedBoxGeometry(w * 0.98, 0.11, d * 0.98, 3, 0.04), 0.015, 8, 5), fatMat)
      fat.position.y = 0.22
      g.add(fat)
      const rind = mesh(displaceCraggy(new RoundedBoxGeometry(w * 0.96, 0.075, d * 0.96, 3, 0.03), 0.016, 12, 1.4, 7), rindMat)
      rind.position.y = 0.3
      g.add(rind)
      if (id === 'pork-grilled') {
        const charMat = createStylizedFoodMaterial('powderyDust', { color: '#26150e', roughness: 0.92 })
        for (const sx of [-0.26, 0, 0.26]) {
          const s = mesh(new THREE.BoxGeometry(0.06, 0.015, d * 0.92), charMat)
          s.position.set(sx, 0.34, 0)
          s.rotation.y = 0.25
          g.add(s)
        }
      }
      break
    }

    case 'pork-rib': {
      const meat = mesh(
        displaceCraggy(new RoundedBoxGeometry(0.58, 0.28, 0.42, 4, 0.09), 0.026, 9, 1.4, 1.5),
        createStylizedFoodMaterial('meatSavory', { color: '#b4744e' }),
      )
      meat.position.y = 0.15
      g.add(meat)
      const fat = mesh(wobble(new RoundedBoxGeometry(0.54, 0.09, 0.38, 3, 0.04), 0.014, 8, 4), createStylizedFoodMaterial('creamyCustard', { color: '#eed6ba' }))
      fat.position.y = 0.29
      g.add(fat)
      const bone = mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.24, 12), createStylizedFoodMaterial('powderyDust', { color: '#f5efe4' }))
      bone.rotation.z = Math.PI / 2
      bone.position.set(0.32, 0.14, 0)
      g.add(bone)
      break
    }

    case 'beef-shank': {
      const beef = mesh(
        displaceCraggy(new THREE.CylinderGeometry(0.46, 0.48, 0.4, 30, 4), 0.032, 8.5, 1.4, 3),
        createStylizedFoodMaterial('meatSavory', { color: '#ffffff', map: getMeatTex('#75452c') }),
      )
      beef.position.y = 0.21
      g.add(beef)
      const bone = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.43, 24), createStylizedFoodMaterial('powderyDust', { color: '#f5eee2', roughness: 0.72 }))
      bone.position.y = 0.215
      g.add(bone)
      const marrow = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.445, 20), createStylizedFoodMaterial('creamyCustard', { color: '#e6c999', roughness: 0.3 }))
      marrow.position.y = 0.22
      g.add(marrow)
      break
    }

    case 'oxtail': {
      const meat = mesh(
        displaceCraggy(new THREE.CylinderGeometry(0.34, 0.36, 0.28, 24, 3), 0.026, 9, 1.35, 2),
        createStylizedFoodMaterial('meatSavory', { color: '#864926' }),
      )
      meat.position.y = 0.15
      g.add(meat)
      const bone = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.3, 18), createStylizedFoodMaterial('powderyDust', { color: '#f4ece0' }))
      bone.position.y = 0.155
      g.add(bone)
      break
    }

    case 'pork-bits':
    case 'ground-pork': {
      const m = id === 'ground-pork' ? toy('#d88f84', { rough: 0.52 }) : glossy('#874824', 0.24)
      const m2 = id === 'ground-pork' ? toy('#e5a99c', { rough: 0.5 }) : glossy('#b87038', 0.26)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const r = i === 0 ? 0 : 0.16 + (i % 2) * 0.08
        const b = mesh(new RoundedBoxGeometry(0.15, 0.11, 0.13, 2, 0.035), i % 2 === 0 ? m : m2)
        b.position.set(Math.cos(a) * r, 0.06 + (i % 3) * 0.04, Math.sin(a) * r)
        b.rotation.set(i * 0.3, i * 0.7, 0)
        g.add(b)
      }
      break
    }

    case 'shrimp': {
      // Sculpted curled coral-pink shrimp with glossy bands & fanned twin tail
      const shell = glossy('#f07c5a', 0.18)
      const band = glossy('#f9c7b6', 0.22)
      for (let i = 0; i < 6; i++) {
        const t = i / 5
        const ang = -0.55 + t * 2.7
        const rad = 0.21
        const sz = 0.125 - t * 0.04
        const seg = mesh(new THREE.SphereGeometry(sz, 16, 14), i % 2 === 0 ? shell : band)
        seg.scale.set(1.2, 0.86, 0.94)
        seg.position.set(Math.cos(ang) * rad, 0.11 + Math.sin(t * Math.PI) * 0.03, Math.sin(ang) * rad)
        seg.rotation.y = -ang
        g.add(seg)
      }
      const tailMat = glossy('#de5b3e', 0.24)
      for (const side of [-1, 1]) {
        const fin = mesh(new THREE.ConeGeometry(0.068, 0.17, 10), tailMat)
        fin.rotation.set(Math.PI / 2, 0, side * 0.42)
        fin.position.set(-0.18 + side * 0.03, 0.09, 0.24)
        g.add(fin)
      }
      break
    }

    case 'egg': {
      const e = mesh(new THREE.SphereGeometry(0.22, 24, 18), toy('#f4e7d4', { rough: 0.42, clear: 0.3 }))
      e.scale.set(0.88, 1.18, 0.88)
      e.position.y = 0.24
      g.add(e)
      break
    }

    case 'egg-yolk': {
      const y = mesh(new THREE.SphereGeometry(0.2, 22, 16), glossy('#f6a622', 0.14))
      y.scale.set(1, 0.56, 1)
      y.position.y = 0.09
      g.add(y)
      break
    }

    case 'egg-half': {
      const white = mesh(new THREE.SphereGeometry(0.32, 24, 16), createStylizedFoodMaterial('eggWhite'))
      white.scale.set(0.95, 0.44, 1.24)
      white.position.y = 0.09
      g.add(white)
      const yolk = mesh(new THREE.SphereGeometry(0.175, 22, 16), createStylizedFoodMaterial('eggYolk', { color: '#f3aa28' }))
      yolk.scale.set(1, 0.62, 1)
      yolk.position.y = 0.19
      g.add(yolk)
      break
    }

    case 'egg-sunny': {
      const white = mesh(
        wobble(new THREE.CylinderGeometry(0.46, 0.5, 0.055, 28), 0.04, 5, 4),
        createStylizedFoodMaterial('eggWhite'),
      )
      white.position.y = 0.03
      g.add(white)
      const yolk = mesh(new THREE.SphereGeometry(0.19, 24, 18), createStylizedFoodMaterial('eggYolk'))
      yolk.scale.set(1, 0.68, 1)
      yolk.position.y = 0.11
      g.add(yolk)
      break
    }

    case 'bay-leaf':
    case 'mint': {
      const col = id === 'bay-leaf' ? '#62824b' : '#53a650'
      const leaf = mesh(new THREE.SphereGeometry(0.28, 18, 12), glossy(col, 0.32))
      leaf.scale.set(0.55, 0.09, 1.38)
      leaf.position.y = 0.04
      leaf.rotation.z = 0.12
      g.add(leaf)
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
      const col = id === 'chili' ? '#db3b30' : '#63a142'
      const len = id === 'chili' ? 0.44 : 0.72
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-len * 0.5, 0.07, 0),
        new THREE.Vector3(0, 0.12, 0.08),
        new THREE.Vector3(len * 0.5, 0.06, -0.04),
      ])
      g.add(mesh(new THREE.TubeGeometry(curve, 16, 0.074, 12, false), glossy(col, 0.16)))
      const stem = mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.15, 8), toy('#4f7b35'))
      stem.position.set(-len * 0.52, 0.11, 0)
      stem.rotation.z = 1.15
      g.add(stem)
      break
    }

    case 'chili-rings': {
      const rMat = glossy('#dc3b30', 0.18)
      const gMat = glossy('#63a142', 0.2)
      for (const [x, z, isR] of [[0, 0, true], [0.14, 0.08, false], [-0.13, 0.07, true], [0.03, -0.13, false]] as const) {
        const ring = mesh(new THREE.TorusGeometry(0.064, 0.024, 8, 16), isR ? rMat : gMat)
        ring.rotation.x = Math.PI / 2
        ring.position.set(x, 0.035, z)
        g.add(ring)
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
      const wrap = new THREE.Group()
      const rind = mesh(
        new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
        glossy('#699c38', 0.28),
      )
      rind.position.y = 0.22
      wrap.add(rind)
      const face = mesh(
        new THREE.CircleGeometry(0.235, 24),
        toy('#ffffff', { map: getCalamansi(), rough: 0.24, clear: 0.72 }),
      )
      face.rotation.x = -Math.PI / 2
      face.position.y = 0.232
      wrap.add(face)
      wrap.rotation.x = 0.44
      wrap.position.y = 0.05
      g.add(wrap)
      break
    }

    case 'radish': {
      const fMat = toy('#ffffff', { map: getRadish(), rough: 0.34, clear: 0.55 })
      const sl = mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.095, 28), [toy('#f5f1e9', { rough: 0.4 }), fMat, fMat])
      sl.position.y = 0.05
      g.add(sl)
      break
    }

    case 'okra': {
      const body = mesh(new THREE.CylinderGeometry(0.055, 0.095, 0.56, 5), glossy('#5f9c44', 0.26))
      body.rotation.z = Math.PI / 2
      body.position.y = 0.09
      g.add(body)
      const cap = mesh(new THREE.ConeGeometry(0.095, 0.14, 5), glossy('#4d8036', 0.3))
      cap.rotation.z = -Math.PI / 2
      cap.position.set(0.34, 0.09, 0)
      g.add(cap)
      break
    }

    case 'kangkong':
    case 'pechay':
    case 'cabbage': {
      // Sculpted ruffled toy-style glossy leaves (inspired by Reference Images 4, 5 & 6!)
      const leafCol = id === 'cabbage' ? '#7ac956' : id === 'pechay' ? '#579c43' : '#468a3d'
      const stalkCol = id === 'pechay' ? '#e8f4dc' : '#85bd68'
      const shape = new THREE.Shape()
      shape.moveTo(0, -0.22)
      shape.bezierCurveTo(-0.24, -0.1, -0.28, 0.12, -0.16, 0.32)
      shape.quadraticCurveTo(0, 0.44, 0.16, 0.32)
      shape.bezierCurveTo(0.28, 0.12, 0.24, -0.1, 0, -0.22)
      const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.018,
        bevelSegments: 3,
      })
      geo.rotateX(-Math.PI / 2)
      wobble(geo, 0.028, 9, id === 'cabbage' ? 7 : 2)
      const lMat = createStylizedFoodMaterial('leafyGreen', { color: '#ffffff', map: getLeafTex(leafCol) })
      const count = id === 'cabbage' ? 2 : 3
      for (let i = 0; i < count; i++) {
        const ang = (i - (count - 1) / 2) * 0.55
        const l = mesh(geo, lMat)
        l.scale.setScalar(id === 'cabbage' ? 1.18 : 0.92)
        l.position.set(Math.sin(ang) * 0.16, 0.06 + i * 0.04, Math.cos(ang) * 0.06 - 0.1)
        l.rotation.set(-0.22, ang, (i - 1) * 0.18)
        g.add(l)
      }
      const stalk = mesh(new THREE.CapsuleGeometry(0.042, 0.38, 6, 12), glossy(stalkCol, 0.26))
      stalk.rotation.x = Math.PI / 2
      stalk.position.set(0, 0.06, 0.14)
      g.add(stalk)
      break
    }

    case 'corn': {
      // Sculpted cross-cut sweet corn cob with gleaming yellow kernel rings (Reference Image 4!)
      const cob = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.32, 20), toy('#f7f1d4', { rough: 0.48 }))
      cob.position.y = 0.16
      g.add(cob)
      const kMat = glossy('#f7cf42', 0.18)
      const kGeo = new THREE.SphereGeometry(0.072, 10, 8)
      for (const ry of [0.08, 0.16, 0.24]) {
        for (let i = 0; i < 11; i++) {
          const a = (i / 11) * Math.PI * 2 + ry * 3
          const k = mesh(kGeo, kMat)
          k.scale.set(1.05, 0.78, 0.9)
          k.position.set(Math.cos(a) * 0.21, ry, Math.sin(a) * 0.21)
          g.add(k)
        }
      }
      break
    }

    case 'eggplant-slice': {
      const skin = glossy('#5b326c', 0.18)
      const flesh = toy('#e7dfc6', { rough: 0.44, clear: 0.35 })
      const sl = mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 24), [skin, flesh, flesh])
      sl.scale.set(1.12, 1, 0.88)
      sl.position.y = 0.06
      g.add(sl)
      break
    }

    case 'sitaw': {
      const m = glossy('#5a9c46', 0.24)
      for (const dz of [-0.08, 0, 0.08]) {
        const bean = mesh(new THREE.CapsuleGeometry(0.036, 0.56, 6, 10), m)
        bean.rotation.z = Math.PI / 2
        bean.rotation.y = dz * 1.4
        bean.position.set(0, 0.045, dz)
        g.add(bean)
      }
      break
    }

    case 'rice': {
      const dome = mesh(
        new THREE.SphereGeometry(0.56, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
        toy('#ffffff', { map: getRice(), rough: 0.62, clear: 0.15 }),
      )
      dome.scale.set(1, 0.72, 1)
      g.add(dome)
      break
    }

    case 'lumpia-raw':
    case 'lumpia': {
      const isRaw = id === 'lumpia-raw'
      const geo = new THREE.CapsuleGeometry(0.145, 0.92, 10, 22)
      geo.rotateZ(Math.PI / 2)
      const mat = isRaw
        ? createStylizedFoodMaterial('bakedCrust', { color: '#f4ebd6', cookedColor: '#c98034', map: null })
        : createStylizedFoodMaterial('friedBatter', { color: '#ffffff', map: getPastry() })
      const roll = mesh(isRaw ? geo : displaceCraggy(geo, 0.018, 13, 1.4, 2.2), mat)
      roll.position.y = 0.15
      g.add(roll)
      if (!isRaw) {
        const end = mesh(new THREE.CircleGeometry(0.115, 16), createStylizedFoodMaterial('meatSavory', { color: '#8c512c' }))
        end.rotation.y = Math.PI / 2
        end.position.set(0.54, 0.15, 0)
        g.add(end)
      }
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
      const m = glossy('#f5f7f2', 0.12, { opacity: 0.88 })
      for (const [x, z] of [[0, 0], [0.16, 0.08], [-0.14, 0.06], [0.02, -0.15]]) {
        const c = mesh(new RoundedBoxGeometry(0.14, 0.12, 0.14, 3, 0.035), m)
        c.position.set(x, 0.07, z)
        c.rotation.y = Math.random()
        g.add(c)
      }
      break
    }

    case 'kaong': {
      const m = glossy('#6cb85b', 0.14, { opacity: 0.9 })
      for (const [x, z] of [[0, 0], [0.14, 0.09], [-0.13, 0.07], [0.04, -0.13]]) {
        const p = mesh(new THREE.SphereGeometry(0.085, 14, 12), m)
        p.scale.set(1.18, 0.78, 0.9)
        p.position.set(x, 0.065, z)
        g.add(p)
      }
      break
    }

    case 'gulaman': {
      const m = glossy('#d95248', 0.1, { opacity: 0.88 })
      for (const [x, z] of [[0, 0], [0.15, 0.06], [-0.13, 0.09], [0.03, -0.14]]) {
        const c = mesh(new RoundedBoxGeometry(0.14, 0.12, 0.14, 2, 0.025), m)
        c.position.set(x, 0.065, z)
        c.rotation.y = Math.random()
        g.add(c)
      }
      break
    }

    case 'banana': {
      const m = glossy('#e5b44c', 0.22)
      for (const [x, z] of [[-0.1, 0.04], [0.1, -0.05], [0.02, 0.12]]) {
        const sl = mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.065, 18), m)
        sl.position.set(x, 0.04, z)
        g.add(sl)
      }
      break
    }

    case 'ube': {
      const m = glossy('#8e60b8', 0.28)
      const base = mesh(new THREE.SphereGeometry(0.24, 22, 16), m)
      base.scale.set(1, 0.66, 1)
      base.position.y = 0.12
      g.add(base)
      const swirl = mesh(new THREE.SphereGeometry(0.15, 18, 14), m)
      swirl.scale.set(1, 0.8, 1)
      swirl.position.y = 0.26
      g.add(swirl)
      break
    }

    case 'flan-slice': {
      const bodyGeo = gradientY(new THREE.CylinderGeometry(0.26, 0.3, 0.2, 16, 1, false, 0, Math.PI * 0.7), [
        [0, '#f7e5b4'],
        [0.65, '#f0b84a'],
        [1, '#a03812'],
      ])
      const body = mesh(bodyGeo, glossy('#ffffff', 0.16, { vertexColors: true }))
      body.position.y = 0.1
      g.add(body)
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

    case 'pinipig':
    case 'peanuts': {
      const m = glossy(id === 'pinipig' ? '#e3c782' : '#c99352', 0.34)
      for (const [x, z] of [[0, 0], [0.13, 0.07], [-0.12, 0.08], [0.04, -0.12], [-0.09, -0.09], [0.15, -0.04]]) {
        const n = mesh(new THREE.SphereGeometry(0.058, 10, 8), m)
        n.scale.set(1.3, 0.65, 0.85)
        n.position.set(x, 0.04, z)
        n.rotation.y = Math.random() * Math.PI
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
      const p = mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.04, 24), glossy('#912c0e', 0.08))
      p.scale.set(1.25, 1, 0.9)
      p.position.y = 0.02
      g.add(p)
      break
    }

    case 'langka': {
      const m = glossy('#f4c23e', 0.22)
      for (let i = 0; i < 3; i++) {
        const s = mesh(new THREE.CapsuleGeometry(0.054, 0.24, 6, 12), m)
        s.rotation.set(0, (i - 1) * 0.45, Math.PI / 2)
        s.position.set((i - 1) * 0.09, 0.06, i * 0.04)
        g.add(s)
      }
      break
    }

    case 'macapuno': {
      const m = glossy('#fcfaf5', 0.18)
      for (let i = 0; i < 3; i++) {
        const c = mesh(new THREE.TorusGeometry(0.095, 0.036, 10, 18, Math.PI * 1.45), m)
        c.rotation.set(Math.PI / 2, 0, i * 1.2)
        c.position.set((i - 1) * 0.1, 0.05, (i % 2) * 0.08)
        g.add(c)
      }
      break
    }

    case 'cherry': {
      const berry = mesh(new THREE.SphereGeometry(0.175, 22, 18), glossy('#d62f3e', 0.08))
      berry.position.y = 0.17
      g.add(berry)
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.3, 0),
        new THREE.Vector3(0.06, 0.45, 0),
        new THREE.Vector3(0.15, 0.49, 0),
      ])
      g.add(mesh(new THREE.TubeGeometry(curve, 10, 0.015, 8, false), toy('#56853c')))
      break
    }

    // ── Pinterest-inspired 3D Filipino Drinks ──

    case 'iced-kape': {
      // Aesthetic tall café glass with swirled iced coffee, milk cloud, ice cubes & pastel straw
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.92, 28, 1, true), glassMat('#ffffff', 0.34))
      cup.position.y = 0.46
      g.add(cup)
      const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.06, 24), glassMat('#ffffff', 0.42))
      bottom.position.y = 0.03
      g.add(bottom)
      const coffee = mesh(new THREE.CylinderGeometry(0.29, 0.23, 0.62, 24), glossy('#9a623c', 0.16))
      coffee.position.y = 0.36
      g.add(coffee)
      const cream = mesh(new THREE.CylinderGeometry(0.3, 0.29, 0.18, 24), glossy('#f6ead8', 0.18))
      cream.position.y = 0.72
      g.add(cream)
      const iceMat = glassMat('#e6f4fb', 0.68)
      for (const [ix, iz] of [[-0.08, 0.05], [0.09, -0.05]]) {
        const cube = mesh(new RoundedBoxGeometry(0.12, 0.12, 0.12, 2, 0.025), iceMat)
        cube.position.set(ix, 0.82, iz)
        cube.rotation.set(0.2, 0.4, 0.15)
        g.add(cube)
      }
      const straw = mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.15, 12), glossy('#d48d5d', 0.24))
      straw.position.set(0.1, 0.64, 0)
      straw.rotation.z = -0.18
      g.add(straw)
      break
    }

    case 'calamansi-juice': {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.24, 0.86, 28, 1, true), glassMat('#ffffff', 0.32))
      cup.position.y = 0.43
      g.add(cup)
      const juice = mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.68, 24), glossy('#efd756', 0.12, { opacity: 0.92 }))
      juice.position.y = 0.39
      g.add(juice)
      const slice = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 18), glossy('#6ca13c', 0.2))
      slice.rotation.z = Math.PI / 2 - 0.3
      slice.position.set(0.28, 0.84, 0)
      g.add(slice)
      const straw = mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.06, 12), glossy('#7ba3b8', 0.22))
      straw.position.set(-0.08, 0.6, 0)
      straw.rotation.z = 0.15
      g.add(straw)
      break
    }

    case 'sago-gulaman': {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.94, 28, 1, true), glassMat('#ffffff', 0.32))
      cup.position.y = 0.47
      g.add(cup)
      const arnibal = mesh(new THREE.CylinderGeometry(0.29, 0.23, 0.74, 24), glossy('#8e481e', 0.12, { opacity: 0.84 }))
      arnibal.position.y = 0.42
      g.add(arnibal)
      // Glossy dark tapioca sago pearls + amber gulaman cubes at base
      const pearlMat = glossy('#3b1e10', 0.1)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        const p = mesh(new THREE.SphereGeometry(0.055, 10, 8), pearlMat)
        p.position.set(Math.cos(a) * 0.14, 0.12 + (i % 2) * 0.07, Math.sin(a) * 0.14)
        g.add(p)
      }
      const straw = mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.16, 12), glossy('#f4ede0', 0.24))
      straw.position.set(0.08, 0.64, 0)
      straw.rotation.z = -0.15
      g.add(straw)
      break
    }

    case 'tsokolate': {
      // Cozy butter-cream ceramic mug with rich hot tablea cocoa & foam swirl (like Reference Image 3!)
      const mug = mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.62, 28), ceramic('#f7ecd6'))
      mug.position.y = 0.32
      g.add(mug)
      const handle = mesh(new THREE.TorusGeometry(0.15, 0.045, 10, 20, Math.PI), ceramic('#f7ecd6'))
      handle.rotation.z = -Math.PI / 2
      handle.position.set(0.34, 0.34, 0)
      g.add(handle)
      const cocoa = mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.08, 24), glossy('#5b321d', 0.12))
      cocoa.position.y = 0.59
      g.add(cocoa)
      const foam = mesh(new THREE.SphereGeometry(0.18, 18, 12), toy('#f6e7d4', { rough: 0.36, clear: 0.42 }))
      foam.scale.set(1, 0.42, 1)
      foam.position.y = 0.64
      g.add(foam)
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
      // Knobby branched organic ginger root (luya)
      const gMat = matte('#ffffff', 0.82, { map: getGingerSkin(), bumpScale: 0.022 })
      const main = mesh(wobble(new THREE.CapsuleGeometry(0.11, 0.38, 8, 16), 0.028, 7, 3), gMat)
      main.rotation.z = Math.PI / 2 - 0.15
      main.position.y = 0.12
      g.add(main)
      const knob1 = mesh(wobble(new THREE.CapsuleGeometry(0.085, 0.18, 6, 12), 0.02, 8, 5), gMat)
      knob1.rotation.set(0.25, 0.6, 0.8)
      knob1.position.set(0.14, 0.18, 0.11)
      g.add(knob1)
      const knob2 = mesh(wobble(new THREE.SphereGeometry(0.095, 14, 12), 0.02, 7, 8), gMat)
      knob2.position.set(-0.18, 0.14, -0.08)
      g.add(knob2)
      break
    }

    case 'ginger-slices': {
      const flesh = matte('#f4df9b', 0.72)
      const rim = matte('#cfa870', 0.82)
      for (const [x, z, rot] of [[-0.12, 0.05, 0.2], [0.1, -0.04, 1.1], [0.02, 0.12, 2.0]]) {
        const sl = mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 16), [rim, flesh, flesh])
        sl.scale.set(1.2, 1, 0.82)
        sl.position.set(x, 0.03, z)
        sl.rotation.y = rot
        g.add(sl)
      }
      break
    }

    case 'papaya':
    case 'papaya-wedge': {
      const skin = matte('#5e8f42', 0.72)
      const flesh = matte('#dfecbf', 0.65)
      if (id === 'papaya') {
        const body = mesh(wobble(new THREE.SphereGeometry(0.28, 22, 16), 0.015, 5, 2), skin)
        body.scale.set(1.38, 0.85, 0.92)
        body.position.y = 0.23
        g.add(body)
      } else {
        const w = mesh(
          new THREE.CylinderGeometry(0.26, 0.26, 0.14, 18, 1, false, 0, Math.PI * 0.65),
          [skin, flesh, flesh],
        )
        w.rotation.z = Math.PI / 2
        w.position.y = 0.1
        g.add(w)
      }
      break
    }

    case 'potato':
    case 'potato-cube': {
      const skin = matte('#ffffff', 0.86, { map: getPotatoSkin(), bumpScale: 0.02 })
      if (id === 'potato') {
        const p = mesh(wobble(new THREE.SphereGeometry(0.25, 22, 16), 0.026, 5, 4), skin)
        p.scale.set(1.32, 0.84, 0.96)
        p.position.y = 0.2
        g.add(p)
      } else {
        const flesh = matte('#f0d894', 0.72)
        for (const [x, z] of [[-0.1, 0.04], [0.12, -0.05], [0.02, 0.13]]) {
          const c = mesh(wobble(new RoundedBoxGeometry(0.18, 0.16, 0.18, 3, 0.035), 0.012, 8, 2), flesh)
          c.position.set(x, 0.08, z)
          c.rotation.y = Math.random()
          g.add(c)
        }
      }
      break
    }

    case 'bell-pepper':
    case 'bell-pepper-strip': {
      const col = '#d44334'
      if (id === 'bell-pepper') {
        const pMat = toy(col, { rough: 0.42, clear: 0.25 })
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2
          const lobe = mesh(new THREE.SphereGeometry(0.16, 16, 14), pMat)
          lobe.scale.set(1, 1.32, 1)
          lobe.position.set(Math.cos(a) * 0.085, 0.21, Math.sin(a) * 0.085)
          g.add(lobe)
        }
        const stem = mesh(new THREE.CylinderGeometry(0.025, 0.038, 0.12, 8), matte('#4a7a36'))
        stem.position.y = 0.42
        g.add(stem)
      } else {
        const rMat = toy('#d44334', { rough: 0.48 })
        const gMat = toy('#569442', { rough: 0.48 })
        for (const [dx, dz, isR] of [[-0.1, 0.04, true], [0.1, -0.04, false], [0, 0.1, true]] as const) {
          const st = mesh(new RoundedBoxGeometry(0.28, 0.055, 0.08, 2, 0.02), isR ? rMat : gMat)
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
        ? matte('#ffffff', 0.85, { map: getCharEggplant(), bumpScale: 0.024 })
        : cookable(toy('#5a2d6b', { rough: 0.42, clear: 0.22 }), '#362336')
      const pts = [
        new THREE.Vector2(0, -0.44),
        new THREE.Vector2(0.16, -0.36),
        new THREE.Vector2(0.21, -0.1),
        new THREE.Vector2(0.17, 0.22),
        new THREE.Vector2(0.1, 0.4),
        new THREE.Vector2(0, 0.44),
      ]
      const body = mesh(wobble(new THREE.LatheGeometry(pts, 22), 0.014, 7, 3), bodyMat)
      body.rotation.z = Math.PI / 2
      body.position.y = 0.18
      g.add(body)
      const cap = mesh(new THREE.ConeGeometry(0.12, 0.16, 6), matte('#4e7b38'))
      cap.rotation.z = -Math.PI / 2
      cap.position.set(0.45, 0.18, 0)
      g.add(cap)
      break
    }

    case 'eggplant-omelet': {
      // Flattened golden beaten-egg tortang talong patty with charred eggplant stem!
      const eggMat = cookable(matte('#f5d572', 0.68), '#c78c36')
      const patty = mesh(wobble(new THREE.CylinderGeometry(0.46, 0.48, 0.12, 24), 0.03, 6, 4), eggMat)
      patty.scale.set(1.42, 1, 0.72)
      patty.position.y = 0.07
      g.add(patty)
      const stem = mesh(new THREE.CylinderGeometry(0.032, 0.05, 0.26, 8), matte('#4c7636'))
      stem.rotation.z = Math.PI / 2
      stem.position.set(0.72, 0.08, 0)
      g.add(stem)
      break
    }

    case 'saba-whole': {
      // Plump angular Philippine saba banana!
      const skin = matte('#d9b44a', 0.76)
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.34, 0.12, 0.04),
        new THREE.Vector3(0, 0.18, -0.05),
        new THREE.Vector3(0.34, 0.11, 0.04),
      ])
      g.add(mesh(new THREE.TubeGeometry(curve, 16, 0.11, 6, false), skin))
      break
    }

    case 'beef-tapa-raw':
    case 'beef-tapa': {
      const isRaw = id === 'beef-tapa-raw'
      const mat = isRaw
        ? cookable(matte('#8a4236', 0.68), '#5c2c18')
        : toy('#ffffff', { map: getMeatTex('#5c2c18'), rough: 0.56, clear: 0.12 })
      for (const [dz, rot] of [[-0.12, 0.14], [0.12, -0.12]]) {
        const strip = mesh(wobble(new RoundedBoxGeometry(0.66, 0.08, 0.22, 3, 0.03), 0.016, 8, 2), mat)
        strip.position.set(0, 0.05, dz)
        strip.rotation.y = rot
        g.add(strip)
      }
      break
    }

    case 'beef-cube-raw':
    case 'beef-cube': {
      const isRaw = id === 'beef-cube-raw'
      const mat = isRaw
        ? cookable(matte('#96423c', 0.68), '#6b361e')
        : toy('#ffffff', { map: getMeatTex('#6b361e'), rough: 0.52, clear: 0.14 })
      const cube = mesh(wobble(new RoundedBoxGeometry(0.38, 0.3, 0.36, 3, 0.07), 0.022, 7, 3), mat)
      cube.position.y = 0.16
      g.add(cube)
      break
    }

    case 'chicharon': {
      // Airy blistered crispy golden pork cracklings!
      const mat = matte('#e0b36a', 0.78, { map: getPastry(), bumpScale: 0.028 })
      for (const [x, z, r] of [[0, 0, 0.14], [0.16, 0.08, 0.11], [-0.14, 0.1, 0.12], [0.05, -0.15, 0.11]]) {
        const cr = mesh(wobble(new THREE.DodecahedronGeometry(r, 1), 0.032, 9, 4), mat)
        cr.scale.set(1.25, 0.55, 0.95)
        cr.position.set(x, 0.06, z)
        cr.rotation.y = Math.random() * Math.PI
        g.add(cr)
      }
      break
    }

    case 'malunggay': {
      // Delicate clusters of tiny oval Filipino malunggay leaves on tender twigs
      const leafMat = matte('#4d8d40', 0.78, { map: getLeafTex('#4d8d40') })
      const stem = mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.58, 8), matte('#5c9448'))
      stem.rotation.z = Math.PI / 2
      stem.position.y = 0.06
      g.add(stem)
      for (let i = -2; i <= 2; i++) {
        for (const side of [-1, 1]) {
          const lf = mesh(new THREE.SphereGeometry(0.075, 10, 8), leafMat)
          lf.scale.set(1.2, 0.22, 0.82)
          lf.position.set(i * 0.11, 0.07, side * 0.11)
          lf.rotation.y = side * 0.4
          g.add(lf)
        }
      }
      break
    }

    case 'garlic-rice': {
      const dome = mesh(
        new THREE.SphereGeometry(0.56, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
        matte('#faf2d8', 0.82, { map: getRice(), bumpScale: 0.02 }),
      )
      dome.scale.set(1, 0.72, 1)
      g.add(dome)
      const chipMat = matte('#c98c3c', 0.72)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const c = mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.02, 8), chipMat)
        c.position.set(Math.cos(a) * 0.22, 0.36 + (i % 2) * 0.03, Math.sin(a) * 0.22)
        g.add(c)
      }
      break
    }

    case 'turon-raw':
    case 'turon': {
      const isRaw = id === 'turon-raw'
      const geo = new THREE.CapsuleGeometry(0.165, 0.96, 8, 20)
      geo.rotateZ(Math.PI / 2)
      const mat = isRaw
        ? cookable(matte('#f5ebd4', 0.8), '#a85a1c')
        : glossy('#ffffff', 0.24, { map: getPastry(), bumpScale: 0.02 })
      const roll = mesh(geo, mat)
      roll.position.y = 0.16
      g.add(roll)
      if (!isRaw) {
        // Crackly amber caramel glaze ribbons drizzled over the fried turon
        const glaze = glossy('#8c3810', 0.16)
        for (const dx of [-0.28, 0, 0.28]) {
          const rib = mesh(new THREE.TorusGeometry(0.168, 0.02, 8, 18, Math.PI), glaze)
          rib.rotation.y = Math.PI / 2
          rib.position.set(dx, 0.16, 0)
          g.add(rib)
        }
      }
      break
    }

    case 'canton-noodles':
    case 'palabok-noodles': {
      // Tangled sculpted nest of real coiled noodle strands!
      const isPal = id === 'palabok-noodles'
      const nMat = matte(isPal ? '#f5ead6' : '#e6b858', isPal ? 0.72 : 0.64)
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a) * 0.42, 0.08 + (i % 3) * 0.06, Math.sin(a) * 0.42),
          new THREE.Vector3(Math.cos(a + 1.1) * 0.25, 0.22 + (i % 2) * 0.08, Math.sin(a + 1.1) * 0.25),
          new THREE.Vector3(Math.cos(a + 2.4) * 0.44, 0.1 + (i % 3) * 0.05, Math.sin(a + 2.4) * 0.44),
        ])
        g.add(mesh(new THREE.TubeGeometry(curve, 18, isPal ? 0.03 : 0.036, 8, false), nMat))
      }
      break
    }

    case 'pandan-jelly': {
      const m = glossy('#4ba65c', 0.22, { opacity: 0.9 })
      for (const [x, z] of [[0, 0], [0.16, 0.08], [-0.14, 0.07], [0.04, -0.15]]) {
        const c = mesh(new RoundedBoxGeometry(0.15, 0.14, 0.15, 2, 0.025), m)
        c.position.set(x, 0.075, z)
        c.rotation.y = Math.random()
        g.add(c)
      }
      break
    }

    case 'buko-strips': {
      const m = toy('#f8f9f4', { rough: 0.42, clear: 0.2 })
      for (let i = 0; i < 4; i++) {
        const arc = mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 16, Math.PI * 1.1), m)
        arc.rotation.set(Math.PI / 2, 0, i * 1.4)
        arc.position.set((i - 1.5) * 0.08, 0.045 + (i % 2) * 0.02, (i % 2) * 0.08)
        g.add(arc)
      }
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
      const m = matte('#f4cb4c', 0.68)
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2
        const sh = mesh(new RoundedBoxGeometry(0.22, 0.035, 0.05, 2, 0.01), m)
        sh.position.set(Math.cos(a) * 0.12, 0.04 + (i % 3) * 0.025, Math.sin(a) * 0.12)
        sh.rotation.y = a + 0.5
        g.add(sh)
      }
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
    const handle = mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.45, 16), toy('#b87c4b', { rough: 0.55 }))
    handle.rotation.z = Math.PI / 2 - 0.18
    handle.position.set(r + 0.56, h + 0.12, 0)
    g.add(handle)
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
    // Classic Filipino cast-iron oval sizzling plate resting on warm wood underliner!
    const wood = mesh(new THREE.CylinderGeometry(1.68, 1.75, 0.16, 44), toy('#c98f5c', { map: getWood(), rough: 0.62 }))
    wood.scale.set(1.24, 1, 0.86)
    wood.position.y = 0.08
    g.add(wood)
    const iron = mesh(new THREE.CylinderGeometry(1.42, 1.32, 0.16, 44), castIron())
    iron.scale.set(1.24, 1, 0.86)
    iron.position.y = 0.22
    g.add(iron)
    const rim = mesh(new THREE.TorusGeometry(1.4, 0.055, 12, 44), castIron())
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
  const board = mesh(new RoundedBoxGeometry(3.85, 0.24, 2.35, 4, 0.14), matte('#e8dac6', 0.76, { map: getWood(), bumpScale: 0.018 }))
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
