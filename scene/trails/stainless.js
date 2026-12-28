import * as T from 'three'
import { toSun, cloudProjection } from '../environment/sky.js'
import { sunGLSL } from '../environment/sun.js'
import { hazeGLSL } from '../environment/haze.js'
import { waveMap } from '../current.js'
import reflected from './stainless.glsl'

const vertexShader = `
  attribute float gain;
  varying vec3 p, n, sheet;
  void main() {
    sheet = vec3(uv, gain);
    p = (modelMatrix * vec4(position,1.)).xyz;
    n = mat3(modelMatrix) * normal;
    gl_Position = projectionMatrix * (modelViewMatrix * vec4(position,1.));
  }`

const length = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export function stainless(scene, maps, night, [x, z, s, c]) {
  const positions = [],
    coordinates = [],
    gain = [],
    triangles = []
  function surface(across, high, at, light = 1) {
    const first = gain.length
    const middle = Math.floor(high / 2),
      acrossMid = Math.floor(across / 2)
    const w = [0],
      h = [0]
    const points = Array.from({ length: high + 1 }, (_, j) =>
      Array.from({ length: across + 1 }, (_, i) => at(i / across, j / high)),
    )
    for (let i = 1; i <= across; i++) w.push(w[i - 1] + length(points[middle][i - 1], points[middle][i]))
    for (let j = 1; j <= high; j++) h.push(h[j - 1] + length(points[j - 1][acrossMid], points[j][acrossMid]))
    for (let j = 0; j <= high; j++)
      for (let i = 0; i <= across; i++) {
        positions.push(...points[j][i])
        coordinates.push(w[i], h[j])
        gain.push(light)
        if (!i || !j) continue
        const last = first + j * (across + 1) + i
        const upper = last - across - 1
        triangles.push(upper - 1, upper, last - 1, last - 1, upper, last)
      }
  }
  function panel(a, b, c, d, light = 1) {
    surface(1, 1, (u, v) => (v ? (u ? c : d) : u ? b : a), light)
  }
  function wall([x, z], [u, v], low, high, light = 1) {
    panel([x, low, z], [u, low, v], [u, high, v], [x, high, z], light)
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(coordinates, 2))
    geo.setAttribute('gain', new T.Float32BufferAttribute(gain, 1))
    geo.setIndex(triangles)
    geo.computeVertexNormals()
    const material = new T.ShaderMaterial({
      side: T.DoubleSide,
      defines: cloudProjection,
      uniforms: {
        ...scene.userData.sun,
        night,
        sun: { value: toSun },
        sky: maps.cloudField,
        grain: { value: waveMap },
      },
      vertexShader,
      fragmentShader: sunGLSL + '\n#define haze ' + hazeGLSL.trim().replaceAll('\n', '') + '\n' + reflected,
    })
    const body = new T.Mesh(geo, material)
    body.name = 'Weisman · stainless steel'
    body.position.set(x, 0, z)
    body.rotation.y = Math.atan2(s, c)
    body.userData.sunCaster = true
    body.userData.workshop = true
    scene.add(body)
  }
  return { surface, panel, wall, finish }
}
