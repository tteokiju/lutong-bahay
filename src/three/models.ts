import * as THREE from 'three'
import type { DishId } from '../types'
import {
  createAdoboSkinTexture,
  createBrothTexture,
  createCalamansiFaceTexture,
  createFlanCaramelTopTexture,
  createLabelTexture,
  createNoiseBumpTexture,
  createRadishFaceTexture,
  createRiceTexture,
  createSinigangPacketTexture,
  createSpeckleTexture,
  createTileBacksplashTexture,
  createTomatoFaceTexture,
  createWoodBumpTexture,
  createWoodTexture,
} from './textures'

// Cached shared procedural textures & bump maps for crisp performance
const cache = {
  clayWhite: null as THREE.Texture | null,
  clayBlue: null as THREE.Texture | null,
  clayTerra: null as THREE.Texture | null,
  noiseBump: null as THREE.Texture | null,
  wood: null as THREE.Texture | null,
  woodBump: null as THREE.Texture | null,
  tile: null as { map: THREE.Texture; bumpMap: THREE.Texture } | null,
  rice: null as { map: THREE.Texture; bumpMap: THREE.Texture } | null,
  calamansiFace: null as THREE.Texture | null,
  tomatoFace: null as THREE.Texture | null,
  radishFace: null as THREE.Texture | null,
  sinigangPacket: null as THREE.Texture | null,
  adoboSkin: new Map<string, THREE.Texture>(),
}

function getClayWhite() {
  if (!cache.clayWhite) cache.clayWhite = createSpeckleTexture('#f9f8f6', 540, 0.055)
  return cache.clayWhite
}
function getClayBlue() {
  if (!cache.clayBlue) cache.clayBlue = createSpeckleTexture('#9eb8c7', 460, 0.058)
  return cache.clayBlue
}
function getClayTerra() {
  if (!cache.clayTerra) cache.clayTerra = createSpeckleTexture('#c77a4b', 620, 0.095)
  return cache.clayTerra
}
function getNoiseBump() {
  if (!cache.noiseBump) cache.noiseBump = createNoiseBumpTexture(110)
  return cache.noiseBump
}
export function getWoodTex() {
  if (!cache.wood) cache.wood = createWoodTexture('#e8dac6', '#c2a483')
  return cache.wood
}
function getWoodBump() {
  if (!cache.woodBump) cache.woodBump = createWoodBumpTexture()
  return cache.woodBump
}
function getTilePair() {
  if (!cache.tile) cache.tile = createTileBacksplashTexture()
  return cache.tile
}
function getRicePair() {
  if (!cache.rice) cache.rice = createRiceTexture()
  return cache.rice
}
function getCalamansiFace() {
  if (!cache.calamansiFace) cache.calamansiFace = createCalamansiFaceTexture()
  return cache.calamansiFace
}
function getTomatoFace() {
  if (!cache.tomatoFace) cache.tomatoFace = createTomatoFaceTexture()
  return cache.tomatoFace
}
function getRadishFace() {
  if (!cache.radishFace) cache.radishFace = createRadishFaceTexture()
  return cache.radishFace
}
function getSinigangPacketTex() {
  if (!cache.sinigangPacket) cache.sinigangPacket = createSinigangPacketTexture()
  return cache.sinigangPacket
}
function getAdoboSkin(hex: string) {
  let tex = cache.adoboSkin.get(hex)
  if (!tex) {
    tex = createAdoboSkinTexture(hex)
    cache.adoboSkin.set(hex, tex)
  }
  return tex
}

export function clayMat(color: string | number, roughness = 0.84, metalness = 0.02) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    bumpMap: getNoiseBump(),
    bumpScale: 0.008,
  })
}

export function texturedClayMat(map: THREE.Texture, roughness = 0.84, bumpScale = 0.015) {
  return new THREE.MeshStandardMaterial({
    map,
    bumpMap: getNoiseBump(),
    bumpScale,
    roughness,
    metalness: 0.02,
  })
}

export function glossyMat(color: string | number, roughness = 0.16, metalness = 0.04) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 0.78,
    clearcoatRoughness: 0.12,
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
    bevelThickness: Math.min(0.032, rr * 0.5),
    bevelSize: Math.min(0.032, rr * 0.5),
    bevelSegments: 4,
  })
  geo.rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(geo, mat)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

/** Realistic brushed aluminum oval Filipino llanera mold */
export function buildLlaneraTin(scale = 1): THREE.Group {
  const g = new THREE.Group()
  const silver = new THREE.MeshStandardMaterial({
    color: '#d9dee3',
    roughness: 0.3,
    metalness: 0.72,
    bumpMap: getNoiseBump(),
    bumpScale: 0.005,
  })
  const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.78, 0.52, 42), silver)
  outer.scale.set(1.28, 1, 0.86)
  outer.position.y = 0.26
  g.add(outer)

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.96, 0.045, 14, 42), silver)
  rim.rotation.x = Math.PI / 2
  rim.scale.set(1.28, 0.86, 1)
  rim.position.y = 0.52
  g.add(rim)

  const innerDark = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.72, 0.44, 36),
    new THREE.MeshStandardMaterial({ color: '#aeb6be', roughness: 0.42, metalness: 0.55 }),
  )
  innerDark.scale.set(1.24, 1, 0.82)
  innerDark.position.y = 0.3
  g.add(innerDark)

  g.scale.setScalar(scale)
  return shadowOn(g)
}

