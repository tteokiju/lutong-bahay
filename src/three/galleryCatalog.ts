import * as THREE from 'three'
import { DISH_LIST, PLATING_ACCESSORIES, PLATING_DRINKS } from '../data/recipes'
import type { IngredientId } from '../types'
import { buildFinishedDish } from './dishes'
import {
  buildCuttingBoard,
  buildIceShaver,
  buildIngredient,
  buildKnife,
  buildPourContainer,
  buildPrepTray,
  buildRecipeBooklet3D,
  buildSidePrepBowl,
  buildSingleBurner,
  buildSinigangPacket,
  buildStrainer,
  buildTongs,
  buildVessel,
  buildWhisk,
  buildWoodenSpoon,
} from './ingredients'
import { mesh } from './materials'
import { applyOrganicDisplacement, createCrustyMesh, createWholeCornCobWithKernels } from './proceduralGeometry'
import { ALL_FOOD_PRESETS, createRealisticFoodMaterial } from './stylizedFoodMaterials'

export type GalleryCategory = 'all' | 'upgraded' | 'dishes' | 'ingredients' | 'decor' | 'cookware' | 'materials'

export interface GalleryModelItem {
  id: string
  name: string
  category: Exclude<GalleryCategory, 'all' | 'upgraded'>
  upgraded?: boolean
  subtitle?: string
  build: () => THREE.Object3D
}

export const GALLERY_CATEGORIES: Array<{ id: GalleryCategory; label: string }> = [
  { id: 'upgraded', label: 'Upgraded Filipino' },
  { id: 'all', label: 'All' },
  { id: 'dishes', label: 'Dishes (18)' },
  { id: 'ingredients', label: 'Ingredients' },
  { id: 'decor', label: 'Drinks & Decor' },
  { id: 'cookware', label: 'Cookware & Tools' },
  { id: 'materials', label: 'PBR Swatches' },
]

const UPGRADED_DISH_IDS = new Set([
  'bulalo',
  'sinigang',
  'kare-kare',
  'bicol-express',
  'caldereta',
  'sisig',
  'tapsilog',
  'tortang-talong',
  'pancit-canton',
  'palabok',
  'leche-flan',
  'halo-halo',
  'buko-pandan',
])

const UPGRADED_INGREDIENT_IDS = new Set([
  'rice',
  'garlic-rice',
  'canton-noodles',
  'carrot',
  'potato',
  'ginger',
  'papaya',
  'bell-pepper',
  'eggplant-whole',
  'eggplant-charred',
  'eggplant-omelet',
  'radish',
  'saba-whole',
  'banana',
  'chili',
  'chili-green',
  'calamansi',
  'kangkong',
  'pechay',
  'cabbage',
  'malunggay',
  'sitaw',
  'okra',
  'pork-belly',
  'pork-belly-raw',
  'pork-rib',
  'pork-grilled',
  'pork-bits',
  'beef-shank',
  'oxtail',
  'beef-tapa',
  'shrimp',
  'egg-half',
  'egg-sunny',
  'egg-yolk',
  'turon',
  'ube',
  'pandan-jelly',
  'buko-strips',
  'macapuno',
  'pinipig',
  'langka',
  'cherry',
  'mint',
  'cheese-grated',
  'caramel-drip',
])

const UPGRADED_DECOR_IDS = new Set(['tsokolate', 'iced-kape', 'calamansi-juice', 'sago-gulaman'])

