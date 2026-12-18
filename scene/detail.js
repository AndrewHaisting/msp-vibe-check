import { Box3, Frustum, Matrix4, OrthographicCamera } from 'three'

// Level zero is shared with the river. Small fixtures never need a second
// draw in the blurred reflection. Keep the selection fixed through all passes.
const levels = new WeakMap()

export function nearDetail(shape, range, distant, section = 0, axis = 'z') {
  levels.set(shape, { range, distant, section, axis })
  return shape
}

// The mirror always uses the distant silhouette, even directly under a cable.
export function reflectedDetail(shape, range, distant) {
  levels.set(shape, { range, distant, reflect: true })
  return shape
}

export function batchSection(shape, position) {
  const level = levels.get(shape)
  return level?.section ? ':' + Math.floor(position[level.axis] / level.section) : ''
}

export function detailController(scene, renderer) {
  const groups = [], silhouettes = []
  const clip = new Matrix4(), view = new Frustum()
  scene.updateMatrixWorld()
  scene.traverse((obj) => {
    if (!obj.isMesh) return
    const level = levels.get(obj.geometry)
    if (obj.userData.skipReflection || level) obj.layers.set(1)
    if (level?.reflect && !obj.userData.skipReflection) {
      const silhouette = obj.clone(false)
      silhouette.geometry = level.distant
      silhouette.layers.set(2)
      silhouette.castShadow = false
      silhouettes.push([obj.parent, silhouette])
    }
    if (!level) return
    const bounds = new Box3().setFromObject(obj)
    // A sphere around a long strip can cover both banks even when
    // every vertex is offscreen. Leave clearance for leaves in a gust.
    const cull = bounds.clone().expandByScalar(0.8)
    const near = obj.geometry
    groups.push((eye, scale, crop) => {
      if (crop && !view.intersectsBox(cull)) {
        obj.visible = false
        return
      }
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
  for (const [parent, shape] of silhouettes) parent.add(shape)
  // Bake at a fixed detail level. Otherwise a zoom or a context
  // restore away from the opening changes which shadows exist.
  const bake = new OrthographicCamera()
  bake.layers.set(3)
  return (camera) => {
    const warming = renderer.shadowMap.needsUpdate
    if (warming) {
      for (const update of groups) update()
      renderer.render(scene, bake)
    }
    camera.layers.enable(1)
    const scale = Math.min(3, camera.projectionMatrix.elements[5] * 0.6)
    camera.updateMatrixWorld()
    view.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (const update of groups) update(camera.position, scale, !warming)
  }
}
