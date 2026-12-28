import * as THREE from 'three'
import { createStylizedFoodMaterial } from './stylizedFoodMaterials'

interface CrumbBody {
  mesh: THREE.Mesh
  vel: THREE.Vector3
  angVel: THREE.Vector3
  floorY: number
  radius: number
  centerX: number
  centerZ: number
  maxR: number
  active: boolean
  settled: boolean
  age: number
}

/**
 * Pooled, gravity-simulated crumb system:
 * Crumbs scatter with velocity, bounce softly with friction, stay strictly inside the dish/board,
 * and settle FLUSH on the dish/plate/board bottom (zero floating crumbs!).
 */
export class CrumbPool {
  private pool: CrumbBody[] = []
  private cursor = 0
  private group = new THREE.Group()
  private sharedGeo: THREE.BufferGeometry

  constructor(maxCrumbs = 64) {
    // Slightly irregular faceted crumb geometry (feels organic, not spheres!)
    this.sharedGeo = new THREE.DodecahedronGeometry(0.042, 0)
    const pos = this.sharedGeo.attributes.position
    for (let i = 0; i < pos.count; i++) {
      pos.setXYZ(
        i,
        pos.getX(i) * (0.9 + (i % 3) * 0.14),
        pos.getY(i) * 0.62,
        pos.getZ(i) * (0.85 + ((i + 1) % 3) * 0.15),
      )
    }
    this.sharedGeo.computeVertexNormals()

    for (let i = 0; i < maxCrumbs; i++) {
      const mat = createStylizedFoodMaterial('powderyDust', { color: '#cfa36e', roughness: 0.88 })
      const m = new THREE.Mesh(this.sharedGeo, mat)
      m.castShadow = true
      m.receiveShadow = true
      m.visible = false
      this.group.add(m)
      this.pool.push({
        mesh: m,
        vel: new THREE.Vector3(),
        angVel: new THREE.Vector3(),
        floorY: 0.14,
        radius: 0.026,
        centerX: 0,
        centerZ: 0,
        maxR: 1.15,
        active: false,
        settled: false,
        age: 0,
      })
    }
  }

  public get object(): THREE.Group {
    return this.group
  }

  public clear() {
    for (const c of this.pool) {
      c.active = false
      c.settled = false
      c.mesh.visible = false
    }
  }

  /**
   * Spawn a burst of physical crumbs that fall, bounce, and settle flush on `floorY`.
   */
  public spawn(opts: {
    origin: THREE.Vector3
    color: string
    floorY: number
    centerX?: number
    centerZ?: number
    maxR?: number
    count?: number
  }) {
    const count = opts.count ?? 8
    const baseCol = new THREE.Color(opts.color)
    for (let i = 0; i < count; i++) {
      const c = this.pool[this.cursor]
      this.cursor = (this.cursor + 1) % this.pool.length

      const sc = 0.68 + Math.random() * 0.72
      c.radius = 0.025 * sc
      c.floorY = opts.floorY
      c.centerX = opts.centerX ?? 0
      c.centerZ = opts.centerZ ?? 0
      c.maxR = opts.maxR ?? 1.15
      c.active = true
      c.settled = false
      c.age = 0

      // Slight shade variance per crumb so scattered crumbs look natural
      const mat = c.mesh.material as THREE.MeshPhysicalMaterial
      const tint = baseCol.clone().offsetHSL(0, (Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.12)
      mat.color.copy(tint)

      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.7
      const spd = 0.45 + Math.random() * 0.95
      c.mesh.position.set(
        opts.origin.x + (Math.random() - 0.5) * 0.14,
        Math.max(opts.floorY + c.radius + 0.04, opts.origin.y + 0.06),
        opts.origin.z + (Math.random() - 0.5) * 0.14,
      )
      c.mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3)
      c.mesh.scale.set(sc * (0.9 + Math.random() * 0.4), sc * 0.72, sc * (0.85 + Math.random() * 0.35))
      c.mesh.visible = true

      c.vel.set(Math.cos(ang) * spd, 0.85 + Math.random() * 1.1, Math.sin(ang) * spd)
      c.angVel.set((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9)
    }
  }

  /** Step at fixed dt (60 Hz): gravity, wall containment, bounce, friction, flush floor rest. */
  public step(dt: number) {
    for (const c of this.pool) {
      if (!c.active || c.settled) continue
      c.age += dt
      c.vel.y -= 14.8 * dt
      c.mesh.position.addScaledVector(c.vel, dt)
      c.mesh.rotation.x += c.angVel.x * dt
      c.mesh.rotation.y += c.angVel.y * dt
      c.mesh.rotation.z += c.angVel.z * dt

      // Keep crumbs strictly inside plate/bowl boundary
      const dx = c.mesh.position.x - c.centerX
      const dz = c.mesh.position.z - c.centerZ
      const dist = Math.hypot(dx, dz)
      if (dist > c.maxR && dist > 0.001) {
        const nx = dx / dist
        const nz = dz / dist
        c.mesh.position.x = c.centerX + nx * c.maxR
        c.mesh.position.z = c.centerZ + nz * c.maxR
        c.vel.x *= -0.35
        c.vel.z *= -0.35
      }

      // Flush floor contact & bounce damping — ZERO mid-air floating!
      const restY = c.floorY + c.radius
      if (c.mesh.position.y <= restY) {
        c.mesh.position.y = restY
        if (Math.abs(c.vel.y) > 0.42 && c.age < 1.5) {
          c.vel.y = -c.vel.y * 0.24
          c.vel.x *= 0.62
          c.vel.z *= 0.62
          c.angVel.multiplyScalar(0.5)
        } else {
          c.vel.set(0, 0, 0)
          c.angVel.set(0, 0, 0)
          c.mesh.rotation.x = 0
          c.mesh.rotation.z = 0
          c.settled = true
        }
      }
    }
  }
}
