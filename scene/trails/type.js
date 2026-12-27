import { ShapeUtils, Vector2 } from 'three'

const outlines = {
  "'": '00 25 05 0A 8A 86 40',
  l: '00 02 22 28 08 09 6A 62 82 80',
  b: '10 18 08 0A 3A 36 57 86 81 60 31 20,32 52 63 64 55 35',
  u: '11 18 08 0A 3A 33 42 53 58 48 4A 7A 72 82 80 50 51 40 20',
  r: '00 02 12 18 08 0A 4A 48 6A 8A 86 66 67 45 42 62 60',
  y: '00 02 22 34 18 08 0A 4A 48 38 45 68 58 5A 8A 88 72 50',

  A: '00 3A 5A 80 60 53 33 20,35 55 48',
  B: '00 0A 6A 89 86 75 84 81 60,26 28 58 67 56,22 24 54 63 52',
  C: '02 08 2A 6A 88 86 66 67 58 38 27 23 32 52 63 64 84 82 60 20',
  D: '00 0A 5A 87 83 50,22 28 48 67 63 42',
  E: '00 0A 8A 88 28 26 66 64 24 22 82 80',
  F: '00 0A 8A 88 28 26 66 64 24 20',
  G: '02 08 2A 6A 88 87 67 58 38 27 23 32 52 63 64 44 46 86 82 60 20',
  H: '00 0A 2A 26 66 6A 8A 80 60 64 24 20',
  I: '00 02 32 38 08 0A 8A 88 58 52 82 80',
  K: '00 0A 2A 25 6A 8A 45 80 60 34 23 20',
  L: '00 0A 2A 22 82 80',
  M: '00 0A 2A 46 6A 8A 80 60 66 43 26 20',
  N: '00 0A 2A 64 6A 8A 80 60 26 20',
  O: '02 08 2A 6A 88 82 60 20,23 27 38 58 67 63 52 32',
  P: '00 0A 6A 88 85 63 23 20,25 28 58 67 66 55',
  R: '00 0A 6A 88 85 64 80 60 44 24 20,26 28 58 67 56',
  S: '02 03 23 32 52 63 54 24 06 08 2A 6A 88 87 67 58 38 27 36 66 84 82 60 20',
  T: '08 0A 8A 88 58 50 30 38',
  U: '02 0A 2A 23 32 52 63 6A 8A 82 60 20',
  V: '0A 2A 44 6A 8A 50 30',
  W: '00 0A 2A 24 47 64 6A 8A 80 60 44 20',
  Y: '0A 2A 46 6A 8A 54 50 30 34',
}
const glyphs = {}
function cast(letter) {
  if (glyphs[letter]) return glyphs[letter]
  const rings = outlines[letter].split(',').map((path, i) => {
    const ring = path
      .split(' ')
      .map((p) => new Vector2(parseInt(p[0], 11) / 8 - 0.5, parseInt(p[1], 11) / 10 - 0.5))
    if (ShapeUtils.isClockWise(ring) === (i === 0)) ring.reverse()
    return ring
  })
  const faces = ShapeUtils.triangulateShape(rings[0], rings.slice(1))
  const edges = []
  let offset = 0
  for (const ring of rings) {
    for (let i = 0; i < ring.length; i++) edges.push([i + offset, ((i + 1) % ring.length) + offset])
    offset += ring.length
  }
  return (glyphs[letter] = { faces, edges, points: rings.flat() })
}
export function lettering(
  site,
  map,
  word,
  y,
  width,
  height,
  tint,
  glow,
  depth = 0.2,
  curve = 0,
  frame = 0x493930,
) {
  const step = width / (word.length - 0.16)
  for (let i = 0; i < word.length; i++) {
    if (word[i] === ' ') continue
    const { points, faces, edges } = cast(word[i])
    const mid = (i - (word.length - 1) / 2) * step
    const angle = Math.atan(2 * curve * mid)
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    function row(d) {
      return points.map((p) => {
        const u = p.x * step * 0.84,
          v = p.y * height
        return map(mid + u * cos - v * sin, y + mid * mid * curve + u * sin + v * cos, d)
      })
    }
    const front = row(depth),
      back = row(0)
    for (const [a, b, c] of faces) {
      site.panel(tint, [front[a], front[b], front[c]], 1.55, glow)
      site.panel(frame, [back[c], back[b], back[a]], 0.73)
    }
    for (const [a, b] of edges) site.panel(frame, [back[a], back[b], front[b], front[a]])
  }
}
