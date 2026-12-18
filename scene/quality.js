import { sortParts, partCount } from './footprint.js'
import { MathUtils, Frustum, Matrix4 } from 'three'

// A long deck can be entirely behind the camera while its bounding
// sphere still covers half the river. Test the box of each fixed batch
// separately for the eye and each reflection. Restore layer membership
// before each pass, even if the water was out of frame last time.
function bounds(scene) {
  const list = [],
    masked = []
  const matrix = new Matrix4()
  const frustum = new Frustum()
  scene.userData.trim = (camera) => {
    for (const row of masked) row.obj.layers.mask = row.mask
    masked.length = 0
    if (!camera) return
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    // A box can straddle *both* side planes behind the camera. Check
    // the other way too. Even with the oblique clip plane, the four
    // corner directions come from the first two projection rows.
    const m = camera.matrixWorld.elements
    const p = camera.projectionMatrix.elements
    function side(i) {
      const a = m[i] / p[0],
        b = m[i + 4] / p[5]
      const middle = a * p[8] + b * p[9] - m[i + 8]
      return Math.abs(middle) > Math.abs(a) + Math.abs(b) ? Math.sign(middle) : 0
    }
    const sx = side(0),
      sz = side(2)
    for (const row of list) {
      const { obj, box } = row
      if (!obj.visible || !obj.layers.test(camera.layers)) continue
      if (
        !(sx > 0 ? box.max.x < m[12] : sx < 0 && box.min.x > m[12]) &&
        !(sz > 0 ? box.max.z < m[14] : sz < 0 && box.min.z > m[14]) &&
        frustum.intersectsBox(box)
      )
        continue
      row.mask = obj.layers.mask
      obj.layers.disableAll()
      masked.push(row)
    }
  }
  return (obj) => {
    if (obj.material.transparent || obj.userData.moving) return
    const shape = obj.isInstancedMesh ? obj : obj.geometry
    if (!shape.boundingBox) shape.computeBoundingBox()
    const box = shape.boundingBox.clone().applyMatrix4(obj.matrixWorld).expandByScalar(1.5)
    list.push({ obj, box, mask: 0 })
  }
}

// Sample once per load so attaching a mouse cannot change geometry mid-flight.
export const compact = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false

// Layer 0 is shared, 1 belongs to the eye, 2 to the filtered reflection.
// The shadow pass runs once on the eye layers. Keep its casters when a
// landmark link starts the camera outside the island.
export function fittings(scene, renderer, local = scene) {
  const details = [],
    silhouettes = [],
    reflected = [],
    sprays = [],
    stems = [],
    moving = []
  // The banks, bridges and lights stay in place. Wind, waves and light
  // changes run in the materials. Mark objects such as the train with
  // userData.moving to refresh just their subtrees before the next draw.
  scene.updateMatrixWorld()
  scene.matrixWorldAutoUpdate = false
  const register = bounds(scene)
  scene.traverse((obj) => {
    if (obj.userData.moving) moving.push(obj)
    if (!obj.isMesh || !obj.frustumCulled || obj.layers.mask !== 1) return
    register(obj)
    if (obj.isInstancedMesh) {
      if (!obj.boundingSphere) obj.computeBoundingSphere()
    } else if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere()
    const sphere = (obj.boundingSphere || obj.geometry.boundingSphere).clone().applyMatrix4(obj.matrixWorld)
    const { inspectionRange, twigs, proxy, focus } = obj.geometry.userData
    if (proxy) silhouettes.push({ obj, sphere, near: obj.geometry, proxy, focus })
    if (inspectionRange) {
      obj.layers.set(1)
      details.push({ obj, sphere, reach: inspectionRange })
    } else if (!obj.userData.changingView) reflected.push({ obj, sphere, widths: sortParts(obj) })
    if (obj.userData.sprays) sprays.push({ obj, sphere, count: obj.count })
    if (twigs) stems.push({ obj, sphere, ends: obj.userData.branchEnds })
  })
  const foliage = local.userData.foliage ?? []
  return (camera) => {
    scene.userData.trim()
    for (const obj of moving) obj.updateMatrixWorld()
    camera.layers.enable(1)
    const buildingShadows = renderer.shadowMap.needsUpdate
    const lens = Math.abs(camera.projectionMatrix.elements[5])
    const scale = Math.min(6, lens * 0.42)
    const pixels = renderer.domElement.height * lens * 0.5
    const eye = camera.position
    local.userData.woodland?.(camera, lens)
    local.userData.talus?.(camera, lens)
    // Swap only the shared outline. All instances and material uniforms
    // stay resident. A longer lens naturally keeps the detailed model.
    for (const { obj, sphere, near, proxy, focus } of silhouettes)
      obj.geometry = buildingShadows || sphere.distanceToPoint(eye) < focus * pixels ? near : proxy
    for (const { obj, sphere, reach } of details)
      obj.visible = buildingShadows || sphere.distanceToPoint(eye) < reach * scale
    // The oblique projection clips at the local pool instead of the usual
    // near plane. Its far plane can extend kilometres beyond the main camera.

    for (const { obj, sphere, widths } of reflected) {
      const d = buildingShadows ? 0 : sphere.distanceToPoint(eye)
      const threshold = d / pixels
      if (widths) {
        obj.count = partCount(widths, threshold * 0.445 - 0.023)
        if (!obj.count) {
          obj.layers.disableAll()
          continue
        }
      }
      obj.layers.set(d > camera.far || (widths && widths[0] < threshold * 1.28 - 0.046) ? 1 : 0)
    }
    for (const { obj, sphere, count } of sprays) {
      const d = buildingShadows ? 0 : sphere.distanceToPoint(eye)
      obj.count = Math.round(count * (1 - 0.76 * MathUtils.smoothstep(d / pixels, 0.224, 0.75)))
    }
    for (const { obj, sphere, ends } of stems) {
      // Radius in centimetres below which even the nearest branch in
      // the batch is narrower than roughly a third of a screen pixel.
      // Interpolate counts so a whole radius class cannot blink out at once.
      const threshold = buildingShadows
        ? 0
        : MathUtils.clamp((19 * sphere.distanceToPoint(eye)) / pixels - 0.47, 0, ends.length - 1)
      const lo = Math.floor(threshold)
      obj.count = Math.round(MathUtils.lerp(ends[lo], ends[Math.ceil(threshold)], threshold - lo))
    }
    for (const { near, far, bounds, count, tips, mirror } of foliage) {
      const d = buildingShadows ? 0 : bounds.distanceToPoint(eye)
      if (tips) {
        mirror.visible = d < camera.far
        // Only the spray proxy has a cutout depth material.
        const visible = buildingShadows ? 0 : Math.round(count * (1 - MathUtils.smoothstep(d / pixels, 0.026, 0.079)))
        near.count = visible
        near.visible = visible > 0
        far.count = count - visible
        far.visible = far.count > 0
      } else {
        near.visible = d < 84 * lens
        far.layers.set(d > camera.far ? 1 : near.visible ? 2 : 0)
        if (near.visible) near.layers.set(1)
      }
    }
    if (!buildingShadows) {
      camera.updateMatrixWorld()
      scene.userData.trim(camera)
    }
  }
}
