import * as THREE from 'three'
import { getGraphicsQuality, type GraphicsQuality } from './stylizedFoodMaterials'

export type FilipinoFoodKey =
  | 'brothBulalo'
  | 'brothSinigang'
  | 'sauceKareKare'
  | 'sauceBicolExpress'
  | 'sauceCaldereta'
  | 'sauceBukoPandan'
  | 'tsokolateFoam'
  | 'custardPored'
  | 'caramelPool'
  | 'shavedIceCrystal'
  | 'castIronGreasy'
  | 'riceGrain'
  | 'garlicRiceGrain'
  | 'noodleSoy'
  | 'noodlePalabok'
  | 'carrotRings'
  | 'potatoSkin'
  | 'potatoFlesh'
  | 'gingerSkin'
  | 'gingerFlesh'
  | 'papayaRind'
  | 'papayaFlesh'
  | 'bellPepperWaxy'
  | 'eggplantWaxy'
  | 'eggplantCharred'
  | 'eggBatterSkirt'
  | 'radishRoot'
  | 'radishSlice'
  | 'sabaPeel'
  | 'sabaFlesh'
  | 'chiliRedWaxy'
  | 'chiliGreenWaxy'
  | 'leafKangkong'
  | 'leafPechay'
  | 'leafCabbage'
  | 'leafMalunggay'
  | 'podSitaw'
  | 'podOkra'
  | 'sisigGrilledPork'
  | 'beefShankFibrous'
  | 'beefMarrow'
  | 'beefTapaFibrous'
  | 'shrimpShell'
  | 'boiledYolkChalky'
  | 'eggWhiteSatin'
  | 'eggWhiteCrispy'
  | 'rawEggYolk'
  | 'turonWrapper'
  | 'turonCaramel'
  | 'ubeHalaya'
  | 'pandanJelly'
  | 'bukoStrip'
  | 'nataCube'
  | 'kaongBead'
  | 'citrusRind'
  | 'citrusPulp'
  | 'porkRawLean'
  | 'porkBraisedGlaze'
  | 'porkGrilledChar'
  | 'palabokSauce'
  | 'cherryRuby'
  | 'cheeseCheddar'
  | 'pinipigFlake'
  | 'langkaStrand'
  | 'enameledAppliance'
  | 'brushedMetal'
  | 'custardInterior'
  | 'crumbInterior'
  | 'lumpiaFillingInterior'
  | 'meatFibrousInterior'
  | 'eggplantInterior'

export interface FilipinoFoodPresetSpec {
  label: string
  baseColor: string
  accentColor: string
  creviceColor: string
  /** Explicit [min, max] mapped into 512x512 roughnessMap (material roughness = 1.0). */
  roughness: [number, number]
  clearcoat: number
  clearcoatRoughness: number
  normalStrength: number
  metalness?: number
  displacement: {
    amplitude: number
    frequency: number
    ridgeWeight: number
    octaves: number
  }
  subsurface: {
    sheen: number
    sheenColor: string
    sheenRoughness: number
    opacity?: number
  }
  pattern:
    | 'brothRipples'
    | 'oilDroplets'
    | 'annattoRim'
    | 'chiliOilRim'
    | 'thickStew'
    | 'cocoaFoam'
    | 'microPores'
    | 'caramelRing'
    | 'iceCrystal'
    | 'castIron'
    | 'grainyMatte'
    | 'woodyRings'
    | 'dustyDimples'
    | 'fibrousStriated'
    | 'charredBlister'
    | 'leafVeins'
    | 'waxySmooth'
    | 'crispyRim'
    | 'chalkyCrumb'
    | 'glossyWet'
    | 'ubeGrain'
    | 'emeraldGel'
}

/**
 * Dedicated Filipino 3D Food Material & Displacement Preset Map (`FILIPINO_FOOD_PRESETS`).
 * Calibrated for strict anti-plastic realism under kitchen daylight:
 * - Matte dry surfaces: 0.78–0.96 roughness, clearcoat = 0
 * - Crispy / charred surfaces: 0.45–0.75 roughness, oil highlights only on raised ridges
 * - Wet sauces / broths / yolks: 0.14–0.32 roughness, subtle localized clearcoat
 */
