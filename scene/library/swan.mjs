import { sides } from './spans.js'

export function swan(rails, parts, { point, width }, sign, { inset = .719, colors, sleeved = false } = {}) {
  const u = (width - inset) * sign
  const [iron, oxide, lacquer, edge] = colors ?? [0x73372c, 0x994931, 0xa45540, 0x572e2a]
  const foot = point(u, 0)
  const post = (tint, r, a, b, gain = 1, glow = 0) =>
    rails.beam(tint, point(u, a), point(u, b), r, r, gain, glow)
  post(iron, 0.258, 0.004, 0.078, 1.21)
  post(0x958779, sleeved ? .123 : .19, .067, .212)
  post(oxide, sleeved ? .094 : .143, 0.18, 1.54, 1.1, 0.24)
  post(lacquer, sleeved ? .068 : .092, 1.51, 4.17, 1, 0.097)
  for (const h of [0.279, 1.48, 1.54, 4.058]) post(iron, sleeved ? .069 : h < 1.6 ? .176 : .125, h, h + 0.04)
  if (!sleeved) for (const i of sides)
    for (const j of sides)
      parts.box(0xb3ab9c, foot[0] + i * 0.093, foot[1] + 0.087, foot[2] + j * 0.093, 0.037, 0.025, 0.037)
  const crook = (a) => point(u - sign * 0.521 * (1 - Math.cos(a)), 4.124 + 0.608 * Math.sin(a))
  for (let i = 0; i < 12; i++)
    rails.beam(lacquer, crook((Math.PI * i) / 12), crook((Math.PI * (i + 1)) / 12), 0.056, 0.056, 1.08, 0.061)
  const lens = u - sign * 1.042
  const [x, y, z] = point(lens)
  const stages = [
    [0.321, 3.885],
    [0.321, 3.912],
    [0.202, 3.97],
    [0.135, 4.09],
    [0.089, 4.128],
    [0.052, 4.189],
  ]
  for (let i = 1; i <= 12; i++) {
    function profile(j, k) {
      const a = (2 * Math.PI * j) / 12
      const [r, h] = stages[k]
      return [x + r * Math.cos(a), y + h, z + r * Math.sin(a)]
    }
    for (let k = 1; k < stages.length; k++)
      rails.panel(
        k === 1 ? edge : oxide,
        [profile(i - 1, k - 1), profile(i - 1, k), profile(i, k), profile(i, k - 1)],
        1,
        0.12,
      )
    rails.panel(0xfbe8b0, [profile(i - 1, 0), profile(i, 0), [x, y + 3.828, z]], 0.86, 2.31)
  }
  rails.box(0xffdea8, x, y + 3.869, z, 0.307, 0.113, 0.307, 1, 7.25)
}