export function buildCeramicPlate(radius = 1.65, tint = '#ffffff'): THREE.Group {
  const g = new THREE.Group()
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.62, 0),
    new THREE.Vector2(radius * 0.66, 0.04),
    new THREE.Vector2(radius * 0.92, 0.14),
    new THREE.Vector2(radius, 0.2),
    new THREE.Vector2(radius * 0.96, 0.235),
    new THREE.Vector2(radius * 0.68, 0.105),
    new THREE.Vector2(0, 0.105),
  ]
  const mat = new THREE.MeshPhysicalMaterial({
    color: tint,
    map: getClayWhite(),
    roughness: 0.36,
    clearcoat: 0.38,
    clearcoatRoughness: 0.26,
  })
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 56), mat))

  // Muted blue hairline rim + warm muted orange inner accent ring
  const blueRim = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.962, 0.014, 10, 56),
    clayMat('#86a5b8', 0.45),
  )
  blueRim.rotation.x = Math.PI / 2
  blueRim.position.y = 0.22
  g.add(blueRim)

  const orangeRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.72, 0.008, 8, 48),
    clayMat('#d48d5d', 0.5),
  )
  orangeRing.rotation.x = Math.PI / 2
  orangeRing.position.y = 0.115
  g.add(orangeRing)

  return shadowOn(g)
}

export function buildCeramicBowl(
  radius = 1.32,
  height = 0.95,
  tint = '#ffffff',
  accent = '#8ba8ba',
): THREE.Group {
  const g = new THREE.Group()
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 0.44, 0),
    new THREE.Vector2(radius * 0.5, 0.1),
    new THREE.Vector2(radius * 0.84, height * 0.44),
    new THREE.Vector2(radius, height * 0.96),
    new THREE.Vector2(radius * 0.935, height),
    new THREE.Vector2(radius * 0.78, height * 0.48),
    new THREE.Vector2(radius * 0.42, 0.14),
    new THREE.Vector2(0, 0.14),
  ]
  const mat = new THREE.MeshPhysicalMaterial({
    color: tint,
    map: getClayWhite(),
    roughness: 0.34,
    clearcoat: 0.4,
    clearcoatRoughness: 0.24,
  })
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 56), mat))

  const stripe = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.965, 0.024, 10, 56),
    clayMat(accent, 0.5),
  )
  stripe.rotation.x = Math.PI / 2
  stripe.position.y = height * 0.86
  g.add(stripe)

  const band2 = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.88, 0.012, 8, 52),
    clayMat('#d48d5d', 0.52),
  )
  band2.rotation.x = Math.PI / 2
  band2.position.y = height * 0.62
  g.add(band2)

  return shadowOn(g)
}

/** Realistic terracotta Filipino palayok clay pot with soot-warmed lower base */
export function buildPalayokPot(scale = 1): THREE.Group {
  const g = new THREE.Group()
  const mat = texturedClayMat(getClayTerra(), 0.84, 0.026)
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.66, 0),
    new THREE.Vector2(1.22, 0.32),
    new THREE.Vector2(1.38, 0.78),
    new THREE.Vector2(1.22, 1.12),
    new THREE.Vector2(1.36, 1.26),
    new THREE.Vector2(1.28, 1.32),
    new THREE.Vector2(1.1, 1.12),
    new THREE.Vector2(1.2, 0.72),
    new THREE.Vector2(0.95, 0.22),
    new THREE.Vector2(0, 0.18),
  ]
  g.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 52), mat))

  // Subtle kiln-fired rim band
  const rimBand = new THREE.Mesh(
    new THREE.TorusGeometry(1.31, 0.055, 12, 48),
    clayMat('#ab5f36', 0.82),
  )
  rimBand.rotation.x = Math.PI / 2
  rimBand.position.y = 1.25
  g.add(rimBand)

  // Curved lug ears
  const earMat = texturedClayMat(getClayTerra(), 0.85, 0.022)
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.09, 12, 24), earMat)
    ear.position.set(side * 1.37, 0.94, 0)
    ear.rotation.y = Math.PI / 2
    g.add(ear)
  }

  const inside = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 0.95, 0.08, 36),
    clayMat('#4d2b1d', 0.92),
  )
  inside.position.y = 0.24
  g.add(inside)

  g.scale.setScalar(scale)
  return shadowOn(g)
}

export function buildSingleBurner(): { group: THREE.Group; dial: THREE.Object3D; ring: THREE.Mesh } {
  const g = new THREE.Group()
  const body = makeRoundedBox(3.6, 0.38, 3.05, 0.22, texturedClayMat(getClayWhite(), 0.78, 0.008))
  body.position.y = 0
  g.add(body)

  // Subtle muted-blue trim skirt
  const trim = makeRoundedBox(3.62, 0.07, 3.07, 0.2, clayMat('#a9c3d2', 0.65))
  trim.position.y = 0.02
  g.add(trim)

  const feetMat = clayMat('#7c9cb0', 0.72)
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

  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 1.14, 0.06, 44),
    new THREE.MeshStandardMaterial({
      color: '#464d54',
      roughness: 0.66,
      emissive: new THREE.Color('#de7d42'),
      emissiveIntensity: 0,
    }),
  )
  ring.position.y = 0.41
  g.add(ring)

  // Recessed blue rotary dial placed clearly on the front face
  const dialGroup = new THREE.Group()
  const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.06, 28), clayMat('#e4e8ec', 0.6))
  bezel.rotation.x = Math.PI / 2
  dialGroup.add(bezel)
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.16, 28), clayMat('#7c9cb0', 0.55))
  knob.rotation.x = Math.PI / 2
  knob.position.z = 0.05
  dialGroup.add(knob)
  const tick = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.08), clayMat('#ffffff', 0.8))
  tick.position.set(0, 0.08, 0.11)
  dialGroup.add(tick)
  dialGroup.position.set(1.1, 0.2, 1.56)
  g.add(dialGroup)

  return { group: shadowOn(g) as THREE.Group, dial: dialGroup, ring }
}