const INGREDIENT_GALLERY_LIST: Array<{ id: IngredientId; name: string }> = [
  // Hero displaced & whole produce
  { id: 'chicken', name: 'Fried Chicken Drumstick' },
  { id: 'chicken-raw', name: 'Raw Chicken Drumstick' },
  { id: 'corn', name: 'Whole Corn Cob' },
  { id: 'garlic', name: 'Garlic Bulb' },
  { id: 'onion', name: 'Red Onion' },
  { id: 'tomato', name: 'Tomato' },
  { id: 'carrot', name: 'Carrot' },
  { id: 'potato', name: 'Potato' },
  { id: 'ginger', name: 'Ginger Root' },
  { id: 'papaya', name: 'Green Papaya' },
  { id: 'bell-pepper', name: 'Bell Pepper' },
  { id: 'eggplant-whole', name: 'Eggplant (Talong)' },
  { id: 'eggplant-charred', name: 'Charred Eggplant' },
  { id: 'eggplant-omelet', name: 'Tortang Talong Patty' },
  { id: 'saba-whole', name: 'Saba Banana' },
  // Proteins
  { id: 'pork-belly', name: 'Braised Pork Belly' },
  { id: 'pork-belly-raw', name: 'Raw Pork Belly' },
  { id: 'pork-rib', name: 'Pork Rib' },
  { id: 'pork-grilled', name: 'Grilled Pork (Sisig)' },
  { id: 'beef-shank', name: 'Beef Shank (Bulalo)' },
  { id: 'oxtail', name: 'Oxtail (Kare-Kare)' },
  { id: 'beef-tapa', name: 'Beef Tapa' },
  { id: 'beef-cube', name: 'Beef Caldereta Cubes' },
  { id: 'shrimp', name: 'Shrimp (Hipon)' },
  { id: 'chicharon', name: 'Chicharon Crumbles' },
  // Eggs & Rice
  { id: 'egg', name: 'Whole Egg' },
  { id: 'egg-half', name: 'Boiled Egg Half' },
  { id: 'egg-sunny', name: 'Sunny-Side Egg' },
  { id: 'egg-yolk', name: 'Raw Egg Yolk' },
  { id: 'rice', name: 'Steamed Rice' },
  { id: 'garlic-rice', name: 'Sinangag (Garlic Rice)' },
  // Rolls & Noodles
  { id: 'lumpia', name: 'Fried Lumpia' },
  { id: 'lumpia-raw', name: 'Raw Lumpia Roll' },
  { id: 'turon', name: 'Caramelized Turon' },
  { id: 'canton-noodles', name: 'Pancit Canton Noodles' },
  { id: 'palabok-noodles', name: 'Palabok Noodles' },
  // Greens & Aromatics
  { id: 'kangkong', name: 'Kangkong' },
  { id: 'pechay', name: 'Pechay' },
  { id: 'cabbage', name: 'Cabbage' },
  { id: 'malunggay', name: 'Malunggay Leaves' },
  { id: 'sitaw', name: 'String Beans (Sitaw)' },
  { id: 'okra', name: 'Okra' },
  { id: 'radish', name: 'Radish (Labanos)' },
  { id: 'calamansi', name: 'Calamansi' },
  { id: 'chili', name: 'Red Chili (Sili)' },
  { id: 'chili-green', name: 'Green Chili (Siling Haba)' },
  { id: 'bay-leaf', name: 'Bay Leaf (Laurel)' },
  { id: 'peppercorns', name: 'Whole Peppercorns' },
  { id: 'garlic-chips', name: 'Toasted Garlic Chips' },
  { id: 'scallions', name: 'Scallions' },
  { id: 'peanuts', name: 'Crushed Peanuts' },
  { id: 'bagoong', name: 'Bagoong Alamang' },
  // Sweets & Halo-Halo
  { id: 'ube', name: 'Ube Halaya' },
  { id: 'flan-slice', name: 'Leche Flan Slice' },
  { id: 'ice-cream', name: 'Ube Ice Cream Scoop' },
  { id: 'red-beans', name: 'Sweet Red Beans' },
  { id: 'nata', name: 'Nata de Coco' },
  { id: 'kaong', name: 'Green Kaong' },
  { id: 'gulaman', name: 'Red Gulaman' },
  { id: 'pandan-jelly', name: 'Pandan Jelly' },
  { id: 'buko-strips', name: 'Young Coconut Strips' },
  { id: 'banana', name: 'Sweetened Banana' },
  { id: 'pinipig', name: 'Toasted Pinipig' },
  { id: 'langka', name: 'Langka Strips' },
  { id: 'macapuno', name: 'Macapuno Strings' },
  { id: 'cherry', name: 'Maraschino Cherry' },
  { id: 'mint', name: 'Pandan / Mint Leaf' },
  { id: 'cheese-grated', name: 'Grated Cheese' },
  { id: 'caramel-drip', name: 'Caramel Drizzle' },
]

