import React, { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { ArrowLeft, Search, X, RotateCcw } from 'lucide-react'
import type { GraphicsQuality } from '../three/stylizedFoodMaterials'
import {
  GALLERY_CATEGORIES,
  getGalleryCatalog,
  type GalleryCategory,
  type GalleryModelItem,
} from '../three/galleryCatalog'
import { LiquidSloshController } from '../three/liquidSlosh'
import { sfx } from '../audio/soundEngine'

interface ModelsGalleryProps {
  initialCategory?: GalleryCategory
  graphicsQuality: GraphicsQuality
  onChangeQuality: (q: GraphicsQuality) => void
  onClose: () => void
}

interface CellSceneEntry {
  scene: THREE.Scene
  pivot: THREE.Group
  rotY: number
  rotX: number
}

function createStudioScene(item: GalleryModelItem, envMap: THREE.Texture | null): CellSceneEntry {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color('#f7f6f3')
  if (envMap) {
    scene.environment = envMap
    scene.environmentIntensity = 0.28
  }

  const hemi = new THREE.HemisphereLight('#dceaf7', '#8f7e6c', 0.28)
  scene.add(hemi)

  const key = new THREE.DirectionalLight('#fff6e6', 2.75)
  key.position.set(-3.2, 5.5, 4.2)
  key.castShadow = true
  key.shadow.mapSize.set(512, 512)
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 16
  key.shadow.camera.left = -2.2
  key.shadow.camera.right = 2.2
  key.shadow.camera.top = 2.2
  key.shadow.camera.bottom = -2.2
  key.shadow.bias = -0.0005
  key.shadow.normalBias = 0.02
  scene.add(key)

  const rim = new THREE.DirectionalLight('#d8e8f4', 0.45)
  rim.position.set(3.5, 2.8, -2.5)
  scene.add(rim)

  const shadowFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(6, 6),
    new THREE.ShadowMaterial({ color: '#4d6475', opacity: 0.26 }),
  )
  shadowFloor.rotation.x = -Math.PI / 2
  shadowFloor.position.y = -0.58
  shadowFloor.receiveShadow = true
  scene.add(shadowFloor)

  const pivot = new THREE.Group()
  const raw = item.build()
  raw.updateMatrixWorld(true)

  const box = new THREE.Box3().setFromObject(raw)
  const size = new THREE.Vector3()
  const center = new THREE.Vector3()
  box.getSize(size)
  box.getCenter(center)

  const maxDim = Math.max(0.05, size.x, size.y, size.z)
  const targetSpan = item.category === 'dishes' ? 1.85 : 1.55
  const scale = targetSpan / maxDim
  raw.scale.multiplyScalar(scale)
  raw.updateMatrixWorld(true)

  const scaledBox = new THREE.Box3().setFromObject(raw)
  const scaledCenter = new THREE.Vector3()
  scaledBox.getCenter(scaledCenter)
  raw.position.x -= scaledCenter.x
  raw.position.z -= scaledCenter.z
  raw.position.y -= scaledBox.min.y + 0.56

  pivot.add(raw)
  scene.add(pivot)

  return { scene, pivot, rotY: 0.45, rotX: 0 }
}