export function buildCuttingBoard(): THREE.Group {
  const g = new THREE.Group()
  const woodMat = new THREE.MeshStandardMaterial({
    map: getWoodTex(),
    bumpMap: getWoodBump(),
    bumpScale: 0.022,
    roughness: 0.78,
  })
  const board = makeRoundedBox(3.85, 0.24, 2.6, 0.2, woodMat)
  g.add(board)

  // Recessed juice groove around perimeter
  const grooveMat = clayMat('#be9f7e', 0.9)
  for (const [x, z, w, d] of [
    [0, -1.04, 3.1, 0.05],
    [0, 1.04, 3.1, 0.05],
    [-1.52, 0, 0.05, 2.1],
    [1.52, 0, 0.05, 2.1],
  ]) {
    const gr = new THREE.Mesh(new THREE.BoxGeometry(w, 0.015, d), grooveMat)
    gr.position.set(x, 0.275, z)
    g.add(gr)
  }

  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.28, 22), clayMat('#cfd6dc', 0.9))
  hole.position.set(-1.62, 0.14, 0)
  hole.castShadow = false
  g.add(hole)
  return shadowOn(g)
}

/** Realistic sculpted chef's knife with curved belly blade, bolster & riveted handle */
export function buildKnife(): THREE.Group {
  const g = new THREE.Group()
  const handle = makeRoundedBox(1.0, 0.17, 0.23, 0.06, clayMat('#b87849', 0.58))
  handle.position.set(0.92, -0.06, 0)
  g.add(handle)
  // 2 little steel rivets
  const rivetMat = new THREE.MeshStandardMaterial({ color: '#d8dde2', metalness: 0.8, roughness: 0.2 })
  for (const rx of [0.72, 1.15]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.25, 10), rivetMat)
    r.rotation.x = Math.PI / 2
    r.position.set(rx, 0.04, 0)
    g.add(r)
  }
  const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.24), rivetMat)
  bolster.position.set(0.38, 0.03, 0)
  g.add(bolster)

  // Curved chef's blade shape
  const shape = new THREE.Shape()
  shape.moveTo(-1.18, 0.16)
  shape.lineTo(0.34, 0.16)
  shape.lineTo(0.34, -0.26)
  shape.quadraticCurveTo(-0.4, -0.28, -1.18, 0.16)
  const bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 })
  const blade = new THREE.Mesh(
    bladeGeo,
    new THREE.MeshStandardMaterial({ color: '#e6eaee', roughness: 0.2, metalness: 0.82 }),
  )
  blade.position.set(0, -0.02, -0.02)
  g.add(blade)
  return shadowOn(g)
}

/** Realistic sculpted garlic clove (pointed tip + ribbed rounded bulb) */
export function buildGarlicClove(): THREE.Group {
  const g = new THREE.Group()
  const mat = clayMat('#f4ead6', 0.62)
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.16, 0.02),
    new THREE.Vector2(0.24, 0.14),
    new THREE.Vector2(0.18, 0.28),
    new THREE.Vector2(0.06, 0.39),
    new THREE.Vector2(0, 0.43),
  ]
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mat)
  body.scale.set(1.12, 1.0, 0.84)
  g.add(body)
  // Papery root end dot
  const root = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.05, 12), clayMat('#c5a988', 0.88))
  root.position.y = 0.01
  g.add(root)
  return shadowOn(g)
}

export interface BuiltBottle {
  group: THREE.Group
  /** Exact world-space pouring anchor placed right at the bottle opening! */
  mouth: THREE.Object3D
  /** Internal liquid cylinder whose scale.y drains during pouring */
  liquid: THREE.Mesh
}

/** Realistic glass pouring bottle with explicit `mouth` anchor for pinpoint stream physics */
export function buildPourBottle(
  label: string,
  liquidColor: string,
  labelBg = '#fbf8f2',
  labelFg = '#3c4752',
): BuiltBottle {
  const g = new THREE.Group()
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.14,
    transmission: 0.5,
    thickness: 0.35,
    transparent: true,
    opacity: 0.62,
  })
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 1.15, 28), glass)
  body.position.y = 0.58
  g.add(body)

  // Molded shoulder
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), glass)
  shoulder.scale.set(1, 0.65, 1)
  shoulder.position.y = 1.14
  g.add(shoulder)

  const liquid = new THREE.Mesh(
    new THREE.CylinderGeometry(0.36, 0.39, 0.86, 24),
    glossyMat(liquidColor, 0.16),
  )
  // Pivot from bottom so draining scales down cleanly toward base
  liquid.geometry.translate(0, 0.43, 0)
  liquid.position.y = 0.07
  g.add(liquid)

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.2, 0.42, 22), glass)
  neck.position.y = 1.44
  g.add(neck)

  // Pour spout collar ring
  const lip = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.028, 10, 22), clayMat('#8ba8ba', 0.45))
  lip.rotation.x = Math.PI / 2
  lip.position.y = 1.65
  g.add(lip)

  // Exact mouth opening anchor right at the lip center!
  const mouth = new THREE.Object3D()
  mouth.position.set(0, 1.66, 0)
  g.add(mouth)

  const labelTex = createLabelTexture(label, labelBg, labelFg)
  const labelBand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.442, 0.446, 0.54, 28, 1, true, -Math.PI * 0.48, Math.PI * 0.96),
    new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.92 }),
  )
  labelBand.position.y = 0.62
  g.add(labelBand)

  shadowOn(g)
  return { group: g, mouth, liquid }
}

export function buildWoodenSpoon(): THREE.Group {
  const g = new THREE.Group()
  const wood = new THREE.MeshStandardMaterial({
    map: createWoodTexture('#b88352', '#87572f'),
    bumpMap: getWoodBump(),
    bumpScale: 0.016,
    roughness: 0.68,
  })
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 1.48, 16), wood)
  handle.rotation.z = 0.3
  handle.position.set(0.24, 0.78, 0)
  g.add(handle)
  // Carved spoon head
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.32, 22, 16), wood)
  bowl.scale.set(0.95, 0.34, 1.32)
  bowl.position.set(0, 0.08, 0)
  g.add(bowl)
  const recess = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 12), clayMat('#8d5b34', 0.85))
  recess.scale.set(0.88, 0.14, 1.15)
  recess.position.set(0, 0.165, 0)
  g.add(recess)
  return shadowOn(g)
}

