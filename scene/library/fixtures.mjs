import { Color, Matrix4, Quaternion, Vector3 } from 'three'

const box = { instance: 'box', faces: 12 }
const sphere = { instance: 'sphere', slices: 8, rings: 6, faces: 80, modelBytes: 2496 }
const cylinder = { instance: 'cylinder', slices: 8, faces: 32, modelBytes: 1856 }
const up = new Vector3(0, 1, 0)
const identity = new Quaternion()
const attributes = { instanceMatrix: 16, instanceColor: 3 }
const plain = { instanceMatrix: 16 }

export function fixtures({ make, local }, options = {}) {
  const origin = new Vector3(...local([0, 0, 0]))
  const east = new Vector3(...local([1, 0, 0])).sub(origin)
  const frame = new Matrix4().makeRotationY(Math.atan2(-east.z, east.x)).setPosition(origin)
  return framedFixtures(make, frame, options)
}

export function localFixtures({ make }, options = {}, frame = new Matrix4()) {
  return framedFixtures(make, frame, options)
}

function framedFixtures(make, frame, options) {
  const matrix = new Matrix4(), at = new Matrix4()
  const styles = new Map()
  function layout(shape, finish) {
    if (!styles.has(shape)) styles.set(shape, new Map())
    const set = styles.get(shape)
    if (!set.has(finish)) {
      const { geometry, ...properties } = shape.isBufferGeometry ? { geometry: shape } : shape
      const model = geometry ? make.model(geometry) : properties
      const coating = typeof finish === 'string' ? { surface: finish } : finish
      const style = { cast: 'directional', reflect: false, attributes, ...options, ...model, ...coating }
      if (geometry) Object.assign(style, properties)
      if (style.variant) style.variant += ':' + style.surface + (style.band ?? '')
      if (style.vertexColors) style.attributes = plain
      set.set(finish, style)
    }
    return set.get(finish)
  }
  function transform(shape, finish, pose, tint = 0xffffff) {
    if (Array.isArray(shape)) {
      for (const version of shape) transform(version, finish, pose, tint)
      return
    }
    const style = layout(shape, finish)
    const data = new Float32Array(style.attributes.instanceColor ? 19 : 16)
    at.multiplyMatrices(frame, pose).toArray(data)
    if (data.length > 16) new Color(tint).toArray(data, 16)
    make.geometry(style, data)
  }
  function place(shape, finish, position, size, rotation = identity, tint, shear = 0) {
    matrix.compose(position, rotation, size)
    if (shear) {
      const m = matrix.elements
      for (let i = 0; i < 12; i += 4) m[i] += shear * m[i + 2]
    }
    transform(shape, finish, matrix, tint)
  }
  return {
    transform, place,
    box(finish, x, y, z, w, h, d, tint, angle = 0) {
      place(box, finish, new Vector3(x, y, z), new Vector3(w, h, d),
        new Quaternion().setFromAxisAngle(up, angle), tint)
    },
    beam(finish, a, b, width, round = false) {
      const start = new Vector3(...a), end = new Vector3(...b)
      const delta = end.clone().sub(start)
      place(round ? cylinder : box, finish, start.lerp(end, .5), new Vector3(width, delta.length(), width),
        new Quaternion().setFromUnitVectors(up, delta.normalize()))
    },
    sphere(finish, x, y, z, size) {
      place(sphere, finish, new Vector3(x, y, z), new Vector3(size, size, size))
    },
  }
}
