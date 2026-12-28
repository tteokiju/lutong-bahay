import * as THREE from 'three'
import type { DishId } from '../types'
import {
  createBrothTexture,
  createFlanCaramelTopTexture,
  createLabelTexture,
  createRiceTexture,
  createSpeckleTexture,
  createTileBacksplashTexture,
  createWoodTexture,
} from './textures'

// Shared cached material helpers so we stay lightweight and crisp
const texCache = {
  clayCream: null as THREE.Texture | null,
  clayBlue: null as THREE.Texture | null,
  clayTerra: null as THREE.Texture | null,
  wood: null as THREE.Texture | null,
  tile: null as THREE.Texture | null,
  rice: null as THREE.Texture | null,
}

function getClayCream() {
  if (!texCache.clayCream) texCache.clayCream = createSpeckleTexture('#f7f4ee', 380, 0.065)
  return texCache.clayCream
}
function getClayBlue() {
  if (!texCache.clayBlue) texCache.clayBlue = createSpeckleTexture('#b4cbd4', 320, 0.06)
  return texCache.clayBlue
}
function getClayTerra() {
  if (!texCache.clayTerra) texCache.clayTerra = createSpeckleTexture('#c7754f', 420, 0.095)
  return texCache.clayTerra
}
export function getWoodTex() {
  if (!texCache.wood) texCache.wood = createWoodTexture('#ebdfcf', '#cfb89d')
  return texCache.wood
}
function getTileTex() {
  if (!texCache.tile) texCache.tile = createTileBacksplashTexture()
  return texCache.tile
}
function getRiceTex() {
  if (!texCache.rice) texCache.rice = createRiceTexture()
  return texCache.rice
}

export function clayMat(color: string | number, roughness = 0.88, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
  })
}

export function texturedClayMat(map: THREE.Texture, roughness = 0.88, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({
    map,
    roughness,
    metalness,
  })
}

export function glossyMat(color: string | number, roughness = 0.16, metalness = 0.05) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
  })
}

function shadowOn<T extends THREE.Object3D>(obj: T, cast = true, receive = true): T {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast
      child.receiveShadow = receive
    }
  })
  return obj
}

/** Rounded box helper using ExtrudeGeometry */
export function makeRoundedBox(
  w: number,
  h: number,
  d: number,
  r = 0.08,
  mat: THREE.Material,
): THREE.Mesh {
  const shape = new THREE.Shape()
  const hw = w / 2
  const hd = d / 2
  const rr = Math.min(r, hw * 0.45, hd * 0.45)
  shape.moveTo(-hw + rr, -hd)
  shape.lineTo(hw - rr, -hd)
  shape.quadraticCurveTo(hw, -hd, hw, -hd + rr)
  shape.lineTo(hw, hd - rr)
  shape.quadraticCurveTo(hw, hd, hw - rr, hd)
  shape.lineTo(-hw + rr, hd)
  shape.quadraticCurveTo(-hw, hd, -hw, hd - rr)
  shape.lineTo(-hw, -hd + rr)
  shape.quadraticCurveTo(-hw, -hd, -hw + rr, -hd)

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: true,
    bevelThickness: Math.min(0.03, rr * 0.5),
    bevelSize: Math.min(0.03, rr * 0.5),
    bevelSegments: 3,
  })
  geo.rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(geo, mat)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** Oval tin mold shape (classic Filipino Leche Flan llanera) */
export function buildLlaneraTin(scale = 1): THREE.Group {
  const g = new THREE.Group()
  const silver = new THREE.MeshStandardMaterial({
    color: '#d8dce0',
    roughness: 0.34,
    metalness: 0.62,
  })
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.78, 0.48, 36), silver)
  outer.scale.set(1.28, 1, 0.86)
  outer.position.y = 0.24
  g.add(outer)

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.04, 12, 36), silver)
  rim.rotation.x = Math.PI / 2
  rim.scale.set(1.28, 0.86, 1)
  rim.position.y = 0.48
  g.add(rim)

  const innerDark = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.74, 0.42, 32),
    clayMat('#bfc5ca', 0.42, 0.4),
  )
  innerDark.scale.set(1.24, 1, 0.82)
  innerDark.position.y = 0.28
  g.add(innerDark)

  g.scale.setScalar(scale)
  return shadowOn(g)
}

