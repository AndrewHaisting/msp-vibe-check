import * as T from 'three'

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
  mirror.layers.enable(2)
  const projection = new T.Matrix4()
  const position = new T.Vector3(), rotation = new T.Quaternion()
  const size = new T.Vector2()
  let light, previousTime,
    stamp = -1
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    stamp = -1
  })
  function paint(r, s, c) {
    if (c === mirror) return
    renderer.getDrawingBufferSize(size)
    const width = Math.round(T.MathUtils.clamp(0.39 * size.x + 64, 256, 864))
    const height = Math.round(T.MathUtils.clamp(0.34 * size.y + 64, 224, 624))
    // Small motions can still sample the old reflection using its
    // depth. Keep within the guard band and refresh at disocclusions.
    const margin = Math.min(0.82, 0.17 * c.position.y)
    // In reduced motion the new pose may be the last frame indefinitely.
    const advancing = time.value > previousTime
    previousTime = time.value
    if (
      advancing &&
      width === target.width &&
      height === target.height &&
      light === night.value &&
      projection.equals(c.projectionMatrix) &&
      position.distanceToSquared(c.position) < margin * margin &&
      Math.abs(rotation.dot(c.quaternion)) > 0.99976 &&
      time.value >= stamp &&
      time.value - stamp < 0.12
    )
      return
    if (!frame(mirror, c, clip, viewport, rise)) return
    light = night.value
    stamp = time.value
    projection.copy(c.projectionMatrix)
    position.copy(c.position)
    rotation.copy(c.quaternion)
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