export const FILIPINO_FOOD_PRESETS: Record<FilipinoFoodKey, FilipinoFoodPresetSpec> = {
  brothBulalo: {
    label: 'Bulalo Golden Broth',
    baseColor: '#d9b466',
    accentColor: '#f2dc9b',
    creviceColor: '#a67d34',
    roughness: [0.14, 0.28],
    clearcoat: 0.42,
    clearcoatRoughness: 0.14,
    normalStrength: 0.55,
    displacement: { amplitude: 0.008, frequency: 6, ridgeWeight: 0, octaves: 2 },
    subsurface: { sheen: 0.08, sheenColor: '#fff4d4', sheenRoughness: 0.4, opacity: 0.88 },
    pattern: 'brothRipples',
  },
  brothSinigang: {
    label: 'Sinigang Tamarind Broth',
    baseColor: '#c98856',
    accentColor: '#e2a973',
    creviceColor: '#91522b',
    roughness: [0.16, 0.32],
    clearcoat: 0.36,
    clearcoatRoughness: 0.18,
    normalStrength: 0.5,
    displacement: { amplitude: 0.006, frequency: 7, ridgeWeight: 0, octaves: 2 },
    subsurface: { sheen: 0.12, sheenColor: '#ffe3c4', sheenRoughness: 0.45, opacity: 0.91 },
    pattern: 'oilDroplets',
  },
  sauceKareKare: {
    label: 'Kare-Kare Peanut Sauce',
    baseColor: '#c97828',
    accentColor: '#e09638',
    creviceColor: '#8f4614',
    roughness: [0.42, 0.66],
    clearcoat: 0.12,
    clearcoatRoughness: 0.42,
    normalStrength: 0.9,
    displacement: { amplitude: 0.012, frequency: 6.5, ridgeWeight: 0.15, octaves: 3 },
    subsurface: { sheen: 0.24, sheenColor: '#ffd28e', sheenRoughness: 0.68, opacity: 0.98 },
    pattern: 'annattoRim',
  },
  sauceBicolExpress: {
    label: 'Bicol Express Coconut Sauce',
    baseColor: '#e7d2a8',
    accentColor: '#d95526',
    creviceColor: '#b99c6b',
    roughness: [0.22, 0.44],
    clearcoat: 0.26,
    clearcoatRoughness: 0.28,
    normalStrength: 0.72,
    displacement: { amplitude: 0.01, frequency: 6, ridgeWeight: 0.1, octaves: 3 },
    subsurface: { sheen: 0.18, sheenColor: '#fff5df', sheenRoughness: 0.52, opacity: 0.96 },
    pattern: 'chiliOilRim',
  },
  sauceCaldereta: {
    label: 'Caldereta Tomato-Liver Stew',
    baseColor: '#9f331a',
    accentColor: '#cf5724',
    creviceColor: '#61190c',
    roughness: [0.3, 0.62],
    clearcoat: 0.22,
    clearcoatRoughness: 0.32,
    normalStrength: 1.1,
    displacement: { amplitude: 0.018, frequency: 8.5, ridgeWeight: 0.28, octaves: 3 },
    subsurface: { sheen: 0.14, sheenColor: '#f5a87e', sheenRoughness: 0.6, opacity: 0.98 },
    pattern: 'thickStew',
  },
  sauceBukoPandan: {
    label: 'Buko Pandan Cream',
    baseColor: '#d3ead0',
    accentColor: '#eaf6e6',
    creviceColor: '#9bc498',
    roughness: [0.24, 0.42],
    clearcoat: 0.28,
    clearcoatRoughness: 0.26,
    normalStrength: 0.45,
    displacement: { amplitude: 0.006, frequency: 5, ridgeWeight: 0, octaves: 2 },
    subsurface: { sheen: 0.22, sheenColor: '#f3fff0', sheenRoughness: 0.5, opacity: 0.94 },
    pattern: 'brothRipples',
  },
  tsokolateFoam: {
    label: 'Tablea Tsokolate Cocoa',
    baseColor: '#452414',
    accentColor: '#7a4b32',
    creviceColor: '#251108',
    roughness: [0.46, 0.78],
    clearcoat: 0.14,
    clearcoatRoughness: 0.46,
    normalStrength: 1.15,
    displacement: { amplitude: 0.014, frequency: 12, ridgeWeight: 0.2, octaves: 3 },
    subsurface: { sheen: 0.28, sheenColor: '#b38362', sheenRoughness: 0.74 },
    pattern: 'cocoaFoam',
  },
  custardPored: {
    label: 'Leche Flan Custard',
    baseColor: '#f4d98c',
    accentColor: '#e8b352',
    creviceColor: '#c9882f',
    roughness: [0.36, 0.56],
    clearcoat: 0.18,
    clearcoatRoughness: 0.36,
    normalStrength: 0.75,
    displacement: { amplitude: 0.008, frequency: 11, ridgeWeight: 0.08, octaves: 3 },
    subsurface: { sheen: 0.26, sheenColor: '#fff5d1', sheenRoughness: 0.58 },
    pattern: 'microPores',
  },
  caramelPool: {
    label: 'Dark Amber Caramel',
    baseColor: '#781d08',
    accentColor: '#b04012',
    creviceColor: '#430d03',
    roughness: [0.14, 0.26],
    clearcoat: 0.52,
    clearcoatRoughness: 0.12,
    normalStrength: 0.3,
    displacement: { amplitude: 0.004, frequency: 5, ridgeWeight: 0, octaves: 2 },
    subsurface: { sheen: 0.04, sheenColor: '#ffaa66', sheenRoughness: 0.25, opacity: 0.92 },
    pattern: 'caramelRing',
  },
  shavedIceCrystal: {
    label: 'Halo-Halo Shaved Ice',
    baseColor: '#f4f8fb',
    accentColor: '#ffffff',
    creviceColor: '#cbdbe6',
    roughness: [0.44, 0.86],
    clearcoat: 0.18,
    clearcoatRoughness: 0.44,
    normalStrength: 1.35,
    displacement: { amplitude: 0.032, frequency: 14, ridgeWeight: 0.55, octaves: 4 },
    subsurface: { sheen: 0.34, sheenColor: '#ffffff', sheenRoughness: 0.55, opacity: 0.84 },
    pattern: 'iceCrystal',
  },
  castIronGreasy: {
    label: 'Seasoned Cast Iron',
    baseColor: '#25272b',
    accentColor: '#3a3d42',
    creviceColor: '#141517',
    roughness: [0.58, 0.88],
    clearcoat: 0.08,
    clearcoatRoughness: 0.52,
    normalStrength: 1.25,
    metalness: 0.42,
    displacement: { amplitude: 0.006, frequency: 15, ridgeWeight: 0.3, octaves: 3 },
    subsurface: { sheen: 0.04, sheenColor: '#7a7d85', sheenRoughness: 0.7 },
    pattern: 'castIron',
  },
  riceGrain: {
    label: 'Steamed Rice Grains',
    baseColor: '#f7f4ec',
    accentColor: '#ffffff',
    creviceColor: '#dcd5c7',
    roughness: [0.55, 0.78],
    clearcoat: 0,
    clearcoatRoughness: 0.85,
    normalStrength: 0.75,
    displacement: { amplitude: 0.012, frequency: 14, ridgeWeight: 0.15, octaves: 3 },
    subsurface: { sheen: 0.32, sheenColor: '#ffffff', sheenRoughness: 0.65 },
    pattern: 'grainyMatte',
  },
  garlicRiceGrain: {
    label: 'Garlic Sinangag Grains',
    baseColor: '#eedcb0',
    accentColor: '#d9a44c',
    creviceColor: '#c2a673',
    roughness: [0.5, 0.74],
    clearcoat: 0.06,
    clearcoatRoughness: 0.58,
    normalStrength: 0.85,
    displacement: { amplitude: 0.014, frequency: 14, ridgeWeight: 0.2, octaves: 3 },
    subsurface: { sheen: 0.26, sheenColor: '#fff1d1', sheenRoughness: 0.62 },
    pattern: 'grainyMatte',
  },
  noodleSoy: {
    label: 'Pancit Canton Noodles',
    baseColor: '#cc923e',
    accentColor: '#9e5d1f',
    creviceColor: '#6f3e12',
    roughness: [0.46, 0.74],
    clearcoat: 0.14,
    clearcoatRoughness: 0.44,
    normalStrength: 0.95,
    displacement: { amplitude: 0.014, frequency: 12, ridgeWeight: 0.25, octaves: 3 },
    subsurface: { sheen: 0.18, sheenColor: '#ffe0a3', sheenRoughness: 0.6 },
    pattern: 'fibrousStriated',
  },
  noodlePalabok: {
    label: 'Palabok Rice Noodles',
    baseColor: '#f2e7d0',
    accentColor: '#e5d1ac',
    creviceColor: '#c7b38f',
    roughness: [0.52, 0.76],
    clearcoat: 0.08,
    clearcoatRoughness: 0.54,
    normalStrength: 0.72,
    displacement: { amplitude: 0.01, frequency: 10, ridgeWeight: 0.15, octaves: 3 },
    subsurface: { sheen: 0.24, sheenColor: '#fffdf7', sheenRoughness: 0.65 },
    pattern: 'grainyMatte',
  },
  carrotRings: {
    label: 'Carrot Skin',
    baseColor: '#de6f26',
    accentColor: '#eb8738',
    creviceColor: '#a34712',
    roughness: [0.78, 0.88],
    clearcoat: 0,
    clearcoatRoughness: 0.9,
    normalStrength: 1.25,
    displacement: { amplitude: 0.014, frequency: 9, ridgeWeight: 0.2, octaves: 3 },
    subsurface: { sheen: 0.16, sheenColor: '#ffbf85', sheenRoughness: 0.78 },
    pattern: 'woodyRings',
  },
  potatoSkin: {
    label: 'Potato Dusty Skin',
    baseColor: '#c49d6c',
    accentColor: '#d9b98c',
    creviceColor: '#87633c',
    roughness: [0.85, 0.95],
    clearcoat: 0,
    clearcoatRoughness: 0.95,
    normalStrength: 1.35,
    displacement: { amplitude: 0.026, frequency: 5.5, ridgeWeight: 0.18, octaves: 4 },
    subsurface: { sheen: 0.22, sheenColor: '#f0dec2', sheenRoughness: 0.85 },
    pattern: 'dustyDimples',
  },
  potatoFlesh: {
    label: 'Potato Starchy Interior',
    baseColor: '#f0dfab',
    accentColor: '#f7ecc8',
    creviceColor: '#d1be82',
    roughness: [0.78, 0.9],
    clearcoat: 0,
    clearcoatRoughness: 0.9,
    normalStrength: 0.9,
    displacement: { amplitude: 0.014, frequency: 8, ridgeWeight: 0.15, octaves: 3 },
    subsurface: { sheen: 0.24, sheenColor: '#fff9e6', sheenRoughness: 0.82 },
    pattern: 'grainyMatte',
  },
  gingerSkin: {
    label: 'Ginger Papery Skin',
    baseColor: '#c7a069',
    accentColor: '#dfc08c',
    creviceColor: '#886538',
    roughness: [0.8, 0.94],
    clearcoat: 0,
    clearcoatRoughness: 0.94,
    normalStrength: 1.4,
    displacement: { amplitude: 0.028, frequency: 7.5, ridgeWeight: 0.35, octaves: 4 },
    subsurface: { sheen: 0.22, sheenColor: '#f0dab0', sheenRoughness: 0.84 },
    pattern: 'woodyRings',
  },
  gingerFlesh: {
    label: 'Ginger Fibrous Cut',
    baseColor: '#f0d87d',
    accentColor: '#f7e5a1',
    creviceColor: '#cca94a',
    roughness: [0.3, 0.48],
    clearcoat: 0.22,
    clearcoatRoughness: 0.35,
    normalStrength: 1.05,
    displacement: { amplitude: 0.008, frequency: 12, ridgeWeight: 0.25, octaves: 3 },
    subsurface: { sheen: 0.2, sheenColor: '#fff6cc', sheenRoughness: 0.6 },
    pattern: 'fibrousStriated',
  },
  papayaRind: {
    label: 'Green Papaya Rind',
    baseColor: '#5c8c42',
    accentColor: '#7eb05b',
    creviceColor: '#3a5e28',
    roughness: [0.78, 0.9],
    clearcoat: 0,
    clearcoatRoughness: 0.9,
    normalStrength: 1.1,
    displacement: { amplitude: 0.016, frequency: 5, ridgeWeight: 0.15, octaves: 3 },
    subsurface: { sheen: 0.2, sheenColor: '#c2e0a8', sheenRoughness: 0.78 },
    pattern: 'dustyDimples',
  },
  papayaFlesh: {
    label: 'Green Papaya Flesh',
    baseColor: '#e4efd1',
    accentColor: '#f2f7e4',
    creviceColor: '#bdd19d',
    roughness: [0.24, 0.42],
    clearcoat: 0.25,
    clearcoatRoughness: 0.3,
    normalStrength: 0.7,
    displacement: { amplitude: 0.008, frequency: 8, ridgeWeight: 0.1, octaves: 2 },
    subsurface: { sheen: 0.2, sheenColor: '#f7ffea', sheenRoughness: 0.55 },
    pattern: 'grainyMatte',
  },
  bellPepperWaxy: {
    label: 'Bell Pepper Waxy Skin',
    baseColor: '#cc3629',
    accentColor: '#e3523e',
    creviceColor: '#8a1c14',
    roughness: [0.35, 0.5],
    clearcoat: 0.26,
    clearcoatRoughness: 0.32,
    normalStrength: 0.65,
    displacement: { amplitude: 0.014, frequency: 4.5, ridgeWeight: 0.1, octaves: 3 },
    subsurface: { sheen: 0.1, sheenColor: '#ff9a8a', sheenRoughness: 0.48 },
    pattern: 'waxySmooth',
  },
  eggplantWaxy: {
    label: 'Eggplant Violet Skin',
    baseColor: '#4c225c',
    accentColor: '#69347d',
    creviceColor: '#291033',
    roughness: [0.32, 0.54],
    clearcoat: 0.28,
    clearcoatRoughness: 0.3,
    normalStrength: 0.78,
    displacement: { amplitude: 0.016, frequency: 6, ridgeWeight: 0.15, octaves: 3 },
    subsurface: { sheen: 0.12, sheenColor: '#b985cc', sheenRoughness: 0.5 },
    pattern: 'waxySmooth',
  },
  eggplantCharred: {
    label: 'Charred Eggplant Skin',
    baseColor: '#332420',
    accentColor: '#594235',
    creviceColor: '#150f0d',
    roughness: [0.78, 0.95],
    clearcoat: 0,
    clearcoatRoughness: 0.94,
    normalStrength: 1.45,
    displacement: { amplitude: 0.028, frequency: 9.5, ridgeWeight: 0.62, octaves: 4 },
    subsurface: { sheen: 0.12, sheenColor: '#8c7566', sheenRoughness: 0.88 },
    pattern: 'charredBlister',
  },
  eggBatterSkirt: {
    label: 'Tortang Talong Egg Skirt',
    baseColor: '#d99e42',
    accentColor: '#f2ca74',
    creviceColor: '#8a4c18',
    roughness: [0.48, 0.76],
    clearcoat: 0.1,
    clearcoatRoughness: 0.46,
    normalStrength: 1.38,
    displacement: { amplitude: 0.036, frequency: 10.5, ridgeWeight: 0.56, octaves: 4 },
    subsurface: { sheen: 0.16, sheenColor: '#ffe3a3', sheenRoughness: 0.66 },
    pattern: 'charredBlister',
  },
  radishRoot: {
    label: 'Radish Matte Root',
    baseColor: '#f0ece1',
    accentColor: '#faf7f0',
    creviceColor: '#cfc6b6',
    roughness: [0.78, 0.9],
    clearcoat: 0,
    clearcoatRoughness: 0.9,
    normalStrength: 1.05,
    displacement: { amplitude: 0.012, frequency: 8, ridgeWeight: 0.15, octaves: 3 },
    subsurface: { sheen: 0.22, sheenColor: '#ffffff', sheenRoughness: 0.76 },
    pattern: 'woodyRings',
  },
  radishSlice: {
    label: 'Radish Translucent Slice',
    baseColor: '#f4f2ec',
    accentColor: '#e8d9dc',
    creviceColor: '#d8d4ca',
    roughness: [0.22, 0.38],
    clearcoat: 0.28,
    clearcoatRoughness: 0.26,
    normalStrength: 0.55,
    displacement: { amplitude: 0.006, frequency: 9, ridgeWeight: 0.05, octaves: 2 },
    subsurface: { sheen: 0.2, sheenColor: '#fff5f7', sheenRoughness: 0.48, opacity: 0.92 },
    pattern: 'grainyMatte',
  },
  sabaPeel: {
    label: 'Saba Banana Peel',
    baseColor: '#d6ae3e',
    accentColor: '#e8ca64',
    creviceColor: '#7d561f',
    roughness: [0.64, 0.84],
    clearcoat: 0.04,
    clearcoatRoughness: 0.7,
    normalStrength: 1.05,
    displacement: { amplitude: 0.016, frequency: 6.5, ridgeWeight: 0.22, octaves: 3 },
    subsurface: { sheen: 0.18, sheenColor: '#fff0b3', sheenRoughness: 0.72 },
    pattern: 'dustyDimples',
  },
  sabaFlesh: {
    label: 'Saba Sweet Interior',
    baseColor: '#ebbd52',
    accentColor: '#f6d67a',
    creviceColor: '#b57b24',
    roughness: [0.34, 0.54],
    clearcoat: 0.18,
    clearcoatRoughness: 0.36,
    normalStrength: 0.85,
    displacement: { amplitude: 0.01, frequency: 10, ridgeWeight: 0.18, octaves: 3 },
    subsurface: { sheen: 0.2, sheenColor: '#fff1bd', sheenRoughness: 0.58 },
    pattern: 'fibrousStriated',
  },
  chiliRedWaxy: {
    label: 'Red Sili Skin',
    baseColor: '#cf2c22',
    accentColor: '#eb4938',
    creviceColor: '#7a130e',
    roughness: [0.3, 0.45],
    clearcoat: 0.3,
    clearcoatRoughness: 0.26,
    normalStrength: 0.7,
    displacement: { amplitude: 0.008, frequency: 9, ridgeWeight: 0.18, octaves: 3 },
    subsurface: { sheen: 0.1, sheenColor: '#ff9685', sheenRoughness: 0.45 },
    pattern: 'waxySmooth',
  },
  chiliGreenWaxy: {
    label: 'Green Siling Haba',
    baseColor: '#4f8c34',
    accentColor: '#6db048',
    creviceColor: '#2d571b',
    roughness: [0.32, 0.48],
    clearcoat: 0.26,
    clearcoatRoughness: 0.28,
    normalStrength: 0.72,
    displacement: { amplitude: 0.01, frequency: 8.5, ridgeWeight: 0.2, octaves: 3 },
    subsurface: { sheen: 0.12, sheenColor: '#b8ed96', sheenRoughness: 0.5 },
    pattern: 'waxySmooth',
  },
  leafKangkong: {
    label: 'Kangkong Leaves',
    baseColor: '#3f7d34',
    accentColor: '#5ea14d',
    creviceColor: '#244d1d',
    roughness: [0.55, 0.75],
    clearcoat: 0.04,
    clearcoatRoughness: 0.62,
    normalStrength: 1.25,
    displacement: { amplitude: 0.022, frequency: 8.5, ridgeWeight: 0.28, octaves: 3 },
    subsurface: { sheen: 0.28, sheenColor: '#a6de8c', sheenRoughness: 0.65 },
    pattern: 'leafVeins',
  },
  leafPechay: {
    label: 'Pechay Leaves',
    baseColor: '#4d8f3c',
    accentColor: '#71b356',
    creviceColor: '#2c5922',
    roughness: [0.56, 0.76],
    clearcoat: 0.04,
    clearcoatRoughness: 0.64,
    normalStrength: 1.3,
    displacement: { amplitude: 0.024, frequency: 9, ridgeWeight: 0.3, octaves: 3 },
    subsurface: { sheen: 0.28, sheenColor: '#c3ebaa', sheenRoughness: 0.66 },
    pattern: 'leafVeins',
  },
  leafCabbage: {
    label: 'Crinkled Cabbage',
    baseColor: '#7cc258',
    accentColor: '#cde8b5',
    creviceColor: '#4a8532',
    roughness: [0.62, 0.84],
    clearcoat: 0,
    clearcoatRoughness: 0.8,
    normalStrength: 1.35,
    displacement: { amplitude: 0.03, frequency: 8, ridgeWeight: 0.38, octaves: 4 },
    subsurface: { sheen: 0.32, sheenColor: '#e2f7d0', sheenRoughness: 0.72 },
    pattern: 'leafVeins',
  },
  leafMalunggay: {
    label: 'Malunggay Leaflets',
    baseColor: '#448236',
    accentColor: '#69ad50',
    creviceColor: '#27521d',
    roughness: [0.64, 0.82],
    clearcoat: 0,
    clearcoatRoughness: 0.82,
    normalStrength: 0.9,
    displacement: { amplitude: 0.008, frequency: 12, ridgeWeight: 0.15, octaves: 2 },
    subsurface: { sheen: 0.36, sheenColor: '#c2f09c', sheenRoughness: 0.6 },
    pattern: 'leafVeins',
  },
  podSitaw: {
    label: 'Sitaw String Beans',
    baseColor: '#4c8c3a',
    accentColor: '#6eb053',
    creviceColor: '#2c5920',
    roughness: [0.58, 0.78],
    clearcoat: 0.04,
    clearcoatRoughness: 0.66,
    normalStrength: 1.0,
    displacement: { amplitude: 0.01, frequency: 11, ridgeWeight: 0.25, octaves: 3 },
    subsurface: { sheen: 0.22, sheenColor: '#b5e396', sheenRoughness: 0.68 },
    pattern: 'woodyRings',
  },
  podOkra: {
    label: 'Okra Fuzzy Pod',
    baseColor: '#568f3d',
    accentColor: '#7eb362',
    creviceColor: '#335c23',
    roughness: [0.78, 0.92],
    clearcoat: 0,
    clearcoatRoughness: 0.92,
    normalStrength: 1.3,
    displacement: { amplitude: 0.014, frequency: 13, ridgeWeight: 0.3, octaves: 3 },
    subsurface: { sheen: 0.38, sheenColor: '#d2edb8', sheenRoughness: 0.82 },
    pattern: 'dustyDimples',
  },
  sisigGrilledPork: {
    label: 'Sisig Charred Pork',
    baseColor: '#6b361a',
    accentColor: '#b8763c',
    creviceColor: '#1f0e06',
    roughness: [0.45, 0.75],
    clearcoat: 0.14,
    clearcoatRoughness: 0.38,
    normalStrength: 1.48,
    displacement: { amplitude: 0.036, frequency: 13, ridgeWeight: 0.76, octaves: 4 },
    subsurface: { sheen: 0.1, sheenColor: '#e8b382', sheenRoughness: 0.62 },
    pattern: 'charredBlister',
  },
  beefShankFibrous: {
    label: 'Braised Beef Shank',
    baseColor: '#6c3c24',
    accentColor: '#9c6442',
    creviceColor: '#381c0e',
    roughness: [0.52, 0.82],
    clearcoat: 0.1,
    clearcoatRoughness: 0.45,
    normalStrength: 1.4,
    displacement: { amplitude: 0.036, frequency: 9.5, ridgeWeight: 0.52, octaves: 4 },
    subsurface: { sheen: 0.14, sheenColor: '#d9aa89', sheenRoughness: 0.7 },
    pattern: 'fibrousStriated',
  },
  beefMarrow: {
    label: 'Gelatinous Bone Marrow',
    baseColor: '#e6ca96',
    accentColor: '#f7e5be',
    creviceColor: '#b58d54',
    roughness: [0.22, 0.38],
    clearcoat: 0.34,
    clearcoatRoughness: 0.24,
    normalStrength: 0.65,
    displacement: { amplitude: 0.012, frequency: 8, ridgeWeight: 0.15, octaves: 3 },
    subsurface: { sheen: 0.22, sheenColor: '#fff5d9', sheenRoughness: 0.46 },
    pattern: 'microPores',
  },
  beefTapaFibrous: {
    label: 'Cured Caramelized Beef Tapa',
    baseColor: '#562614',
    accentColor: '#874322',
    creviceColor: '#260d05',
    roughness: [0.46, 0.74],
    clearcoat: 0.14,
    clearcoatRoughness: 0.4,
    normalStrength: 1.38,
    displacement: { amplitude: 0.024, frequency: 11.5, ridgeWeight: 0.58, octaves: 4 },
    subsurface: { sheen: 0.12, sheenColor: '#d48d5d', sheenRoughness: 0.64 },
    pattern: 'fibrousStriated',
  },
  shrimpShell: {
    label: 'Cooked Shrimp Shell',
    baseColor: '#e86f4c',
    accentColor: '#f9c2ad',
    creviceColor: '#b34024',
    roughness: [0.28, 0.45],
    clearcoat: 0.28,
    clearcoatRoughness: 0.28,
    normalStrength: 0.72,
    displacement: { amplitude: 0.01, frequency: 9, ridgeWeight: 0.15, octaves: 3 },
    subsurface: { sheen: 0.18, sheenColor: '#ffccb8', sheenRoughness: 0.46 },
    pattern: 'waxySmooth',
  },
  boiledYolkChalky: {
    label: 'Boiled Egg Chalky Yolk',
    baseColor: '#e5a72c',
    accentColor: '#f5c852',
    creviceColor: '#b87a16',
    roughness: [0.8, 0.92],
    clearcoat: 0,
    clearcoatRoughness: 0.94,
    normalStrength: 1.3,
    displacement: { amplitude: 0.014, frequency: 14, ridgeWeight: 0.35, octaves: 3 },
    subsurface: { sheen: 0.28, sheenColor: '#ffe89c', sheenRoughness: 0.88 },
    pattern: 'chalkyCrumb',
  },
  eggWhiteSatin: {
    label: 'Boiled Egg Satin White',
    baseColor: '#faf7f0',
    accentColor: '#ffffff',
    creviceColor: '#e3ddd0',
    roughness: [0.48, 0.68],
    clearcoat: 0.1,
    clearcoatRoughness: 0.46,
    normalStrength: 0.4,
    displacement: { amplitude: 0.006, frequency: 7, ridgeWeight: 0, octaves: 2 },
    subsurface: { sheen: 0.2, sheenColor: '#ffffff', sheenRoughness: 0.62 },
    pattern: 'grainyMatte',
  },
  eggWhiteCrispy: {
    label: 'Sunny Egg Crisp Lacy Edge',
    baseColor: '#faf5ea',
    accentColor: '#b86826',
    creviceColor: '#7a3c12',
    roughness: [0.46, 0.76],
    clearcoat: 0.12,
    clearcoatRoughness: 0.42,
    normalStrength: 1.1,
    displacement: { amplitude: 0.022, frequency: 11, ridgeWeight: 0.45, octaves: 3 },
    subsurface: { sheen: 0.16, sheenColor: '#fff5de', sheenRoughness: 0.6 },
    pattern: 'crispyRim',
  },
  rawEggYolk: {
    label: 'Glossy Amber Egg Yolk',
    baseColor: '#f29518',
    accentColor: '#ffb73b',
    creviceColor: '#c76408',
    roughness: [0.12, 0.22],
    clearcoat: 0.48,
    clearcoatRoughness: 0.12,
    normalStrength: 0.2,
    displacement: { amplitude: 0.004, frequency: 5, ridgeWeight: 0, octaves: 2 },
    subsurface: { sheen: 0.08, sheenColor: '#ffd478', sheenRoughness: 0.3, opacity: 0.96 },
    pattern: 'glossyWet',
  },
  turonWrapper: {
    label: 'Turon Crispy Folded Wrapper',
    baseColor: '#c97e32',
    accentColor: '#e6aa5a',
    creviceColor: '#7d4112',
    roughness: [0.54, 0.78],
    clearcoat: 0.06,
    clearcoatRoughness: 0.56,
    normalStrength: 1.38,
    displacement: { amplitude: 0.024, frequency: 12, ridgeWeight: 0.58, octaves: 4 },
    subsurface: { sheen: 0.14, sheenColor: '#ffe0a8', sheenRoughness: 0.68 },
    pattern: 'charredBlister',
  },
  turonCaramel: {
    label: 'Turon Caramel Glaze',
    baseColor: '#7c280b',
    accentColor: '#b54c18',
    creviceColor: '#451104',
    roughness: [0.14, 0.24],
    clearcoat: 0.52,
    clearcoatRoughness: 0.12,
    normalStrength: 0.4,
    displacement: { amplitude: 0.008, frequency: 9, ridgeWeight: 0.2, octaves: 2 },
    subsurface: { sheen: 0.05, sheenColor: '#ffb06b', sheenRoughness: 0.25 },
    pattern: 'glossyWet',
  },
  ubeHalaya: {
    label: 'Ube Halaya Scoop',
    baseColor: '#74429e',
    accentColor: '#9561bf',
    creviceColor: '#452066',
    roughness: [0.55, 0.72],
    clearcoat: 0.08,
    clearcoatRoughness: 0.56,
    normalStrength: 1.15,
    displacement: { amplitude: 0.024, frequency: 11, ridgeWeight: 0.35, octaves: 4 },
    subsurface: { sheen: 0.26, sheenColor: '#d7b3f5', sheenRoughness: 0.68 },
    pattern: 'ubeGrain',
  },
  pandanJelly: {
    label: 'Emerald Pandan Jelly',
    baseColor: '#36964b',
    accentColor: '#66c97a',
    creviceColor: '#1b5c2a',
    roughness: [0.16, 0.3],
    clearcoat: 0.42,
    clearcoatRoughness: 0.16,
    normalStrength: 0.3,
    displacement: { amplitude: 0.005, frequency: 6, ridgeWeight: 0, octaves: 2 },
    subsurface: { sheen: 0.1, sheenColor: '#b3ffc2', sheenRoughness: 0.35, opacity: 0.84 },
    pattern: 'emeraldGel',
  },
  bukoStrip: {
    label: 'Fibrous Buko Coconut Strip',
    baseColor: '#f5f6ef',
    accentColor: '#ffffff',
    creviceColor: '#d8ddd0',
    roughness: [0.42, 0.6],
    clearcoat: 0.14,
    clearcoatRoughness: 0.4,
    normalStrength: 0.85,
    displacement: { amplitude: 0.008, frequency: 12, ridgeWeight: 0.18, octaves: 3 },
    subsurface: { sheen: 0.24, sheenColor: '#ffffff', sheenRoughness: 0.54, opacity: 0.94 },
    pattern: 'fibrousStriated',
  },
  nataCube: {
    label: 'Translucent Nata de Coco',
    baseColor: '#f0f4ea',
    accentColor: '#ffffff',
    creviceColor: '#cfd8c7',
    roughness: [0.18, 0.32],
    clearcoat: 0.38,
    clearcoatRoughness: 0.2,
    normalStrength: 0.35,
    displacement: { amplitude: 0.006, frequency: 7, ridgeWeight: 0.05, octaves: 2 },
    subsurface: { sheen: 0.16, sheenColor: '#ffffff', sheenRoughness: 0.4, opacity: 0.8 },
    pattern: 'emeraldGel',
  },
  kaongBead: {
    label: 'Sweet Green Kaong',
    baseColor: '#62b352',
    accentColor: '#91db7e',
    creviceColor: '#37732c',
    roughness: [0.18, 0.34],
    clearcoat: 0.38,
    clearcoatRoughness: 0.2,
    normalStrength: 0.4,
    displacement: { amplitude: 0.006, frequency: 7, ridgeWeight: 0.05, octaves: 2 },
    subsurface: { sheen: 0.14, sheenColor: '#d4ffc7', sheenRoughness: 0.4, opacity: 0.86 },
    pattern: 'emeraldGel',
  },
  citrusRind: {
    label: 'Bumpy Calamansi Rind',
    baseColor: '#629430',
    accentColor: '#a6c443',
    creviceColor: '#3a6118',
    roughness: [0.46, 0.72],
    clearcoat: 0.12,
    clearcoatRoughness: 0.42,
    normalStrength: 1.45,
    displacement: { amplitude: 0.012, frequency: 14, ridgeWeight: 0.25, octaves: 3 },
    subsurface: { sheen: 0.14, sheenColor: '#d5eb91', sheenRoughness: 0.6 },
    pattern: 'dustyDimples',
  },
  citrusPulp: {
    label: 'Juicy Calamansi Pulp',
    baseColor: '#e8c448',
    accentColor: '#f7e48b',
    creviceColor: '#c49622',
    roughness: [0.14, 0.28],
    clearcoat: 0.48,
    clearcoatRoughness: 0.14,
    normalStrength: 0.85,
    displacement: { amplitude: 0.008, frequency: 12, ridgeWeight: 0.2, octaves: 2 },
    subsurface: { sheen: 0.12, sheenColor: '#fff6b8', sheenRoughness: 0.35, opacity: 0.92 },
    pattern: 'glossyWet',
  },
  porkRawLean: {
    label: 'Raw Pork Belly Lean',
    baseColor: '#d98c84',
    accentColor: '#f2c4bc',
    creviceColor: '#9e534c',
    roughness: [0.44, 0.68],
    clearcoat: 0.16,
    clearcoatRoughness: 0.38,
    normalStrength: 1.2,
    displacement: { amplitude: 0.024, frequency: 9, ridgeWeight: 0.35, octaves: 4 },
    subsurface: { sheen: 0.2, sheenColor: '#ffd9d4', sheenRoughness: 0.58 },
    pattern: 'fibrousStriated',
  },
  porkBraisedGlaze: {
    label: 'Braised Pork Mahogany Glaze',
    baseColor: '#6b2c12',
    accentColor: '#a85224',
    creviceColor: '#2e0f05',
    roughness: [0.22, 0.54],
    clearcoat: 0.34,
    clearcoatRoughness: 0.26,
    normalStrength: 1.32,
    displacement: { amplitude: 0.028, frequency: 10, ridgeWeight: 0.45, octaves: 4 },
    subsurface: { sheen: 0.12, sheenColor: '#e69f6b', sheenRoughness: 0.5 },
    pattern: 'charredBlister',
  },
  porkGrilledChar: {
    label: 'Grilled Pork Charred',
    baseColor: '#5c2d17',
    accentColor: '#a36438',
    creviceColor: '#1b0d07',
    roughness: [0.48, 0.82],
    clearcoat: 0.12,
    clearcoatRoughness: 0.44,
    normalStrength: 1.48,
    displacement: { amplitude: 0.032, frequency: 11, ridgeWeight: 0.68, octaves: 4 },
    subsurface: { sheen: 0.12, sheenColor: '#d99e70', sheenRoughness: 0.68 },
    pattern: 'charredBlister',
  },
  palabokSauce: {
    label: 'Annatto Palabok Sauce',
    baseColor: '#db6316',
    accentColor: '#f28c2c',
    creviceColor: '#9c3b08',
    roughness: [0.2, 0.4],
    clearcoat: 0.36,
    clearcoatRoughness: 0.22,
    normalStrength: 0.72,
    displacement: { amplitude: 0.012, frequency: 8, ridgeWeight: 0.18, octaves: 3 },
    subsurface: { sheen: 0.14, sheenColor: '#ffc885', sheenRoughness: 0.48, opacity: 0.96 },
    pattern: 'annattoRim',
  },
  cherryRuby: {
    label: 'Maraschino Ruby Cherry',
    baseColor: '#b81c2b',
    accentColor: '#e6394b',
    creviceColor: '#690913',
    roughness: [0.14, 0.28],
    clearcoat: 0.52,
    clearcoatRoughness: 0.14,
    normalStrength: 0.32,
    displacement: { amplitude: 0.008, frequency: 6, ridgeWeight: 0.05, octaves: 2 },
    subsurface: { sheen: 0.1, sheenColor: '#ff8a96', sheenRoughness: 0.34 },
    pattern: 'glossyWet',
  },
  cheeseCheddar: {
    label: 'Shredded Cheddar Cheese',
    baseColor: '#ebb942',
    accentColor: '#f7d472',
    creviceColor: '#c48d1f',
    roughness: [0.58, 0.76],
    clearcoat: 0.06,
    clearcoatRoughness: 0.58,
    normalStrength: 0.9,
    displacement: { amplitude: 0.01, frequency: 11, ridgeWeight: 0.2, octaves: 3 },
    subsurface: { sheen: 0.22, sheenColor: '#ffeba8', sheenRoughness: 0.68 },
    pattern: 'grainyMatte',
  },
  pinipigFlake: {
    label: 'Toasted Pinipig Flakes',
    baseColor: '#d9bc7a',
    accentColor: '#f0dfa8',
    creviceColor: '#9c783c',
    roughness: [0.78, 0.92],
    clearcoat: 0,
    clearcoatRoughness: 0.92,
    normalStrength: 1.15,
    displacement: { amplitude: 0.012, frequency: 13, ridgeWeight: 0.3, octaves: 3 },
    subsurface: { sheen: 0.24, sheenColor: '#fff2cc', sheenRoughness: 0.84 },
    pattern: 'grainyMatte',
  },
  langkaStrand: {
    label: 'Fibrous Langka Jackfruit',
    baseColor: '#ebad28',
    accentColor: '#fad25a',
    creviceColor: '#b87612',
    roughness: [0.34, 0.54],
    clearcoat: 0.2,
    clearcoatRoughness: 0.36,
    normalStrength: 1.15,
    displacement: { amplitude: 0.014, frequency: 12, ridgeWeight: 0.3, octaves: 3 },
    subsurface: { sheen: 0.18, sheenColor: '#ffea99', sheenRoughness: 0.54 },
    pattern: 'fibrousStriated',
  },
  enameledAppliance: {
    label: 'Speckled Enamel Stove/Fridge',
    baseColor: '#9ab5c5',
    accentColor: '#b4cad6',
    creviceColor: '#7591a3',
    roughness: [0.44, 0.64],
    clearcoat: 0.14,
    clearcoatRoughness: 0.42,
    normalStrength: 0.55,
    displacement: { amplitude: 0.004, frequency: 8, ridgeWeight: 0, octaves: 2 },
    subsurface: { sheen: 0.08, sheenColor: '#e4eff5', sheenRoughness: 0.65 },
    pattern: 'grainyMatte',
  },
  brushedMetal: {
    label: 'Brushed Kitchen Metal',
    baseColor: '#c4cbd1',
    accentColor: '#dde3e8',
    creviceColor: '#8d969e',
    roughness: [0.34, 0.54],
    clearcoat: 0.08,
    clearcoatRoughness: 0.42,
    normalStrength: 0.85,
    metalness: 0.78,
    displacement: { amplitude: 0.004, frequency: 14, ridgeWeight: 0.15, octaves: 2 },
    subsurface: { sheen: 0, sheenColor: '#ffffff', sheenRoughness: 0.5 },
    pattern: 'fibrousStriated',
  },
  custardInterior: {
    label: 'Leche Flan Custard Interior',
    baseColor: '#f7e29c',
    accentColor: '#fbf0c6',
    creviceColor: '#d99e44',
    roughness: [0.6, 0.78],
    clearcoat: 0,
    clearcoatRoughness: 0.5,
    normalStrength: 0.75,
    displacement: { amplitude: 0.004, frequency: 12, ridgeWeight: 0, octaves: 2 },
    subsurface: { sheen: 0.16, sheenColor: '#fff5d4', sheenRoughness: 0.65 },
    pattern: 'microPores',
  },
  crumbInterior: {
    label: 'Fried/Baked Crumb Interior',
    baseColor: '#edd7a6',
    accentColor: '#f7e8c4',
    creviceColor: '#c79f62',
    roughness: [0.76, 0.9],
    clearcoat: 0,
    clearcoatRoughness: 0.6,
    normalStrength: 1.05,
    displacement: { amplitude: 0.008, frequency: 14, ridgeWeight: 0.2, octaves: 3 },
    subsurface: { sheen: 0.08, sheenColor: '#fff3d6', sheenRoughness: 0.82 },
    pattern: 'chalkyCrumb',
  },
  lumpiaFillingInterior: {
    label: 'Savory Lumpia Filling',
    baseColor: '#9c623d',
    accentColor: '#cf8e4e',
    creviceColor: '#663a21',
    roughness: [0.66, 0.84],
    clearcoat: 0,
    clearcoatRoughness: 0.55,
    normalStrength: 1.15,
    displacement: { amplitude: 0.012, frequency: 14, ridgeWeight: 0.35, octaves: 3 },
    subsurface: { sheen: 0.06, sheenColor: '#e8b682', sheenRoughness: 0.76 },
    pattern: 'thickStew',
  },
  meatFibrousInterior: {
    label: 'Striated Meat Interior',
    baseColor: '#b56c4e',
    accentColor: '#e5ccb8',
    creviceColor: '#753c26',
    roughness: [0.58, 0.78],
    clearcoat: 0,
    clearcoatRoughness: 0.5,
    normalStrength: 1.1,
    displacement: { amplitude: 0.01, frequency: 12, ridgeWeight: 0.3, octaves: 3 },
    subsurface: { sheen: 0.1, sheenColor: '#f2c8b6', sheenRoughness: 0.68 },
    pattern: 'fibrousStriated',
  },
  eggplantInterior: {
    label: 'Roasted Eggplant Interior',
    baseColor: '#c9be9e',
    accentColor: '#dfd6bc',
    creviceColor: '#8d8163',
    roughness: [0.74, 0.88],
    clearcoat: 0,
    clearcoatRoughness: 0.6,
    normalStrength: 0.95,
    displacement: { amplitude: 0.01, frequency: 11, ridgeWeight: 0.2, octaves: 3 },
    subsurface: { sheen: 0.08, sheenColor: '#efe9d4', sheenRoughness: 0.78 },
    pattern: 'fibrousStriated',
  },
}