export function buildCeramicPlate(radius = 1.65, tint = '#faf8f3'): THREE.Group {
  const g = new THREE.Group()
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.68, 0),
    new THREE.Vector2(radius * 0.94, 0.14),
    new THREE.Vector2(radius, 0.19),
    new THREE.Vector2(radius * 0.96, 0.22),
    new THREE.Vector2(radius * 0.68, 0.09),
    new THREE.Vector2(0, 0.09),
  ]
  const geo = new THREE.LatheGeometry(pts, 48)
  const mat = new THREE.MeshPhysicalMaterial({
    color: tint,
    map: getClayCream(),
    roughness: 0.42,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
  })
  const plate = new THREE.Mesh(geo, mat)
  g.add(plate)

  // Delicate pastel powder-blue rim stripe
  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.955, 0.014, 10, 48),
    clayMat('#b7ced8', 0.55),
  )
  stripe.rotation.x = Math.PI / 2
  stripe.position.y = 0.205
  g.add(stripe)

  return shadowOn(g)
}

export function buildCeramicBowl(radius = 1.32, height = 0.92, tint = '#f9f7f2', accent = '#9ec0cf'): THREE.Group {
  const g = new THREE.Group()
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.48, 0),
    new THREE.Vector2(radius * 0.55, 0.09),
    new THREE.Vector2(radius * 0.85, height * 0.45),
    new THREE.Vector2(radius, height * 0.96),
    new THREE.Vector2(radius * 0.93, height),
    new THREE.Vector2(radius * 0.78, height * 0.48),
    new THREE.Vector2(radius * 0.44, 0.14),
    new THREE.Vector2(0, 0.14),
  ]
  const geo = new THREE.LatheGeometry(pts, 48)
  const mat = new THREE.MeshPhysicalMaterial({
    color: tint,
    roughness: 0.4,
    clearcoat: 0.28,
    clearcoatRoughness: 0.32,
  })
  g.add(new THREE.Mesh(geo, mat))

  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.965, 0.022, 10, 48),
    clayMat(accent, 0.6),
  )
  stripe.rotation.x = Math.PI / 2
  stripe.position.y = height * 0.85
  g.add(stripe)

  return shadowOn(g)
}

/** Authentic matte terracotta Filipino palayok cooking pot */
export function buildPalayokPot(scale = 1): THREE.Group {
  const g = new THREE.Group()
  const mat = texturedClayMat(getClayTerra(), 0.88)
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.7, 0),
    new THREE.Vector2(1.22, 0.32),
    new THREE.Vector2(1.36, 0.78),
    new THREE.Vector2(1.2, 1.12),
    new THREE.Vector2(1.32, 1.24),
    new THREE.Vector2(1.24, 1.3),
    new THREE.Vector2(1.08, 1.12),
    new THREE.Vector2(1.18, 0.72),
    new THREE.Vector2(0.95, 0.22),
    new THREE.Vector2(0, 0.18),
  ]
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 44), mat))

  // Two cute side lug ears
  const earMat = texturedClayMat(getClayTerra(), 0.86)
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 10, 20), earMat)
    ear.position.set(side * 1.35, 0.94, 0)
    ear.rotation.y = Math.PI / 2
    g.add(ear)
  }

  // Dark cozy inner shadow circle
  const inside = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 0.95, 0.06, 32),
    clayMat('#5b3222', 0.9),
  )
  inside.position.y = 0.24
  g.add(inside)

  g.scale.setScalar(scale)
  return shadowOn(g)
}

/** Cozy white single countertop burner with blue rotary dial (matches Loaf Letters 03-slip-a-note) */
export function buildSingleBurner(): { group: THREE.Group; dial: THREE.Object3D; ring: THREE.Mesh } {
  const g = new THREE.Group()
  const body = makeRoundedBox(3.55, 0.36, 3.0, 0.22, texturedClayMat(getClayCream(), 0.84))
  body.position.y = 0
  g.add(body)

  // Soft pastel blue base feet
  const feetMat = clayMat('#a7c2ce', 0.82)
  for (const [fx, fz] of [
    [-1.4, -1.1],
    [1.4, -1.1],
    [-1.4, 1.1],
    [1.4, 1.1],
  ]) {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16), feetMat)
    foot.position.set(fx, -0.02, fz)
    g.add(foot)
  }

  // Subtle dark burner ring / induction circle
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.08, 1.12, 0.06, 40),
    new THREE.MeshStandardMaterial({
      color: '#484145',
      roughness: 0.72,
      emissive: new THREE.Color('#ff8844'),
      emissiveIntensity: 0,
    }),
  )
  ring.position.y = 0.39
  g.add(ring)

  // Blue rotary dial on front-right
  const dialGroup = new THREE.Group()
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.16, 24), clayMat('#8cb0c0', 0.65))
  knob.rotation.x = Math.PI / 2
  dialGroup.add(knob)
  const tick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.08), clayMat('#f8f6f2', 0.8))
  tick.position.set(0, 0.08, 0.07)
  dialGroup.add(tick)
  dialGroup.position.set(1.18, 0.2, 1.54)
  g.add(dialGroup)

  return { group: shadowOn(g) as THREE.Group, dial: dialGroup, ring }
}

