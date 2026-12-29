import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { Search, X, RotateCcw, Grid3X3, Sun, Layers, Box, CheckCircle2, AlertTriangle } from 'lucide-react'
import { DISHES } from '../data/recipes'
import { buildFinishedDish, type BuiltDish } from '../three/dishes'
import {
  getGalleryCatalog,
  type GalleryModelItem,
} from '../three/galleryCatalog'
import {
  applyDishBiteStage,
  auditDishWatertightness,
  type WatertightAuditReport,
} from '../three/solidBiteGeometry'
import { setGraphicsQuality, type GraphicsQuality } from '../three/stylizedFoodMaterials'
import { LiquidSloshController } from '../three/liquidSlosh'
import type { DishId } from '../types'

type AdminGalleryTab = 'all' | 'dishes' | 'ingredients' | 'drinks' | 'decor' | 'cookware' | 'materials'
type LightPreset = 'studio' | 'warm' | 'flat'

interface MeshStats {
  meshes: number
  triangles: number
  vertices: number
  materials: number
}

const DRINK_IDS = new Set([
  'iced-kape',
  'calamansi-juice',
  'sago-gulaman',
  'tsokolate',
  'buko-juice',
])

const TABS: Array<{ id: AdminGalleryTab; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'dishes', label: 'Dishes' },
  { id: 'ingredients', label: 'Ingredients' },
  { id: 'drinks', label: 'Drinks' },
  { id: 'decor', label: 'Decor' },
  { id: 'cookware', label: 'Cookware' },
  { id: 'materials', label: 'PBR Swatches' },
]

function classifyAdminCategory(item: GalleryModelItem): Exclude<AdminGalleryTab, 'all'> {
  if (item.category === 'decor') {
    if (DRINK_IDS.has(item.id) || /kape|juice|gulaman|tsokolate/i.test(item.name)) {
      return 'drinks'
    }
    return 'decor'
  }
  return item.category
}

function measureObject(root: THREE.Object3D): MeshStats {
  let meshes = 0
  let triangles = 0
  let vertices = 0
  const mats = new Set<string>()
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh
      meshes++
      const g = m.geometry
      if (g) {
        const pos = g.getAttribute('position')
        if (pos) vertices += pos.count
        if (g.index) triangles += Math.round(g.index.count / 3)
        else if (pos) triangles += Math.round(pos.count / 3)
      }
      const list = Array.isArray(m.material) ? m.material : [m.material]
      for (const mat of list) {
        if (mat) mats.add(mat.uuid)
      }
    }
  })
  return { meshes, triangles, vertices, materials: mats.size }
}

function normalizeForPreview(raw: THREE.Object3D, isDish: boolean): THREE.Group {
  const pivot = new THREE.Group()
  raw.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(raw)
  const size = new THREE.Vector3()
  box.getSize(size)
  const maxDim = Math.max(0.05, size.x, size.y, size.z)
  const targetSpan = isDish ? 1.9 : 1.55
  raw.scale.multiplyScalar(targetSpan / maxDim)
  raw.updateMatrixWorld(true)
  const sBox = new THREE.Box3().setFromObject(raw)
  const sCenter = new THREE.Vector3()
  sBox.getCenter(sCenter)
  raw.position.x -= sCenter.x
  raw.position.z -= sCenter.z
  raw.position.y -= sBox.min.y + 0.52
  pivot.add(raw)
  return pivot
}