export function buildWhisk(): THREE.Group {
  const g = new THREE.Group()
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.84, 18), clayMat('#8aa9bc', 0.56))
  handle.position.y = 0.92
  g.add(handle)
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.11, 0.12, 18), clayMat('#d4d9de', 0.32, 0.7))
  collar.position.y = 0.49
  g.add(collar)
  const wireMat = new THREE.MeshStandardMaterial({ color: '#d5dbe0', metalness: 0.82, roughness: 0.2 })
  for (let i = 0; i < 6; i++) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.016, 8, 24), wireMat)
    loop.scale.set(0.88, 1.48, 1)
    loop.rotation.y = (i * Math.PI) / 6
    loop.position.y = 0.26
    g.add(loop)
  }
  return shadowOn(g)
}

/** Realistic sculpted tapered chicken drumstick with bone shaft & double condyle head */
export function buildChickenDrumstick(meatMat: THREE.Material): THREE.Group {
  const g = new THREE.Group()
  // Smooth anatomical drumstick Lathe profile
  const pts = [
    new THREE.Vector2(0, -0.44),
    new THREE.Vector2(0.18, -0.4),
    new THREE.Vector2(0.32, -0.2),
    new THREE.Vector2(0.33, 0.04),
    new THREE.Vector2(0.24, 0.24),
    new THREE.Vector2(0.12, 0.36),
    new THREE.Vector2(0.06, 0.42),
    new THREE.Vector2(0, 0.42),
  ]
  const meat = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), meatMat)
  meat.rotation.z = -Math.PI / 2
  meat.scale.set(0.84, 1.0, 0.92)
  g.add(meat)

  const boneMat = clayMat('#f4ede0', 0.78)
  const bone = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.32, 14), boneMat)
  bone.rotation.z = Math.PI / 2
  bone.position.set(0.49, 0, 0)
  g.add(bone)

  // Double rounded condyle head
  for (const dz of [-0.042, 0.042]) {
    const cond = new THREE.Mesh(new THREE.SphereGeometry(0.064, 12, 10), boneMat)
    cond.position.set(0.64, 0, dz)
    g.add(cond)
  }
  return shadowOn(g)
}

/** Realistic whole lobed tomato with green calyx star (for chop step) */
export function buildWholeTomato(): THREE.Group {
  const g = new THREE.Group()
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.29, 24, 18), glossyMat('#dc4639', 0.2))
  body.scale.set(1.06, 0.84, 1.06)
  body.position.y = 0.23
  g.add(body)
  const stemMat = clayMat('#4f7b3a', 0.78)
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const sep = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 6), stemMat)
    sep.rotation.z = Math.PI * 0.45
    sep.rotation.y = a
    sep.position.set(Math.cos(a) * 0.06, 0.47, Math.sin(a) * 0.06)
    g.add(sep)
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.1, 8), stemMat)
  stem.position.y = 0.5
  g.add(stem)
  return shadowOn(g)
}

export interface BuiltPacket {
  group: THREE.Group
  tearStrip: THREE.Group
  mouth: THREE.Object3D
}

/** Realistic tearable foil "Sinigang Mix" packet with heat-sealed ridges & tear-off top strip */
export function buildSinigangPacket(): BuiltPacket {
  const g = new THREE.Group()
  const foilMat = new THREE.MeshStandardMaterial({
    map: getSinigangPacketTex(),
    roughness: 0.34,
    metalness: 0.26,
    bumpMap: getNoiseBump(),
    bumpScale: 0.008,
  })
  const foilPlain = new THREE.MeshStandardMaterial({
    color: '#6c9157',
    roughness: 0.32,
    metalness: 0.34,
  })

  // Main pillowy pouch body (height 1.24, y: 0..1.24)
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.24, 0.18), [
    foilPlain,
    foilPlain,
    new THREE.MeshStandardMaterial({ color: '#e3c798', roughness: 0.9 }), // pale powder edge inside opening
    foilPlain,
    foilMat,
    foilMat,
  ])
  body.position.y = 0.62
  g.add(body)

  // Bottom crimped ridge
  const botCrimp = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.09, 0.05), foilPlain)
  botCrimp.position.y = 0.04
  g.add(botCrimp)

  // Tear-off top foil strip!
  const tearStrip = new THREE.Group()
  const topStrip = new THREE.Mesh(
    new THREE.BoxGeometry(1.14, 0.26, 0.09),
    new THREE.MeshStandardMaterial({ color: '#6c9157', roughness: 0.3, metalness: 0.35 }),
  )
  topStrip.position.y = 0.13
  tearStrip.add(topStrip)
  // Cute orange little tear tab on the left corner
  const tab = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.08, 0.11),
    clayMat('#d48d5d', 0.45),
  )
  tab.position.set(-0.56, 0.03, 0)
  tearStrip.add(tab)
  tearStrip.position.set(0, 1.24, 0)
  g.add(tearStrip)

  // Open mouth anchor right at the torn top opening (center-right for smooth pouring)
  const mouth = new THREE.Object3D()
  mouth.position.set(0.38, 1.25, 0)
  g.add(mouth)

  shadowOn(g)
  return { group: g, tearStrip, mouth }
}

