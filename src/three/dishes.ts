import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { PLATE_STYLES } from '../data/recipes'
import type { DishId, PlateStyleId } from '../types'
import { createFilipinoMaterial } from './filipinoFoodPresets'
import { disposeObject3D } from './foodAssetLoader'
import { clampInsideVesselXZ, groundObjectToY, validateGrounding } from './grounding'
import {
  buildCeramicBowl,
  buildCeramicPlate,
  buildIngredient,
  buildVessel,
} from './ingredients'
import { ceramic, glassMat, glossy, gradientY, liquidMat, mesh, metal, shade, toy } from './materials'
import { applyOrganicDisplacement } from './proceduralGeometry'
import { createRealisticFoodMaterial } from './stylizedFoodMaterials'
import { buildCappedLatheWedge, type BiteInteriorKind } from './solidBiteGeometry'
import { createShadowCircleTexture, createSpeckleTexture, createTileBacksplashTexture } from './textures'

export interface BuiltDish {
  group: THREE.Group
  biteParts: THREE.Object3D[]
  containerObjects: THREE.Object3D[]
  foodObjects: THREE.Object3D[]
  liquidMesh?: THREE.Mesh
  surfaceY: number
  /** Physical dish/plate/bowl bottom height where crumbs settle flush (zero floating!). */
  floorY: number
  maxRadius: number
}

function buildServingTray(color = '#d48d5d'): THREE.Group {
  const g = new THREE.Group()
  const tray = mesh(new THREE.CylinderGeometry(2.05, 1.92, 0.14, 52), glossy(color, 0.28))
  tray.position.y = 0.07
  g.add(tray)
  const rim = mesh(new THREE.TorusGeometry(2.02, 0.048, 12, 52), glossy(color, 0.24))
  rim.rotation.x = Math.PI / 2
  rim.position.y = 0.14
  g.add(rim)
  return shade(g)
}

function buildStyledPlate(radius: number, plateStyle?: PlateStyleId): THREE.Group {
  const def = PLATE_STYLES.find((p) => p.id === plateStyle) || PLATE_STYLES[0]
  const plate = buildCeramicPlate(radius, Boolean(def.speckled))
  if (!def.speckled) {
    plate.traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      const mat = m.material as THREE.MeshPhysicalMaterial
      if (mat.color && mat.color.getHex() === 0xffffff) {
        m.material = toy(def.baseHex, { rough: 0.24, clear: 0.72, bumpScale: 0.002 })
      } else if (mat.color) {
        m.material = toy(def.rimHex, { rough: 0.34, clear: 0.5 })
      }
    })
  }
  return plate
}

