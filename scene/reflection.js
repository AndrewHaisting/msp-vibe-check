import { compact } from './quality.js'
import * as T from 'three'
import { falls, lower, ford, level } from './river/course.js'
import { samples } from './film.js'

// Within a drop, reflect the two flat surfaces on either side. Moving the
// plane with the eye would clip the downstream piers halfway up their legs.
// Fade in the farther pool before reaching the lip and out below headwater.
export function planes(x, y, z, out) {
  const { smoothstep } = T.MathUtils
  const u = falls(x, z)
  let d, up, down, reach
  if (z < -239 && x < 902) {
    // The East Channel stays at headwater past Third Avenue. Its
    // intake runs beside the island all the way to the laboratory.
    d = x - 738
    up = 0
    down = -15.93
    reach = 139
  } else if (u < -63) {
    d = u + 206
    up = 0
    down = -3.9
    reach = d < 0 ? 225 : 143
  } else if (u < 210) {
    d = u - 17
    up = -3.9
    down = -15.93
    reach = d < 0 ? 80 : 190
  } else if (x < 2100) {
    d = lower(x, z) - 6.5
    up = -15.93
    down = -21.03
    reach = 160
  } else {
    d = ford(x, z) - 6.5
    up = -22.03
    down = -30.53
    reach = 180
  }
  if (Math.abs(d) >= reach) return out.set(level(x, z), 0, 0)
  const weight = 1 - smoothstep(Math.abs(d), reach * 0.5, reach)
  const above = smoothstep(y - up, 0.05, 0.8)
  if (d < 0 && above === 1) return out.set(up, down, weight)
  return out.set(down, up, weight * above)
}

// Some triangles are oblique slivers across most of the river. Their
// boxes extend behind both ends of the apron, even beyond the horizon.
// Clip only candidates that pass the box test. Reuse the two buffers.
// Each plane can add at most one vertex to a convex polygon.
const polygon = () => Array.from({ length: 11 }, () => new T.Vector3())
const input = polygon(),
  output = polygon()
function visibleTriangle(vertices, frustum, head, edge) {
  let a = input,
    b = output,
    count = 3
  for (let i = 0; i < 3; i++) a[i].copy(vertices[i])
  for (let j = -1; j < frustum.planes.length; j++) {
    const plane = frustum.planes[j]
    const distance = (v) => (plane ? plane.distanceToPoint(v) : head ? v.y - edge : edge - v.y)
    let previous = a[count - 1],
      d = distance(previous),
      size = 0
    for (let i = 0; i < count; i++) {
      const v = a[i],
        e = distance(v)
      if (d < 0 !== e < 0) b[size++].lerpVectors(previous, v, d / (d - e))
      if (e >= 0) b[size++].copy(v)
      d = e
      previous = v
    }
    if (!size) return false
    const tmp = a
    a = b
    b = tmp
    count = size
  }
  return true
}

// The other pool costs a whole second scene render. Skip it only
// when every patch that could sample it lies outside the eye. This
// includes elevated lock chambers crossing the main river's contours.
export function seesPool(patches, pools, frustum) {
  const head = pools.y > pools.x
  const edge = T.MathUtils.lerp(pools.x, pools.y, 0.33)
  for (const box of patches) {
    if (head ? box.max.y < edge : box.min.y > edge) continue
    if (!frustum.intersectsBox(box)) continue
    if (!box.vertices || visibleTriangle(box.vertices, frustum, head, edge)) return true
  }
  return false
}