/** Pre-made detailed Filipino garnish 3D meshes matching ToppingIcon SVGs */
export function buildGarnishMesh(garnishId: string): THREE.Group {
  const g = new THREE.Group()
  switch (garnishId) {
    case 'rice': {
      const rp = getRicePair()
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(0.56, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
        new THREE.MeshStandardMaterial({ map: rp.map, bumpMap: rp.bumpMap, bumpScale: 0.025, roughness: 0.9 }),
      )
      dome.scale.set(1, 0.72, 1)
      g.add(dome)
      break
    }
    case 'egg': {
      const white = new THREE.Mesh(new THREE.SphereGeometry(0.32, 24, 16), clayMat('#fcfaf4', 0.54))
      white.scale.set(0.95, 0.42, 1.25)
      white.position.y = 0.09
      g.add(white)
      const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 14), glossyMat('#f2b436', 0.36))
      yolk.scale.set(1, 0.62, 1)
      yolk.position.y = 0.19
      g.add(yolk)
      break
    }
    case 'fried-garlic': {
      const m = clayMat('#dba558', 0.58)
      for (const [x, z, r] of [
        [0, 0, 0.12],
        [0.14, 0.08, 0.1],
        [-0.12, 0.1, 0.09],
        [0.04, -0.14, 0.1],
        [-0.13, -0.09, 0.085],
      ]) {
        const chip = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.9, 0.04, 12), m)
        chip.position.set(x, 0.03, z)
        chip.rotation.y = Math.random() * Math.PI
        g.add(chip)
      }
      break
    }
    case 'scallions': {
      const m = clayMat('#5d9a44', 0.62)
      for (const [x, z] of [
        [0, 0],
        [0.16, 0.09],
        [-0.14, 0.08],
        [0.02, -0.16],
      ]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.026, 8, 16), m)
        ring.rotation.x = Math.PI / 2 + (Math.random() - 0.5) * 0.35
        ring.position.set(x, 0.04, z)
        g.add(ring)
      }
      break
    }
    case 'chili':
    case 'chili-green': {
      const col = garnishId === 'chili' ? '#cf4336' : '#659d44'
      const len = garnishId === 'chili' ? 0.44 : 0.68
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-len * 0.5, 0.07, 0),
        new THREE.Vector3(0, 0.11, 0.08),
        new THREE.Vector3(len * 0.5, 0.06, -0.04),
      ])
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.072, 12, false), glossyMat(col, 0.24)))
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.15, 8), clayMat('#4f7337', 0.8))
      stem.position.set(-len * 0.52, 0.11, 0)
      stem.rotation.z = 1.15
      g.add(stem)
      break
    }
    case 'bay-leaf':
    case 'mint': {
      const col = garnishId === 'bay-leaf' ? '#5f7e4b' : '#58a352'
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 18, 12), clayMat(col, 0.68))
      leaf.scale.set(0.58, 0.1, 1.38)
      leaf.position.y = 0.04
      leaf.rotation.z = 0.12
      g.add(leaf)
      break
    }
    case 'calamansi': {
      const wrap = new THREE.Group()
      const rind = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 24, 16, 0, Math.PI * 2, Math.PI * 0.48, Math.PI * 0.52),
        clayMat('#6c9937', 0.52),
      )
      rind.position.y = 0.22
      wrap.add(rind)
      const face = new THREE.Mesh(
        new THREE.CircleGeometry(0.234, 24),
        new THREE.MeshStandardMaterial({ map: getCalamansiFace(), roughness: 0.42 }),
      )
      face.rotation.x = -Math.PI / 2
      face.position.y = 0.232
      wrap.add(face)
      wrap.rotation.x = 0.44
      wrap.position.y = 0.05
      g.add(wrap)
      break
    }
    case 'kangkong': {
      const stemMat = clayMat('#72ab56', 0.68)
      const leafMat = clayMat('#47863d', 0.64)
      // Sculpted pointed arrow-shaped kangkong leaves!
      const shape = new THREE.Shape()
      shape.moveTo(0, -0.18)
      shape.quadraticCurveTo(-0.18, -0.06, -0.11, 0.12)
      shape.quadraticCurveTo(0, 0.36, 0, 0.38)
      shape.quadraticCurveTo(0, 0.36, 0.11, 0.12)
      shape.quadraticCurveTo(0.18, -0.06, 0, -0.18)
      const leafGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 })
      leafGeo.rotateX(-Math.PI / 2)
      for (let i = 0; i < 3; i++) {
        const ang = (i - 1) * 0.58
        const l = new THREE.Mesh(leafGeo, leafMat)
        l.position.set(Math.sin(ang) * 0.2, 0.06 + i * 0.025, Math.cos(ang) * 0.06 - 0.12)
        l.rotation.y = ang
        l.rotation.z = (i - 1) * 0.16
        g.add(l)
      }
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.04, 0.26),
        new THREE.Vector3(0.02, 0.08, 0.06),
        new THREE.Vector3(0, 0.07, -0.1),
      ])
      g.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.026, 8, false), stemMat))
      break
    }
    case 'shrimp': {
      // Realistic segmented curved shrimp with fanned tail, eyes & whiskers!
      const shellMat = glossyMat('#eb785c', 0.24)
      const segs = 5
      for (let i = 0; i < segs; i++) {
        const t = i / (segs - 1)
        const ang = -0.5 + t * 2.5
        const rad = 0.21
        const size = 0.12 - t * 0.036
        const seg = new THREE.Mesh(new THREE.SphereGeometry(size, 14, 12), shellMat)
        seg.scale.set(1.18, 0.85, 0.92)
        seg.position.set(Math.cos(ang) * rad, 0.1 + Math.sin(t * Math.PI) * 0.03, Math.sin(ang) * rad)
        seg.rotation.y = -ang
        g.add(seg)
      }
      // Two-lobed fanned tail
      const tailMat = clayMat('#d6593e', 0.42)
      for (const side of [-1, 1]) {
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.16, 8), tailMat)
        fin.rotation.x = Math.PI / 2
        fin.rotation.z = side * 0.42
        fin.position.set(-0.18 + side * 0.03, 0.08, 0.24)
        g.add(fin)
      }
      // Cute dark glossy eyes
      const eyeMat = clayMat('#1f1d1c', 0.18)
      for (const side of [-1, 1]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeMat)
        eye.position.set(0.24 + side * 0.03, 0.14, -0.17)
        g.add(eye)
      }
      break
    }
    case 'tomato': {
      // Sculpted tomato wedge showing red skin + seed-pocket interior!
      const faceMat = new THREE.MeshStandardMaterial({ map: getTomatoFace(), roughness: 0.3 })
      const wedge = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.14, 20, 1, false, 0, Math.PI),
        [glossyMat('#d84538', 0.22), faceMat, faceMat],
      )
      wedge.rotation.z = Math.PI / 2
      wedge.rotation.y = 0.35
      wedge.position.y = 0.06
      g.add(wedge)
      break
    }
    case 'radish': {
      const rFace = new THREE.MeshStandardMaterial({ map: getRadishFace(), roughness: 0.42 })
      const slice = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.09, 28),
        [clayMat('#f2eee6', 0.56), rFace, rFace],
      )
      slice.position.y = 0.05
      g.add(slice)
      break
    }
    case 'caramel-drip': {
      const puddle = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.37, 0.045, 24), glossyMat('#a65014', 0.1))
      puddle.scale.set(1.25, 1, 0.9)
      puddle.position.y = 0.02
      g.add(puddle)
      break
    }
    case 'langka': {
      const m = glossyMat('#f2be42', 0.3)
      for (let i = 0; i < 3; i++) {
        const s = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.24, 6, 12), m)
        s.rotation.z = Math.PI / 2
        s.rotation.y = (i - 1) * 0.45
        s.position.set((i - 1) * 0.09, 0.06, i * 0.04)
        g.add(s)
      }
      break
    }
    case 'macapuno': {
      const m = glossyMat('#fbf8f1', 0.26)
      for (let i = 0; i < 3; i++) {
        const c = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.036, 10, 18, Math.PI * 1.45), m)
        c.rotation.x = Math.PI / 2
        c.rotation.z = i * 1.2
        c.position.set((i - 1) * 0.1, 0.05, (i % 2) * 0.08)
        g.add(c)
      }
      break
    }
    case 'ube-dollop': {
      const m = clayMat('#946cb8', 0.68)
      const base = new THREE.Mesh(new THREE.SphereGeometry(0.22, 20, 14), m)
      base.scale.set(1, 0.68, 1)
      base.position.y = 0.12
      g.add(base)
      const top = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 18), m)
      top.position.y = 0.28
      g.add(top)
      break
    }
    case 'cherry': {
      const berry = new THREE.Mesh(new THREE.SphereGeometry(0.175, 22, 18), glossyMat('#d43944', 0.1))
      berry.position.y = 0.165
      g.add(berry)
      const stemCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.3, 0),
        new THREE.Vector3(0.06, 0.44, 0),
        new THREE.Vector3(0.14, 0.48, 0),
      ])
      g.add(new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 10, 0.015, 8, false), clayMat('#58823c', 0.78)))
      break
    }
    case 'gold-sprinkle': {
      const m = glossyMat('#f6cf4d', 0.2, 0.32)
      for (const [x, z] of [
        [0, 0],
        [0.16, 0.1],
        [-0.15, 0.08],
        [0.06, -0.15],
      ]) {
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), m)
        star.scale.set(1, 0.52, 1)
        star.position.set(x, 0.05, z)
        g.add(star)
      }
      break
    }
    default: {
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), clayMat('#d48d5d')))
    }
  }
  return shadowOn(g)
}

