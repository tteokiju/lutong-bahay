import * as THREE from 'three'
import type { IngredientId } from '../types'
import { applyOrganicDisplacement, getDisplacedCornKernelGeometry } from './proceduralGeometry'
import { createRealisticFoodMaterial } from './stylizedFoodMaterials'

export interface ChopPieceBody {
  mesh: THREE.Object3D
  pos: THREE.Vector3
  vel: THREE.Vector3
  rot: THREE.Euler
  angVel: THREE.Vector3
  radius: number
  bottomOffset: number
  restitution: number
  friction: number
  settled: boolean
  ownerIdx: number
  sweeping: boolean
  sweepT: number
  sweepFrom: THREE.Vector3
  sweepTo: THREE.Vector3
}

/**
 * Lightweight deterministic 60 Hz rigid-body chopping solver.
 * Handles real physical detached food slices, wedges, and shaved corn kernels:
 * - Blade-plane detachment impulse + sideways scatter + angular tumble
 * - Gravity + exact cutting board top plane collision (`boardTopY + bottomOffset`)
 * - Pairwise sphere-sphere impulse resolution so pieces collide and spread naturally
 * - Smooth lift-and-sweep stow animation into the side prep bowl when chops complete
 */
export class ChopPhysicsWorld {
  public readonly group = new THREE.Group()
  private bodies: ChopPieceBody[] = []
  private boardTopY = 0.242
  private boardBounds = { minX: -1.92, maxX: 1.92, minZ: -1.32, maxZ: 0.88 }

  public clear() {
    for (const b of this.bodies) {
      this.group.remove(b.mesh)
    }
    this.bodies = []
  }

  public setBoardSurface(topY: number) {
    this.boardTopY = topY
  }

  /**
   * Builds a realistic sliced piece with a visible moist cut cross-section cap
   * (no hollow interiors!) appropriate to the ingredient being chopped.
   */
  private buildCutPieceMesh(id: IngredientId, variantIdx: number): { obj: THREE.Group; radius: number; bottomOffset: number } {
    const g = new THREE.Group()

    if (id === 'corn') {
      const kMat = createRealisticFoodMaterial('cornKernel', {
        color: variantIdx % 2 === 0 ? '#f4c73c' : '#f8d65c',
      })
      const k = new THREE.Mesh(getDisplacedCornKernelGeometry(), kMat)
      k.castShadow = true
      k.receiveShadow = true
      g.add(k)
      return { obj: g, radius: 0.052, bottomOffset: 0.04 }
    }

    if (id === 'tomato') {
      const skin = createRealisticFoodMaterial('plumpProduce', { color: '#d93f32' })
      const cutFace = createRealisticFoodMaterial('moistInterior', { color: '#ef7668' })
      const geo = new THREE.CylinderGeometry(0.18, 0.18, 0.075, 18, 1, false, 0, Math.PI)
      const slice = new THREE.Mesh(geo, [skin, cutFace, cutFace])
      slice.castShadow = true
      slice.receiveShadow = true
      g.add(slice)
      return { obj: g, radius: 0.14, bottomOffset: 0.042 }
    }

    if (id === 'onion') {
      const skin = createRealisticFoodMaterial('bakedCrust', { color: '#9c486d', map: null })
      const cutFace = createRealisticFoodMaterial('moistInterior', { color: '#f3e5ec' })
      const geo = new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20, 1, false, 0, Math.PI * 1.1)
      const slice = new THREE.Mesh(geo, [skin, cutFace, cutFace])
      slice.castShadow = true
      slice.receiveShadow = true
      g.add(slice)
      return { obj: g, radius: 0.13, bottomOffset: 0.036 }
    }

    if (id === 'garlic') {
      const skin = createRealisticFoodMaterial('powderyDust', { color: '#f3ead9' })
      const cutFace = createRealisticFoodMaterial('moistInterior', { color: '#f8f2d8' })
      const geo = new THREE.CylinderGeometry(0.085, 0.095, 0.045, 14)
      const slice = new THREE.Mesh(geo, [skin, cutFace, cutFace])
      slice.castShadow = true
      slice.receiveShadow = true
      g.add(slice)
      return { obj: g, radius: 0.088, bottomOffset: 0.026 }
    }