export function buildFinishedDish(
  dishId: DishId,
  variantId: string,
  scale = 1,
  plateStyle?: PlateStyleId,
): BuiltDish {
  const group = new THREE.Group()
  const biteParts: THREE.Object3D[] = []
  const containerObjects: THREE.Object3D[] = []
  let liquidMesh: THREE.Mesh | undefined
  let surfaceY = 0.28
  let floorY = 0.12
  let maxRadius = 1.2
  const styleDef = PLATE_STYLES.find((p) => p.id === plateStyle)
  const addContainer = <T extends THREE.Object3D>(obj: T): T => {
    containerObjects.push(obj)
    group.add(obj)
    return obj
  }

  if (dishId === 'adobo') {
    addContainer(buildStyledPlate(1.78, plateStyle))
    const sauceCol = variantId === 'spicy' ? '#b87642' : variantId === 'pork' ? '#4a200e' : '#5e2c14'
    const sauce = mesh(new THREE.CylinderGeometry(1.18, 1.12, 0.06, 44), liquidMat(sauceCol, 0.96))
    sauce.position.y = 0.14
    group.add(sauce)

    const rice = buildIngredient('rice')
    rice.scale.setScalar(1.32)
    rice.position.set(-0.58, 0.13, -0.34)
    group.add(rice)

    const meatId = variantId === 'pork' ? 'pork-belly' : 'chicken'
    const spots: Array<[number, number, number, number]> = [
      [0.44, 0.16, 0.32, 0.4],
      [0.62, 0.16, -0.34, 1.8],
      [-0.1, 0.16, 0.64, 2.7],
      [0.08, 0.22, -0.02, 0.9],
    ]
    for (const [x, y, z, rot] of spots) {
      const m = buildIngredient(meatId)
      m.position.set(x, y, z)
      m.rotation.y = rot
      group.add(m)
      biteParts.push(m)
    }

    const egg = buildIngredient('egg-half')
    egg.scale.setScalar(1.06)
    egg.position.set(-0.56, 0.15, 0.48)
    group.add(egg)
    biteParts.push(egg)

    const leaf = buildIngredient('bay-leaf')
    leaf.position.set(0.28, 0.18, -0.1)
    leaf.rotation.y = 0.7
    group.add(leaf)

    surfaceY = 0.24
    maxRadius = 1.28
  } else if (dishId === 'sinigang') {
    // Cozy bowl on warm muted-orange tray (Ref Image 6!)
    const tray = buildServingTray(styleDef ? styleDef.rimHex : '#d89362')
    addContainer(tray)

    const bowl = buildCeramicBowl(1.42, 0.98, styleDef ? styleDef.baseHex : '#ffffff', styleDef ? styleDef.rimHex : '#8ba8ba')
    bowl.position.set(-0.14, 0.14, -0.08)
    addContainer(bowl)

    const broth = mesh(
      new THREE.CylinderGeometry(1.3, 1.04, 0.14, 48),
      createFilipinoMaterial('brothSinigang'),
    )
    broth.position.set(-0.14, 0.92, -0.08)
    group.add(broth)
    liquidMesh = broth

    const meat = buildIngredient(variantId === 'hipon' ? 'shrimp' : 'pork-rib')
    meat.scale.setScalar(1.16)
    meat.position.set(-0.42, 0.86, 0.04)
    meat.rotation.y = 0.5
    group.add(meat)
    biteParts.push(meat)

    const radish = buildIngredient('radish')
    radish.scale.setScalar(1.24)
    radish.position.set(0.32, 0.95, -0.28)
    group.add(radish)
    biteParts.push(radish)

    const okra = buildIngredient('okra')
    okra.scale.setScalar(1.18)
    okra.position.set(-0.54, 0.94, -0.36)
    okra.rotation.y = 0.6
    group.add(okra)
    biteParts.push(okra)

    const kangkong = buildIngredient('kangkong')
    kangkong.scale.setScalar(1.16)
    kangkong.position.set(0.18, 0.94, 0.28)
    group.add(kangkong)
    biteParts.push(kangkong)

    const sitaw = buildIngredient('sitaw')
    sitaw.scale.setScalar(1.12)
    sitaw.position.set(-0.22, 0.96, 0.38)
    sitaw.rotation.y = -0.45
    group.add(sitaw)
    biteParts.push(sitaw)

    // Side glossy wooden spoon resting on tray
    const spoon = mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.45, 14), glossy('#b87d48', 0.26))
    spoon.rotation.set(Math.PI / 2, 0, -0.42)
    spoon.position.set(1.34, 0.2, 0.35)
    group.add(spoon)
    const sb = mesh(new THREE.SphereGeometry(0.24, 18, 14), glossy('#b87d48', 0.26))
    sb.scale.set(0.95, 0.34, 1.32)
    sb.position.set(1.62, 0.2, -0.24)
    group.add(sb)

    surfaceY = 0.98
    maxRadius = 1.0
  } else if (dishId === 'leche-flan') {
    // Rebuilt Oval Llanera Leche Flan (ZERO protruding spikes, SOLID watertight custard wedges!):
    // Smooth rounded-dome elliptical custard mold + micro-pore ivory custard + viscous dark-amber caramel syrup pool!
    const plate = buildStyledPlate(1.78, plateStyle || 'midnight-slate')
    addContainer(plate)

    const isUbe = variantId === 'ube'
    const caramelMat = createFilipinoMaterial('caramelPool')

    // Glossy, viscous dark-amber/mahogany caramel syrup pool hugging the base & pooling gently on the plate
    const poolGeo = new THREE.CylinderGeometry(1.36, 1.4, 0.032, 52)
    poolGeo.scale(1.16, 1, 0.86)
    const pPos = poolGeo.attributes.position
    for (let i = 0; i < pPos.count; i++) {
      const px = pPos.getX(i)
      const pz = pPos.getZ(i)
      const r = Math.hypot(px, pz)
      if (r > 0.7) {
        const ang = Math.atan2(pz, px)
        const wave = 1 + Math.sin(ang * 5 + 0.4) * 0.045 + Math.cos(ang * 8) * 0.025
        pPos.setX(i, px * wave)
        pPos.setZ(i, pz * wave)
      }
    }
    poolGeo.computeVertexNormals()
    const pool = mesh(poolGeo, caramelMat)
    pool.position.y = 0.133
    group.add(pool)

    // Smooth oval llanera mold profile (soft beveled base -> slightly tapered walls -> rounded top dome!)
    const moldPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(1.04, 0),
      new THREE.Vector2(1.12, 0.05),
      new THREE.Vector2(1.09, 0.22),
      new THREE.Vector2(0.98, 0.54),
      new THREE.Vector2(0.89, 0.74),
      new THREE.Vector2(0.8, 0.84),
      new THREE.Vector2(0.56, 0.89),
      new THREE.Vector2(0.24, 0.91),
      new THREE.Vector2(0, 0.915),
    ]
    const topGlazePts = [
      new THREE.Vector2(0.905, 0.72),
      new THREE.Vector2(0.815, 0.845),
      new THREE.Vector2(0.57, 0.9),
      new THREE.Vector2(0.24, 0.922),
      new THREE.Vector2(0, 0.928),
    ]

    const custardMat = createFilipinoMaterial('custardPored', { vertexColors: true })
    const custardInteriorMat = createFilipinoMaterial('custardInterior', { vertexColors: true })
    const wedgeCount = 5
    for (let i = 0; i < wedgeCount; i++) {
      const start = (i / wedgeCount) * Math.PI * 2
      const seg = (Math.PI * 2) / wedgeCount
      const wg = new THREE.Group()
      wg.userData.biteInteriorKind = 'custard'

      // Watertight solid wedge with outward-normal concave custard cut caps (NO hollow shells!)
      const { outerGeo, capGeo } = buildCappedLatheWedge(moldPts, start, seg, 20, {
        concaveScoop: 0.022,
        topRindDarken: true,
        coreHex: isUbe ? '#d7bce8' : '#faf0c8',
        rindHex: isUbe ? '#803814' : '#c97e2a',
        radialCols: 4,
      })
      gradientY(
        outerGeo,
        isUbe
          ? [
              [0, '#8d5fb3'],
              [0.34, '#a67cc7'],
              [0.44, '#f8ecc6'],
              [0.82, '#e8a846'],
              [1, '#8c310d'],
            ]
          : [
              [0, '#faf0ca'],
              [0.48, '#f5d98a'],
              [0.82, '#dc9334'],
              [1, '#82280a'],
            ],
      )
      const body = mesh(outerGeo, custardMat)
      body.position.y = 0.13
      wg.add(body)

      // Solid creamy pale-gold matte-satin custard interior cross-section walls (clearcoat = 0!)
      const capWall = mesh(capGeo, custardInteriorMat)
      capWall.position.y = 0.13
      capWall.userData.isInteriorCap = true
      capWall.name = `flan_custard_cap_${i}`
      wg.add(capWall)

      // Exterior-only dome-hugging glossy dark-amber caramelized top coat (never coats inside walls!)
      const glazeWedge = new THREE.LatheGeometry(topGlazePts, 20, start, seg)
      const cap = mesh(glazeWedge, caramelMat)
      cap.position.y = 0.132
      wg.add(cap)

      wg.scale.set(1.2, 1, 0.82)
      group.add(wg)
      biteParts.push(wg)
    }

    surfaceY = 1.06
    maxRadius = 0.96
  } else if (dishId === 'halo-halo') {
    // Tall clear glass with slightly translucent icy crystalline shaved-ice volume (NOT solid white cone!)
    // + visible layered jewel-toned mix-ins + soft melty ice cream crown!
    const v = buildVessel('glass')
    addContainer(v.group)

    // Visible layered jewel-toned mix-ins at bottom of glass (red beans, nata, kaong, gulaman, saba)!
    const layerSpecs: Array<[string, number]> = [
      ['#7f2424', 0.92],
      ['#edf2e6', 0.84],
      ['#5cb04c', 0.86],
      ['#d6453c', 0.84],
      ['#e5b44c', 0.92],
    ]
    layerSpecs.forEach(([col, op], i) => {
      const r = 0.52 + i * 0.042
      const ly = 0.34 + i * 0.16
      const discGeo = new THREE.CylinderGeometry(r + 0.03, r, 0.155, 28, 2)
      applyOrganicDisplacement(discGeo, { amplitude: 0.012, frequency: 11, octaves: 2, seed: 20 + i })
      const disc = mesh(discGeo, createFilipinoMaterial('nataCube', { color: col, opacity: op }))
      disc.position.y = ly
      group.add(disc)
    })

    // Crystalline translucent shaved ice volume with granular sparkle breakup!
    const iceMat = createFilipinoMaterial('shavedIceCrystal')
    const iceGeo = new THREE.CylinderGeometry(0.84, 0.68, 0.88, 36, 8)
    applyOrganicDisplacement(iceGeo, { amplitude: 0.024, frequency: 13, octaves: 3, ridgeWeight: 0.5, seed: 42 })
    const ice = mesh(iceGeo, iceMat)
    ice.position.y = 1.46
    group.add(ice)
    liquidMesh = ice

    const domeGeo = new THREE.SphereGeometry(0.84, 36, 20, 0, Math.PI * 2, 0, Math.PI * 0.54)
    domeGeo.scale(1, 0.62, 1)
    applyOrganicDisplacement(domeGeo, { amplitude: 0.036, frequency: 14, octaves: 4, ridgeWeight: 0.55, seed: 48 })
    const domeGroup = new THREE.Group()
    const dome = mesh(domeGeo, iceMat)
    domeGroup.add(dome)
    // Solid bottom cap closing the shaved-ice dome so it's never a hollow shell from underneath
    const domeCap = mesh(new THREE.CircleGeometry(0.84, 32), iceMat)
    domeCap.rotation.x = Math.PI / 2
    domeCap.position.y = -0.06
    domeCap.userData.isInteriorCap = true
    domeGroup.add(domeCap)
    domeGroup.position.y = 1.88
    group.add(domeGroup)
    biteParts.push(domeGroup)

    // Classic hero Halo-Halo crown toppings (each eaten spoonful by spoonful!)
    const scoop = buildIngredient('ice-cream')
    scoop.scale.setScalar(1.22)
    scoop.position.set(0.02, 2.2, 0.04)
    group.add(scoop)
    biteParts.push(scoop)

    const flan = buildIngredient('flan-slice')
    flan.scale.setScalar(1.25)
    flan.position.set(-0.42, 2.04, 0.18)
    flan.rotation.y = 0.6
    group.add(flan)
    biteParts.push(flan)

    const ube = buildIngredient('ube')
    ube.scale.setScalar(1.1)
    ube.position.set(0.38, 2.02, -0.2)
    group.add(ube)
    biteParts.push(ube)

    const pinipig = buildIngredient('pinipig')
    pinipig.scale.setScalar(1.1)
    pinipig.position.set(-0.08, 2.05, 0.42)
    group.add(pinipig)
    biteParts.push(pinipig)

    // Long stainless parfait spoon tucked into the glass
    const spoon = mesh(new THREE.CylinderGeometry(0.032, 0.038, 2.6, 12), metal('#e2e7ec', 0.18))
    spoon.rotation.z = -0.26
    spoon.position.set(0.45, 1.85, -0.3)
    group.add(spoon)

    surfaceY = 2.15
    maxRadius = 0.72
  } else if (dishId === 'bulalo') {
    // Cream ceramic claypot bowl (Ref Images 4 & 5!) packed with marrow shank, corn rounds & ruffled greens!
    const potColor = styleDef ? styleDef.baseHex : '#faf6ee'
    const potRim = styleDef ? styleDef.rimHex : '#8ba8ba'
    const pot = buildCeramicBowl(1.52, 1.02, potColor, potRim)
    addContainer(pot)
    for (const s of [-1, 1]) {
      const ear = mesh(new THREE.TorusGeometry(0.2, 0.075, 10, 20, Math.PI), ceramic(potColor))
      ear.position.set(s * 1.5, 0.82, 0)
      ear.rotation.z = -s * Math.PI / 2
      group.add(ear)
    }

    const broth = mesh(
      new THREE.CylinderGeometry(1.4, 1.1, 0.16, 48),
      createFilipinoMaterial('brothBulalo'),
    )
    broth.position.y = 0.8
    group.add(broth)
    liquidMesh = broth
    // Subtle liquid meniscus contact ring around the central marrow shank!
    const meniscus = mesh(
      new THREE.TorusGeometry(0.56, 0.018, 8, 32),
      createFilipinoMaterial('brothBulalo', { color: '#fff3cc', opacity: 0.55 }),
    )
    meniscus.rotation.x = Math.PI / 2
    meniscus.position.set(-0.08, 0.885, 0.04)
    group.add(meniscus)

    const shank = buildIngredient('beef-shank')
    shank.scale.setScalar(1.24)
    shank.position.set(-0.08, 0.64, 0.04)
    shank.rotation.z = 0.14
    group.add(shank)
    biteParts.push(shank)

    const corn1 = buildIngredient('corn')
    corn1.scale.setScalar(1.26)
    corn1.position.set(0.68, 0.72, -0.28)
    corn1.rotation.z = -0.25
    group.add(corn1)
    biteParts.push(corn1)

    const corn2 = buildIngredient('corn')
    corn2.scale.setScalar(1.18)
    corn2.position.set(0.55, 0.72, 0.36)
    corn2.rotation.x = 0.3
    group.add(corn2)
    biteParts.push(corn2)

    const cab = buildIngredient('cabbage')
    cab.scale.setScalar(1.25)
    cab.position.set(-0.68, 0.82, -0.36)
    cab.rotation.y = 0.9
    group.add(cab)
    biteParts.push(cab)

    const pechay = buildIngredient('pechay')
    pechay.scale.setScalar(1.18)
    pechay.position.set(-0.46, 0.82, 0.48)
    pechay.rotation.y = -0.7
    group.add(pechay)
    biteParts.push(pechay)

    surfaceY = 0.92
    maxRadius = 1.05
  } else if (dishId === 'kare-kare') {
    const tray = buildServingTray(styleDef ? styleDef.rimHex : '#d48d5d')
    addContainer(tray)

    const bowl = buildCeramicBowl(1.4, 0.96, styleDef ? styleDef.baseHex : '#ffffff', styleDef ? styleDef.rimHex : '#d48d5d')
    bowl.position.set(-0.18, 0.14, -0.06)
    addContainer(bowl)

    // Thick velvety golden-ochre peanut sauce with oily orange annatto marbling near the rim (matte-satin!)
    const stewGeo = new THREE.CylinderGeometry(1.28, 1.02, 0.18, 48, 2)
    applyOrganicDisplacement(stewGeo, { amplitude: 0.01, frequency: 6.5, octaves: 3, seed: 31 })
    const stew = mesh(stewGeo, createFilipinoMaterial('sauceKareKare'))
    stew.position.set(-0.18, 0.88, -0.06)
    group.add(stew)
    liquidMesh = stew

    const meatId = variantId === 'crispy' ? 'pork-belly' : 'oxtail'
    const m1 = buildIngredient(meatId)
    m1.scale.setScalar(1.16)
    m1.position.set(-0.4, 0.86, -0.1)
    group.add(m1)
    biteParts.push(m1)

    const m2 = buildIngredient(meatId)
    m2.scale.setScalar(1.1)
    m2.position.set(0.24, 0.86, -0.26)
    m2.rotation.y = 1.2
    group.add(m2)
    biteParts.push(m2)

    const talong = buildIngredient('eggplant-slice')
    talong.scale.setScalar(1.22)
    talong.position.set(-0.52, 0.94, 0.42)
    group.add(talong)
    biteParts.push(talong)

    const sitaw = buildIngredient('sitaw')
    sitaw.scale.setScalar(1.18)
    sitaw.position.set(0.22, 0.94, 0.34)
    sitaw.rotation.y = 0.5
    group.add(sitaw)
    biteParts.push(sitaw)

    const pechay = buildIngredient('pechay')
    pechay.scale.setScalar(1.15)
    pechay.position.set(-0.08, 0.95, -0.56)
    group.add(pechay)
    biteParts.push(pechay)

    // Iconic side saucer of rich shrimp paste (bagoong)!
    const bagoong = buildIngredient('bagoong')
    bagoong.scale.setScalar(1.15)
    bagoong.position.set(1.36, 0.14, 0.62)
    group.add(bagoong)

    surfaceY = 0.98
    maxRadius = 1.0
  } else if (dishId === 'lumpia') {
    addContainer(buildStyledPlate(1.78, plateStyle))

    // Neat stacked pyramid of 5 golden crispy Shanghai lumpia rolls!
    const rolls: Array<[number, number, number, number]> = [
      [-0.2, 0.14, -0.32, 0.25],
      [-0.18, 0.14, 0.04, 0.2],
      [-0.16, 0.14, 0.4, 0.16],
      [-0.18, 0.36, -0.14, 0.24],
      [-0.17, 0.36, 0.22, 0.18],
    ]
    for (const [x, y, z, rot] of rolls) {
      const r = buildIngredient('lumpia')
      r.scale.setScalar(1.18)
      r.position.set(x, y, z)
      r.rotation.y = rot
      group.add(r)
      biteParts.push(r)
    }

    // Sweet chili dipping saucer tucked on the right side of the plate
    const dip = buildIngredient('chili-sauce')
    dip.scale.setScalar(1.12)
    dip.position.set(0.86, 0.14, 0.36)
    group.add(dip)

    surfaceY = 0.28
    maxRadius = 1.24
  } else if (dishId === 'sisig') {
    // Sizzling Sisig on matte heat-darkened cast-iron platter: minced charred pork + raw glossy yolk in shallow nest!
    const v = buildVessel('sizzling')
    addContainer(v.group)

    const spots: Array<[number, number, number]> = [
      [-0.45, 0.3, -0.18],
      [0.44, 0.3, -0.18],
      [-0.38, 0.3, 0.32],
      [0.4, 0.3, 0.3],
    ]
    for (const [x, y, z] of spots) {
      const bits = buildIngredient('pork-bits')
      bits.scale.setScalar(1.38)
      bits.position.set(x, y, z)
      group.add(bits)
      biteParts.push(bits)
    }

    // Raw/slightly-set translucent egg yolk resting in a shallow center nest!
    const nest = new THREE.Group()
    const albumen = mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 0.032, 24),
      createFilipinoMaterial('eggWhiteSatin', { opacity: 0.82 }),
    )
    albumen.position.y = 0.02
    nest.add(albumen)
    const rawYolk = buildIngredient('egg-yolk')
    rawYolk.scale.setScalar(1.14)
    rawYolk.position.y = 0.035
    nest.add(rawYolk)
    nest.position.set(0, 0.44, 0.04)
    group.add(nest)
    biteParts.push(nest)

    const onions = buildIngredient('onion-slices')
    onions.scale.setScalar(1.2)
    onions.position.set(-0.55, 0.44, 0.06)
    group.add(onions)

    const chili = buildIngredient('chili-rings')
    chili.scale.setScalar(1.15)
    chili.position.set(0.55, 0.45, 0.06)
    group.add(chili)

    const cal = buildIngredient('calamansi')
    cal.scale.setScalar(0.95)
    cal.position.set(1.15, 0.32, 0.4)
    group.add(cal)

    surfaceY = 0.46
    maxRadius = 1.1
  } else if (dishId === 'tinola') {
    const bowl = buildCeramicBowl(1.46, 0.98, styleDef ? styleDef.baseHex : '#faf8f4', styleDef ? styleDef.rimHex : '#6c9157')
    addContainer(bowl)
    const broth = mesh(new THREE.CylinderGeometry(1.34, 1.06, 0.16, 48), liquidMat('#dec984', 0.88))
    broth.position.y = 0.82
    group.add(broth)
    liquidMesh = broth

    const c1 = buildIngredient('chicken')
    c1.position.set(-0.28, 0.78, 0.08)
    c1.rotation.y = 0.4
    group.add(c1)
    biteParts.push(c1)

    const c2 = buildIngredient('chicken')
    c2.position.set(0.32, 0.78, -0.22)
    c2.rotation.y = 2.2
    group.add(c2)
    biteParts.push(c2)

    const pap1 = buildIngredient('papaya-wedge')
    pap1.scale.setScalar(1.2)
    pap1.position.set(0.45, 0.86, 0.32)
    group.add(pap1)
    biteParts.push(pap1)

    const mal = buildIngredient('malunggay')
    mal.scale.setScalar(1.25)
    mal.position.set(-0.46, 0.88, -0.34)
    group.add(mal)
    biteParts.push(mal)

    const sili = buildIngredient('chili-green')
    sili.position.set(-0.08, 0.89, 0.48)
    group.add(sili)
    biteParts.push(sili)

    surfaceY = 0.94
    maxRadius = 1.02
  } else if (dishId === 'arroz-caldo') {
    const bowl = buildCeramicBowl(1.42, 0.96, styleDef ? styleDef.baseHex : '#ffffff', styleDef ? styleDef.rimHex : '#d48d5d')
    addContainer(bowl)
    const porridge = mesh(new THREE.CylinderGeometry(1.3, 1.02, 0.2, 48), liquidMat('#e6c56c', 0.98))
    porridge.position.y = 0.82
    group.add(porridge)
    liquidMesh = porridge

    const egg = buildIngredient('egg-half')
    egg.scale.setScalar(1.22)
    egg.position.set(-0.34, 0.88, 0.14)
    group.add(egg)
    biteParts.push(egg)

    const ch = buildIngredient('chicken')
    ch.scale.setScalar(0.92)
    ch.position.set(0.32, 0.84, -0.14)
    group.add(ch)
    biteParts.push(ch)

    const gar = buildIngredient('garlic-chips')
    gar.scale.setScalar(1.3)
    gar.position.set(0.06, 0.92, 0.36)
    group.add(gar)
    biteParts.push(gar)

    const sc = buildIngredient('scallions')
    sc.scale.setScalar(1.25)
    sc.position.set(-0.24, 0.92, -0.36)
    group.add(sc)
    biteParts.push(sc)

    const chi = buildIngredient('chicharon')
    chi.scale.setScalar(1.18)
    chi.position.set(0.42, 0.91, 0.28)
    group.add(chi)
    biteParts.push(chi)

    surfaceY = 0.95
    maxRadius = 1.0
  } else if (dishId === 'bicol-express') {
    addContainer(buildStyledPlate(1.78, plateStyle))
    // Rich creamy pale-cream/amber coconut sauce with red chili oil pooling organically at the rim!
    const sauceGeo = new THREE.CylinderGeometry(1.24, 1.16, 0.08, 48, 2)
    applyOrganicDisplacement(sauceGeo, { amplitude: 0.008, frequency: 6, octaves: 2, seed: 44 })
    const sauce = mesh(sauceGeo, createFilipinoMaterial('sauceBicolExpress'))
    sauce.position.y = 0.15
    group.add(sauce)
    liquidMesh = sauce

    for (const [x, z, rot] of [[-0.42, -0.2, 0.3], [0.42, -0.24, 1.5], [-0.24, 0.42, 2.2], [0.46, 0.36, 0.8]] as const) {
      const p = buildIngredient('pork-belly')
      p.position.set(x, 0.16, z)
      p.rotation.y = rot
      group.add(p)
      biteParts.push(p)
    }
    const sili = buildIngredient('chili-green')
    sili.scale.setScalar(1.2)
    sili.position.set(0.04, 0.38, 0.04)
    group.add(sili)
    biteParts.push(sili)

    const rings = buildIngredient('chili-rings')
    rings.scale.setScalar(1.2)
    rings.position.set(-0.18, 0.42, -0.04)
    group.add(rings)

    surfaceY = 0.26
    maxRadius = 1.24
  } else if (dishId === 'caldereta') {
    const bowl = buildCeramicBowl(1.44, 0.94, styleDef ? styleDef.baseHex : '#ffffff', styleDef ? styleDef.rimHex : '#c44b2d')
    addContainer(bowl)
    // Deep brick-red thick tomato-liver stew with uneven chunky roughness & subtle oil droplets!
    const stewGeo = new THREE.CylinderGeometry(1.32, 1.04, 0.18, 48, 3)
    applyOrganicDisplacement(stewGeo, { amplitude: 0.016, frequency: 8, octaves: 3, ridgeWeight: 0.25, seed: 59 })
    const stew = mesh(stewGeo, createFilipinoMaterial('sauceCaldereta'))
    stew.position.y = 0.8
    group.add(stew)
    liquidMesh = stew

    const b1 = buildIngredient('beef-cube')
    b1.scale.setScalar(1.18)
    b1.position.set(-0.34, 0.82, -0.1)
    group.add(b1)
    biteParts.push(b1)

    const b2 = buildIngredient('beef-cube')
    b2.scale.setScalar(1.15)
    b2.position.set(0.3, 0.82, 0.14)
    group.add(b2)
    biteParts.push(b2)

    const pot = buildIngredient('potato-cube')
    pot.scale.setScalar(1.2)
    pot.position.set(0.24, 0.88, -0.34)
    group.add(pot)
    biteParts.push(pot)

    const car = buildIngredient('carrot-bits')
    car.scale.setScalar(1.25)
    car.position.set(-0.38, 0.88, 0.28)
    group.add(car)
    biteParts.push(car)

    const pep = buildIngredient('bell-pepper-strip')
    pep.scale.setScalar(1.2)
    pep.position.set(0.06, 0.91, 0.36)
    group.add(pep)
    biteParts.push(pep)

    surfaceY = 0.94
    maxRadius = 1.02
  } else if (dishId === 'tapsilog') {
    addContainer(buildStyledPlate(1.82, plateStyle))

    const rice = buildIngredient('garlic-rice')
    rice.scale.setScalar(1.3)
    rice.position.set(-0.56, 0.13, -0.24)
    group.add(rice)
    biteParts.push(rice)

    for (const [x, z, rot] of [[0.52, -0.26, 0.3], [0.56, 0.24, -0.4], [0.18, 0.56, 0.9]] as const) {
      const t = buildIngredient('beef-tapa')
      t.scale.setScalar(1.06)
      t.position.set(x, 0.14, z)
      t.rotation.y = rot
      group.add(t)
      biteParts.push(t)
    }

    const egg = buildIngredient('egg-sunny')
    egg.scale.setScalar(1.12)
    egg.position.set(-0.52, 0.14, 0.52)
    group.add(egg)
    biteParts.push(egg)

    const tom = buildIngredient('tomato-wedge')
    tom.position.set(0.14, 0.15, -0.66)
    group.add(tom)

    surfaceY = 0.24
    maxRadius = 1.3
  } else if (dishId === 'tortang-talong') {
    addContainer(buildStyledPlate(1.8, plateStyle))
    const rice = buildIngredient('rice')
    rice.scale.setScalar(1.22)
    rice.position.set(-0.66, 0.13, -0.24)
    group.add(rice)
    biteParts.push(rice)

    for (const [x, z, rot] of [[0.34, -0.24, 0.22], [0.3, 0.26, -0.18]] as const) {
      const o = buildIngredient('eggplant-omelet')
      o.scale.setScalar(1.16)
      o.position.set(x, 0.14, z)
      o.rotation.y = rot
      group.add(o)
      biteParts.push(o)
    }

    const tom = buildIngredient('tomato-wedge')
    tom.position.set(-0.52, 0.15, 0.56)
    group.add(tom)
    biteParts.push(tom)

    const dip = buildIngredient('chili-sauce')
    dip.position.set(0.76, 0.14, 0.62)
    group.add(dip)
    biteParts.push(dip)

    surfaceY = 0.26
    maxRadius = 1.26
  } else if (dishId === 'pancit-canton') {
    addContainer(buildStyledPlate(1.82, plateStyle))
    for (const [x, z, rot] of [[0, 0, 0], [-0.36, 0.18, 1.2], [0.36, -0.16, 2.4]] as const) {
      const n = buildIngredient('canton-noodles')
      n.scale.setScalar(1.38)
      n.position.set(x, 0.14, z)
      n.rotation.y = rot
      group.add(n)
      biteParts.push(n)
    }
    const sh = buildIngredient('shrimp')
    sh.scale.setScalar(1.15)
    sh.position.set(0.32, 0.36, 0.22)
    group.add(sh)
    biteParts.push(sh)

    const cab = buildIngredient('cabbage')
    cab.position.set(-0.42, 0.32, -0.22)
    group.add(cab)
    biteParts.push(cab)

    const cal = buildIngredient('calamansi')
    cal.position.set(0.86, 0.16, 0.44)
    group.add(cal)

    surfaceY = 0.36
    maxRadius = 1.28
  } else if (dishId === 'palabok') {
    // Rebuilt Palabok (ZERO flat orange hockey puck!):
    // Tangled mounded nest of thin glossy yellow-orange bihon noodles + meandering annatto sauce ribbons + grounded toppings!
    addContainer(buildStyledPlate(1.82, plateStyle))

    // Layered tangled mound of thin bihon noodles with real height variation & rim overhangs
    const nestBase = buildIngredient('palabok-noodles')
    nestBase.scale.set(2.15, 1.35, 2.15)
    nestBase.position.set(0, 0.13, 0)
    group.add(nestBase)

    const nestTop = buildIngredient('palabok-noodles')
    nestTop.scale.set(1.55, 1.55, 1.55)
    nestTop.position.set(0.04, 0.24, -0.03)
    nestTop.rotation.y = 1.15
    group.add(nestTop)

    // Additional golden annatto-coated noodle strands trailing organically across the heaped mound!
    const coatedNoodleMat = createFilipinoMaterial('noodleSoy', { color: '#ef9836' })
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(a) * 0.95, 0.16 + (i % 3) * 0.04, Math.sin(a) * 0.95),
        new THREE.Vector3(Math.cos(a + 0.9) * 0.45, 0.42 + (i % 2) * 0.07, Math.sin(a + 0.9) * 0.45),
        new THREE.Vector3(Math.cos(a + 1.9) * 0.88, 0.18 + (i % 3) * 0.03, Math.sin(a + 1.9) * 0.88),
      ])
      group.add(mesh(new THREE.TubeGeometry(curve, 20, 0.024, 7, false), coatedNoodleMat))
    }

    // Rich glossy annatto-orange sauce ribbons draped organically over the noodle mound (NOT a flat disc!)
    const sauceMat = createFilipinoMaterial('palabokSauce')
    const sauceGroup = new THREE.Group()
    const ribbonPaths = [
      [
        new THREE.Vector3(-0.72, 0.25, -0.35),
        new THREE.Vector3(-0.18, 0.48, -0.1),
        new THREE.Vector3(0.32, 0.46, 0.18),
        new THREE.Vector3(0.76, 0.24, 0.36),
      ],
      [
        new THREE.Vector3(-0.62, 0.26, 0.46),
        new THREE.Vector3(-0.1, 0.5, 0.16),
        new THREE.Vector3(0.28, 0.48, -0.22),
        new THREE.Vector3(0.68, 0.25, -0.42),
      ],
      [
        new THREE.Vector3(-0.22, 0.42, -0.68),
        new THREE.Vector3(0.04, 0.53, 0),
        new THREE.Vector3(0.18, 0.4, 0.66),
      ],
    ]
    for (const pts of ribbonPaths) {
      const rGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.11, 10, false)
      rGeo.scale(1, 0.42, 1)
      applyOrganicDisplacement(rGeo, { amplitude: 0.014, frequency: 9, octaves: 3, seed: 91 })
      sauceGroup.add(mesh(rGeo, sauceMat))
    }
    group.add(sauceGroup)

    // Grounded Palabok toppings resting right on top of the heaped noodles & sauce ribbons!
    const sh1 = buildIngredient('shrimp')
    sh1.scale.setScalar(1.18)
    sh1.position.set(0.42, 0.45, -0.24)
    sh1.rotation.y = 0.5
    group.add(sh1)
    biteParts.push(sh1)

    const egg1 = buildIngredient('egg-half')
    egg1.scale.setScalar(1.08)
    egg1.position.set(-0.46, 0.44, 0.18)
    egg1.rotation.y = -0.4
    group.add(egg1)
    biteParts.push(egg1)

    const chi = buildIngredient('chicharon')
    chi.scale.setScalar(1.26)
    chi.position.set(0.06, 0.48, 0.36)
    group.add(chi)
    biteParts.push(chi)

    const sc = buildIngredient('scallions')
    sc.scale.setScalar(1.25)
    sc.position.set(-0.18, 0.49, -0.34)
    group.add(sc)
    biteParts.push(sc)

    const gar = buildIngredient('garlic-chips')
    gar.scale.setScalar(1.25)
    gar.position.set(0.44, 0.45, 0.32)
    group.add(gar)
    biteParts.push(gar)

    const cal = buildIngredient('calamansi')
    cal.scale.setScalar(0.95)
    cal.position.set(-0.88, 0.22, -0.48)
    group.add(cal)

    surfaceY = 0.48
    maxRadius = 1.26
  } else if (dishId === 'turon') {
    addContainer(buildStyledPlate(1.78, plateStyle))
    const rolls: Array<[number, number, number, number]> = [
      [-0.1, 0.14, -0.34, 0.2],
      [-0.08, 0.14, 0.04, 0.16],
      [-0.06, 0.14, 0.42, 0.12],
      [-0.08, 0.38, -0.14, 0.18],
      [-0.07, 0.38, 0.24, 0.14],
    ]
    for (const [x, y, z, rot] of rolls) {
      const r = buildIngredient('turon')
      r.scale.setScalar(1.18)
      r.position.set(x, y, z)
      r.rotation.y = rot
      group.add(r)
      biteParts.push(r)
    }
    surfaceY = 0.34
    maxRadius = 1.24
  } else {
    // Buko Pandan in chilled clear glass bowl with pale green creamy liquid, translucent emerald jelly & fibrous buko strips!
    const glassPts = [
      new THREE.Vector2(0, 0),
      new THREE.Vector2(0.58, 0),
      new THREE.Vector2(0.66, 0.12),
      new THREE.Vector2(1.16, 0.44),
      new THREE.Vector2(1.36, 0.92),
      new THREE.Vector2(1.29, 0.95),
      new THREE.Vector2(1.08, 0.46),
      new THREE.Vector2(0.56, 0.16),
      new THREE.Vector2(0, 0.16),
    ]
    const clearBowl = new THREE.Mesh(new THREE.LatheGeometry(glassPts, 48), glassMat('#eef8f1', 0.36))
    clearBowl.name = 'buko_pandan_glass_bowl'
    addContainer(clearBowl)
    const cream = mesh(
      new THREE.CylinderGeometry(1.22, 0.92, 0.56, 48),
      createFilipinoMaterial('sauceBukoPandan'),
    )
    cream.position.y = 0.56
    group.add(cream)
    liquidMesh = cream

    for (const [x, z, id] of [
      [-0.36, -0.18, 'pandan-jelly'],
      [0.34, -0.22, 'buko-strips'],
      [-0.24, 0.36, 'nata'],
      [0.32, 0.3, 'pandan-jelly'],
      [0, 0, 'buko-strips'],
    ] as const) {
      const it = buildIngredient(id)
      it.scale.setScalar(1.22)
      it.position.set(x, 0.85, z)
      group.add(it)
      biteParts.push(it)
    }

    surfaceY = 0.9
    maxRadius = 1.0
  }

  // Enforce strict flush grounding & anti-clipping inside bowl/plate walls (zero meshing!)
  const isBowl =
    dishId === 'sinigang' ||
    dishId === 'bulalo' ||
    dishId === 'kare-kare' ||
    dishId === 'tinola' ||
    dishId === 'arroz-caldo' ||
    dishId === 'caldereta' ||
    dishId === 'buko-pandan'
  const isGlass = dishId === 'halo-halo'
  const isSizzling = dishId === 'sisig'
  const isFlan = dishId === 'leche-flan'
  floorY = isGlass ? 1.88 : isBowl ? 0.88 : isSizzling ? 0.31 : dishId === 'adobo' ? 0.172 : 0.12
  const vesselCenterX = dishId === 'sinigang' ? -0.14 : dishId === 'kare-kare' ? -0.18 : 0
  const vesselCenterZ = dishId === 'sinigang' ? -0.08 : dishId === 'kare-kare' ? -0.06 : 0

  if (!isFlan && !isGlass) {
    for (const part of biteParts) {
      clampInsideVesselXZ(part, vesselCenterX, vesselCenterZ, maxRadius, 0.08)
      if (!isBowl && dishId !== 'lumpia' && dishId !== 'turon' && dishId !== 'palabok') {
        groundObjectToY(part, floorY, 0.004)
      }
    }
  }

  // Tag biteParts with appropriate layered interior cross-section kinds
  const defaultInteriorByDish: Partial<Record<DishId, BiteInteriorKind>> = {
    'leche-flan': 'custard',
    lumpia: 'lumpia',
    turon: 'turon',
    'tortang-talong': 'omelet',
    adobo: 'meat',
    bulalo: 'meat',
    'kare-kare': 'meat',
    caldereta: 'meat',
    tapsilog: 'meat',
    'bicol-express': 'meat',
    sinigang: 'meat',
    tinola: 'meat',
    sisig: 'meat',
    'arroz-caldo': 'crumb',
    'pancit-canton': 'crumb',
    palabok: 'crumb',
  }
  const fallbackKind = defaultInteriorByDish[dishId]
  for (const bp of biteParts) {
    if (!bp.userData.biteInteriorKind && fallbackKind) {
      bp.userData.biteInteriorKind = fallbackKind
    }
  }

  // Classify every direct child of `group` as either container (plate/bowl/tray) or food support
  const containerSet = new Set<THREE.Object3D>(containerObjects)
  const foodObjects = group.children.filter((ch) => !containerSet.has(ch))

  group.scale.setScalar(scale)
  return { group: shade(group), biteParts, containerObjects, foodObjects, liquidMesh, surfaceY, floorY, maxRadius }
}

