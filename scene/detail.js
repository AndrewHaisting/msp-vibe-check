import { Box3, OrthographicCamera } from 'three'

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

export function detailController(scene, renderer) {
  const groups = []
  scene.updateMatrixWorld()
  scene.traverse((obj) => {
    if (!obj.isMesh) return
    const level = levels.get(obj.geometry)
    if (obj.userData.skipReflection || (level && !level.reflect)) obj.layers.set(1)
    if (!level) return
    const bounds = new Box3().setFromObject(obj)
    const near = obj.geometry
    groups.push((eye, scale) => {
      const distance = eye ? bounds.distanceToPoint(eye) / scale : 56
      let shape = near, current = level
      while (current && distance > current.range) {
        shape = current.distant
        current = levels.get(shape)
      }
      obj.visible = !!shape
      obj.geometry = shape || near
    })
  })
  // Bake at a fixed detail level. Otherwise a zoom or a context
  // restore away from the opening changes which shadows exist.
  const bake = new OrthographicCamera()
  bake.layers.set(3)
  return (camera) => {
    if (renderer.shadowMap.needsUpdate) {
      for (const update of groups) update()
      renderer.render(scene, bake)
    }
    camera.layers.enable(1)
    const scale = Math.min(3, camera.projectionMatrix.elements[5] * 0.6)
    for (const update of groups) update(camera.position, scale)
  }
}