export function buildCuttingBoard(): THREE.Group {
  const g = new THREE.Group()
  const woodMat = texturedClayMat(getWoodTex(), 0.82)
  const board = makeRoundedBox(3.75, 0.24, 2.55, 0.2, woodMat)
  g.add(board)
  // Cute thumb handle cutout illusion
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 20), clayMat('#cfc7d2', 0.9))
  hole.position.set(-1.52, 0.13, 0)
  hole.castShadow = false
  g.add(hole)
  return shadowOn(g)
}

export function buildKnife(): THREE.Group {
  const g = new THREE.Group()
  // Cream handle
  const handle = makeRoundedBox(0.95, 0.16, 0.22, 0.06, clayMat('#f5f1e9', 0.62))
  handle.position.set(0.9, -0.06, 0)
  g.add(handle)
  const ferrule = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.17, 0.23), clayMat('#a6b9c2', 0.55))
  ferrule.position.set(0.4, 0.02, 0)
  g.add(ferrule)
  // Soft rounded steel blade
  const blade = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.42, 0.05),
    new THREE.MeshStandardMaterial({ color: '#e2e5e8', roughness: 0.24, metalness: 0.72 }),
  )
  blade.position.set(-0.42, -0.08, 0)
  g.add(blade)
  return shadowOn(g)
}

export function buildPourBottle(
  label: string,
  liquidColor: string,
  labelBg = '#f7f1e6',
  labelFg = '#4a3327',
): THREE.Group {
  const g = new THREE.Group()
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#fdfbf7',
    roughness: 0.18,
    transmission: 0.45,
    thickness: 0.4,
    transparent: true,
    opacity: 0.72,
  })
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 1.15, 24), glass)
  body.position.y = 0.58
  g.add(body)

  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.39, 0.85, 20),
    glossyMat(liquidColor, 0.2),
  )
  liquid.position.y = 0.46
  g.add(liquid)

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.38, 20), glass)
  neck.position.y = 1.28
  g.add(neck)

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 20), clayMat('#a6b9c2', 0.65))
  cap.position.y = 1.5
  g.add(cap)

  const labelTex = createLabelTexture(label, labelBg, labelFg)
  const labelBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.44, 0.445, 0.5, 24, 1, true, -Math.PI * 0.45, Math.PI * 0.9),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.9 }),
  )
  labelBand.position.y = 0.62
  g.add(labelBand)

  return shadowOn(g)
}

export function buildWoodenSpoon(): THREE.Group {
  const g = new THREE.Group()
  const wood = texturedClayMat(createWoodTexture('#b68456', '#8d5f37'), 0.72)
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 1.55, 14), wood)
  handle.rotation.z = 0.28
  handle.position.set(0.24, 0.82, 0)
  g.add(handle)
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 20, 14), wood)
  bowl.scale.set(1.0, 0.38, 1.32)
  bowl.position.set(0, 0.08, 0)
  g.add(bowl)
  return shadowOn(g)
}

export function buildWhisk(): THREE.Group {
  const g = new THREE.Group()
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.88, 16), clayMat('#8eb2c2', 0.6))
  handle.position.y = 0.92
  g.add(handle)
  const wireMat = new THREE.MeshStandardMaterial({ color: '#cfd5da', metalness: 0.75, roughness: 0.26 })
  for (let i = 0; i < 4; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 22), wireMat)
    loop.scale.set(0.9, 1.5, 1)
    loop.rotation.y = (i * Math.PI) / 4
    loop.position.y = 0.28
    g.add(loop)
  }
  return shadowOn(g)
}