interface BuiltMapSet {
  albedo: THREE.CanvasTexture
  normal: THREE.CanvasTexture
  roughness: THREE.CanvasTexture
}

const mapCache = new Map<FilipinoFoodKey, BuiltMapSet>()
const materialCache = new Map<string, THREE.MeshPhysicalMaterial>()
const filipinoMatRegistry = new Set<{ mat: THREE.MeshPhysicalMaterial; baseClearcoat: number; baseNormal: number }>()

export function syncFilipinoMaterialsQuality(quality: GraphicsQuality) {
  for (const entry of filipinoMatRegistry) {
    if (quality === 'medium') {
      entry.mat.clearcoat = entry.baseClearcoat * 0.35
      entry.mat.normalScale.setScalar(entry.baseNormal * 0.65)
      entry.mat.envMapIntensity = 0.26
    } else {
      entry.mat.clearcoat = entry.baseClearcoat
      entry.mat.normalScale.setScalar(entry.baseNormal)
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

function heightToNormalMap(heightCanvas: HTMLCanvasElement, strength = 2.6): THREE.CanvasTexture {
  const w = heightCanvas.width
  const h = heightCanvas.height
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data
  const [nCanvas, nCtx] = makeCanvas(w)
  const dst = nCtx.createImageData(w, h)
  const out = dst.data
  const at = (x: number, y: number) => src[((((y % h) + h) % h) * w + (((x % w) + w) % w)) * 4] / 255

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1))) * strength
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1))) * strength
      const inv = 1 / Math.hypot(dx, dy, 1)
      const i = (y * w + x) * 4
      out[i] = Math.round((-dx * inv * 0.5 + 0.5) * 255)
      out[i + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255)
      out[i + 2] = Math.round((inv * 0.5 + 0.5) * 255)
      out[i + 3] = 255
    }
  }
  nCtx.putImageData(dst, 0, 0)
  const tex = new THREE.CanvasTexture(nCanvas)
  tex.colorSpace = THREE.NoColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