export interface KitchenHubRefs {
  group: THREE.Group
  counterDishesGroup: THREE.Group
  kettleSpoutPos: THREE.Vector3
}

/**
 * Deterministic collision-free counter reroll packer (`layoutCounterDishes`).
 * - Disposes & clears all previous reroll meshes cleanly
 * - Computes each dish's exact world-space XZ bounding radius (plate rim, tray, sizzling trivet)
 * - Runs 16 relaxation separation passes enforcing `minGap >= 0.14` inside counter bounds
 * - Grounds every dish's `min.y` flush onto `counterTopY` + adds soft grounded contact AO
 */
export function layoutCounterDishes(
  container: THREE.Group,
  dishIds: DishId[],
  opts: {
    minX?: number
    maxX?: number
    minZ?: number
    maxZ?: number
    counterTopY?: number
    minGap?: number
  } = {},
) {
  // 1. Cleanly remove & dispose prior reroll meshes before generating the next batch
  while (container.children.length > 0) {
    const child = container.children[0]
    container.remove(child)
    disposeObject3D(child)
  }

  const minX = opts.minX ?? -3.15
  const maxX = opts.maxX ?? 3.15
  const minZ = opts.minZ ?? 0.72
  const maxZ = opts.maxZ ?? 1.62
  const counterTopY = opts.counterTopY ?? 0.06
  const minGap = opts.minGap ?? 0.15

  const picked = dishIds.slice(0, 4)
  if (picked.length === 0) return

  const shadowTex = createShadowCircleTexture()
  const items: Array<{
    id: DishId
    root: THREE.Group
    x: number
    z: number
    radius: number
  }> = []

  const tmpBox = new THREE.Box3()
  const tmpSize = new THREE.Vector3()
  const spanX = maxX - minX - 1.35

  picked.forEach((id, i) => {
    // Slightly compact scale so 4 large trays/platters/plates always breathe with visible counter gaps!
    const dishScale = id === 'sisig' || id === 'sinigang' || id === 'kare-kare' ? 0.315 : 0.335
    const built = buildFinishedDish(id, 'classic', dishScale)
    built.group.userData.dishId = id
    built.group.updateMatrixWorld(true)

    tmpBox.setFromObject(built.group)
    tmpBox.getSize(tmpSize)
    const radius = Math.max(tmpSize.x, tmpSize.z) * 0.5

    // Deterministic evenly-spaced horizontal seed with gentle staggered Z depth
    const frac = picked.length === 1 ? 0.5 : i / (picked.length - 1)
    const seedX = minX + 0.68 + frac * spanX
    const seedZ = 1.12 + (i % 2 === 0 ? 0.09 : -0.09)

    items.push({ id, root: built.group, x: seedX, z: seedZ, radius })
  })

  // 2. 16 iterative relaxation separation passes (zero overlapping circles + strict counter bounds!)
  for (let iter = 0; iter < 16; iter++) {
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i]
        const b = items[j]
        const dx = b.x - a.x
        const dz = b.z - a.z
        const dist = Math.hypot(dx, dz)
        const required = a.radius + b.radius + minGap
        if (dist < required) {
          const nx = dist > 0.0001 ? dx / dist : i < j ? 1 : -1
          const nz = dist > 0.0001 ? dz / dist : 0
          const push = (required - dist) * 0.54
          a.x -= nx * push
          a.z -= nz * push * 0.35
          b.x += nx * push
          b.z += nz * push * 0.35
        }
      }
    }
    for (const it of items) {
      it.x = THREE.MathUtils.clamp(it.x, minX + it.radius + 0.04, maxX - it.radius - 0.04)
      it.z = THREE.MathUtils.clamp(it.z, minZ + it.radius * 0.55, maxZ - it.radius * 0.55)
    }
  }

  // 3. Place, ground flush onto exact counter top Y, validate grounding, and add contact AO disc!
  for (const it of items) {
    it.root.position.set(it.x, counterTopY, it.z)
    container.add(it.root)
    groundObjectToY(it.root, counterTopY, 0.002)
    const check = validateGrounding(it.root, counterTopY, 0.025)
    if (!check.grounded) {
      groundObjectToY(it.root, counterTopY, 0.002)
    }

    // Grounded soft contact shadow/AO directly underneath every counter plate/bowl/trivet!
    const ao = new THREE.Mesh(
      new THREE.PlaneGeometry(it.radius * 2.25, it.radius * 2.1),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      }),
    )
    ao.rotation.x = -Math.PI / 2
    ao.position.set(it.x, counterTopY + 0.001, it.z)
    container.add(ao)
  }
}

