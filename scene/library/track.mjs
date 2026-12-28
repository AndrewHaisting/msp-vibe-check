import { Vector3 } from 'three'
import { positionAt } from '../engine/motion.js'

export function track(point, { speed, phase = 0, period, start, offsets = [0], base, clip, margin = 0, breaks = [] }) {
  if (!(period > 0 && speed > 0 && phase >= 0 && base > 0 && margin >= 0 && offsets.length &&
      clip.length === 2 && clip[0] < clip[1]) ||
      ![speed, phase, period, start, ...offsets, base, ...clip, margin, ...breaks].every(Number.isFinite))
    throw Error('Invalid track dimensions')
  const from = start + Math.min(...offsets) - base
  const until = start + period + Math.max(...offsets) + base
  const path = []
  const sample = new Vector3()
  function fit(a, b, depth) {
    const row = [a, b]
    const d = (b - a) / 3
    const p = point(a + 1e-10), q = point(a + d), r = point(b - d), s = point(b - 1e-10)
    for (let i = 0; i < 3; i++) {
      const first = q[i] - p[i], second = r[i] - q[i] - first
      const third = s[i] - 2 * r[i] + q[i] - second
      row.push(p[i], 3 * first - 1.5 * second + third, 4.5 * (second - third), 4.5 * third)
    }
    if (!row.every(Number.isFinite) || a >= b) throw Error('Invalid track segment')
    for (let j = 1; j < 12; j++) {
      const x = a + (b - a) * j / 12
      const expected = point(x)
      positionAt([row], x, sample)
      if (expected.every((v, i) => Math.abs(v - sample.getComponent(i)) < .00001)) continue
      if (depth > 24) throw Error('Discontinuous track at ' + x)
      fit(a, (a + b) / 2, depth + 1)
      fit((a + b) / 2, b, depth + 1)
      return
    }
    path.push(row.map(n => Math.round(n * 1e9) / 1e9))
  }
  let previous = from
  for (const end of [...breaks, until]) {
    fit(previous, end, 0)
    previous = end
  }
  return { speed, phase, period, start, offsets, base, clip, margin, path }
}