export interface BuiltDish {
  group: THREE.Group
  biteParts: THREE.Object3D[]
  liquidMesh?: THREE.Mesh
  surfaceY: number
  maxRadius: number
}

export function buildFinishedDish(dishId: DishId, variantId: string, scale = 1): BuiltDish {
  const group = new THREE.Group()
  const biteParts: THREE.Object3D[] = []
  let liquidMesh: THREE.Mesh | undefined
  let surfaceY = 0.26
  let maxRadius = 1.15

  if (dishId === 'adobo') {
    group.add(buildCeramicPlate(1.75, '#ffffff'))

    const sauceColor = variantId === 'spicy' ? '#b87645' : variantId === 'pork' ? '#49210f' : '#5e2c14'
    const sauce = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.12, 0.058, 42),
      glossyMat(sauceColor, 0.12),
    )
    sauce.position.y = 0.13
    group.add(sauce)

    // Steamed rice dome with real rice grain bump map
    const rp = getRicePair()
    const rice = new THREE.Mesh(
      new THREE.SphereGeometry(0.76, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.54),
      new THREE.MeshStandardMaterial({ map: rp.map, bumpMap: rp.bumpMap, bumpScale: 0.025, roughness: 0.9 }),
    )
    rice.scale.set(1, 0.72, 1)
    rice.position.set(-0.56, 0.12, -0.35)
    group.add(rice)

    const meatHex = variantId === 'pork' ? '#7a3e21' : variantId === 'spicy' ? '#bf7240' : '#9c592f'
    const meatMat = new THREE.MeshPhysicalMaterial({
      map: getAdoboSkin(meatHex),
      bumpMap: getNoiseBump(),
      bumpScale: 0.02,
      roughness: 0.28,
      clearcoat: 0.62,
      clearcoatRoughness: 0.2,
    })

    const positions = [
      [0.42, 0.34, 0.28],
      [0.62, 0.32, -0.34],
      [-0.12, 0.33, 0.62],
      [0.08, 0.42, -0.02],
    ]
    positions.forEach(([x, y, z], idx) => {
      const piece = new THREE.Group()
      if (variantId === 'pork') {
        // Layered Filipino pork belly adobo (lean, fat, caramelized rind)
        piece.add(makeRoundedBox(0.62, 0.2, 0.5, 0.06, meatMat))
        const fat = makeRoundedBox(0.61, 0.11, 0.49, 0.05, glossyMat('#ebd1b4', 0.28))
        fat.position.y = 0.18
        piece.add(fat)
        const rind = makeRoundedBox(0.6, 0.08, 0.48, 0.04, glossyMat('#6e3315', 0.16))
        rind.position.y = 0.27
        piece.add(rind)
      } else {
        piece.add(buildChickenDrumstick(meatMat))
      }
      piece.position.set(x, y, z)
      piece.rotation.y = idx * 1.1 + 0.4
      group.add(piece)
      biteParts.push(piece)
    })

    const egg = buildGarnishMesh('egg')
    egg.scale.setScalar(1.06)
    egg.position.set(-0.55, 0.13, 0.48)
    group.add(egg)
    biteParts.push(egg)

    const leaf = buildGarnishMesh('bay-leaf')
    leaf.position.set(0.3, 0.56, -0.1)
    leaf.rotation.y = 0.8
    group.add(leaf)

    surfaceY = 0.22
    maxRadius = 1.28
  } else if (dishId === 'sinigang') {
    group.add(buildCeramicBowl(1.48, 1.02, '#ffffff', '#8aa8ba'))

    const brothBase = variantId === 'calamansi' ? '#d4b44a' : '#d59a4f'
    const brothRim = variantId === 'calamansi' ? '#b09131' : '#b27433'
    const broth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.36, 1.08, 0.14, 48),
      new THREE.MeshPhysicalMaterial({
        map: createBrothTexture(brothBase, brothRim),
        roughness: 0.14,
        clearcoat: 0.72,
        transparent: true,
        opacity: 0.94,
      }),
    )
    broth.position.y = 0.78
    group.add(broth)
    liquidMesh = broth

    const meat = makeRoundedBox(
      0.56,
      0.26,
      0.42,
      0.1,
      clayMat(variantId === 'hipon' ? '#eb7e61' : '#c98862', 0.44),
    )
    meat.position.set(-0.28, 0.72, 0.08)
    meat.rotation.y = 0.5
    group.add(meat)
    biteParts.push(meat)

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
    group.add(buildCeramicPlate(1.78, '#ffffff'))

    const isUbe = variantId === 'ube'
    const custardCol = variantId === 'calamansi' ? '#f5d75c' : '#f2c14c'
    const pool = new THREE.Mesh(
      new THREE.CylinderGeometry(1.32, 1.4, 0.045, 48),
      glossyMat(isUbe ? '#8a402e' : '#a85116', 0.08),
    )
    pool.scale.set(1.22, 1, 0.88)
    pool.position.y = 0.125
    group.add(pool)

    const wedgeCount = 5
    for (let i = 0; i < wedgeCount; i++) {
      const start = (i / wedgeCount) * Math.PI * 2
      const seg = (Math.PI * 2) / wedgeCount
      const wedgeGroup = new THREE.Group()

      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.08, 0.54, 18, 1, false, start, seg),
        glossyMat(custardCol, 0.2),
      )
      body.position.y = 0.39
      wedgeGroup.add(body)

      if (isUbe) {
        const ube = new THREE.Mesh(
          new THREE.CylinderGeometry(1.06, 1.1, 0.22, 18, 1, false, start, seg),
          clayMat('#926ab5', 0.52),
        )
        ube.position.y = 0.22
        wedgeGroup.add(ube)
      }

      const top = new THREE.Mesh(
        new THREE.CylinderGeometry(0.96, 0.96, 0.085, 18, 1, false, start, seg),
        new THREE.MeshPhysicalMaterial({
          map: createFlanCaramelTopTexture(isUbe),
          roughness: 0.08,
          clearcoat: 0.95,
          clearcoatRoughness: 0.06,
        }),
      )
      top.position.y = 0.67
      wedgeGroup.add(top)

      // Glossy amber caramel drip bead cascading down the edge of each wedge
      const midA = start + seg * 0.5
      const drip = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.04, 0.16 + (i % 2) * 0.08, 6, 10),
        glossyMat('#a85116', 0.08),
      )
      drip.position.set(Math.sin(midA) * 1.01, 0.52 - (i % 2) * 0.04, Math.cos(midA) * 1.01)
      wedgeGroup.add(drip)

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
 * Clean muted-blue, warm muted-orange & crisp white Filipino miniature kitchen hub.
 */
