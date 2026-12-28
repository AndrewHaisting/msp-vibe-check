import { sections } from './trails/sections.js'
import { mirrorDetail } from './trails/mirror.js'
import { sortParts, partCount, smallReflection } from './footprint.js'
import { MathUtils, Frustum, Matrix4 } from 'three'

function bounds(scene) {
  const cropping = []
  const list = [],
    masked = []
  const matrix = new Matrix4()
  const frustum = new Frustum()
  scene.userData.trim = (camera, reach = Infinity, landscape = reach) => {
    for (const row of masked) row.obj.layers.mask = row.mask
    masked.length = 0
    if (!camera) {
      for (const crop of cropping) crop()
      return
    }
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const m = camera.matrixWorld.elements
    const limit = reach === Infinity ? 2.52 / (scene.fog?.density ?? 0) : Infinity
    function behindHaze(box) {
      const x = m[8] > 0 ? box.max.x : box.min.x
      const y = m[9] > 0 ? box.max.y : box.min.y
      const z = m[10] > 0 ? box.max.z : box.min.z
      return (m[12] - x) * m[8] + (m[13] - y) * m[9] + (m[14] - z) * m[10] > limit
    }
    const p = camera.projectionMatrix.elements
    function side(i) {
      const a = m[i] / p[0],
        b = m[i + 4] / p[5]
      const middle = a * p[8] + b * p[9] - m[i + 8]
      return Math.abs(middle) > Math.abs(a) + Math.abs(b) ? Math.sign(middle) : 0
    }
    const sx = side(0),
      sz = side(2)
    function visible(box, radius = reach) {
      return (
        (radius === Infinity || box.distanceToPoint(camera.position) < radius) &&
        !(sx > 0 ? box.max.x < m[12] : sx < 0 && box.min.x > m[12]) &&
        !(sz > 0 ? box.max.z < m[14] : sz < 0 && box.min.z > m[14]) &&
        frustum.intersectsBox(box)
      )
    }
    const land = (box) => visible(box, landscape)
    for (const crop of cropping) crop(land)
    for (const row of list) {
      const { obj, box } = row
      if (!obj.visible || !obj.layers.test(camera.layers)) continue
      if (obj.userData.sectioned ? land(box) : visible(box) && !((obj.userData.workshop || obj.userData.fogCull) && behindHaze(box))) continue
      row.mask = obj.layers.mask
      obj.layers.disableAll()
      masked.push(row)
    }
  }
  return (obj) => {
    if (obj.userData.sectioned) cropping.push(obj.userData.crop ?? sections(obj.geometry, obj.matrixWorld))
    if (obj.material.transparent || obj.userData.moving) return
    const shape = obj.isInstancedMesh ? obj : obj.geometry
    if (!shape.boundingBox) shape.computeBoundingBox()
    const box = shape.boundingBox.clone().applyMatrix4(obj.matrixWorld).expandByScalar(1.5)
    list.push({ obj, box, mask: 0 })
  }
}

export const compact = globalThis.matchMedia?.('(pointer: coarse)').matches ?? false

