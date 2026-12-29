import * as THREE from 'three'
import { sfx } from '../audio/soundEngine'
import { LiquidSloshController } from './liquidSlosh'

export interface PlacementSupportSample {
  valid: boolean
  localPoint: THREE.Vector3
  worldPoint: THREE.Vector3
  clampedQuat: THREE.Quaternion
}

type ItemState = 'idle' | 'dragging' | 'dropping' | 'gliding_back'

interface GarnishPhysicsEntry {
  uid: string
  mesh: THREE.Group
  placement: 'dish' | 'table' | 'coaster'
  localBottomY: number
  state: ItemState
  lastValidLocalPos: THREE.Vector3
  preDragLocalPos: THREE.Vector3
  targetLocalPos: THREE.Vector3
  lastValidQuat: THREE.Quaternion
  targetQuat: THREE.Quaternion
  glideFromPos: THREE.Vector3
  glideT: number
  velY: number
  bounced: boolean
  restTargetY: number
  pointerCurrentlyValid: boolean
  baseScale: number
  rotY: number
}

const MAX_TILT_RAD = THREE.MathUtils.degToRad(22)
const UP = new THREE.Vector3(0, 1, 0)
const DOWN = new THREE.Vector3(0, -1, 0)

function computeClampedNormalQuat(normal: THREE.Vector3, rotY: number): THREE.Quaternion {
  const n = normal.clone().normalize()
  // Ensure normal faces upward
  if (n.y < 0) n.negate()
  const angle = Math.acos(THREE.MathUtils.clamp(n.dot(UP), -1, 1))
  const clampedTilt = Math.min(MAX_TILT_RAD, angle)
  const axis = new THREE.Vector3().crossVectors(UP, n)
  const tiltQ = new THREE.Quaternion()
  if (axis.lengthSq() > 1e-6 && clampedTilt > 1e-4) {
    axis.normalize()
    tiltQ.setFromAxisAngle(axis, clampedTilt)
  }
  const yawQ = new THREE.Quaternion().setFromAxisAngle(UP, rotY)
  return tiltQ.multiply(yawQ)
}

/**
 * Smooth Decorating Placement Controller (`DecoratingPlacementController`).
 *
 * - Dual Valid Support Surfaces: downward raycasts hit BOTH the container (`plate`/`bowl`)
 *   AND plated food meshes (never garnishes themselves or FX sprites).
 * - Exact Flush Contact: computes `-localBox.min.y * scaleY` so garnishes rest cleanly
 *   on either the plate OR sloped food tops with clamped tilt (`<= 22°`).
 * - Zero-Stagger Dragging: suspends gravity/collision impulses completely while dragging.
 *   When pointer moves outside valid placement bounds, freezes cleanly at the last valid
 *   clamped position (zero oscillating, teleporting, or rubber-banding).
 * - Smooth Drop & Settle: gravity fall -> single soft micro-bounce -> quick sleep lock.
 */
export class DecoratingPlacementController {
  private platePivot: THREE.Group
  private supportObjects: THREE.Object3D[]
  private maxDishRadius: number
  private getCoasterMeshes: () => THREE.Object3D[]
  private onCommitMove?: (uid: string, x: number, z: number) => void

  private entries = new Map<string, GarnishPhysicsEntry>()
  private activeDragUid: string | null = null
  private downRay = new THREE.Raycaster()
  private tmpBox = new THREE.Box3()
  private tmpWorld = new THREE.Vector3()
  private tmpLocal = new THREE.Vector3()
  private tmpNormal = new THREE.Vector3()
  private tmpNormalMat = new THREE.Matrix3()

  constructor(opts: {
    platePivot: THREE.Group
    supportObjects: THREE.Object3D[]
    maxDishRadius: number
    getCoasterMeshes: () => THREE.Object3D[]
    onCommitMove?: (uid: string, x: number, z: number) => void
  }) {
    this.platePivot = opts.platePivot
    this.supportObjects = opts.supportObjects
    this.maxDishRadius = opts.maxDishRadius
    this.getCoasterMeshes = opts.getCoasterMeshes
    this.onCommitMove = opts.onCommitMove
  }

  public setSupport(supportObjects: THREE.Object3D[], maxDishRadius: number) {
    this.supportObjects = supportObjects
    this.maxDishRadius = maxDishRadius
  }

  public clear() {
    this.entries.clear()
    this.activeDragUid = null
  }

  public isDragging(): boolean {
    return this.activeDragUid !== null
  }

  public getDraggedUid(): string | null {
    return this.activeDragUid
  }