    if (id === 'carrot' || id === 'radish' || id === 'saba-whole' || id === 'potato' || id === 'eggplant-whole' || id === 'ginger') {
      const skinHex =
        id === 'carrot'
          ? '#e0722b'
          : id === 'radish'
            ? '#f0ece2'
            : id === 'saba-whole'
              ? '#e5b84b'
              : id === 'eggplant-whole'
                ? '#59306a'
                : '#cfa66e'
      const innerHex =
        id === 'carrot'
          ? '#f28c3a'
          : id === 'saba-whole'
            ? '#f6e09a'
            : id === 'eggplant-whole'
              ? '#e7dfc6'
              : '#f4ebd4'
      const skin = createRealisticFoodMaterial('plumpProduce', { color: skinHex })
      const cutFace = createRealisticFoodMaterial('moistInterior', { color: innerHex })
      const geo = new THREE.CylinderGeometry(0.125, 0.13, 0.062, 18)
      const disc = new THREE.Mesh(geo, [skin, cutFace, cutFace])
      disc.castShadow = true
      disc.receiveShadow = true
      g.add(disc)
      return { obj: g, radius: 0.125, bottomOffset: 0.034 }
    }

    // Savory meat / pork / fish / tofu chunk with freshly cut moist interior facets
    const meatHex =
      id === 'pork-slab' || id === 'pork-belly-raw' || id === 'pork-belly'
        ? '#cf8074'
        : id === 'papaya' || id === 'sitaw' || id === 'cabbage' || id === 'pechay'
          ? '#6aa84f'
          : '#c88c58'
    const geo = new THREE.BoxGeometry(0.16, 0.11, 0.14, 4, 3, 4)
    applyOrganicDisplacement(geo, { amplitude: 0.018, frequency: 11, octaves: 2, seed: 31 + variantIdx * 7 })
    const mat = createRealisticFoodMaterial('moistInterior', { color: meatHex })
    const chunk = new THREE.Mesh(geo, mat)
    chunk.castShadow = true
    chunk.receiveShadow = true
    g.add(chunk)
    return { obj: g, radius: 0.11, bottomOffset: 0.062 }
  }

  /** Spawns detached physical slices/chunks/kernels right along the blade plane. */
  public spawnCutPieces(opts: {
    id: IngredientId
    ownerIdx: number
    bladePos: THREE.Vector3
    count: number
    scatterSpeed?: number
  }) {
    const scatter = opts.scatterSpeed ?? 1.45
    for (let i = 0; i < opts.count; i++) {
      const { obj, radius, bottomOffset } = this.buildCutPieceMesh(opts.id, i)
      const side = i % 2 === 0 ? 1 : -1
      const spreadAngle = (Math.random() - 0.5) * 1.15
      const pos = new THREE.Vector3(
        opts.bladePos.x + side * (0.07 + Math.random() * 0.08),
        Math.max(this.boardTopY + bottomOffset + 0.06, opts.bladePos.y + 0.04 + Math.random() * 0.08),
        opts.bladePos.z + (Math.random() - 0.5) * 0.18,
      )
      obj.position.copy(pos)
      const rot = new THREE.Euler(
        (Math.random() - 0.5) * 0.5,
        Math.random() * Math.PI * 2,
        (Math.random() - 0.5) * 0.5,
      )
      obj.rotation.copy(rot)
      this.group.add(obj)

      this.bodies.push({
        mesh: obj,
        pos,
        vel: new THREE.Vector3(
          side * (0.55 + Math.random() * scatter) * Math.cos(spreadAngle),
          1.15 + Math.random() * 1.15,
          (Math.random() - 0.5) * scatter * 1.25,
        ),
        rot,
        angVel: new THREE.Vector3(
          (Math.random() - 0.5) * 9,
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 9,
        ),
        radius,
        bottomOffset,
        restitution: opts.id === 'corn' ? 0.36 : 0.24,
        friction: 0.78,
        settled: false,
        ownerIdx: opts.ownerIdx,
        sweeping: false,
        sweepT: 0,
        sweepFrom: new THREE.Vector3(),
        sweepTo: new THREE.Vector3(),
      })
    }
  }

  /**
   * Sweeps all physical cut pieces belonging to `ownerIdx` into the side prep bowl
   * in a smooth lift arc once the ingredient meets its minimum chop count.
   */
  public sweepOwnerToBowl(ownerIdx: number, bowlCenter: THREE.Vector3) {
    let idx = 0
    for (const b of this.bodies) {
      if (b.ownerIdx !== ownerIdx || b.sweeping) continue
      b.sweeping = true
      b.sweepT = -Math.min(0.18, idx * 0.015) // slight organic cascade stagger
      b.sweepFrom.copy(b.pos)
      const ang = idx * 2.1
      const rad = Math.min(0.28, 0.05 + (idx % 5) * 0.05)
      b.sweepTo.set(
        bowlCenter.x + Math.cos(ang) * rad,
        bowlCenter.y + Math.min(0.24, (idx % 4) * 0.045),
        bowlCenter.z + Math.sin(ang) * rad,
      )
      idx++
    }
  }

  /** Fixed 60 Hz rigid-body step: gravity, board contact, piece-piece bounce, friction & bowl sweep. */
  public step(dt: number) {
    const gravity = -18.5
    const activeOnBoard: ChopPieceBody[] = []

    for (const b of this.bodies) {
      if (b.sweeping) {
        b.sweepT += dt * 1.85
        if (b.sweepT <= 0) continue
        const p = Math.min(1, b.sweepT)
        const ease = 1 - Math.pow(1 - p, 2.6)
        b.pos.lerpVectors(b.sweepFrom, b.sweepTo, ease)
        b.pos.y += Math.sin(p * Math.PI) * 0.88
        b.mesh.position.copy(b.pos)
        if (p < 1) {
          b.rot.y += dt * 2.4
          b.mesh.rotation.copy(b.rot)
        }
        continue
      }

      if (!b.settled) {
        b.vel.y += gravity * dt
        b.pos.addScaledVector(b.vel, dt)
        b.rot.x += b.angVel.x * dt
        b.rot.y += b.angVel.y * dt
        b.rot.z += b.angVel.z * dt

        // Exact flush cutting board contact (zero clipping, zero hovering!)
        const minY = this.boardTopY + b.bottomOffset
        if (b.pos.y <= minY) {
          b.pos.y = minY
          if (Math.abs(b.vel.y) > 0.42) {
            b.vel.y = -b.vel.y * b.restitution
          } else {
            b.vel.y = 0
          }
          b.vel.x *= b.friction
          b.vel.z *= b.friction
          b.angVel.multiplyScalar(0.72)
          // Settle flat on cut face rather than balancing sideways
          b.rot.x = THREE.MathUtils.lerp(b.rot.x, 0, 0.35)
          b.rot.z = THREE.MathUtils.lerp(b.rot.z, 0, 0.35)

          if (b.vel.lengthSq() < 0.0025 && b.angVel.lengthSq() < 0.04) {
            b.vel.set(0, 0, 0)
            b.angVel.set(0, 0, 0)
            b.rot.x = 0
            b.rot.z = 0
            b.settled = true
          }
        }

        // Keep detached pieces within cutting board edges
        if (b.pos.x < this.boardBounds.minX) {
          b.pos.x = this.boardBounds.minX
          b.vel.x = Math.abs(b.vel.x) * 0.4
        } else if (b.pos.x > this.boardBounds.maxX) {
          b.pos.x = this.boardBounds.maxX
          b.vel.x = -Math.abs(b.vel.x) * 0.4
        }
        if (b.pos.z < this.boardBounds.minZ) {
          b.pos.z = this.boardBounds.minZ
          b.vel.z = Math.abs(b.vel.z) * 0.4
        } else if (b.pos.z > this.boardBounds.maxZ) {
          b.pos.z = this.boardBounds.maxZ
          b.vel.z = -Math.abs(b.vel.z) * 0.4
        }

        b.mesh.position.copy(b.pos)
        b.mesh.rotation.copy(b.rot)
      }
      activeOnBoard.push(b)
    }

    // Pairwise horizontal collision & gentle impulse separation so slices/kernels don't merge!
    for (let i = 0; i < activeOnBoard.length; i++) {
      const a = activeOnBoard[i]
      for (let j = i + 1; j < activeOnBoard.length; j++) {
        const b = activeOnBoard[j]
        const dx = b.pos.x - a.pos.x
        const dz = b.pos.z - a.pos.z
        const dy = Math.abs(b.pos.y - a.pos.y)
        if (dy > a.radius + b.radius) continue
        const dist = Math.hypot(dx, dz)
        const minDist = (a.radius + b.radius) * 0.88
        if (dist < minDist) {
          const nx = dist > 0.0001 ? dx / dist : Math.cos(i + j)
          const nz = dist > 0.0001 ? dz / dist : Math.sin(i + j)
          const push = (minDist - dist) * 0.48
          a.pos.x -= nx * push
          a.pos.z -= nz * push
          b.pos.x += nx * push
          b.pos.z += nz * push
          a.mesh.position.x = a.pos.x
          a.mesh.position.z = a.pos.z
          b.mesh.position.x = b.pos.x
          b.mesh.position.z = b.pos.z
          if (!a.settled || !b.settled) {
            a.vel.x -= nx * 0.22
            a.vel.z -= nz * 0.22
            b.vel.x += nx * 0.22
            b.vel.z += nz * 0.22
          }
        }
      }
    }
  }
}