export const ModelsGallery: React.FC<ModelsGalleryProps> = ({
  initialCategory = 'all',
  graphicsQuality,
  onChangeQuality,
  onClose,
}) => {
  const catalog = useMemo(() => getGalleryCatalog(), [])
  const [category, setCategory] = useState<GalleryCategory>(initialCategory)
  const [query, setQuery] = useState('')
  const [focusedId, setFocusedId] = useState<string | null>(null)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const slotRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const focusSlotRef = useRef<HTMLDivElement | null>(null)
  const sceneCacheRef = useRef<Map<string, CellSceneEntry>>(new Map())
  const dragRef = useRef<{ id: string; lastX: number; lastY: number } | null>(null)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalog.filter((item) => {
      if (category === 'upgraded' && !item.upgraded) return false
      if (category !== 'all' && category !== 'upgraded' && item.category !== category) return false
      if (q && !item.name.toLowerCase().includes(q) && !item.id.toLowerCase().includes(q)) return false
      return true
    })
  }, [catalog, category, query])

  const focusedItem = useMemo(
    () => (focusedId ? catalog.find((it) => it.id === focusedId) || null : null),
    [catalog, focusedId],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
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
    camera.lookAt(0, -0.08, 0)

    const cache = sceneCacheRef.current
    let raf = 0
    let disposed = false
    let prevTime = performance.now()

    const renderCell = (el: HTMLElement, item: GalleryModelItem, dt: number, isFocus: boolean) => {
      const rect = el.getBoundingClientRect()
      const vw = window.innerWidth
      const vh = window.innerHeight
      const clipRect = !isFocus && scrollRef.current ? scrollRef.current.getBoundingClientRect() : null
      const clipTop = clipRect ? Math.max(0, clipRect.top) : 0
      const clipBottom = clipRect ? Math.min(vh, clipRect.bottom) : vh

      // Viewport scissor culling: skip cards scrolled completely off-screen!
      if (rect.bottom <= clipTop || rect.top >= clipBottom || rect.right < 0 || rect.left > vw || rect.width < 4 || rect.height < 4) {
        return
      }

      let entry = cache.get(item.id)
      if (!entry) {
        entry = createStudioScene(item, envTex)
        cache.set(item.id, entry)
      }

      const draggingThis = dragRef.current?.id === item.id
      if (!draggingThis) {
        entry.rotY += dt * (isFocus ? 0.42 : 0.55)
      }
      entry.pivot.rotation.y = entry.rotY
      entry.pivot.rotation.x = entry.rotX

      const width = Math.max(1, Math.floor(rect.width))
      const height = Math.max(1, Math.floor(rect.height))
      const left = Math.floor(rect.left)
      const bottom = Math.floor(vh - rect.bottom)

      const scTop = Math.max(rect.top, clipTop)
      const scBot = Math.min(rect.bottom, clipBottom)
      const scH = Math.max(1, Math.floor(scBot - scTop))
      const scBottomY = Math.floor(vh - scBot)

      renderer.setViewport(left, bottom, width, height)
      renderer.setScissor(left, scBottomY, width, scH)
      camera.aspect = width / height
      if (isFocus) {
        camera.position.set(0, 1.38, 2.78)
      } else {
        camera.position.set(0, 1.58, 3.25)
      }
      camera.lookAt(0, -0.06, 0)
      camera.updateProjectionMatrix()
      renderer.render(entry.scene, camera)
    }

    const tick = (now: number) => {
      if (disposed) return
      raf = requestAnimationFrame(tick)
      const dt = Math.min((now - prevTime) / 1000, 0.05)
      prevTime = now
      LiquidSloshController.step(dt)

      const w = window.innerWidth
      const h = window.innerHeight
      if (canvas.width !== Math.floor(w * renderer.getPixelRatio()) || canvas.height !== Math.floor(h * renderer.getPixelRatio())) {
        renderer.setSize(w, h, false)
      }

      renderer.setScissorTest(false)
      renderer.setClearColor(0x000000, 0)
      renderer.clear(true, true, true)
      renderer.setScissorTest(true)

      const focusEl = focusSlotRef.current
      if (focusEl && focusEl.dataset.modelId) {
        const target = catalog.find((c) => c.id === focusEl.dataset.modelId)
        if (target) {
          renderCell(focusEl, target, dt, true)
          return
        }
      }

      for (const [id, el] of slotRefs.current.entries()) {
        const item = catalog.find((c) => c.id === id)
        if (item) renderCell(el, item, dt, false)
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
  }, [catalog])

  const startDrag = (id: string, e: React.PointerEvent) => {
    dragRef.current = { id, lastX: e.clientX, lastY: e.clientY }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }

  const moveDrag = (e: React.PointerEvent) => {
    const d = dragRef.current
    if (!d) return
    const entry = sceneCacheRef.current.get(d.id)
    if (entry) {
      const dx = e.clientX - d.lastX
      const dy = e.clientY - d.lastY
      entry.rotY += dx * 0.014
      entry.rotX = THREE.MathUtils.clamp(entry.rotX + dy * 0.008, -0.55, 0.55)
      LiquidSloshController.impulseUnder(entry.pivot, dx * 0.14, dy * 0.1)
    }
    d.lastX = e.clientX
    d.lastY = e.clientY
  }

  const endDrag = () => {
    dragRef.current = null
  }

  return (
    <div className="gallery-overlay" role="dialog" aria-label="3D Models Gallery">
      {/* Single shared scissor-culled WebGL canvas aligned cleanly over viewport slots */}
      <canvas
        ref={canvasRef}
        className={`gallery-webgl-canvas ${focusedItem ? 'focus-front' : ''}`}
        aria-hidden="true"
      />

      <header className="gallery-header">
        <div className="gallery-header-left">
          <button
            type="button"
            className="round-icon-btn"
            onClick={() => {
              sfx.tap()
              onClose()
            }}
            aria-label="Back to kitchen"
          >
            <ArrowLeft size={19} strokeWidth={2.2} />
          </button>
          <div>
            <h1>3D Models Gallery</h1>
            <p>{filtered.length} models · click any model to inspect or drag to spin</p>
          </div>
        </div>

        <div className="gallery-header-right">
          <div className="gallery-search">
            <Search size={15} />
            <input
              type="search"
              placeholder="Search models..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <div className="quality-toggle">
            <button
              type="button"
              className={graphicsQuality === 'high' ? 'active' : ''}
              onClick={() => {
                sfx.tap()
                onChangeQuality('high')
              }}
            >
              High PBR
            </button>
            <button
              type="button"
              className={graphicsQuality === 'medium' ? 'active' : ''}
              onClick={() => {
                sfx.tap()
                onChangeQuality('medium')
              }}
            >
              Medium
            </button>
          </div>
        </div>
      </header>

      <nav className="gallery-tabs" aria-label="Model categories">
        {GALLERY_CATEGORIES.map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`gallery-tab ${category === tab.id ? 'active' : ''}`}
            onClick={() => {
              sfx.tap()
              setCategory(tab.id)
            }}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <div className="gallery-scroll" ref={scrollRef}>
        <div className="gallery-grid">
          {filtered.map((item) => (
            <article key={item.id} className="gallery-card">
              <div
                className="gallery-viewport"
                ref={(el) => {
                  if (el) slotRefs.current.set(item.id, el)
                  else slotRefs.current.delete(item.id)
                }}
                onClick={() => {
                  sfx.tap()
                  setFocusedId(item.id)
                }}
                title={`Inspect ${item.name}`}
              />
              <div className="gallery-caption">
                <strong className="gallery-name">{item.name}</strong>
                <span className="gallery-cat">{item.category}</span>
              </div>
            </article>
          ))}
        </div>
      </div>

      {focusedItem && (
        <div className="gallery-focus-backdrop" onClick={() => setFocusedId(null)}>
          <div className="gallery-focus-card" onClick={(e) => e.stopPropagation()}>
            <div className="gallery-focus-head">
              <div>
                <strong>{focusedItem.name}</strong>
                <span>Drag to rotate 360°</span>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="modal-close inline"
                  aria-label="Reset rotation"
                  onClick={() => {
                    const entry = sceneCacheRef.current.get(focusedItem.id)
                    if (entry) {
                      entry.rotY = 0.45
                      entry.rotX = 0
                    }
                  }}
                >
                  <RotateCcw size={15} />
                </button>
                <button
                  type="button"
                  className="modal-close inline"
                  aria-label="Close inspector"
                  onClick={() => setFocusedId(null)}
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div
              className="gallery-focus-viewport"
              data-model-id={focusedItem.id}
              ref={focusSlotRef}
              onPointerDown={(e) => startDrag(focusedItem.id, e)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
            />
            <div className="gallery-focus-foot">
              <span className="gallery-name">{focusedItem.name}</span>
              <span className="gallery-cat">{focusedItem.category}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