/** Build individual pre-made Filipino garnish 3D meshes */
export function buildGarnishMesh(garnishId: string): THREE.Group {
  const g = new THREE.Group()
  switch (garnishId) {
    case 'rice': {
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
        new THREE.MeshStandardMaterial({ map: getRiceTex(), roughness: 0.92 }),
      )
      dome.scale.set(1, 0.72, 1)
      g.add(dome)
      break
    }
    case 'egg': {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 14), clayMat('#faf6ee', 0.65))
      white.scale.set(0.95, 0.42, 1.25)
      white.position.y = 0.09
      g.add(white)
      const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.18, 18, 12), clayMat('#f2b438', 0.7))
      yolk.scale.set(1, 0.62, 1)
      yolk.position.y = 0.19
      g.add(yolk)
      break
    }
    case 'fried-garlic': {
      const m = clayMat('#d69f50', 0.62)
      for (const [x, z, r] of [
        [0, 0, 0.11],
        [0.14, 0.08, 0.09],
        [-0.12, 0.1, 0.08],
        [0.04, -0.14, 0.09],
        [-0.13, -0.09, 0.075],
      ]) {
        const chip = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, 0.04, 10), m)
        chip.position.set(x, 0.03, z)
        chip.rotation.y = Math.random() * Math.PI
        g.add(chip)
      }
      break
    }
    case 'scallions': {
      const m = clayMat('#5f9c46', 0.65)
      for (const [x, z] of [
        [0, 0],
        [0.16, 0.09],
        [-0.14, 0.08],
        [0.02, -0.16],
      ]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.026, 8, 14), m)
        ring.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.35
        ring.position.set(x, 0.04, z)
        g.add(ring)
      }
      break
    }
    case 'chili':
    case 'chili-green': {
      const col = garnishId === 'chili' ? '#d43a31' : '#659d44'
      const len = garnishId === 'chili' ? 0.42 : 0.68
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-len * 0.5, 0.07, 0),
        new THREE.Vector3(0, 0.11, 0.08),
        new THREE.Vector3(len * 0.5, 0.06, -0.04),
      ])
      const body = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.07, 10, false), glossyMat(col, 0.28))
      g.add(body)
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.14, 8), clayMat('#4f7337', 0.8))
      stem.position.set(-len * 0.52, 0.11, 0)
      stem.rotation.z = 1.15
      g.add(stem)
      break
    }
    case 'bay-leaf':
    case 'mint': {
      const col = garnishId === 'bay-leaf' ? '#5f7e4b' : '#58a352'
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 10), clayMat(col, 0.72))
      leaf.scale.set(0.58, 0.1, 1.35)
      leaf.position.y = 0.04
      leaf.rotation.z = 0.12
      g.add(leaf)
      break
    }
    case 'calamansi': {
      const wrap = new THREE.Group()
      const rind = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 20, 14, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
        clayMat('#6c9937', 0.54),
      )
      rind.position.y = 0.22
      wrap.add(rind)
      const face = new THREE.Mesh(new THREE.CircleGeometry(0.232, 20), clayMat('#f3da62', 0.44))
      face.rotation.x = -Math.PI / 2
      face.position.y = 0.232
      wrap.add(face)
      // Tilt slightly so both the bright green rind and sunny citrus face show clearly
      wrap.rotation.x = 0.42
      wrap.position.y = 0.04
      g.add(wrap)
      break
    }
    case 'kangkong': {
      const stemMat = clayMat('#72a858', 0.75)
      const leafMat = clayMat('#47863d', 0.7)
      for (let i = 0; i < 3; i++) {
        const ang = (i - 1) * 0.5
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), leafMat)
        l.scale.set(0.65, 0.12, 1.4)
        l.position.set(Math.sin(ang) * 0.18, 0.06 + i * 0.02, Math.cos(ang) * 0.08 - 0.08)
        l.rotation.y = ang
        g.add(l)
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.48, 8), stemMat)
      stem.rotation.x = Math.PI / 2
      stem.position.set(0, 0.05, 0.16)
      g.add(stem)
      break
    }
    case 'shrimp': {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.22, 0.08, -0.06),
        new THREE.Vector3(-0.08, 0.14, 0.16),
        new THREE.Vector3(0.16, 0.12, 0.08),
        new THREE.Vector3(0.18, 0.07, -0.14),
      ])
      const body = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.105, 12, false), glossyMat('#eb7e61', 0.35))
      g.add(body)
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.18, 10), clayMat('#de6147', 0.5))
      tail.position.set(0.19, 0.07, -0.22)
      tail.rotation.x = -Math.PI / 2
      g.add(tail)
      break
    }
    case 'tomato': {
      const w = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI, 0, Math.PI * 0.6), glossyMat('#dc4e42', 0.3))
      w.scale.set(1.15, 0.72, 0.68)
      w.rotation.z = Math.PI * 0.12
      w.position.y = 0.09
      g.add(w)
      break
    }
    case 'radish': {
      const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.09, 22), clayMat('#f7f3ec', 0.55))
      slice.position.y = 0.05
      g.add(slice)
      break
    }
    case 'caramel-drip': {
      const puddle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.04, 20), glossyMat('#a65014', 0.12))
      puddle.scale.set(1.25, 1, 0.9)
      puddle.position.y = 0.02
      g.add(puddle)
      break
    }
    case 'langka': {
      const m = glossyMat('#f2be42', 0.35)
      for (let i = 0; i < 3; i++) {
        const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.22, 6, 10), m)
        s.rotation.z = Math.PI / 2
        s.rotation.y = (i - 1) * 0.45
        s.position.set((i - 1) * 0.09, 0.06, i * 0.04)
        g.add(s)
      }
      break
    }
    case 'macapuno': {
      const m = glossyMat('#fbf8f1', 0.3)
      for (let i = 0; i < 3; i++) {
        const c = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.036, 8, 16, Math.PI * 1.4), m)
        c.rotation.x = Math.PI / 2
        c.rotation.z = i * 1.2
        c.position.set((i - 1) * 0.1, 0.05, (i % 2) * 0.08)
        g.add(c)
      }
      break
    }
    case 'ube-dollop': {
      const m = clayMat('#946cb8', 0.72)
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 12), m)
      base.scale.set(1, 0.68, 1)
      base.position.y = 0.12
      g.add(base)
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 16), m)
      top.position.y = 0.28
      g.add(top)
      break
    }
    case 'cherry': {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 16), glossyMat('#d43944', 0.12))
      berry.position.y = 0.16
      g.add(berry)
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.32, 8), clayMat('#5b843e', 0.8))
      stem.position.set(0.05, 0.38, 0)
      stem.rotation.z = -0.35
      g.add(stem)
      break
    }
    case 'gold-sprinkle': {
      const m = glossyMat('#f6cf4d', 0.22, 0.3)
      for (const [x, z] of [
        [0, 0],
        [0.16, 0.1],
        [-0.15, 0.08],
        [0.06, -0.15],
      ]) {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), m)
        star.scale.set(1, 0.55, 1)
        star.position.set(x, 0.05, z)
        g.add(star)
      }
      break
    }
    default: {
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), clayMat('#f2c14e')))
    }
  }
  return shadowOn(g)
}