function buildMapsForKey(key: FilipinoFoodKey): BuiltMapSet {
  const cached = mapCache.get(key)
  if (cached) return cached

  const spec = FILIPINO_FOOD_PRESETS[key]
  const size = 512
  const rng = mulberry32(key.split('').reduce((acc, ch) => acc * 37 + ch.charCodeAt(0), 53))

  const [aCanvas, aCtx] = makeCanvas(size)
  const [hCanvas, hCtx] = makeCanvas(size)
  const [rCanvas, rCtx] = makeCanvas(size)

  const [minR, maxR] = spec.roughness
  const minB = Math.round(minR * 255)
  const maxB = Math.round(maxR * 255)
  const midB = Math.round(((minR + maxR) * 0.5) * 255)

  // Base fills
  aCtx.fillStyle = spec.baseColor
  aCtx.fillRect(0, 0, size, size)
  hCtx.fillStyle = '#808080'
  hCtx.fillRect(0, 0, size, size)

  // Base per-pixel granular roughness breakup clamped strictly inside [minR, maxR]
  const rImg = rCtx.createImageData(size, size)
  const rd = rImg.data
  for (let i = 0; i < rd.length; i += 4) {
    const v = Math.min(maxB, Math.max(minB, Math.round(midB + (rng() - 0.5) * (maxB - minB) * 0.65)))
    rd[i] = rd[i + 1] = rd[i + 2] = v
    rd[i + 3] = 255
  }
  rCtx.putImageData(rImg, 0, 0)

  const cx = size * 0.5
  const cy = size * 0.5
  let sobelStrength = 2.6

  // Specialized pattern painting for authentic Filipino food cues!
  if (spec.pattern === 'brothRipples') {
    sobelStrength = 1.6
    const rg = aCtx.createRadialGradient(cx, cy, 30, cx, cy, size * 0.52)
    rg.addColorStop(0, spec.accentColor)
    rg.addColorStop(0.72, spec.baseColor)
    rg.addColorStop(1, spec.creviceColor)
    aCtx.fillStyle = rg
    aCtx.fillRect(0, 0, size, size)
    for (let ring = 42; ring < 240; ring += 34) {
      hCtx.strokeStyle = 'rgba(182,182,182,0.34)'
      hCtx.lineWidth = 4
      hCtx.beginPath()
      hCtx.arc(cx, cy, ring, 0, Math.PI * 2)
      hCtx.stroke()
    }
    // Tiny translucent fat/oil sheen beads
    for (let i = 0; i < 48; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 3 + rng() * 12
      aCtx.fillStyle = 'rgba(255, 240, 185, 0.22)'
      aCtx.beginPath()
      aCtx.arc(x, y, r, 0, Math.PI * 2)
      aCtx.fill()
      rCtx.fillStyle = `rgb(${Math.max(20, minB - 18)},${Math.max(20, minB - 18)},${Math.max(20, minB - 18)})`
      rCtx.beginPath()
      rCtx.arc(x, y, r, 0, Math.PI * 2)
      rCtx.fill()
    }
  } else if (spec.pattern === 'oilDroplets') {
    sobelStrength = 1.8
    const rg = aCtx.createRadialGradient(cx, cy, 24, cx, cy, size * 0.52)
    rg.addColorStop(0, spec.accentColor)
    rg.addColorStop(0.75, spec.baseColor)
    rg.addColorStop(1, spec.creviceColor)
    aCtx.fillStyle = rg
    aCtx.fillRect(0, 0, size, size)
    // Cloudy tamarind sediment + floating orange oil sheen droplets
    for (let i = 0; i < 95; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 4 + rng() * 14
      const isOil = rng() > 0.45
      aCtx.fillStyle = isOil ? 'rgba(232, 128, 46, 0.34)' : 'rgba(248, 224, 198, 0.16)'
      aCtx.beginPath()
      aCtx.arc(x, y, r, 0, Math.PI * 2)
      aCtx.fill()
      if (isOil) {
        rCtx.fillStyle = `rgb(${minB},${minB},${minB})`
        rCtx.beginPath()
        rCtx.arc(x, y, r, 0, Math.PI * 2)
        rCtx.fill()
        hCtx.fillStyle = 'rgba(175,175,175,0.45)'
        hCtx.beginPath()
        hCtx.arc(x, y, r, 0, Math.PI * 2)
        hCtx.fill()
      }
    }
  } else if (spec.pattern === 'annattoRim' || spec.pattern === 'chiliOilRim') {
    sobelStrength = 2.4
    // Thick velvety base with rich orange annatto / red chili oil pooling organically near the rim!
    for (let i = 0; i < 160; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 10 + rng() * 34
      const g = aCtx.createRadialGradient(x, y, 2, x, y, r)
      g.addColorStop(0, rng() > 0.5 ? spec.creviceColor : spec.baseColor)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      aCtx.globalAlpha = 0.22
      aCtx.fillStyle = g
      aCtx.fillRect(0, 0, size, size)
    }
    aCtx.globalAlpha = 1
    // Rim oil marbling arcs
    for (let i = 0; i < 64; i++) {
      const ang = (i / 64) * Math.PI * 2 + (rng() - 0.5) * 0.2
      const rad = size * (0.33 + rng() * 0.14)
      const x = cx + Math.cos(ang) * rad
      const y = cy + Math.sin(ang) * rad
      const blob = 8 + rng() * 24
      const og = aCtx.createRadialGradient(x, y, 2, x, y, blob)
      og.addColorStop(0, spec.pattern === 'chiliOilRim' ? 'rgba(218, 62, 22, 0.72)' : 'rgba(218, 92, 18, 0.58)')
      og.addColorStop(1, 'rgba(218, 62, 22, 0)')
      aCtx.fillStyle = og
      aCtx.fillRect(0, 0, size, size)

      // Oil pools are glossier than the velvety peanut/coconut center!
      const or = rCtx.createRadialGradient(x, y, 2, x, y, blob)
      or.addColorStop(0, 'rgba(54,54,54,0.75)')
      or.addColorStop(1, 'rgba(140,140,140,0)')
      rCtx.fillStyle = or
      rCtx.fillRect(0, 0, size, size)
    }
  } else if (spec.pattern === 'thickStew') {
    sobelStrength = 3.2
    for (let i = 0; i < 240; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 6 + rng() * 26
      const bright = rng() > 0.45
      const g = aCtx.createRadialGradient(x, y, 1, x, y, r)
      g.addColorStop(0, bright ? spec.accentColor : spec.creviceColor)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      aCtx.globalAlpha = 0.34
      aCtx.fillStyle = g
      aCtx.fillRect(0, 0, size, size)

      hCtx.fillStyle = bright ? 'rgba(215,215,215,0.45)' : 'rgba(42,42,42,0.45)'
      hCtx.beginPath()
      hCtx.arc(x, y, r * 0.6, 0, Math.PI * 2)
      hCtx.fill()
    }
    aCtx.globalAlpha = 1
  } else if (spec.pattern === 'cocoaFoam') {
    sobelStrength = 3.2
    // Gritty dark tablea sediment + velvety bubbles clustered around rim
    for (let i = 0; i < 900; i++) {
      const x = rng() * size
      const y = rng() * size
      aCtx.fillStyle = rng() > 0.5 ? 'rgba(32, 14, 6, 0.35)' : 'rgba(130, 84, 54, 0.22)'
      aCtx.fillRect(x, y, 2.5, 2.5)
      hCtx.fillStyle = rng() > 0.5 ? 'rgba(180,180,180,0.4)' : 'rgba(72,72,72,0.4)'
      hCtx.fillRect(x, y, 2.5, 2.5)
    }
    for (let i = 0; i < 85; i++) {
      const ang = rng() * Math.PI * 2
      const rad = size * (0.28 + rng() * 0.19)
      const x = cx + Math.cos(ang) * rad
      const y = cy + Math.sin(ang) * rad
      const br = 4 + rng() * 14
      aCtx.fillStyle = 'rgba(166, 118, 84, 0.52)'
      aCtx.beginPath()
      aCtx.arc(x, y, br, 0, Math.PI * 2)
      aCtx.fill()
      hCtx.strokeStyle = 'rgba(235,235,235,0.65)'
      hCtx.lineWidth = 2
      hCtx.beginPath()
      hCtx.arc(x, y, br, 0, Math.PI * 2)
      hCtx.stroke()
    }
  } else if (spec.pattern === 'microPores') {
    sobelStrength = 2.4
    // Silky flan custard with tiny trapped micro-pore dimples!
    for (let i = 0; i < 420; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 1.2 + rng() * 4.2
      hCtx.fillStyle = 'rgba(35,35,35,0.65)'
      hCtx.beginPath()
      hCtx.arc(x, y, r, 0, Math.PI * 2)
      hCtx.fill()
      aCtx.fillStyle = 'rgba(182, 126, 46, 0.2)'
      aCtx.beginPath()
      aCtx.arc(x, y, r, 0, Math.PI * 2)
      aCtx.fill()
    }
  } else if (spec.pattern === 'caramelRing') {
    sobelStrength = 1.4
    const rg = aCtx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5)
    rg.addColorStop(0, spec.accentColor)
    rg.addColorStop(0.68, spec.baseColor)
    rg.addColorStop(1, spec.creviceColor)
    aCtx.fillStyle = rg
    aCtx.fillRect(0, 0, size, size)
  } else if (spec.pattern === 'iceCrystal') {
    sobelStrength = 4.0
    // Sparkling crystalline snow-ice facets & rough granular sparkle
    for (let i = 0; i < 1400; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 1.5 + rng() * 5.5
      const bright = rng() > 0.35
      aCtx.fillStyle = bright ? 'rgba(255,255,255,0.62)' : 'rgba(192,216,232,0.42)'
      aCtx.fillRect(x, y, r, r)
      hCtx.fillStyle = bright ? 'rgba(248,248,248,0.65)' : 'rgba(42,42,42,0.58)'
      hCtx.fillRect(x, y, r, r)
      // Tiny crystal facets catch sparkle (low roughness), snowy clumps stay matte!
      rCtx.fillStyle = rng() > 0.8 ? 'rgb(52,52,52)' : `rgb(${maxB},${maxB},${maxB})`
      rCtx.fillRect(x, y, r, r)
    }
  } else if (spec.pattern === 'castIron') {
    sobelStrength = 3.8
    for (let i = 0; i < 2400; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 1 + rng() * 3.5
      hCtx.fillStyle = rng() > 0.5 ? 'rgba(215,215,215,0.48)' : 'rgba(35,35,35,0.52)'
      hCtx.fillRect(x, y, r, r)
    }
    // Faint localized grease sheen patches in center of skillet
    for (let i = 0; i < 18; i++) {
      const x = cx + (rng() - 0.5) * 260
      const y = cy + (rng() - 0.5) * 260
      const r = 24 + rng() * 56
      const rg = rCtx.createRadialGradient(x, y, 4, x, y, r)
      rg.addColorStop(0, 'rgba(92,92,92,0.55)')
      rg.addColorStop(1, 'rgba(205,205,205,0)')
      rCtx.fillStyle = rg
      rCtx.fillRect(0, 0, size, size)
    }
  } else if (spec.pattern === 'woodyRings') {
    sobelStrength = 3.2
    for (let y = 0; y < size; y += 5) {
      const w = 1 + rng() * 3
      const dark = rng() > 0.45
      aCtx.fillStyle = dark ? spec.creviceColor : spec.accentColor
      aCtx.globalAlpha = 0.16 + rng() * 0.14
      aCtx.fillRect(0, y, size, w)
      hCtx.fillStyle = dark ? 'rgba(55,55,55,0.55)' : 'rgba(198,198,198,0.45)'
      hCtx.fillRect(0, y, size, w)
    }
    aCtx.globalAlpha = 1
  } else if (spec.pattern === 'dustyDimples') {
    sobelStrength = 3.4
    for (let i = 0; i < 480; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 2 + rng() * 14
      const dimple = rng() > 0.4
      aCtx.fillStyle = dimple ? spec.creviceColor : spec.accentColor
      aCtx.globalAlpha = 0.22
      aCtx.beginPath()
      aCtx.arc(x, y, r, 0, Math.PI * 2)
      aCtx.fill()
      hCtx.fillStyle = dimple ? 'rgba(42,42,42,0.52)' : 'rgba(208,208,208,0.42)'
      hCtx.beginPath()
      hCtx.arc(x, y, r * 0.85, 0, Math.PI * 2)
      hCtx.fill()
    }
    aCtx.globalAlpha = 1
  } else if (spec.pattern === 'fibrousStriated') {
    sobelStrength = 3.6
    // Directional muscle / ginger / coconut fiber striations + marbled fat seams
    for (let i = 0; i < 360; i++) {
      const x = rng() * size
      const y = rng() * size
      const len = 32 + rng() * 110
      const thick = 1.5 + rng() * 4.5
      const light = rng() > 0.52
      aCtx.strokeStyle = light ? spec.accentColor : spec.creviceColor
      aCtx.globalAlpha = 0.32
      aCtx.lineWidth = thick
      aCtx.beginPath()
      aCtx.moveTo(x, y)
      aCtx.quadraticCurveTo(x + len * 0.5, y + (rng() - 0.5) * 18, x + len, y + (rng() - 0.5) * 12)
      aCtx.stroke()

      hCtx.strokeStyle = light ? 'rgba(225,225,225,0.52)' : 'rgba(35,35,35,0.55)'
      hCtx.lineWidth = thick
      hCtx.beginPath()
      hCtx.moveTo(x, y)
      hCtx.quadraticCurveTo(x + len * 0.5, y + (rng() - 0.5) * 18, x + len, y + (rng() - 0.5) * 12)
      hCtx.stroke()
    }
    aCtx.globalAlpha = 1
  } else if (spec.pattern === 'charredBlister') {
    sobelStrength = 4.2
    // High-contrast charred edges, blister bubbles & oilier peaks vs matte blackened troughs
    for (let i = 0; i < 360; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 5 + rng() * 24
      const mode = rng()
      const g = aCtx.createRadialGradient(x, y, 1, x, y, r)
      g.addColorStop(0, mode > 0.55 ? spec.accentColor : spec.creviceColor)
      g.addColorStop(1, 'rgba(0,0,0,0)')
      aCtx.globalAlpha = mode > 0.55 ? 0.36 : 0.48
      aCtx.fillStyle = g
      aCtx.fillRect(0, 0, size, size)

      const hg = hCtx.createRadialGradient(x, y, 1, x, y, r)
      hg.addColorStop(0, mode > 0.48 ? 'rgba(250,250,250,0.72)' : 'rgba(18,18,18,0.72)')
      hg.addColorStop(1, 'rgba(128,128,128,0)')
      hCtx.fillStyle = hg
      hCtx.fillRect(0, 0, size, size)

      // Greasy specular highlight ONLY on raised blister peaks!
      const rg = rCtx.createRadialGradient(x, y, 1, x, y, r * 0.8)
      rg.addColorStop(0, mode > 0.55 ? `rgba(${minB},${minB},${minB},0.72)` : `rgba(${maxB},${maxB},${maxB},0.72)`)
      rg.addColorStop(1, `rgba(${midB},${midB},${midB},0)`)
      rCtx.fillStyle = rg
      rCtx.fillRect(0, 0, size, size)
    }
    aCtx.globalAlpha = 1
  } else if (spec.pattern === 'leafVeins') {
    sobelStrength = 3.4
    // Raised central rib & branching side leaf veins + organic color mottling
    for (let i = 0; i < 120; i++) {
      aCtx.fillStyle = rng() > 0.5 ? spec.accentColor : spec.creviceColor
      aCtx.globalAlpha = 0.14
      aCtx.beginPath()
      aCtx.arc(rng() * size, rng() * size, 12 + rng() * 34, 0, Math.PI * 2)
      aCtx.fill()
    }
    aCtx.globalAlpha = 1
    aCtx.strokeStyle = spec.accentColor
    aCtx.lineWidth = 8
    aCtx.beginPath()
    aCtx.moveTo(cx, size)
    aCtx.lineTo(cx, 12)
    aCtx.stroke()
    hCtx.strokeStyle = 'rgba(242,242,242,0.78)'
    hCtx.lineWidth = 10
    hCtx.beginPath()
    hCtx.moveTo(cx, size)
    hCtx.lineTo(cx, 12)
    hCtx.stroke()
    for (let y = 52; y < size - 24; y += 44) {
      aCtx.lineWidth = 3.5
      aCtx.beginPath()
      aCtx.moveTo(cx, y)
      aCtx.quadraticCurveTo(cx - 110, y - 22, 18, y - 58)
      aCtx.moveTo(cx, y)
      aCtx.quadraticCurveTo(cx + 110, y - 22, size - 18, y - 58)
      aCtx.stroke()

      hCtx.lineWidth = 5
      hCtx.beginPath()
      hCtx.moveTo(cx, y)
      hCtx.quadraticCurveTo(cx - 110, y - 22, 18, y - 58)
      hCtx.moveTo(cx, y)
      hCtx.quadraticCurveTo(cx + 110, y - 22, size - 18, y - 58)
      hCtx.stroke()
    }
  } else if (spec.pattern === 'crispyRim') {
    sobelStrength = 3.0
    // Satin white egg center transitioning into lightly crisped brown lacy outer edges!
    const rg = aCtx.createRadialGradient(cx, cy, size * 0.24, cx, cy, size * 0.5)
    rg.addColorStop(0, spec.baseColor)
    rg.addColorStop(0.76, '#f6ebd4')
    rg.addColorStop(0.9, spec.accentColor)
    rg.addColorStop(1, spec.creviceColor)
    aCtx.fillStyle = rg
    aCtx.fillRect(0, 0, size, size)
    for (let i = 0; i < 180; i++) {
      const ang = rng() * Math.PI * 2
      const rad = size * (0.38 + rng() * 0.11)
      const x = cx + Math.cos(ang) * rad
      const y = cy + Math.sin(ang) * rad
      const r = 3 + rng() * 9
      hCtx.fillStyle = rng() > 0.45 ? 'rgba(235,235,235,0.65)' : 'rgba(30,30,30,0.65)'
      hCtx.beginPath()
      hCtx.arc(x, y, r, 0, Math.PI * 2)
      hCtx.fill()
    }
  } else if (spec.pattern === 'chalkyCrumb' || spec.pattern === 'ubeGrain' || spec.pattern === 'grainyMatte') {
    sobelStrength = spec.pattern === 'chalkyCrumb' ? 3.5 : 2.6
    for (let i = 0; i < 1100; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 1.5 + rng() * 6
      const bright = rng() > 0.45
      aCtx.fillStyle = bright ? spec.accentColor : spec.creviceColor
      aCtx.globalAlpha = 0.22
      aCtx.beginPath()
      aCtx.arc(x, y, r, 0, Math.PI * 2)
      aCtx.fill()
      hCtx.fillStyle = bright ? 'rgba(220,220,220,0.52)' : 'rgba(42,42,42,0.52)'
      hCtx.beginPath()
      hCtx.arc(x, y, r, 0, Math.PI * 2)
      hCtx.fill()
    }
    aCtx.globalAlpha = 1
  } else {
    // waxySmooth / glossyWet / emeraldGel: subtle organic color & micro-ripple mottling
    sobelStrength = 1.5
    for (let i = 0; i < 110; i++) {
      const x = rng() * size
      const y = rng() * size
      const r = 10 + rng() * 34
      aCtx.fillStyle = rng() > 0.5 ? spec.accentColor : spec.creviceColor
      aCtx.globalAlpha = 0.14
      aCtx.beginPath()
      aCtx.arc(x, y, r, 0, Math.PI * 2)
      aCtx.fill()
      hCtx.fillStyle = rng() > 0.5 ? 'rgba(165,165,165,0.35)' : 'rgba(92,92,92,0.35)'
      hCtx.beginPath()
      hCtx.arc(x, y, r, 0, Math.PI * 2)
      hCtx.fill()
    }
    aCtx.globalAlpha = 1
  }

  const albedo = new THREE.CanvasTexture(aCanvas)
  albedo.colorSpace = THREE.SRGBColorSpace
  albedo.wrapS = albedo.wrapT = THREE.RepeatWrapping
  albedo.anisotropy = 4

  const normal = heightToNormalMap(hCanvas, sobelStrength)

  const roughness = new THREE.CanvasTexture(rCanvas)
  roughness.colorSpace = THREE.NoColorSpace
  roughness.wrapS = roughness.wrapT = THREE.RepeatWrapping
  roughness.anisotropy = 4

  const set: BuiltMapSet = { albedo, normal, roughness }
  mapCache.set(key, set)
  return set
}