  /** Measures the mesh's local unscaled bottom Y offset once so contact Y is always exact. */
  private measureLocalBottomY(obj: THREE.Object3D): number {
    const prevScale = obj.scale.clone()
    const prevPos = obj.position.clone()
    const prevQuat = obj.quaternion.clone()
    obj.position.set(0, 0, 0)
    obj.quaternion.identity()
    obj.scale.set(1, 1, 1)
    obj.updateMatrixWorld(true)
    this.tmpBox.setFromObject(obj)
    const minY = this.tmpBox.isEmpty() ? 0 : this.tmpBox.min.y
    obj.position.copy(prevPos)
    obj.quaternion.copy(prevQuat)
    obj.scale.copy(prevScale)
    obj.updateMatrixWorld(true)
    return minY
  }

  /** Downward dual-surface raycast against BOTH plate/bowl AND food meshes. */
  public sampleDishSupport(localX: number, localZ: number, rotY: number): PlacementSupportSample {
    const dist = Math.hypot(localX, localZ)
    if (dist > this.maxDishRadius + 0.14 || this.supportObjects.length === 0) {
      return {
        valid: false,
        localPoint: new THREE.Vector3(localX, 0.2, localZ),
        worldPoint: new THREE.Vector3(),
        clampedQuat: new THREE.Quaternion().setFromAxisAngle(UP, rotY),
      }
    }

    this.platePivot.updateMatrixWorld(true)
    this.tmpLocal.set(localX, 6.0, localZ)
    this.tmpWorld.copy(this.tmpLocal)
    this.platePivot.localToWorld(this.tmpWorld)
    this.downRay.set(this.tmpWorld, DOWN)

    const hits = this.downRay.intersectObjects(this.supportObjects, true)
    if (hits.length === 0) {
      return {
        valid: false,
        localPoint: new THREE.Vector3(localX, 0.2, localZ),
        worldPoint: new THREE.Vector3(),
        clampedQuat: new THREE.Quaternion().setFromAxisAngle(UP, rotY),
      }
    }

    const hit = hits[0]
    const localPt = this.platePivot.worldToLocal(hit.point.clone())
    let localN = UP.clone()
    if (hit.face) {
      this.tmpNormalMat.getNormalMatrix(hit.object.matrixWorld)
      const worldN = hit.face.normal.clone().applyMatrix3(this.tmpNormalMat).normalize()
      // Convert world normal into platePivot local space
      const invQ = this.platePivot.getWorldQuaternion(new THREE.Quaternion()).invert()
      localN = this.tmpNormal.copy(worldN).applyQuaternion(invQ).normalize()
    }
    return {
      valid: true,
      localPoint: localPt,
      worldPoint: hit.point.clone(),
      clampedQuat: computeClampedNormalQuat(localN, rotY),
    }
  }

  private computeTableSupportY(x: number, z: number, placement: 'table' | 'coaster'): number {
    if (placement === 'coaster') return 0.004
    for (const m of this.getCoasterMeshes()) {
      if (!m.visible) continue
      if (Math.hypot(m.position.x - x, m.position.z - z) < 0.72) {
        return 0.072
      }
    }
    return 0.01
  }