export interface BuiltDish {
  group: THREE.Group
  /** Ordered parts removed one by one when the recipient eats */
  biteParts: THREE.Object3D[]
  /** Optional liquid surface that lowers on spoonfuls (Sinigang) */
  liquidMesh?: THREE.Mesh
  /** Main garnish attachment plane height */
  surfaceY: number
  /** Safe garnish drop radius */
  maxRadius: number
}

/**
 * Build the complete hero 3D dish for Plating, Sharing Preview, Hub Counter,
 * and Recipient Eat-Bite-By-Bite mode!
 */
export function buildFinishedDish(dishId: DishId, variantId: string, scale = 1): BuiltDish {
  const group = new THREE.Group()
  const biteParts: THREE.Object3D[] = []
  let liquidMesh: THREE.Mesh | undefined
  let surfaceY = 0.26
  let maxRadius = 1.15

  if (dishId === 'adobo') {
    const plate = buildCeramicPlate(1.75, '#faf7f1')
    group.add(plate)

    // Glossy savory adobo sauce pool
    const sauceColor = variantId === 'spicy' ? '#b87645' : variantId === 'pork' ? '#4d2311' : '#653118'
    const sauce = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.12, 0.055, 36),
      glossyMat(sauceColor, 0.16),
    )
    sauce.position.y = 0.125
    group.add(sauce)

    // Plump steamed rice dome tucked gently to the upper-left
    const rice = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 30, 18, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new THREE.MeshStandardMaterial({ map: getRiceTex(), roughness: 0.92 }),
    )
    rice.scale.set(1, 0.72, 1)
    rice.position.set(-0.56, 0.12, -0.35)
    group.add(rice)

    // Adobo meat pieces (drumsticks or pork belly cubes)
    const meatColor = variantId === 'pork' ? '#7a3e21' : variantId === 'spicy' ? '#bf7240' : '#9c592f'
    const meatMat = glossyMat(meatColor, 0.28)
    const positions = [
      [0.42, 0.34, 0.28],
      [0.62, 0.32, -0.34],
      [-0.12, 0.33, 0.62],
      [0.08, 0.42, -0.02],
    ]
    positions.forEach(([x, y, z], idx) => {
      const piece = new THREE.Group()
      if (variantId === 'pork') {
        const belly = makeRoundedBox(0.62, 0.34, 0.5, 0.1, meatMat)
        belly.position.set(-0.02, -0.1, 0)
        piece.add(belly)
        // Tender fat strip on top
        const cap = makeRoundedBox(0.6, 0.1, 0.48, 0.05, glossyMat('#d8a675', 0.26))
        cap.position.set(-0.02, 0.2, 0)
        piece.add(cap)
      } else {
        const meat = new THREE.Mesh(new THREE.SphereGeometry(0.35, 22, 16), meatMat)
        meat.scale.set(1.32, 0.78, 0.9)
        piece.add(meat)
        // Bone tip on two chicken pieces
        if (idx < 2) {
          const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.36, 12), clayMat('#f1eadc', 0.85))
          bone.rotation.z = Math.PI / 2
          bone.position.set(0.42, 0.02, 0)
          piece.add(bone)
        }
      }
      piece.position.set(x, y, z)
      piece.rotation.y = idx * 1.1 + 0.4
      group.add(piece)
      biteParts.push(piece)
    })

    // Classic halved boiled egg
    const egg = buildGarnishMesh('egg')
    egg.scale.setScalar(1.05)
    egg.position.set(-0.55, 0.13, 0.48)
    group.add(egg)
    biteParts.push(egg)

    // Couple bay leaves & toasted garlic accents
    const leaf = buildGarnishMesh('bay-leaf')
    leaf.position.set(0.3, 0.56, -0.1)
    leaf.rotation.y = 0.8
    group.add(leaf)

    surfaceY = 0.22
    maxRadius = 1.28
  } else if (dishId === 'sinigang') {
    const bowl = buildCeramicBowl(1.48, 1.02, '#faf8f3', '#9dbec9')
    group.add(bowl)

    const brothBase = variantId === 'calamansi' ? '#d4b44a' : '#d59a4f'
    const brothRim = variantId === 'calamansi' ? '#b09131' : '#b27433'
    const brothMat = new THREE.MeshPhysicalMaterial({
      map: createBrothTexture(brothBase, brothRim),
      roughness: 0.18,
      clearcoat: 0.65,
      transparent: true,
      opacity: 0.94,
    })
    const broth = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.08, 0.14, 42), brothMat)
    broth.position.y = 0.78
    group.add(broth)
    liquidMesh = broth

    // Floating veggies & protein (each becomes a cozy spoonful!)
    const pork1 = makeRoundedBox(0.56, 0.26, 0.42, 0.1, clayMat(variantId === 'hipon' ? '#eb7e61' : '#c98862', 0.46))
    pork1.position.set(-0.28, 0.72, 0.08)
    pork1.rotation.y = 0.5
    group.add(pork1)
    biteParts.push(pork1)

    const radish = buildGarnishMesh('radish')
    radish.scale.setScalar(1.25)
    radish.position.set(0.42, 0.82, -0.25)
    group.add(radish)
    biteParts.push(radish)

    const tomato = buildGarnishMesh('tomato')
    tomato.scale.setScalar(1.2)
    tomato.position.set(-0.46, 0.82, -0.36)
    group.add(tomato)
    biteParts.push(tomato)

    const kangkong = buildGarnishMesh('kangkong')
    kangkong.scale.setScalar(1.25)
    kangkong.position.set(0.26, 0.82, 0.34)
    group.add(kangkong)
    biteParts.push(kangkong)

    const heroTop = buildGarnishMesh(variantId === 'hipon' ? 'shrimp' : 'chili-green')
    heroTop.scale.setScalar(1.18)
    heroTop.position.set(-0.08, 0.84, 0.46)
    group.add(heroTop)
    biteParts.push(heroTop)

    surfaceY = 0.86
    maxRadius = 1.02
  } else {
    // Leche Flan on scalloped porcelain plate!
    const plate = buildCeramicPlate(1.78, '#faf8f3')
    group.add(plate)

    const isUbe = variantId === 'ube'
    const custardCol = variantId === 'calamansi' ? '#f5d75c' : '#f2c14c'

    // Glossy amber caramel pool beneath the flan
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(1.32, 1.38, 0.04, 40),
      glossyMat(isUbe ? '#8a402e' : '#a85116', 0.1),
    )
    pool.scale.set(1.22, 1, 0.88)
    pool.position.y = 0.12
    group.add(pool)

    // 5 plump oval wedges so recipients can literally eat the flan slice by slice!
    const wedgeCount = 5
    for (let i = 0; i < wedgeCount; i++) {
      const start = (i / wedgeCount) * Math.PI * 2
      const seg = (Math.PI * 2) / wedgeCount
      const wedgeGroup = new THREE.Group()

      const bodyGeo = new THREE.CylinderGeometry(0.95, 1.08, 0.54, 14, 1, false, start, seg)
      const body = new THREE.Mesh(bodyGeo, glossyMat(custardCol, 0.24))
      body.position.y = 0.39
      wedgeGroup.add(body)

      // Optional soft ube halaya bottom layer
      if (isUbe) {
        const ubeGeo = new THREE.CylinderGeometry(1.06, 1.1, 0.22, 14, 1, false, start, seg)
        const ube = new THREE.Mesh(ubeGeo, clayMat('#926ab5', 0.56))
        ube.position.y = 0.22
        wedgeGroup.add(ube)
      }

      // Glossy caramel crown cap
      const topGeo = new THREE.CylinderGeometry(0.96, 0.96, 0.08, 14, 1, false, start, seg)
      const top = new THREE.Mesh(
        topGeo,
        new THREE.MeshPhysicalMaterial({
          map: createFlanCaramelTopTexture(isUbe),
          roughness: 0.1,
          clearcoat: 0.9,
          clearcoatRoughness: 0.08,
        }),
      )
      top.position.y = 0.67
      wedgeGroup.add(top)

      // Oval llanera proportions
      wedgeGroup.scale.set(1.24, 1, 0.82)
      group.add(wedgeGroup)
      biteParts.push(wedgeGroup)
    }

    surfaceY = 0.72
    maxRadius = 1.05
  }

  group.scale.setScalar(scale)
  return { group: shadowOn(group) as THREE.Group, biteParts, liquidMesh, surfaceY, maxRadius }
}

