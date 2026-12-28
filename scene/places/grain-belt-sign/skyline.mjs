import { ShapeUtils, Vector2 } from 'three'
import { GLOW, STEEL } from '../../library/mason.js'
import { signCenter } from '../../geography/grain-belt.js'
import { rim, tilt, centerY } from './cap.mjs'
import { rows } from './lettering.mjs'

export function skyline({ make }) {
  const h = signCenter.y
  const c = Math.cos(tilt), s = Math.sin(tilt)
  const flat = (x, y, z) => [x, h + y, z]
  const turn = (x, y, z) => [c * x - s * y, h + centerY + s * x + c * y, z]
  function plate(layers, z, color, glow = 0, pose = turn) {
    const [edge, ...cuts] = layers.map(path => path.map(([x, y]) => new Vector2(x, y)))
    const triangles = ShapeUtils.triangulateShape(edge, cuts)
    const points = edge.concat(...cuts).map(({ x, y }) => pose(x, y, z))
    for (const tri of triangles)
      make.face(glow ? GLOW : STEEL, tri.map(i => points[i]), color, 0, 0, glow)
  }
  for (const x of [-6.18, -2.06, 2.06, 6.18])
    make.box(STEEL, x - .11, x + .11, h - 20.5, h + 8.25, -2.1, -.55, 0x403735)
  for (const side of [-1, 1]) {
    const x = side * 9.44, y = side * 7.77
    make.box(GLOW, x - .16, x + .16, h - 7.6, h + 7.6, -.1, 0, 0x43b379, 0, 0, 9)
    make.box(GLOW, -9.41, 9.41, h + y - .16, h + y + .16, -.1, 0, 0x43b379, 0, 0, 9)
  }
  const ring = rim(1.05).filter((_, i) => i < 160 && i % 8 === 0)
  plate([ring], -.04, 0x74685e, 0, flat)
  plate([[[-7.5, -1.6], [-4, -7.2], [0, -8.7], [4, -7.2], [7.5, -1.6]]], -.09, 0xb9a98e, 2)
  plate([[[-9.26, 0], [0, -4.959], [9.26, 0], [0, 4.959]]], .23, 0xb81724, 6)
  for (const glyph of rows().paths) plate(glyph, .43, 0xffe6bd, 31)
}