function makeThumbnailScene(item: GalleryModelItem, envMap: THREE.Texture): { scene: THREE.Scene; pivot: THREE.Group; rotY: number } {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#f7f8fa')
  scene.environment = envMap
  scene.environmentIntensity = 0.3

  scene.add(new THREE.HemisphereLight('#dceaf7', '#8f7e6c', 0.3))
  const key = new THREE.DirectionalLight('#fff6e6', 2.65)
  key.position.set(-3.2, 5.5, 4.2)
  key.castShadow = true
  key.shadow.mapSize.set(512, 512)
  key.shadow.camera.left = -2.2
  key.shadow.camera.right = 2.2
  key.shadow.camera.top = 2.2
  key.shadow.camera.bottom = -2.2
  key.shadow.bias = -0.0005
  scene.add(key)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.ShadowMaterial({ color: '#4d6475', opacity: 0.24 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.position.y = -0.54
  floor.receiveShadow = true
  scene.add(floor)

  const pivot = normalizeForPreview(item.build(), item.category === 'dishes')
  scene.add(pivot)
  return { scene, pivot, rotY: 0.45 }
}

interface InspectorModalProps {
  item: GalleryModelItem
  quality: GraphicsQuality
  onClose: () => void
}

const InspectorModal: React.FC<InspectorModalProps> = ({ item, quality, onClose }) => {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const [wireframe, setWireframe] = useState(false)
  const [lightPreset, setLightPreset] = useState<LightPreset>('studio')
  const [roughnessScale, setRoughnessScale] = useState(1)
  const [stats, setStats] = useState<MeshStats | null>(null)
  const isDish = item.category === 'dishes' && item.id.startsWith('dish-')
  const dishId = isDish ? (item.id.replace(/^dish-/, '') as DishId) : null
  const totalBites = dishId && DISHES[dishId] ? Math.max(2, DISHES[dishId].totalBites) : 5
  const [biteStage, setBiteStage] = useState(0)
  const [audit, setAudit] = useState<WatertightAuditReport | null>(null)
  const builtDishRef = useRef<BuiltDish | null>(null)
  const refs = useRef<{
    root: THREE.Group | null
    key: THREE.DirectionalLight | null
    hemi: THREE.HemisphereLight | null
    rim: THREE.DirectionalLight | null
    scene: THREE.Scene | null
    controls: OrbitControls | null
    camera: THREE.PerspectiveCamera | null
    origRough: Map<string, number>
  }>({ root: null, key: null, hemi: null, rim: null, scene: null, controls: null, camera: null, origRough: new Map() })

  useEffect(() => {
    const host = mountRef.current
    if (!host) return

    setGraphicsQuality(quality)
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.AgXToneMapping
    renderer.toneMappingExposure = 0.98
    renderer.setSize(host.clientWidth || 480, host.clientHeight || 380)
    host.appendChild(renderer.domElement)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#f4f6f8')
    scene.environment = envTex
    scene.environmentIntensity = 0.34

    const hemi = new THREE.HemisphereLight('#dceaf7', '#8d7d6e', 0.34)
    const key = new THREE.DirectionalLight('#fff6e6', 2.75)
    key.position.set(-3.4, 5.8, 4.4)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.camera.left = -2.4
    key.shadow.camera.right = 2.4
    key.shadow.camera.top = 2.4
    key.shadow.camera.bottom = -2.4
    key.shadow.bias = -0.0004
    key.shadow.normalBias = 0.02
    const rim = new THREE.DirectionalLight('#cde1f0', 0.55)
    rim.position.set(3.8, 2.8, -3.2)
    scene.add(hemi, key, rim)

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(3.2, 48),
      new THREE.MeshStandardMaterial({ color: '#edf0f3', roughness: 0.95, metalness: 0 }),
    )
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -0.54
    floor.receiveShadow = true
    scene.add(floor)

    const grid = new THREE.GridHelper(6, 12, '#cbd5de', '#dde4ea')
    grid.position.y = -0.535
    scene.add(grid)

    let built: THREE.Object3D
    if (dishId && DISHES[dishId]) {
      const bd = buildFinishedDish(dishId, 'classic', 1.0)
      builtDishRef.current = bd
      built = bd.group
      setAudit(auditDishWatertightness(built))
      setBiteStage(0)
    } else {
      builtDishRef.current = null
      built = item.build()
      setAudit(auditDishWatertightness(built))
    }
    const origRough = new Map<string, number>()
    built.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const list = Array.isArray((obj as THREE.Mesh).material)
          ? ((obj as THREE.Mesh).material as THREE.Material[])
          : [(obj as THREE.Mesh).material as THREE.Material]
        for (const m of list) {
          if (m && 'roughness' in m && typeof (m as THREE.MeshStandardMaterial).roughness === 'number') {
            origRough.set(m.uuid, (m as THREE.MeshStandardMaterial).roughness)
          }
        }
      }
    })
    const pivot = normalizeForPreview(built, item.category === 'dishes')
    scene.add(pivot)
    setStats(measureObject(built))

    const camera = new THREE.PerspectiveCamera(36, (host.clientWidth || 480) / (host.clientHeight || 380), 0.08, 40)
    camera.position.set(0.4, 1.45, 2.95)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.target.set(0, -0.05, 0)
    controls.minDistance = 0.8
    controls.maxDistance = 7.5
    controls.update()

    refs.current = { root: pivot, key, hemi, rim, scene, controls, camera, origRough }

    let raf = 0
    let prev = performance.now()
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now
      LiquidSloshController.step(dt)
      controls.update()
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(tick)

    const onResize = () => {
      const w = host.clientWidth || 480
      const h = host.clientHeight || 380
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }
    window.addEventListener('resize', onResize)

    return () => {
      window.removeEventListener('resize', onResize)
      cancelAnimationFrame(raf)
      builtDishRef.current = null
      controls.dispose()
      envTex.dispose()
      renderer.dispose()
      host.removeChild(renderer.domElement)
    }
  }, [item, quality, dishId])

  useEffect(() => {
    const bd = builtDishRef.current
    if (!bd) return
    applyDishBiteStage(bd, biteStage, totalBites)
  }, [biteStage, totalBites])

  useEffect(() => {
    const root = refs.current.root
    if (!root) return
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const list = Array.isArray((obj as THREE.Mesh).material)
          ? ((obj as THREE.Mesh).material as THREE.Material[])
          : [(obj as THREE.Mesh).material as THREE.Material]
        for (const m of list) {
          if (m && 'wireframe' in m) {
            ;(m as THREE.MeshStandardMaterial).wireframe = wireframe
          }
          if (m && 'roughness' in m && refs.current.origRough.has(m.uuid)) {
            const base = refs.current.origRough.get(m.uuid)!
            ;(m as THREE.MeshStandardMaterial).roughness = THREE.MathUtils.clamp(base * roughnessScale, 0.05, 1)
          }
        }
      }
    })
  }, [wireframe, roughnessScale])

  useEffect(() => {
    const { key, hemi, rim, scene } = refs.current
    if (!key || !hemi || !rim || !scene) return
    if (lightPreset === 'studio') {
      scene.background = new THREE.Color('#f4f6f8')
      scene.environmentIntensity = 0.34
      key.color.set('#fff6e6')
      key.intensity = 2.75
      hemi.intensity = 0.34
      rim.intensity = 0.55
    } else if (lightPreset === 'warm') {
      scene.background = new THREE.Color('#f5efe7')
      scene.environmentIntensity = 0.28
      key.color.set('#ffdcb0')
      key.intensity = 3.1
      hemi.intensity = 0.25
      rim.intensity = 0.3
    } else {
      scene.background = new THREE.Color('#f2f3f5')
      scene.environmentIntensity = 0.55
      key.color.set('#ffffff')
      key.intensity = 1.2
      hemi.intensity = 1.15
      rim.intensity = 0.45
    }
  }, [lightPreset])

  const resetCamera = () => {
    const { camera, controls } = refs.current
    if (!camera || !controls) return
    camera.position.set(0.4, 1.45, 2.95)
    controls.target.set(0, -0.05, 0)
    controls.update()
  }

  return (
    <div className="adm-modal-backdrop" onClick={onClose}>
      <div className="adm-inspector-card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <header className="adm-inspector-head">
          <div>
            <h3>{item.name}</h3>
            <span className="adm-muted small">ID: <code>{item.id}</code> · {classifyAdminCategory(item)}</span>
          </div>
          <div className="adm-inline-actions">
            <button type="button" className="adm-icon-btn" onClick={resetCamera} title="Reset orbit camera">
              <RotateCcw size={15} />
            </button>
            <button type="button" className="adm-icon-btn" onClick={onClose} title="Close inspector">
              <X size={16} />
            </button>
          </div>
        </header>

        <div className="adm-inspector-canvas" ref={mountRef} />

        <div className="adm-inspector-controls">
          <button
            type="button"
            className={`adm-chip-btn ${wireframe ? 'active' : ''}`}
            onClick={() => setWireframe((w) => !w)}
          >
            <Grid3X3 size={14} /> Wireframe
          </button>

          <div className="adm-seg compact">
            {(['studio', 'warm', 'flat'] as LightPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                className={lightPreset === p ? 'active' : ''}
                onClick={() => setLightPreset(p)}
              >
                <Sun size={12} /> {p}
              </button>
            ))}
          </div>

          <label className="adm-rough-slider">
            <span>Roughness ×{roughnessScale.toFixed(1)}</span>
            <input
              type="range"
              min={0.3}
              max={1.6}
              step={0.1}
              value={roughnessScale}
              onChange={(e) => setRoughnessScale(parseFloat(e.target.value))}
            />
          </label>
        </div>

        {isDish && (
          <div className="adm-bite-qa">
            <span className="adm-bite-label">Bite Stage QA</span>
            <div className="adm-bite-controls">
              <button
                type="button"
                className="adm-chip-btn"
                disabled={biteStage <= 0}
                onClick={() => setBiteStage((b) => Math.max(0, b - 1))}
              >
                −
              </button>
              <input
                type="range"
                min={0}
                max={totalBites}
                step={1}
                value={biteStage}
                onChange={(e) => setBiteStage(parseInt(e.target.value, 10))}
              />
              <button
                type="button"
                className="adm-chip-btn"
                disabled={biteStage >= totalBites}
                onClick={() => setBiteStage((b) => Math.min(totalBites, b + 1))}
              >
                +
              </button>
              <button
                type="button"
                className="adm-chip-btn"
                onClick={() => setBiteStage(0)}
              >
                Reset
              </button>
              <strong className="adm-bite-count">{biteStage} / {totalBites}</strong>
            </div>
          </div>
        )}

        {stats && (
          <footer className="adm-inspector-stats">
            <div><Box size={13} /> <strong>{stats.triangles.toLocaleString()}</strong> tris</div>
            <div><strong>{stats.vertices.toLocaleString()}</strong> verts</div>
            <div><Layers size={13} /> <strong>{stats.meshes}</strong> meshes</div>
            <div><strong>{stats.materials}</strong> materials</div>
            {audit && (
              <div className={`adm-audit-badge ${audit.ok ? 'ok' : 'warn'}`}>
                {audit.ok ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                {audit.ok
                  ? `Watertight · ${audit.interiorCapCount} caps`
                  : `${audit.warnings.length} DoubleSide warn`}
              </div>
            )}
          </footer>
        )}
      </div>
    </div>
  )
}