export interface KitchenHubRefs {
  group: THREE.Group
  dishTargets: Record<DishId, THREE.Object3D>
  kettleSpoutPos: THREE.Vector3
}

/**
 * Full miniature kitchen diorama home hub mirroring Loaf Letters'
 * `01-your-tiny-kitchen.png`: pastel blue retro stove, white fridge,
 * tiled backsplash, wooden floating shelf, blonde wood counter with
 * Adobo, Sinigang & Leche Flan waiting to be cooked!
 */
export function buildKitchenHub(): KitchenHubRefs {
  const g = new THREE.Group()

  // Warm cream upper wall
  const wallMat = clayMat('#f8f6f2', 0.96)
  const upperWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), wallMat)
  upperWall.position.set(0, 3.2, -3.6)
  upperWall.receiveShadow = true
  g.add(upperWall)

  // Square white tiled backsplash
  const tile = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 3.4),
    new THREE.MeshStandardMaterial({ map: getTileTex(), roughness: 0.68 }),
  )
  tile.position.set(0, 0.8, -3.55)
  tile.receiveShadow = true
  g.add(tile)

  // Matte white retro refrigerator (left edge, just like Loaf Letters!)
  const fridge = makeRoundedBox(2.05, 5.1, 1.9, 0.28, texturedClayMat(getClayCream(), 0.76))
  fridge.position.set(-3.15, -1.0, -2.1)
  g.add(fridge)
  // Door seam
  const seam = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.04, 0.05), clayMat('#d4cfd6', 0.9))
  seam.position.set(-3.15, 2.05, -1.12)
  g.add(seam)
  // Vertical handles
  const hMat = clayMat('#bfc2c7', 0.52, 0.2)
  const h1 = makeRoundedBox(0.11, 0.9, 0.14, 0.04, hMat)
  h1.position.set(-2.42, 2.45, -1.04)
  g.add(h1)
  const h2 = makeRoundedBox(0.11, 1.35, 0.14, 0.04, hMat)
  h2.position.set(-2.42, 0.35, -1.04)
  g.add(h2)

  // Retro pastel powder-blue gas stove (center back!)
  const stoveMat = texturedClayMat(getClayBlue(), 0.78)
  const stove = makeRoundedBox(3.1, 2.05, 2.1, 0.12, stoveMat)
  stove.position.set(0.05, -0.95, -2.1)
  g.add(stove)
  // Back splash guard
  const backGuard = makeRoundedBox(3.1, 0.48, 0.24, 0.06, stoveMat)
  backGuard.position.set(0.05, 1.1, -3.02)
  g.add(backGuard)
  // Four cute round white dials on the front
  for (let i = 0; i < 4; i++) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.12, 18), clayMat('#f8f6f2', 0.6))
    dial.rotation.x = Math.PI / 2
    dial.position.set(-0.92 + i * 0.64, 0.68, -0.96)
    g.add(dial)
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.04), clayMat('#7696a5'))
    tick.position.set(-0.92 + i * 0.64, 0.72, -0.89)
    g.add(tick)
  }
  // Burner grates
  for (const [bx, bz] of [
    [-0.72, -2.05],
    [0.82, -2.05],
  ]) {
    const grate = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 8, 22), clayMat('#464246', 0.72))
    grate.rotation.x = Math.PI / 2
    grate.position.set(bx, 1.14, bz)
    g.add(grate)
  }

  // Cute white gooseneck kettle on left burner
  const kettle = new THREE.Group()
  const kBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 22, 16), clayMat('#faf8f3', 0.45))
  kBody.scale.set(1, 0.88, 1)
  kBody.position.y = 0.28
  kettle.add(kBody)
  const kLid = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 16), clayMat('#faf8f3', 0.45))
  kLid.position.y = 0.62
  kettle.add(kLid)
  const kKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), clayMat('#8b5b3e', 0.75))
  kKnob.position.y = 0.7
  kettle.add(kKnob)
  const kHandle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16, Math.PI), clayMat('#8b5b3e', 0.75))
  kHandle.position.set(-0.26, 0.36, 0)
  kHandle.rotation.z = Math.PI / 2
  kettle.add(kHandle)
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.22, 0),
    new THREE.Vector3(0.54, 0.36, 0),
    new THREE.Vector3(0.58, 0.64, 0),
    new THREE.Vector3(0.7, 0.72, 0),
  ])
  kettle.add(new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 12, 0.036, 8, false), clayMat('#faf8f3', 0.45)))
  kettle.position.set(-0.72, 1.14, -2.05)
  g.add(kettle)

  // Matte terracotta palayok pot simmering on right burner!
  const stovePot = buildPalayokPot(0.36)
  stovePot.position.set(0.82, 1.13, -2.05)
  g.add(stovePot)

  // Floating blonde wood shelf upper right with warm slate ceramic pot & lid
  const shelf = makeRoundedBox(1.85, 0.14, 0.85, 0.04, texturedClayMat(getWoodTex(), 0.8))
  shelf.position.set(2.55, 2.35, -3.1)
  g.add(shelf)
  const shelfPot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.33, 0.52, 22), clayMat('#6e6a70', 0.62))
  shelfPot.position.set(2.38, 2.75, -3.1)
  g.add(shelfPot)
  const shelfLid = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.07, 22), clayMat('#928e95', 0.55))
  shelfLid.position.set(2.38, 3.03, -3.1)
  g.add(shelfLid)
  const shelfKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), clayMat('#c9956b', 0.7))
  shelfKnob.position.set(2.38, 3.1, -3.1)
  g.add(shelfKnob)

  // Side counter block flanking stove with subtle drawer line & knob
  const sideCounter = makeRoundedBox(1.8, 1.9, 1.9, 0.08, clayMat('#f3f1ed', 0.86))
  sideCounter.position.set(2.55, -0.95, -2.1)
  g.add(sideCounter)
  const sideTop = makeRoundedBox(1.88, 0.12, 1.96, 0.04, texturedClayMat(getWoodTex(), 0.82))
  sideTop.position.set(2.55, 0.98, -2.1)
  g.add(sideTop)
  const sideKnob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), clayMat('#98b4c0', 0.6))
  sideKnob.position.set(2.22, 0.62, -1.12)
  g.add(sideKnob)

  // Foreground blonde wood kitchen countertop island!
  const counterTop = makeRoundedBox(6.8, 0.24, 2.4, 0.1, texturedClayMat(getWoodTex(), 0.82))
  counterTop.position.set(0, -0.18, 1.15)
  g.add(counterTop)
  const counterBase = makeRoundedBox(6.5, 1.65, 2.1, 0.08, clayMat('#f4f2ee', 0.88))
  counterBase.position.set(0, -1.85, 1.15)
  g.add(counterBase)

  // Three clickable hero dishes displayed on the wooden counter!
  const adoboBuilt = buildFinishedDish('adobo', 'chicken', 0.48)
  adoboBuilt.group.position.set(-1.58, 0.06, 1.18)
  adoboBuilt.group.userData.dishId = 'adobo'
  g.add(adoboBuilt.group)

  const sinigangBuilt = buildFinishedDish('sinigang', 'baboy', 0.52)
  sinigangBuilt.group.position.set(0, 0.06, 1.05)
  sinigangBuilt.group.userData.dishId = 'sinigang'
  g.add(sinigangBuilt.group)

  const flanBuilt = buildFinishedDish('leche-flan', 'classic', 0.48)
  flanBuilt.group.position.set(1.58, 0.06, 1.2)
  flanBuilt.group.userData.dishId = 'leche-flan'
  g.add(flanBuilt.group)

  return {
    group: shadowOn(g) as THREE.Group,
    dishTargets: {
      adobo: adoboBuilt.group,
      sinigang: sinigangBuilt.group,
      'leche-flan': flanBuilt.group,
    },
    kettleSpoutPos: new THREE.Vector3(-0.02, 1.9, -2.05),
  }
}