export function createFilipinoMaterial(
  key: FilipinoFoodKey,
  opts: {
    color?: THREE.ColorRepresentation
    cookedColor?: string
    vertexColors?: boolean
    side?: THREE.Side
    opacity?: number
    repeat?: number
  } = {},
): THREE.MeshPhysicalMaterial {
  const cacheable = !opts.cookedColor && !opts.color && !opts.vertexColors && opts.opacity === undefined && !opts.side && !opts.repeat
  if (cacheable) {
    const existing = materialCache.get(key)
    if (existing) return existing
  }

  const spec = FILIPINO_FOOD_PRESETS[key]
  const maps = buildMapsForKey(key)
  const q = getGraphicsQuality()
  const baseClearcoat = spec.clearcoat
  const baseNormal = spec.normalStrength

  let albedo = maps.albedo
  let normal = maps.normal
  let rough = maps.roughness
  if (opts.repeat && opts.repeat !== 1) {
    albedo = albedo.clone()
    albedo.repeat.set(opts.repeat, opts.repeat)
    albedo.needsUpdate = true
    normal = normal.clone()
    normal.repeat.set(opts.repeat, opts.repeat)
    normal.needsUpdate = true
    rough = rough.clone()
    rough.repeat.set(opts.repeat, opts.repeat)
    rough.needsUpdate = true
  }

  const mat = new THREE.MeshPhysicalMaterial({
    name: `filipino_${key}`,
    color: opts.color ? new THREE.Color(opts.color) : new THREE.Color('#ffffff'),
    map: albedo,
    normalMap: normal,
    normalScale: new THREE.Vector2(q === 'medium' ? baseNormal * 0.65 : baseNormal, q === 'medium' ? baseNormal * 0.65 : baseNormal),
    roughness: 1.0, // roughnessMap drives exact [min, max] range!
    roughnessMap: rough,
    metalness: spec.metalness ?? 0,
    clearcoat: q === 'medium' ? baseClearcoat * 0.35 : baseClearcoat,
    clearcoatRoughness: spec.clearcoatRoughness,
    vertexColors: Boolean(opts.vertexColors),
    side: opts.side ?? THREE.FrontSide,
    envMapIntensity: q === 'medium' ? 0.26 : 0.42,
  })

  if (spec.subsurface.sheen > 0) {
    mat.sheen = spec.subsurface.sheen
    mat.sheenColor = new THREE.Color(spec.subsurface.sheenColor)
    mat.sheenRoughness = spec.subsurface.sheenRoughness
  }

  const finalOpacity = opts.opacity ?? spec.subsurface.opacity
  if (finalOpacity !== undefined && finalOpacity < 1) {
    mat.transparent = true
    mat.opacity = finalOpacity
    mat.depthWrite = finalOpacity >= 0.85
  }

  if (opts.cookedColor) {
    mat.userData.raw = '#' + mat.color.getHexString()
    mat.userData.cooked = opts.cookedColor
  }

  filipinoMatRegistry.add({ mat, baseClearcoat, baseNormal })
  if (cacheable) materialCache.set(key, mat)
  return mat
}
