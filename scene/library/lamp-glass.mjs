import { Color, Matrix4, Vector3 } from 'three'

const attributes = { instanceMatrix: 16, instanceColor: 3 }
const source = 'scene/library/lamp-light.js'
const globe = {
  surface: 'lampLens', instance: 'sphere', attributes, reflect: true, cast: 'directional',
  shader: source, texture: 'Tinted globe', distant: [252, 225, 167, 160],
}
const glow = {
  surface: 'lampFlare', instance: 'plane', faces: 2, cast: false, reflect: true, attributes,
  shader: source, texture: 'Radial falloff', unit: [-.5, -.5, 0, .5, .5, 0],
}

export function lampGlass({ make, local = point => point }, heading = 0) {
  function emit(layout, x, y, z, diameter, color, intensity) {
    const data = new Float32Array(19)
    const matrix = new Matrix4().makeRotationY(-heading).scale(new Vector3().setScalar(diameter))
    matrix.setPosition(new Vector3(...local([x, y, z]))).toArray(data)
    new Color(color).multiplyScalar(intensity).toArray(data, 16)
    make.geometry(layout, data)
  }
  function lens({ x, y, z }, radius, color, slices = 10, rings = 7) {
    const faces = 2 * slices * (rings - 1)
    const modelBytes = (slices + 1) * (rings + 1) * 32 + faces * 6
    emit({ ...globe, faces, slices, rings, modelBytes }, x, y, z, 2 * radius, color, 1)
  }
  function flare(x, y, z, width, color, intensity = 1) {
    emit(glow, x, y, z, width, color, intensity)
  }
  return { lens, flare }
}
