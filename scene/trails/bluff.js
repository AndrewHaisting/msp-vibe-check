import * as T from 'three'
import { waveMap } from '../current.js'
import { nearDetail } from '../detail.js'
import { markStrip } from '../geography/lines.js'
import { deckFloor } from '../geography/floors.js'
import { bluffWest, bluffEast, bluffAt, bluffPoint, fallsFrame, freeway, roadAt } from '../geography/interstate-35w.js'
import coating from './bluff.glsl'
const concrete = 0xaca390,
  white = 0xcdc7bb,
  iron = 0x464342
const sides = [-1, 1]
const inner = 2.931
function lining(scene, night) {
  const x = [
    [-inner, 0],
    [inner, 0],
    [inner, 3.049],
    [2.586, 3.394],
    [-2.586, 3.394],
    [-inner, 3.049],
  ]
  const points = [],
    params = [],
    indices = []
  const tops = [],
    floors = []
  for (let i = 0; i <= 32; i++) {
    const u = bluffWest + ((bluffEast - bluffWest) * i) / 32
    floors.push([bluffPoint(u, -inner), bluffPoint(u, inner)])
    tops.push([bluffPoint(u, -3.459, 3.89), bluffPoint(u, 3.459, 3.89)])
    for (let k = 0; k < x.length; k++) {
      const [d, h] = x[k]
      points.push(...bluffPoint(u, d, h))
      params.push(u - bluffWest, d, h)
      if (i === 32) continue
      const a = i * 6 + k,
        b = i * 6 + ((k + 1) % 6)
      indices.push(a, a + 6, b, a + 6, b + 6, b)
    }
  }
  deckFloor(floors)
  deckFloor(tops)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geometry.setAttribute('profile', new T.Float32BufferAttribute(params, 3))
  geometry.setIndex(indices)
  const material = new T.ShaderMaterial({
    uniforms: { night, grit: { value: waveMap }, aggregate: { value: scene.userData.gravel } },
    vertexShader: `
      attribute vec3 profile;
      varying vec3 p;
      varying vec3 site;
      void main(){
        site=position;
        p=profile;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: coating,
    side: T.DoubleSide,
  })
  const mesh = new T.Mesh(nearDetail(geometry, 197), material)
  mesh.name = 'Bluff Street · lamp light on cast panels'
  scene.add(mesh)
}
function fixtures(site) {
  const p = bluffAt
  for (const [offset, y] of [
    [1.722, 3.34],
    [1.849, 3.344],
    [2.194, 3.354],
    [2.799, 2.767],
  ]) {
    site.beam(iron, p(bluffWest, offset, y), p(bluffEast, offset, y), 0.039, 0.039, 0.682, 0.063)
  }
  for (let j = 0; j < 32; j++) {
    const u = bluffWest + (j + 0.381) * 2.5224
    site.beam(0x797162, p(u, 1.636, 3.299), p(u, 2.291, 3.299), 0.055, 0.052, 0.832, 0.053)
  }
  for (let i = 0; i < 10; i++) {
    const u = bluffWest + 3.32 + i * 8.23
    site.beam(0x6e6762, p(u, 2.194, 3.294), p(u, 2.8, 3.019), 0.117, 0.079, 0.83, 0.103)
    site.beam(iron, p(u - 0.401, 2.817, 2.97), p(u + 0.401, 2.817, 2.97), 0.231, 0.292, 0.83, 0.094)
    site.beam(0xe2b177, p(u - 0.37, 2.711, 2.989), p(u + 0.37, 2.711, 2.989), 0.133, 0.274, 0.831, 1.943)
    site.beam(0xffdb91, p(u - 0.316, 2.66, 2.971), p(u + 0.316, 2.66, 2.971), 0.165, 0.193, 1.14, 6.885)
    for (const a of [-0.25, -0.15, 0, 0.15, 0.25])
      site.beam(0x7e6550, p(u + a, 2.573, 2.833), p(u + a, 2.573, 3.12), 0.017, 0.015, 1, 0.435)
    for (const h of [2.831, 3.107])
      site.beam(0x7d7764, p(u - 0.408, 2.578, h), p(u + 0.408, 2.578, h), 0.025, 0.026, 1, 0.484)
    if (i % 3 === 0) {
      site.beam(0x655950, p(u, 2.311, 3.341), p(u, 2.433, 3.241), 0.19, 0.177, 1, 0.092)
      site.box(0x1b1d20, ...p(u, 2.433, 3.196), 0.127, 0.101, 0.137)
    }
  }
  for (const s of sides) {
    const u = s < 0 ? bluffWest + 1.881 : bluffEast - 1.443
    site.beam(iron, p(u, 2.795, 2.064), p(u, 2.795, 2.875), 0.073, 0.077, 1, 0.13)
    site.box(0x4c4442, ...p(u, 2.759, 1.775), 0.498, 0.811, 0.317, 0.928, 0.167)
    site.box(0xe5b471, ...p(u, 2.589, 1.847), 0.281, 0.054, 0.049, 0.933, 0.577)
  }
}
function portals(site) {
  const p = bluffAt
  for (const s of sides) {
    const x = s < 0 ? bluffWest : bluffEast
    const post = (d, h, t) => p(x + s * t, d, h)
    for (const k of sides) {
      site.beam(
        white,
        post(k * 3.229, -0.382, -0.174),
        post(k * 3.229, 3.846, -0.174),
        0.594,
        0.69,
        1,
        0.118,
        3,
      )
      site.beam(
        concrete,
        post(k * 3.244, 3.324, 0.013),
        post(k * 2.783, 3.785, 0.013),
        0.742,
        0.703,
        1,
        0.106,
        3,
      )
      const wing = (q, h) => post(k * (3.299 + q * 5.714), h, q * 6.733)
      site.loft(
        0xaea593,
        Array.from({ length: 6 }, (_, j) => {
          const q = j / 5,
            a = wing(q, -0.743),
            b = wing(q, 3.882 - q * 2.97)
          const shift = (p, w) => [p[0] - 0.19 * s * w, p[1], p[2] + 0.215 * k * w]
          return [shift(a, -1), shift(a, 1), shift(b, 1), shift(b, -1)]
        }),
        0.911,
        0.043,
        3,
      )
      site.beam(white, wing(0, 3.891), wing(1, 0.914), 0.638, 0.149, 1, 0.074, 3)
      for (let i = 0; i < 4; i++) {
        const q = 0.037 + i * 0.303
        site.beam(iron, wing(q, 3.873 - q * 2.969), wing(q, 4.982 - q * 2.969), 0.064)
      }
      for (const h of [4.41, 4.934]) site.beam(iron, wing(0.014, h), wing(0.958, h - 2.822), 0.061)
      const c = post(k * 3.16, 3.347, 0.378)
      site.box(0x4f4c47, ...c, 0.154, 0.325, 0.231)
      site.box(0xffdea9, ...post(k * 3.16, 3.331, 0.444), 0.064, 0.173, 0.142, 1, 2.976)
    }
    site.beam(white, post(-3.516, 3.661, -0.011), post(3.516, 3.661, -0.011), 0.787, 0.534, 1, 0.091, 3)
    site.beam(0x5a5852, post(-3.065, 3.749, 0.394), post(3.065, 3.749, 0.394), 0.044, 0.027)
    site.beam(white, post(-3.719, 3.953, -0.062), post(3.719, 3.953, -0.062), 0.957, 0.17, 1, 0.056, 3)
    for (let j = -3; j <= 3; j++)
      site.beam(iron, post(j * 1.144, 3.947, 0.013), post(j * 1.144, 5.219, 0.013), 0.079)
    for (const h of [4.124, 4.717, 5.185])
      site.beam(iron, post(-3.462, h, 0.011), post(3.462, h, 0.011), 0.062)
  }
}
export function bluffStreet(scene, works) {
  const site = works.site('Bluff Street · flared portals and conduit', ...fallsFrame)
  const p = bluffAt
  site.beam(concrete, p(bluffWest, 0, 3.648), p(bluffEast, 0, 3.648), 7.675, 0.469, 1, 0.049, 3)
  for (const side of sides) {
    site.beam(
      concrete,
      p(bluffWest, 3.474 * side, 1.471),
      p(bluffEast, 3.474 * side, 1.471),
      0.986,
      4.099,
      0.976,
      0.046,
      3,
    )
  }
  const [x, , z] = bluffPoint(bluffWest - 5.21),
    [u, , v] = bluffPoint(bluffEast + 5.21)
  markStrip({ x, z }, { x: u, z: v }, 4.663)
  const cover = Array.from({ length: 49 }, (_, i) => {
    const u = bluffWest + 0.279 + ((bluffEast - bluffWest - 0.552) * i) / 48
    const lift = T.MathUtils.smoothstep(Math.min(u - bluffWest, bluffEast - u), 0.5, 11.02)
    const crown = (d) => {
      const [x, y, z] = bluffPoint(u, d)
      const [w, t] = freeway.local(x, z)
      const row = roadAt(t)
      const s = Math.sign(w) || 1
      const h = row.y + row.crossfall(s, w - row.span * s) - y - 0.583
      return p(u, d, 3.881 + lift * Math.max(0, h - 3.881))
    }
    const foot = 4.197 + lift * 4.5
    return [p(u, -foot, 3.71), p(u, foot, 3.71), crown(3.893), crown(-3.893)]
  })
  site.loft(0x767252, cover, 0.853)
  lining(scene, works.night)
  fixtures(site)
  portals(site)
  site.finish()
}
