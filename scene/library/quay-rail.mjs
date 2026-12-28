import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { walkY, edgeZ, slopeAt } from '../geography/parkway.js'
import { fixtures } from './fixtures.mjs'

const panel = 1.61

function railingSection(level) {
  const parts = []
  const post = -panel / 2
  const fine = level === 0
  function add(part, x, y, z, color) {
    const count = part.attributes.position.count
    const paint = new Float32Array(count * 3)
    const c = new T.Color(color)
    for (let i = 0; i < count; i++) c.toArray(paint, 3 * i)
    part.setAttribute('color', new T.BufferAttribute(paint, 3))
    parts.push(part.translate(x, y, z))
  }
  function bar(x, y, w, h, depth, color = 0x494441) {
    add(new T.BoxGeometry(w, h, depth), x, y, 0, color)
  }
  bar(post, 0.51, 0.057, 1.036, 0.063)
  if (level < 2) {
    bar(post, 0.012, 0.161, 0.027, 0.161, 0x302c2a)
    bar(post, 0.044, 0.075, 0.041, 0.075)
    bar(post, 0.993, 0.085, 0.034, 0.071)
    if (fine) {
      for (const dx of [-0.055, 0.055]) {
        for (const z of [-0.055, 0.055]) {
          add(new T.CylinderGeometry(0.012, 0.012, 0.017, 6), post + dx, 0.032, z, 0x82796e)
        }
      }
    }
    add(new T.CylinderGeometry(0.034, 0.034, panel + 0.004, fine ? 14 : 7)
      .rotateZ(Math.PI / 2), 0, 1.036, 0, 0x525153)
  } else {
    bar(0, 1.036, panel, 0.063, 0.066, 0x525153)
  }
  for (const y of [0.118, 0.747, 0.886]) bar(0, y, panel - 0.049, 0.021, 0.029)
  const pitch = (panel - 0.056) / 12
  for (let i = 0; i < 12; i++) {
    const x = post + 0.028 + i * pitch
    if (i) bar(x, 0.43, 0.016, 0.633, 0.016, 0x544d46)
    if (level < 2) {
      add(new T.TorusGeometry(0.0598, 0.0067, fine ? 5 : 3, fine ? 16 : 9),
        x + pitch / 2, 0.817, 0, 0x665d52)
    }
  }
  return mergeGeometries(parts)
}

const levels = [0, 1, 2].map(railingSection)
const ranges = [14, 47, 249]

export function guardRails(context, runs, shade) {
  const parts = fixtures(context, {
    surface: 'quayRail', cast: false, vertexColors: true,
    shader: 'scene/library/quay-iron.js', texture: 'scene/assets/rusty_metal_02_diff.webp',
  })
  let index = 0
  const ground = Boolean(shade)
  function run(a, b) {
    const count = Math.max(1, Math.round(a.distanceTo(b) / panel))
    let p = a.clone()
    for (let j = 1; j <= count; j++) {
      const q = a.clone().lerp(b, j / count)
      if (ground) q.set(q.x, walkY(q.x), edgeZ(q.x) + 0.028)
      const d = q.clone().sub(p)
      if (ground) shade.at(p.x, p.y, p.z, 0.65, 0.65, Math.atan2(-d.z, d.x), slopeAt(walkY, p.x))
      const turn = new T.Euler(0, Math.atan2(-d.z, d.x), Math.atan2(d.y, Math.hypot(d.x, d.z)), 'YXZ')
      const pose = new T.Matrix4().compose(p.lerp(q, 0.5), new T.Quaternion().setFromEuler(turn),
        new T.Vector3(d.length() / panel, 1, 1))
      const variant = 'rail-' + Math.floor(index++ / 11)
      levels.forEach((model, i) => parts.transform(model, { variant, range: ranges[i] }, pose))
      p = q
    }
  }
  for (const [a, b] of runs) run(a, b)
}
