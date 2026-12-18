import * as T from 'three'
import { handheld } from './quality.js'
import { samples } from './film.js'

function frame(mirror, eye, clip, viewport, rise) {
  mirror.position.setFromMatrixPosition(eye.matrixWorld)
  mirror.position.y *= -1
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
  e[14] = (2 * m[13]) / maxRise
  mirror.projectionMatrixInverse.copy(proj).invert()
  clip.value.multiplyMatrices(proj, mirror.matrixWorldInverse)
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
  const clip = { value: new T.Matrix4() }
  const viewport = { value: new T.Vector2() }
  const rise = { value: 1 }
  const uniforms = {
    image: { value: target.texture },
    rangeMap: { value: target.depthTexture },
    reflectedClip: clip,
    frustumScale: viewport,
    maxRise: rise,
  }
  const mirror = new T.PerspectiveCamera()
  // One mask per camera. The mirror is blurred further by the water shader.
  // Do not replay fine fittings or hairline branches into the small target.
  if (handheld) mirror.layers.set(1)
  const projection = new T.Matrix4()
  const view = new T.Matrix4()
  const size = new T.Vector2()
  let light,
    stamp = -1
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    stamp = -1
  })
  function paint(r, s, c) {
    if (c === mirror || c.position.y >= 220) return
    renderer.getDrawingBufferSize(size)
    const width = Math.round(T.MathUtils.clamp((handheld ? 0.39 : 0.61) * size.x + 66, 256, 1440))
    const height = Math.round(T.MathUtils.clamp((handheld ? 0.27 : 0.52) * size.y + 96, 256, 960))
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
    if (!frame(mirror, c, clip, viewport, rise)) return
    if (stamp < 0 && !handheld) target.samples = samples(renderer, hdr)
    light = night.value
    stamp = time.value
    projection.copy(c.projectionMatrix)
    view.copy(c.matrixWorld)
    target.setSize(width, height)
    const previous = r.getRenderTarget()
    this.visible = false
    try {
      r.setRenderTarget(target)
      r.render(s, mirror)
    } finally {
      r.setRenderTarget(previous)
      this.visible = true
    }
  }
  return { uniforms, paint }
}