export function populateCounterDishes(container: THREE.Group, dishIds: DishId[]) {
  layoutCounterDishes(container, dishIds)
}

/** Cozy clean muted-blue, muted-orange & white Filipino miniature kitchen hub with anti-plastic PBR decor! */
export function buildKitchenHub(initialDishes: DishId[] = ['adobo', 'bulalo', 'leche-flan', 'halo-halo']): KitchenHubRefs {
  const g = new THREE.Group()
  const tileTex = createTileBacksplashTexture()
  const whiteTex = createSpeckleTexture('#faf9f7', 260, 0.04)
  const woodDecorMat = createRealisticFoodMaterial('woodBoard', { color: '#e6d4bc' })
  const enamelBlueMat = createFilipinoMaterial('enameledAppliance')
  const brushedMetalMat = createFilipinoMaterial('brushedMetal')
  const castIronMat = createFilipinoMaterial('castIronGreasy')
  const ceramicWhiteMat = createRealisticFoodMaterial('ceramicDish', { color: '#faf8f4', map: whiteTex })

  const upperWall = mesh(new THREE.PlaneGeometry(14, 10), createRealisticFoodMaterial('powderyDust', { color: '#f6f4f0' }))
  upperWall.position.set(0, 3.2, -3.6)
  upperWall.castShadow = false
  g.add(upperWall)

  const tile = mesh(new THREE.PlaneGeometry(12, 3.4), toy('#ffffff', { map: tileTex, rough: 0.58, clear: 0.16 }))
  tile.position.set(0, 0.8, -3.55)
  tile.castShadow = false
  g.add(tile)

  // Matte-ceramic retro fridge on left — directly clickable to open the Ref!
  const fridgeGroup = new THREE.Group()
  fridgeGroup.userData.hubAction = 'fridge'
  const fridge = mesh(new RoundedBoxGeometry(2.05, 5.1, 1.9, 5, 0.26), ceramicWhiteMat)
  fridge.position.set(-3.15, 1.55, -2.1)
  fridgeGroup.add(fridge)
  const seam = mesh(new THREE.BoxGeometry(2.06, 0.04, 0.05), createRealisticFoodMaterial('powderyDust', { color: '#cfd6dc' }))
  seam.position.set(-3.15, 2.05, -1.12)
  fridgeGroup.add(seam)
  const h1 = mesh(new RoundedBoxGeometry(0.11, 0.88, 0.14, 2, 0.04), brushedMetalMat)
  h1.position.set(-2.42, 2.8, -1.04)
  fridgeGroup.add(h1)
  const h2 = mesh(new RoundedBoxGeometry(0.11, 1.32, 0.14, 2, 0.04), brushedMetalMat)
  h2.position.set(-2.42, 0.9, -1.04)
  fridgeGroup.add(h2)
  // Cute fridge magnets on the 3D fridge door
  const magColors = ['#d48d5d', '#8ba8ba', '#e8c468']
  magColors.forEach((col, i) => {
    const mag = mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 16), createRealisticFoodMaterial('ceramicDish', { color: col }))
    mag.rotation.x = Math.PI / 2
    mag.position.set(-3.55 + i * 0.36, 2.85 - (i % 2) * 0.34, -1.13)
    fridgeGroup.add(mag)
  })
  g.add(fridgeGroup)

  // Interactive Corkboard on kitchen wall above stove — directly clickable to view saved notes!
  const corkGroup = new THREE.Group()
  corkGroup.userData.hubAction = 'corkboard'
  const corkFrame = mesh(new RoundedBoxGeometry(2.35, 1.48, 0.14, 3, 0.04), createRealisticFoodMaterial('woodBoard', { color: '#c48f5c' }))
  corkFrame.position.set(0.05, 3.05, -3.5)
  corkGroup.add(corkFrame)
  const corkTex = createSpeckleTexture('#cf9e6c', 420, 0.12)
  const corkSurface = mesh(new THREE.BoxGeometry(2.12, 1.24, 0.05), createRealisticFoodMaterial('powderyDust', { color: '#cf9e6c', map: corkTex }))
  corkSurface.position.set(0.05, 3.05, -3.44)
  corkGroup.add(corkSurface)
  // Pinned mini sticky notes & thumbtacks
  const miniNotes: Array<[number, number, number, string, string]> = [
    [-0.58, 3.2, 0.07, '#fffdf7', '#d48d5d'],
    [0.05, 3.12, -0.05, '#f2f7fa', '#5f8296'],
    [0.64, 3.18, 0.08, '#fdf5eb', '#d48d5d'],
    [-0.25, 2.74, -0.04, '#ffffff', '#5f8296'],
    [0.38, 2.72, 0.05, '#fffdf7', '#d48d5d'],
  ]
  for (const [nx, ny, rot, paper, pinCol] of miniNotes) {
    const card = mesh(new THREE.BoxGeometry(0.42, 0.38, 0.02), createRealisticFoodMaterial('powderyDust', { color: paper }))
    card.position.set(nx, ny, -3.4)
    card.rotation.z = rot
    corkGroup.add(card)
    const pin = mesh(new THREE.SphereGeometry(0.042, 12, 10), createRealisticFoodMaterial('ceramicDish', { color: pinCol }))
    pin.position.set(nx, ny + 0.14, -3.37)
    corkGroup.add(pin)
  }
  g.add(corkGroup)

  // Muted-blue speckled enamel gas stove + brushed dials + cast-iron grates
  const stove = mesh(new RoundedBoxGeometry(3.1, 2.05, 2.1, 4, 0.12), enamelBlueMat)
  stove.position.set(0.05, 0.08, -2.1)
  g.add(stove)
  const backGuard = mesh(new RoundedBoxGeometry(3.1, 0.48, 0.24, 3, 0.06), enamelBlueMat)
  backGuard.position.set(0.05, 1.32, -3.02)
  g.add(backGuard)
  for (let i = 0; i < 4; i++) {
    const dial = mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.12, 22), ceramicWhiteMat)
    dial.rotation.x = Math.PI / 2
    dial.position.set(-0.92 + i * 0.64, 0.68, -0.98)
    g.add(dial)
    const tick = mesh(new THREE.BoxGeometry(0.035, 0.1, 0.04), createRealisticFoodMaterial('woodBoard', { color: '#d48d5d' }))
    tick.position.set(-0.92 + i * 0.64, 0.72, -0.9)
    g.add(tick)
  }
  for (const [bx, bz] of [[-0.72, -2.05], [0.82, -2.05]]) {
    const grate = mesh(new THREE.TorusGeometry(0.42, 0.045, 10, 24), castIronMat)
    grate.rotation.x = Math.PI / 2
    grate.position.set(bx, 1.14, bz)
    g.add(grate)
  }

  // Enamel white kettle + warm terracotta palayok
  const kettle = new THREE.Group()
  const kBody = mesh(new THREE.SphereGeometry(0.38, 24, 18), ceramicWhiteMat)
  kBody.scale.set(1, 0.88, 1)
  kBody.position.y = 0.28
  kettle.add(kBody)
  const kLid = mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.08, 18), ceramicWhiteMat)
  kLid.position.y = 0.62
  kettle.add(kLid)
  const kKnob = mesh(new THREE.SphereGeometry(0.06, 12, 10), createRealisticFoodMaterial('woodBoard', { color: '#d48d5d' }))
  kKnob.position.y = 0.7
  kettle.add(kKnob)
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.32, 0.22, 0),
    new THREE.Vector3(0.54, 0.36, 0),
    new THREE.Vector3(0.58, 0.64, 0),
    new THREE.Vector3(0.7, 0.72, 0),
  ])
  kettle.add(mesh(new THREE.TubeGeometry(spoutCurve, 14, 0.036, 10, false), ceramicWhiteMat))
  kettle.position.set(-0.72, 1.14, -2.05)
  g.add(kettle)

  const stovePot = buildVessel('palayok').group
  stovePot.scale.setScalar(0.35)
  stovePot.position.set(0.82, 1.13, -2.05)
  g.add(stovePot)

  // Floating wood shelf + speckled ceramic canisters
  const shelf = mesh(new RoundedBoxGeometry(1.95, 0.14, 0.85, 3, 0.04), woodDecorMat)
  shelf.position.set(2.55, 2.42, -3.1)
  g.add(shelf)
  const can1 = mesh(new THREE.CylinderGeometry(0.32, 0.3, 0.48, 24), enamelBlueMat)
  can1.position.set(2.26, 2.74, -3.1)
  g.add(can1)
  const can1Lid = mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.07, 24), createRealisticFoodMaterial('woodBoard', { color: '#d48d5d' }))
  can1Lid.position.set(2.26, 3.01, -3.1)
  g.add(can1Lid)
  const jar = mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 20), ceramicWhiteMat)
  jar.position.set(2.96, 2.66, -3.05)
  g.add(jar)
  const jarLid = mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 20), createRealisticFoodMaterial('woodBoard', { color: '#d48d5d' }))
  jarLid.position.set(2.96, 2.86, -3.05)
  g.add(jarLid)

  const sideCounter = mesh(new RoundedBoxGeometry(1.8, 1.9, 1.9, 3, 0.08), ceramicWhiteMat)
  sideCounter.position.set(2.55, 0.0, -2.1)
  g.add(sideCounter)
  const sideTop = mesh(new RoundedBoxGeometry(1.88, 0.12, 1.96, 2, 0.04), woodDecorMat)
  sideTop.position.set(2.55, 1.0, -2.1)
  g.add(sideTop)

  // Foreground kitchen butcher-block countertop (matte textured wood grain, ZERO plastic shine!)
  const counterTop = mesh(new RoundedBoxGeometry(7.6, 0.24, 2.55, 4, 0.08), woodDecorMat)
  counterTop.position.set(0, -0.06, 1.18)
  g.add(counterTop)
  const counterBase = mesh(new RoundedBoxGeometry(6.9, 1.65, 2.2, 3, 0.08), ceramic('#faf9f7'))
  counterBase.position.set(0, -1.0, 1.18)
  g.add(counterBase)

  const counterDishesGroup = new THREE.Group()
  populateCounterDishes(counterDishesGroup, initialDishes)
  g.add(counterDishesGroup)

  return {
    group: shade(g),
    counterDishesGroup,
    kettleSpoutPos: new THREE.Vector3(-0.02, 1.9, -2.05),
  }
}