function buildCookwareItems(): GalleryModelItem[] {
  return [
    { id: 'vessel-palayok', name: 'Clay Palayok', category: 'cookware', build: () => buildVessel('palayok').group },
    { id: 'vessel-kawali', name: 'Kawali (Filipino Wok)', category: 'cookware', build: () => buildVessel('wok').group },
    { id: 'vessel-pan', name: 'Frying Pan', category: 'cookware', build: () => buildVessel('pan').group },
    { id: 'vessel-stockpot', name: 'Kaldero / Stockpot', category: 'cookware', build: () => buildVessel('stockpot').group },
    { id: 'vessel-steamer', name: 'Steamer & Llanera', category: 'cookware', build: () => buildVessel('steamer').group },
    { id: 'vessel-sizzling', name: 'Sizzling Plate', category: 'cookware', build: () => buildVessel('sizzling').group },
    { id: 'vessel-llanera', name: 'Llanera Tin', category: 'cookware', build: () => buildVessel('llanera').group },
    { id: 'vessel-bowl', name: 'Mixing Bowl', category: 'cookware', build: () => buildVessel('bowl').group },
    { id: 'vessel-glass', name: 'Halo-Halo Glass', category: 'cookware', build: () => buildVessel('glass').group },
    { id: 'tool-board', name: 'Wooden Cutting Board', category: 'cookware', build: () => buildCuttingBoard() },
    { id: 'tool-tray', name: 'Ingredient Prep Tray', category: 'cookware', build: () => buildPrepTray() },
    { id: 'tool-side-bowl', name: 'Side Prep Bowl', category: 'cookware', build: () => buildSidePrepBowl() },
    { id: 'tool-knife', name: "Chef's Knife", category: 'cookware', build: () => buildKnife() },
    { id: 'tool-tongs', name: 'Kitchen Tongs', category: 'cookware', build: () => buildTongs() },
    { id: 'tool-strainer', name: 'Fine Mesh Strainer', category: 'cookware', build: () => buildStrainer() },
    { id: 'tool-booklet', name: '3D Recipe Booklet', category: 'cookware', build: () => buildRecipeBooklet3D() },
    { id: 'tool-spoon', name: 'Wooden Spoon', category: 'cookware', build: () => buildWoodenSpoon(false) },
    { id: 'tool-ladle', name: 'Skimming Ladle', category: 'cookware', build: () => buildWoodenSpoon(true) },
    { id: 'tool-whisk', name: 'Wire Whisk', category: 'cookware', build: () => buildWhisk() },
    { id: 'tool-shaver', name: 'Halo-Halo Ice Shaver', category: 'cookware', build: () => buildIceShaver().group },
    { id: 'tool-burner', name: 'Single Stove Burner', category: 'cookware', build: () => buildSingleBurner().group },
    { id: 'pack-sinigang', name: 'Knorr Sinigang Mix', category: 'cookware', build: () => buildSinigangPacket().group },
    {
      id: 'bottle-toyo',
      name: 'Silver Swan Toyo',
      category: 'cookware',
      build: () => buildPourContainer({ label: 'SILVER SWAN', color: '#421e0d', kind: 'bottle' }).group,
    },
    {
      id: 'can-alaska',
      name: 'Alaska Evap Can',
      category: 'cookware',
      build: () => buildPourContainer({ label: 'ALASKA EVAP', color: '#fdfaf1', kind: 'can' }).group,
    },
  ]
}

function buildMaterialSwatchItems(): GalleryModelItem[] {
  return ALL_FOOD_PRESETS.map((entry, idx) => ({
    id: `mat-${entry.preset}`,
    name: entry.label,
    category: 'materials' as const,
    subtitle: entry.preset,
    build: () => {
      if (entry.sampleShape === 'drumstick') return createCrustyMesh('drumstick', { seed: 37 })
      if (entry.sampleShape === 'bun') return createCrustyMesh('bun', { seed: 29 })
      if (entry.sampleShape === 'corn') return createWholeCornCobWithKernels({ length: 0.84, strips: 8, kernelsPerStrip: 9, seed: 51 }).group
      if (entry.sampleShape === 'tomato') return createCrustyMesh('tomato', { seed: 19 })
      const mat = createRealisticFoodMaterial(entry.preset)
      let geo: THREE.BufferGeometry
      if (entry.sampleShape === 'donut') {
        geo = applyOrganicDisplacement(new THREE.TorusGeometry(0.32, 0.14, 24, 42), { amplitude: 0.024, frequency: 7.5, octaves: 3, seed: idx + 2 })
      } else if (entry.sampleShape === 'box') {
        geo = applyOrganicDisplacement(new THREE.BoxGeometry(0.68, 0.44, 0.56, 16, 12, 16), {
          amplitude: 0.026,
          frequency: 6.2,
          octaves: 4,
          ridgeWeight: entry.preset === 'crinkledFoil' ? 0.65 : 0.25,
          seed: idx + 3,
        })
      } else {
        geo = applyOrganicDisplacement(new THREE.SphereGeometry(0.4, 36, 26), {
          amplitude: 0.028,
          frequency: 7,
          octaves: 4,
          ridgeWeight: entry.preset === 'bakedCheeseCorn' ? 0.55 : 0.15,
          seed: idx + 4,
        })
      }
      return mesh(geo, mat)
    },
  }))
}

export function getGalleryCatalog(): GalleryModelItem[] {
  const dishes: GalleryModelItem[] = DISH_LIST.map((d) => ({
    id: `dish-${d.id}`,
    name: d.name,
    category: 'dishes',
    upgraded: UPGRADED_DISH_IDS.has(d.id),
    subtitle: d.category,
    build: () => buildFinishedDish(d.id, 'classic', 1.0).group,
  }))

  const ingredients: GalleryModelItem[] = INGREDIENT_GALLERY_LIST.map((it) => ({
    id: `ing-${it.id}`,
    name: it.name,
    category: 'ingredients',
    upgraded: UPGRADED_INGREDIENT_IDS.has(it.id),
    build: () =>
      it.id === 'corn'
        ? createWholeCornCobWithKernels({ length: 0.94, strips: 8, kernelsPerStrip: 11, seed: 61 }).group
        : buildIngredient(it.id),
  }))

  const decor: GalleryModelItem[] = [...PLATING_DRINKS, ...PLATING_ACCESSORIES].map((it) => ({
    id: `decor-${it.id}`,
    name: it.label,
    category: 'decor',
    upgraded: UPGRADED_DECOR_IDS.has(it.id),
    build: () => buildIngredient(it.id),
  }))

  return [...dishes, ...ingredients, ...decor, ...buildCookwareItems(), ...buildMaterialSwatchItems()]
}
