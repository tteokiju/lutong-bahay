import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { DRACOLoader, DRACO_GLTF_CONFIG } from 'three/addons/loaders/DRACOLoader.js'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import manifestJson from './foodAssetManifest.json'
import { normalizeImportedFoodMaterials, type FoodMaterialPreset } from './stylizedFoodMaterials'

export interface FoodAssetManifestEntry {
  url: string
  targetWidth: number
  materialPreset: FoodMaterialPreset
  license: string
  source: string
  verified: boolean
  rotationY?: number
  notes?: string
}

interface FoodAssetManifestFile {
  allowedLicenses: string[]
  forbiddenNodeNamePatterns: string[]
  entries: Record<string, FoodAssetManifestEntry>
}

export const FOOD_ASSET_MANIFEST = manifestJson as FoodAssetManifestFile

let sharedLoader: GLTFLoader | null = null
const loadedScanCache = new Map<string, THREE.Group>()
const pendingLoads = new Map<string, Promise<THREE.Group | null>>()
const warnedMissing = new Set<string>()

/**
 * Initializes the shared Three.js r188 GLTFLoader with DRACO, KTX2/Basis, and Meshopt
 * decoders once per renderer so decoders and worker pools are reused cleanly.
 */
export function initFoodAssetLoader(renderer: THREE.WebGLRenderer): GLTFLoader {
  if (sharedLoader) return sharedLoader
  const loader = new GLTFLoader()
  try {
    loader.setDRACOLoader(new DRACOLoader().setDecoderPath(DRACO_GLTF_CONFIG))
  } catch {
    // Fallback gracefully if DRACO config is unavailable in an isolated test environment
  }
  try {
    loader.setKTX2Loader(new KTX2Loader().detectSupport(renderer))
  } catch {
    // WebGL context may not support all compressed texture formats
  }
  try {
    loader.setMeshoptDecoder(MeshoptDecoder)
  } catch {
    // Ignore if Meshopt decoder is unavailable
  }
  sharedLoader = loader
  return loader
}

function getLoader(): GLTFLoader {
  if (!sharedLoader) sharedLoader = new GLTFLoader()
  return sharedLoader
}

/** Strips any node whose name matches forbidden watermark/seller/credit patterns. */
function stripWatermarkNodes(root: THREE.Object3D) {
  const patterns = (FOOD_ASSET_MANIFEST.forbiddenNodeNamePatterns || []).map((p) => p.toLowerCase())
  const toRemove: THREE.Object3D[] = []
  root.traverse((node) => {
    const name = (node.name || '').toLowerCase()
    if (!name) return
    if (patterns.some((p) => name.includes(p))) {
      toRemove.push(node)
    }
  })
  for (const n of toRemove) {
    n.parent?.remove(n)
  }
}

/**
 * Normalizes an imported CC0 photogrammetry scan:
 * 1. Strips watermark/seller nodes.
 * 2. Auto-centers X/Z pivot and seats the lowest bounding-box point (`min.y`) flush on `y = 0`.
 * 3. Normalizes width to real-world game units (`entry.targetWidth`).
 * 4. Applies anti-plastic PBR calibration (`normalizeImportedFoodMaterials`).
 */
export function normalizeImportedFoodScan(
  rawScene: THREE.Object3D,
  entry: FoodAssetManifestEntry,
): THREE.Group {
  stripWatermarkNodes(rawScene)

  const wrapper = new THREE.Group()
  wrapper.name = `cc0_scan_${entry.materialPreset}`
  wrapper.add(rawScene)

  rawScene.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(rawScene)
  const size = new THREE.Vector3()
  const center = new THREE.Vector3()
  box.getSize(size)
  box.getCenter(center)

  const horizSpan = Math.max(0.001, size.x, size.z)
  const scale = entry.targetWidth / horizSpan
  rawScene.scale.multiplyScalar(scale)
  rawScene.updateMatrixWorld(true)

  // Recompute after uniform scale, then center X/Z and seat min.y flush at y = 0
  const scaledBox = new THREE.Box3().setFromObject(rawScene)
  const scaledCenter = new THREE.Vector3()
  scaledBox.getCenter(scaledCenter)
  rawScene.position.x -= scaledCenter.x
  rawScene.position.z -= scaledCenter.z
  rawScene.position.y -= scaledBox.min.y
  if (entry.rotationY) rawScene.rotation.y += entry.rotationY

  normalizeImportedFoodMaterials(rawScene, entry.materialPreset)
  return wrapper
}

/**
 * Attempts to load and cache a verified CC0 `.glb` scan from `foodAssetManifest.json`.
 * Rejects non-CC0 licenses, logs at most a single non-blocking warning per missing asset,
 * and returns `null` so callers fall back cleanly to displaced procedural geometry.
 */
export async function loadCC0FoodScan(id: string): Promise<THREE.Group | null> {
  const cached = loadedScanCache.get(id)
  if (cached) return cached.clone(true)

  const entry = FOOD_ASSET_MANIFEST.entries[id]
  if (!entry || !entry.verified) return null

  const allowed = new Set(FOOD_ASSET_MANIFEST.allowedLicenses || ['CC0-1.0', 'Public Domain'])
  if (!allowed.has(entry.license)) {
    if (!warnedMissing.has(id)) {
      warnedMissing.add(id)
      console.warn(`[FoodAssetLoader] Rejected "${id}" due to non-CC0 license "${entry.license}". Using procedural fallback.`)
    }
    return null
  }

  let promise = pendingLoads.get(id)
  if (!promise) {
    const resolvedUrl = entry.url.replace(/^\.\//, import.meta.env.BASE_URL)
    promise = getLoader()
      .loadAsync(resolvedUrl)
      .then((gltf) => {
        const normalized = normalizeImportedFoodScan(gltf.scene, entry)
        loadedScanCache.set(id, normalized)
        return normalized
      })
      .catch(() => {
        if (!warnedMissing.has(id)) {
          warnedMissing.add(id)
          console.warn(`[FoodAssetLoader] CC0 scan missing or failed for "${id}" (${entry.url}); using displaced procedural fallback.`)
        }
        return null
      })
      .finally(() => {
        pendingLoads.delete(id)
      })
    pendingLoads.set(id, promise)
  }

  const base = await promise
  return base ? base.clone(true) : null
}

/**
 * Hybrid Realism Builder:
 * - If a verified CC0 `.glb` scan is already cached, returns a normalized clone immediately.
 * - Otherwise mounts the subdivided displaced procedural fallback immediately (zero pop-in lag)
 *   and seamlessly swaps in the verified CC0 `.glb` scan if available in `public/assets/food/`.
 */
export function buildHybridFoodMesh(id: string, fallbackBuilder: () => THREE.Group): THREE.Group {
  const cached = loadedScanCache.get(id)
  if (cached) return cached.clone(true)

  const container = fallbackBuilder()
  const entry = FOOD_ASSET_MANIFEST.entries[id]
  if (entry?.verified) {
    void loadCC0FoodScan(id).then((scan) => {
      if (!scan || !container.parent) return
      // Swap fallback children for the verified normalized CC0 scan while preserving parent transform
      while (container.children.length > 0) {
        const child = container.children[0]
        container.remove(child)
        disposeObject3D(child)
      }
      container.add(scan)
    })
  }
  return container
}

/** Safely disposes uncached geometries on scene teardown to prevent GPU memory leaks. */
export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((node) => {
    const m = node as THREE.Mesh
    if (m.isMesh && m.geometry && !m.geometry.userData?.shared) {
      m.geometry.dispose()
    }
  })
}