export function fittings(scene, renderer, local = scene) {
  const details = [],
    silhouettes = [],
    reflected = [],
    sprays = [],
    stems = [],
    moving = []
  scene.updateMatrixWorld()
  scene.matrixWorldAutoUpdate = false
  const register = bounds(scene)
  const mirror = mirrorDetail(scene)
  local.userData.registerMirror = mirror
  scene.traverse((obj) => {
    if (obj.userData.moving) moving.push(obj)
    if (!obj.isMesh) return
    if (!obj.frustumCulled) {
      if (obj.geometry.userData.mirrorRange) mirror(obj)
      return
    }
    if (obj.layers.mask !== 1) {
      if (obj.userData.skipReflection && obj.material.isMeshStandardMaterial && !obj.material.userData.keepLights) {
        const shape = obj.isInstancedMesh ? obj : obj.geometry
        if (!shape.boundingSphere) shape.computeBoundingSphere()
        const sphere = shape.boundingSphere.clone().applyMatrix4(obj.matrixWorld)
        details.push({ obj, sphere, reach: Math.max(245, sphere.radius * 21), widths: sortParts(obj) })
      }
      return
    }
    register(obj)
    if (obj.isInstancedMesh) {
      if (!obj.boundingSphere) obj.computeBoundingSphere()
    } else if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere()
    const sphere = (obj.boundingSphere || obj.geometry.boundingSphere).clone().applyMatrix4(obj.matrixWorld)
    const { inspectionRange, twigs, proxy, focus } = obj.geometry.userData
    if (proxy) {
      if (proxy.attributes.position === obj.geometry.attributes.position) {
        proxy.boundingBox = obj.geometry.boundingBox
        proxy.boundingSphere = obj.geometry.boundingSphere
      }
      silhouettes.push({ obj, sphere, near: obj.geometry, proxy, focus })
    }
    if (inspectionRange) {
      obj.layers.set(1)
      details.push({ obj, sphere, reach: inspectionRange })
    } else {
      const mapping = obj.userData.source && (obj.geometry.userData.fitting ??= {})
      const widths = obj.userData.changingView ? undefined : sortParts(obj, mapping)
      if (!obj.userData.changingView) reflected.push({ obj, sphere, widths })
      mirror(obj, sphere, widths)
    }
    if (obj.userData.sprays) sprays.push({ obj, sphere, count: obj.count })
    if (twigs) stems.push({ obj, sphere, ends: obj.userData.branchEnds })
  })
  const foliage = local.userData.foliage ?? []
  return (camera, settle) => {
    for (const obj of moving) obj.updateMatrixWorld()
    camera.layers.enable(1)
    const buildingShadows = renderer.shadowMap.needsUpdate
    const lens = Math.abs(camera.projectionMatrix.elements[5])
    const scale = Math.min(6, lens * 0.42)
    const pixels = renderer.domElement.height * lens * 0.5
    const eye = camera.position
    local.userData.woodland?.(camera, lens)
    const planting = local.userData.meadow?.(camera, settle)
    local.userData.talus?.(camera, lens)
    for (const { obj, sphere, near, proxy, focus } of silhouettes)
      obj.geometry = buildingShadows || sphere.distanceToPoint(eye) < focus * pixels ? near : proxy
    for (const { obj, sphere, reach, widths } of details) {
      const distance = buildingShadows ? 0 : sphere.distanceToPoint(eye)
      if (widths) obj.count = partCount(widths, distance / pixels * .64 - .019)
      obj.visible = distance < reach * scale && (!widths || obj.count > 0)
    }

    for (const { obj, sphere, widths } of reflected) {
      const d = buildingShadows ? 0 : sphere.distanceToPoint(eye)
      const threshold = d / pixels
      const fitting = obj.material.isMeshStandardMaterial && !obj.material.userData.keepLights
      if (fitting && d > 190 * scale && sphere.radius < threshold * 7) {
        obj.layers.disableAll()
        continue
      }
      if (widths) {
        obj.count = partCount(widths, threshold * 0.445 - 0.023)
        if (!obj.count) {
          obj.layers.disableAll()
          continue
        }
      }
      const minor = fitting && smallReflection(d, sphere.radius, scale, pixels)
      obj.layers.set(minor || d > camera.far || (widths && widths[0] < threshold * 1.28 - 0.046) ? 1 : 0)
    }
    for (const { obj, sphere, count } of sprays) {
      const d = buildingShadows ? 0 : sphere.distanceToPoint(eye)
      obj.count = Math.round(count * (1 - 0.76 * MathUtils.smoothstep(d / pixels, 0.224, 0.75)))
    }
    for (const { obj, sphere, ends } of stems) {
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
    return planting
  }
}
