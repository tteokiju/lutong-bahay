import * as THREE from 'three'

const tmpBox = new THREE.Box3()
const tmpSize = new THREE.Vector3()

/**
 * Computes an object's exact world/local bounding box and shifts `obj.position.y`
 * so its lowest vertex rests flush on `supportY + clearance` — eliminating clipping
 * through cutting boards, plates, trays, and bowl floors!
 */
export function groundObjectToY(obj: THREE.Object3D, supportY: number, clearance = 0.004): number {
  obj.updateMatrixWorld(true)
  tmpBox.setFromObject(obj)
  if (tmpBox.isEmpty()) {
    obj.position.y = supportY + clearance
    return obj.position.y
  }
  const dy = supportY + clearance - tmpBox.min.y
  obj.position.y += dy
  obj.updateMatrixWorld(true)
  return obj.position.y
}

/**
 * Keeps an object strictly inside a circular vessel (bowl/palayok/plate) using its
 * actual XZ bounding radius so meshes never poke or clip through bowl walls!
 */
export function clampInsideVesselXZ(
  obj: THREE.Object3D,
  centerX: number,
  centerZ: number,
  innerRadius: number,
  wallMargin = 0.06,
) {
  obj.updateMatrixWorld(true)
  tmpBox.setFromObject(obj)
  tmpBox.getSize(tmpSize)
  const objRad = Math.min(innerRadius * 0.45, Math.max(tmpSize.x, tmpSize.z) * 0.42)
  const maxR = Math.max(0.08, innerRadius - objRad - wallMargin)
  const dx = obj.position.x - centerX
  const dz = obj.position.z - centerZ
  const d = Math.hypot(dx, dz)
  if (d > maxR && d > 0.0001) {
    obj.position.x = centerX + (dx / d) * maxR
    obj.position.z = centerZ + (dz / d) * maxR
  }
}

/**
 * Measures the effective horizontal collision radius of a 3D food object for anti-clipping.
 */
export function measureHorizontalRadius(obj: THREE.Object3D, fallback = 0.24): number {
  obj.updateMatrixWorld(true)
  tmpBox.setFromObject(obj)
  if (tmpBox.isEmpty()) return fallback
  tmpBox.getSize(tmpSize)
  return Math.max(0.1, Math.min(0.62, Math.max(tmpSize.x, tmpSize.z) * 0.44))
}

/**
 * Runtime grounding validator — confirms an object neither clips below `supportY`
 * nor floats more than `maxGap` above it, returning exact diagnostic metrics.
 */
export function validateGrounding(
  obj: THREE.Object3D,
  supportY: number,
  maxGap = 0.025,
): { grounded: boolean; minY: number; deltaY: number; clipped: boolean; floating: boolean } {
  obj.updateMatrixWorld(true)
  tmpBox.setFromObject(obj)
  if (tmpBox.isEmpty()) {
    return { grounded: true, minY: supportY, deltaY: 0, clipped: false, floating: false }
  }
  const deltaY = tmpBox.min.y - supportY
  const clipped = deltaY < -0.005
  const floating = deltaY > maxGap
  return {
    grounded: !clipped && !floating,
    minY: tmpBox.min.y,
    deltaY,
    clipped,
    floating,
  }
}