export function buildKitchenHub(): KitchenHubRefs {
  const g = new THREE.Group()

  const upperWall = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), clayMat('#faf9f7', 0.96))
  upperWall.position.set(0, 3.2, -3.6)
  upperWall.receiveShadow = true
  g.add(upperWall)

  const tiles = getTilePair()
  const tile = new THREE.Mesh(
    new THREE.PlaneGeometry(12, 3.4),
    new THREE.MeshStandardMaterial({
      map: tiles.map,
      bumpMap: tiles.bumpMap,
      bumpScale: 0.025,
      roughness: 0.58,
    }),
  )
  tile.position.set(0, 0.8, -3.55)
  tile.receiveShadow = true
  g.add(tile)

  // Matte white retro fridge on left with muted-blue & orange mini-magnets
  const fridge = makeRoundedBox(2.05, 5.1, 1.9, 0.28, texturedClayMat(getClayWhite(), 0.72, 0.008))
  fridge.position.set(-3.15, -1.0, -2.1)
  g.add(fridge)
  const seam = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.04, 0.05), clayMat('#d2d8dd', 0.9))
  seam.position.set(-3.15, 2.05, -1.12)
  g.add(seam)
  const hMat = clayMat('#c1c9d0', 0.44, 0.25)
  const h1 = makeRoundedBox(0.11, 0.9, 0.14, 0.04, hMat)
  h1.position.set(-2.42, 2.45, -1.04)
  g.add(h1)
  const h2 = makeRoundedBox(0.11, 1.35, 0.14, 0.04, hMat)
  h2.position.set(-2.42, 0.35, -1.04)
  g.add(h2)
  // Cute magnets on fridge door
  for (const [mx, my, col] of [
    [-2.85, 3.1, '#8aa9bc'],
    [-3.15, 2.7, '#d48d5d'],
    [-2.75, 2.45, '#e8be9c'],
  ] as const) {
    const mag = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 16), clayMat(col, 0.5))
    mag.rotation.x = Math.PI / 2
    mag.position.set(mx, my, -1.12)
    g.add(mag)
  }

  // Retro muted-blue gas stove with oven door window!
  const stoveMat = texturedClayMat(getClayBlue(), 0.74, 0.01)
  const stove = makeRoundedBox(3.1, 2.05, 2.1, 0.12, stoveMat)
  stove.position.set(0.05, -0.95, -2.1)
  g.add(stove)
  const backGuard = makeRoundedBox(3.1, 0.48, 0.24, 0.06, stoveMat)
  backGuard.position.set(0.05, 1.1, -3.02)
  g.add(backGuard)
  for (let i = 0; i < 4; i++) {
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.12, 20), clayMat('#ffffff', 0.5))
    dial.rotation.x = Math.PI / 2
    dial.position.set(-0.92 + i * 0.64, 0.68, -0.96)
    g.add(dial)
    const tick = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.1, 0.04), clayMat('#d48d5d'))
    tick.position.set(-0.92 + i * 0.64, 0.72, -0.89)
    g.add(tick)
  }
  for (const [bx, bz] of [
    [-0.72, -2.05],
    [0.82, -2.05],
  ]) {
    const grate = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 24), clayMat('#3e464d', 0.66))
    grate.rotation.x = Math.PI / 2
    grate.position.set(bx, 1.14, bz)
    g.add(grate)
  }

  // White gooseneck kettle on left burner with warm wood accents
  const kettle = new THREE.Group()
  const kBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 18), glossyMat('#ffffff', 0.28))
  kBody.scale.set(1, 0.88, 1)
  kBody.position.y = 0.28
  kettle.add(kBody)
  const kLid = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 18), glossyMat('#ffffff', 0.28))
  kLid.position.y = 0.62
  kettle.add(kLid)
  const kKnob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), clayMat('#c47c4b', 0.7))
  kKnob.position.y = 0.7
  kettle.add(kKnob)
  const kHandle = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 16, Math.PI), clayMat('#c47c4b', 0.7))
  kHandle.position.set(-0.26, 0.36, 0)
  kHandle.rotation.z = Math.PI / 2
  kettle.add(kHandle)
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.22, 0),
    new THREE.Vector3(0.54, 0.36, 0),
    new THREE.Vector3(0.58, 0.64, 0),
    new THREE.Vector3(0.7, 0.72, 0),
  ])
  kettle.add(new THREE.Mesh(new THREE.TubeGeometry(spoutCurve, 14, 0.036, 10, false), glossyMat('#ffffff', 0.28)))
  kettle.position.set(-0.72, 1.14, -2.05)
  g.add(kettle)

  // Warm terracotta palayok pot simmering on right burner!
  const stovePot = buildPalayokPot(0.36)
  stovePot.position.set(0.82, 1.13, -2.05)
  g.add(stovePot)

  // Floating blonde wood shelf upper right with muted-blue & orange canisters
  const shelf = makeRoundedBox(1.95, 0.14, 0.85, 0.04, texturedClayMat(getWoodTex(), 0.78))
  shelf.position.set(2.55, 2.35, -3.1)
  g.add(shelf)
  const shelfPot = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.32, 0.5, 24), clayMat('#7c9cb0', 0.55))
  shelfPot.position.set(2.26, 2.74, -3.1)
  g.add(shelfPot)
  const shelfLid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.07, 24), clayMat('#c98354', 0.65))
  shelfLid.position.set(2.26, 3.01, -3.1)
  g.add(shelfLid)
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.36, 18), clayMat('#ffffff', 0.42))
  jar.position.set(2.98, 2.67, -3.05)
  g.add(jar)
  const jarLid = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 18), clayMat('#d48d5d', 0.6))
  jarLid.position.set(2.98, 2.88, -3.05)
  g.add(jarLid)

  // Right side cabinet with wood top & muted-orange knob
  const sideCounter = makeRoundedBox(1.8, 1.9, 1.9, 0.08, clayMat('#f7f6f4', 0.82))
  sideCounter.position.set(2.55, -0.95, -2.1)
  g.add(sideCounter)
  const sideTop = makeRoundedBox(1.88, 0.12, 1.96, 0.04, texturedClayMat(getWoodTex(), 0.78))
  sideTop.position.set(2.55, 0.98, -2.1)
  g.add(sideTop)
  const sideKnob = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), clayMat('#d48d5d', 0.56))
  sideKnob.position.set(2.22, 0.62, -1.12)
  g.add(sideKnob)

  // Foreground kitchen countertop island
  const counterTop = makeRoundedBox(6.8, 0.24, 2.4, 0.1, new THREE.MeshStandardMaterial({
    map: getWoodTex(),
    bumpMap: getWoodBump(),
    bumpScale: 0.015,
    roughness: 0.78,
  }))
  counterTop.position.set(0, -0.18, 1.15)
  g.add(counterTop)
  const counterBase = makeRoundedBox(6.5, 1.65, 2.1, 0.08, clayMat('#f8f7f5', 0.84))
  counterBase.position.set(0, -1.85, 1.15)
  g.add(counterBase)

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