  /** Register & seat a newly spawned or synced garnish flush onto its real support surface. */
  public registerOrSync(
    uid: string,
    mesh: THREE.Group,
    placement: 'dish' | 'table' | 'coaster',
    x: number,
    z: number,
    rotY: number,
    scale: number,
    selected: boolean,
  ) {
    let entry = this.entries.get(uid)
    if (!entry) {
      const localBottomY = this.measureLocalBottomY(mesh)
      entry = {
        uid,
        mesh,
        placement,
        localBottomY,
        state: 'idle',
        lastValidLocalPos: new THREE.Vector3(),
        preDragLocalPos: new THREE.Vector3(),
        targetLocalPos: new THREE.Vector3(),
        lastValidQuat: new THREE.Quaternion().setFromAxisAngle(UP, rotY),
        targetQuat: new THREE.Quaternion().setFromAxisAngle(UP, rotY),
        glideFromPos: new THREE.Vector3(),
        glideT: 0,
        velY: 0,
        bounced: false,
        restTargetY: 0.14,
        pointerCurrentlyValid: true,
        baseScale: scale,
        rotY,
      }
      this.entries.set(uid, entry)
    }

    entry.baseScale = scale
    entry.rotY = rotY
    const targetSc = scale * (selected ? 1.07 : 1)
    if (entry.state !== 'dragging') {
      mesh.scale.setScalar(targetSc)
    }

    // Do NOT fight active dragging, dropping, or glide-back animations!
    if (entry.state === 'dragging' || entry.state === 'dropping' || entry.state === 'gliding_back') {
      return
    }

    if (placement === 'dish') {
      const sample = this.sampleDishSupport(x, z, rotY)
      const contactY = sample.localPoint.y - entry.localBottomY * targetSc + 0.004
      entry.lastValidLocalPos.set(x, contactY, z)
      entry.targetLocalPos.copy(entry.lastValidLocalPos)
      entry.lastValidQuat.copy(sample.clampedQuat)
      entry.targetQuat.copy(sample.clampedQuat)
      mesh.position.copy(entry.lastValidLocalPos)
      mesh.quaternion.copy(sample.clampedQuat)
    } else {
      const surfY = this.computeTableSupportY(x, z, placement)
      const contactY = surfY - entry.localBottomY * targetSc + 0.002
      entry.lastValidLocalPos.set(x, contactY, z)
      entry.targetLocalPos.copy(entry.lastValidLocalPos)
      const q = new THREE.Quaternion().setFromAxisAngle(UP, rotY)
      entry.lastValidQuat.copy(q)
      entry.targetQuat.copy(q)
      mesh.position.copy(entry.lastValidLocalPos)
      mesh.quaternion.copy(q)
    }
  }

  public removeMissing(aliveUids: Set<string>) {
    for (const uid of this.entries.keys()) {
      if (!aliveUids.has(uid)) {
        if (this.activeDragUid === uid) this.activeDragUid = null
        this.entries.delete(uid)
      }
    }
  }

  public startDrag(uid: string): boolean {
    const entry = this.entries.get(uid)
    if (!entry) return false
    this.activeDragUid = uid
    entry.state = 'dragging'
    entry.preDragLocalPos.copy(entry.lastValidLocalPos)
    entry.targetLocalPos.set(entry.lastValidLocalPos.x, entry.lastValidLocalPos.y + 0.14, entry.lastValidLocalPos.z)
    entry.pointerCurrentlyValid = true
    entry.velY = 0
    entry.bounced = false
    sfx.clink()
    return true
  }

  /**
   * Moves the dragged item smoothly over valid support surfaces.
   * Outside valid zones, cleanly HOLDS motionless at `lastValidLocalPos` (ZERO stagger/jitter!).
   */
  public dragTo(worldHitPoint: THREE.Vector3) {
    if (!this.activeDragUid) return
    const entry = this.entries.get(this.activeDragUid)
    if (!entry || entry.state !== 'dragging') return

    const sc = entry.mesh.scale.y || entry.baseScale
    if (entry.placement === 'dish') {
      const localPt = this.platePivot.worldToLocal(worldHitPoint.clone())
      const dist = Math.hypot(localPt.x, localPt.z)
      if (dist > this.maxDishRadius + 0.08) {
        // Freeze cleanly at last valid position — no rubber-banding or collision oscillation!
        entry.pointerCurrentlyValid = false
        entry.targetLocalPos.set(
          entry.lastValidLocalPos.x,
          entry.lastValidLocalPos.y + 0.14,
          entry.lastValidLocalPos.z,
        )
        return
      }
      const sample = this.sampleDishSupport(localPt.x, localPt.z, entry.rotY)
      if (!sample.valid) {
        entry.pointerCurrentlyValid = false
        entry.targetLocalPos.set(
          entry.lastValidLocalPos.x,
          entry.lastValidLocalPos.y + 0.14,
          entry.lastValidLocalPos.z,
        )
        return
      }
      const contactY = sample.localPoint.y - entry.localBottomY * sc + 0.004
      entry.pointerCurrentlyValid = true
      entry.lastValidLocalPos.set(localPt.x, contactY, localPt.z)
      entry.lastValidQuat.copy(sample.clampedQuat)
      entry.targetLocalPos.set(localPt.x, contactY + 0.15, localPt.z)
      entry.targetQuat.copy(sample.clampedQuat)
    } else {
      const x = worldHitPoint.x
      const z = worldHitPoint.z
      const dist = Math.hypot(x, z)
      const minTableR = 1.72
      const maxTableR = 3.48
      if (dist < minTableR || dist > maxTableR) {
        entry.pointerCurrentlyValid = false
        entry.targetLocalPos.set(
          entry.lastValidLocalPos.x,
          entry.lastValidLocalPos.y + 0.14,
          entry.lastValidLocalPos.z,
        )
        return
      }
      const surfY = this.computeTableSupportY(x, z, entry.placement)
      const contactY = surfY - entry.localBottomY * sc + 0.002
      entry.pointerCurrentlyValid = true
      entry.lastValidLocalPos.set(x, contactY, z)
      const q = new THREE.Quaternion().setFromAxisAngle(UP, entry.rotY)
      entry.lastValidQuat.copy(q)
      entry.targetLocalPos.set(x, contactY + 0.15, z)
      entry.targetQuat.copy(q)
    }
  }