function frame(mirror, eye, clip, viewport, rise, elevation) {
  mirror.position.setFromMatrixPosition(eye.matrixWorld)
  mirror.position.y = 2 * elevation - mirror.position.y
  mirror.quaternion.setFromRotationMatrix(eye.matrixWorld)
  mirror.quaternion.x *= -1
  mirror.quaternion.z *= -1
  mirror.updateMatrixWorld()
  const m = mirror.matrixWorld.elements
  const h = 1 / eye.projectionMatrix.elements[5],
    w = 1 / eye.projectionMatrix.elements[0]
  const edge = w + 0.086 * (1 + w)
  const horizon = (m[9] - Math.abs(m[1]) * edge) / Math.max(0.001, m[5])
  if (horizon > h + 0.002) return false
  const top = h + 0.216 * (1 + h * h)
  const bottom = Math.max(horizon - 0.008, -h - 0.16)
  const proj = mirror.projectionMatrix
  const near = eye.near
  mirror.near = near
  mirror.far = eye.far
  proj.makePerspective(-edge * near, edge * near, top * near, bottom * near, near, eye.far)
  const maxRise = Math.max(0.001, top * m[5] - m[9] + edge * Math.abs(m[1]))
  rise.value = maxRise
  const e = proj.elements
  e[2] = (2 * m[1]) / maxRise
  e[6] = (2 * m[5]) / maxRise
  e[10] = 1 + (2 * m[9]) / maxRise
  e[14] = (2 * (m[13] - elevation)) / maxRise
  mirror.projectionMatrixInverse.copy(proj).invert()
  if (clip) clip.value.multiplyMatrices(proj, mirror.matrixWorldInverse)
  viewport.value.set(1 / (2 * edge), 1 / (top - bottom))
  return true
}

export function reflection(renderer, time, night) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    depthTexture: new T.DepthTexture(1, 1),
  })
  target.texture.name = 'Above the river'
  const other = target.clone()
  other.texture.name = 'Across the spillway'
  const pools = new T.Vector3()
  const clip = { value: new T.Matrix4() }
  const viewport = { value: new T.Vector2() }
  const rise = { value: 1 }
  const uniforms = {
    image: { value: target.texture },
    rangeMap: { value: target.depthTexture },
    reflectedClip: clip,
    poolLevels: { value: pools },
    otherImage: { value: target.texture },
    otherRange: { value: target.depthTexture },
    frustumScale: viewport,
    maxRise: rise,
  }
  const mirror = new T.PerspectiveCamera()
  mirror.layers.enable(2)
  const frustum = new T.Frustum()
  const clipWater = new T.Matrix4()
  const projection = new T.Matrix4()
  const view = new T.Matrix4()
  const size = new T.Vector2()
  let light,
    stamp = -1
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    stamp = -1
  })
  // Render from the same depth in Three's render stack as the main pass.
  // Rendering inside a water draw changes the lighting state for every
  // shared material twice, even when exactly the same lights are active.
  function paint(s, c, water) {
    renderer.getDrawingBufferSize(size)
    const width = Math.round(T.MathUtils.clamp((compact ? 0.4 : 0.61) * size.x + 66, 320, 1440))
    const height = Math.round(T.MathUtils.clamp((compact ? 0.27 : 0.52) * size.y + 96, 320, 960))
    if (
      width === target.width &&
      height === target.height &&
      light === night.value &&
      projection.equals(c.projectionMatrix) &&
      view.equals(c.matrixWorld) &&
      time.value >= stamp &&
      time.value - stamp < 0.19
    )
      return
    const m = c.matrixWorld.elements
    planes(m[12], m[13], m[14], pools)
    if (!frame(mirror, c, clip, viewport, rise, pools.x)) return
    if (stamp < 0 && !compact) target.samples = samples(renderer, hdr)
    light = night.value
    stamp = time.value
    projection.copy(c.projectionMatrix)
    view.copy(c.matrixWorld)
    target.setSize(width, height)
    if (pools.z > 0) {
      frustum.setFromProjectionMatrix(clipWater.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse))
      if (!seesPool(water.geometry.userData.patches, pools, frustum)) pools.z = 0
    }
    const dual = pools.z > 0
    uniforms.otherImage.value = dual ? other.texture : target.texture
    uniforms.otherRange.value = dual ? other.depthTexture : target.depthTexture
    const previous = renderer.getRenderTarget()
    water.visible = false
    try {
      s.userData.trim(mirror)
      renderer.setRenderTarget(target)
      renderer.render(s, mirror)
      if (dual) {
        other.setSize(width, height)
        frame(mirror, c, null, viewport, rise, pools.y)
        s.userData.trim(mirror)
        renderer.setRenderTarget(other)
        renderer.render(s, mirror)
      }
    } finally {
      s.userData.trim(c)
      renderer.setRenderTarget(previous)
      water.visible = true
    }
  }
  return { uniforms, paint }
}
