import { Box3 } from 'three'

// Level zero is shared with the river. Small fixtures never need a second
// draw in the blurred reflection. Keep the selection fixed through all passes.
const levels = new WeakMap()

export function nearDetail(shape, range, distant, section = 0) {
  levels.set(shape, { range, distant, section })
  return shape
}

// Large silhouettes like the four main cables still belong in the water.
export function reflectedDetail(shape, range, distant) {
  levels.set(shape, { range, distant, reflect: true })
  return shape
}

export function batchSection(shape, z) {
  const step = levels.get(shape)?.section
  return step ? ':' + Math.floor(z / step) : ''
}

export function detailController(scene) {
  const groups = []
  scene.updateMatrixWorld()
  scene.traverse((obj) => {
    if (!obj.isMesh) return
    const level = levels.get(obj.geometry)
    if (obj.userData.skipReflection || (level && !level.reflect)) obj.layers.set(1)
    if (!level) return
    const { range, distant } = level
    const bounds = new Box3().setFromObject(obj)
    const near = obj.geometry
    groups.push((eye, scale) => {
      const close = bounds.distanceToPoint(eye) <= range * scale
      obj.visible = close || !!distant
      obj.geometry = close ? near : distant || near
    })
  })
  return (camera) => {
    camera.layers.enable(1)
    const scale = Math.min(3, camera.projectionMatrix.elements[5] * 0.6)
    for (const update of groups) update(camera.position, scale)
  }
}