  public endDrag() {
    if (!this.activeDragUid) return
    const entry = this.entries.get(this.activeDragUid)
    this.activeDragUid = null
    if (!entry) return

    if (entry.pointerCurrentlyValid) {
      // Smooth physical gravity drop -> single soft micro-bounce -> sleep lock
      entry.state = 'dropping'
      entry.restTargetY = entry.lastValidLocalPos.y
      entry.velY = 0
      entry.bounced = false
      entry.targetQuat.copy(entry.lastValidQuat)
      this.onCommitMove?.(entry.uid, entry.lastValidLocalPos.x, entry.lastValidLocalPos.z)
    } else {
      // Clean glide back to last valid spot with zero snap jitter
      entry.state = 'gliding_back'
      entry.glideFromPos.copy(entry.mesh.position)
      entry.glideT = 0
      entry.targetLocalPos.copy(entry.lastValidLocalPos)
      entry.targetQuat.copy(entry.lastValidQuat)
    }
  }

  public update(dt: number) {
    const safeDt = Math.min(Math.max(dt, 0.001), 0.05)
    const dragAlpha = 1 - Math.exp(-22 * safeDt)
    const rotAlpha = 1 - Math.exp(-16 * safeDt)

    for (const entry of this.entries.values()) {
      if (entry.state === 'dragging') {
        entry.mesh.position.lerp(entry.targetLocalPos, dragAlpha)
        entry.mesh.quaternion.slerp(entry.targetQuat, rotAlpha)
      } else if (entry.state === 'dropping') {
        entry.velY -= 24.0 * safeDt
        entry.mesh.position.y += entry.velY * safeDt
        entry.mesh.position.x = THREE.MathUtils.lerp(entry.mesh.position.x, entry.lastValidLocalPos.x, dragAlpha)
        entry.mesh.position.z = THREE.MathUtils.lerp(entry.mesh.position.z, entry.lastValidLocalPos.z, dragAlpha)
        entry.mesh.quaternion.slerp(entry.targetQuat, rotAlpha)
        if (entry.mesh.position.y <= entry.restTargetY) {
          entry.mesh.position.y = entry.restTargetY
          if (!entry.bounced && Math.abs(entry.velY) > 1.2) {
            entry.bounced = true
            entry.velY = -entry.velY * 0.22
            sfx.tap()
            LiquidSloshController.impulseUnder(entry.mesh, (Math.random() - 0.5) * 2.2, (Math.random() - 0.5) * 2.2)
          } else {
            entry.velY = 0
            entry.state = 'idle'
            entry.mesh.position.copy(entry.lastValidLocalPos)
            entry.mesh.quaternion.copy(entry.lastValidQuat)
            // Refresh any drinks sitting on top if a coaster moved
            if (entry.placement === 'coaster') {
              this.refreshTableHeights()
            }
          }
        }
      } else if (entry.state === 'gliding_back') {
        entry.glideT = Math.min(1, entry.glideT + safeDt / 0.22)
        const ease = 1 - Math.pow(1 - entry.glideT, 3)
        entry.mesh.position.lerpVectors(entry.glideFromPos, entry.lastValidLocalPos, ease)
        entry.mesh.quaternion.slerp(entry.lastValidQuat, rotAlpha)
        if (entry.glideT >= 1) {
          entry.state = 'idle'
          entry.mesh.position.copy(entry.lastValidLocalPos)
          entry.mesh.quaternion.copy(entry.lastValidQuat)
        }
      }
    }
  }

  private refreshTableHeights() {
    for (const entry of this.entries.values()) {
      if (entry.placement !== 'table' || entry.state !== 'idle') continue
      const surfY = this.computeTableSupportY(entry.lastValidLocalPos.x, entry.lastValidLocalPos.z, 'table')
      const sc = entry.mesh.scale.y || entry.baseScale
      const contactY = surfY - entry.localBottomY * sc + 0.002
      entry.lastValidLocalPos.y = contactY
      entry.mesh.position.y = contactY
    }
  }
}