export const AdminGallery: React.FC = () => {
  const catalog = useMemo(() => getGalleryCatalog(), [])
  const [tab, setTab] = useState<AdminGalleryTab>('all')
  const [query, setQuery] = useState('')
  const [quality, setQuality] = useState<GraphicsQuality>('high')
  const [focused, setFocused] = useState<GalleryModelItem | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const slotRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const cacheRef = useRef<Map<string, { scene: THREE.Scene; pivot: THREE.Group; rotY: number }>>(new Map())

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalog.filter((it) => {
      const cat = classifyAdminCategory(it)
      if (tab !== 'all' && cat !== tab) return false
      if (q && !it.name.toLowerCase().includes(q) && !it.id.toLowerCase().includes(q)) return false
      return true
    })
  }, [catalog, tab, query])

  useEffect(() => {
    setGraphicsQuality(quality)
    cacheRef.current.clear()
  }, [quality])

  useEffect(() => {
    const canvas = canvasRef.current
    const scrollEl = scrollRef.current
    if (!canvas || !scrollEl) return

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    renderer.toneMapping = THREE.AgXToneMapping
    renderer.toneMappingExposure = 0.98
    renderer.setScissorTest(true)

    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 30)
    camera.position.set(0, 1.55, 3.25)
    camera.lookAt(0, -0.06, 0)

    const cache = cacheRef.current
    let raf = 0
    let prev = performance.now()
    let disposed = false

    const tick = (now: number) => {
      if (disposed) return
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - prev) / 1000, 0.05)
      prev = now

      if (focused) return

      const cRect = canvas.getBoundingClientRect()
      const targetW = Math.max(1, Math.floor(cRect.width * renderer.getPixelRatio()))
      const targetH = Math.max(1, Math.floor(cRect.height * renderer.getPixelRatio()))
      if (canvas.width !== targetW || canvas.height !== targetH) {
        renderer.setSize(cRect.width, cRect.height, false)
      }

      renderer.setScissorTest(false)
      renderer.setClearColor(0x000000, 0)
      renderer.clear(true, true, true)
      renderer.setScissorTest(true)

      const sRect = scrollEl.getBoundingClientRect()

      for (const [id, el] of slotRefs.current.entries()) {
        const rect = el.getBoundingClientRect()
        if (
          rect.bottom <= sRect.top ||
          rect.top >= sRect.bottom ||
          rect.right <= cRect.left ||
          rect.left >= cRect.right ||
          rect.width < 4 ||
          rect.height < 4
        ) {
          continue
        }
        const item = catalog.find((c) => c.id === id)
        if (!item) continue
        let entry = cache.get(id)
        if (!entry) {
          entry = makeThumbnailScene(item, envTex)
          cache.set(id, entry)
        }
        entry.rotY += dt * 0.45
        entry.pivot.rotation.y = entry.rotY

        const left = Math.floor(rect.left - cRect.left)
        const bottom = Math.floor(cRect.bottom - rect.bottom)
        const width = Math.max(1, Math.floor(rect.width))
        const height = Math.max(1, Math.floor(rect.height))

        const scTop = Math.max(rect.top, sRect.top)
        const scBot = Math.min(rect.bottom, sRect.bottom)
        const scH = Math.max(1, Math.floor(scBot - scTop))
        const scBottom = Math.floor(cRect.bottom - scBot)

        renderer.setViewport(left, bottom, width, height)
        renderer.setScissor(left, scBottom, width, scH)
        camera.aspect = width / height
        camera.updateProjectionMatrix()
        renderer.render(entry.scene, camera)
      }
    }

    raf = requestAnimationFrame(tick)
    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      envTex.dispose()
      renderer.dispose()
      cache.clear()
    }
  }, [catalog, focused])

  return (
    <div className="adm-gallery">
      <div className="adm-toolbar">
        <div>
          <h2>Private 3D Asset Gallery</h2>
          <p className="adm-muted">{filtered.length} models · admin-only QA inspector (hidden from players)</p>
        </div>

        <div className="adm-toolbar-actions">
          <div className="adm-search">
            <Search size={14} />
            <input
              type="search"
              placeholder="Search dishes, ingredients, props…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="adm-seg">
            <button
              type="button"
              className={quality === 'high' ? 'active' : ''}
              onClick={() => setQuality('high')}
            >
              High PBR
            </button>
            <button
              type="button"
              className={quality === 'medium' ? 'active' : ''}
              onClick={() => setQuality('medium')}
            >
              Medium
            </button>
          </div>
        </div>
      </div>

      <div className="adm-filter-pills">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`adm-pill ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="adm-gallery-stage">
        <canvas ref={canvasRef} className="adm-gallery-canvas" aria-hidden="true" />
        <div className="adm-gallery-scroll" ref={scrollRef}>
          <div className="adm-gallery-grid">
            {filtered.map((item) => (
              <button
                key={item.id}
                type="button"
                className="adm-asset-card"
                onClick={() => setFocused(item)}
              >
                <div
                  className="adm-asset-vp"
                  ref={(el) => {
                    if (el) slotRefs.current.set(item.id, el)
                    else slotRefs.current.delete(item.id)
                  }}
                />
                <div className="adm-asset-meta">
                  <strong>{item.name}</strong>
                  <span>{classifyAdminCategory(item)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {focused && (
        <InspectorModal item={focused} quality={quality} onClose={() => setFocused(null)} />
      )}
    </div>
  )
}
