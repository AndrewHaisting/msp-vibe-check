import { ground } from '../river/ground.js'
import { strips } from './lines.js'
import { nearDetail } from '../detail.js'

// The longitudinal itineraries leave the ground on nine short spans.
// Width, plan and grades follow the same records as the paved surface.
// The structural sections are estimates. Keep the navigable water open.
export function trailBridges(works) {
  strips((kind, half, line, bankSpan) => {
    if (!bankSpan) return
    const start = line[0]
    const wood = kind === 8
    const merriam = kind === 0
    const { beam, finish } = works.site(wood ? 'Island footbridge' :
      merriam ? 'Merriam Street' : 'Parkway crossing', start.x, start.z)
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i]
      const length = b.station - a.station
      const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length
      const point = (s, u, h) => [
        a.x - start.x + dx * s - dz * u,
        a.y + s * (b.y - a.y) / length + h,
        a.z - start.z + dz * s + dx * u,
      ]
      const steel = wood ? 0x634935 : merriam ? 0x495148 : 0x586263
      const along = (color, u, h, w, d) =>
        beam(color, point(0,u,h), point(length,u,h), w, d)
      along(wood ? 0x75543c : 0xaaa08e, 0, -.18, half * 2 + .08, .33)
      for (const side of [-1, 1]) {
        const u = side * (half - .065)
        along(steel, u * .79, -.44, .18, wood ? .34 : .61)
        along(steel, u * .79, wood ? -.62 : -.74, .31, .056)
        along(steel, u, 1.21, .093, .071)
        along(steel, u, .58, .056, .056)
        along(0xb5ad9a, u, .06, .17, .13)
        const panels = Math.ceil(length / 2.4)
        for (let j = 0; j <= panels; j++) {
          const s = length * j / panels
          beam(steel, point(s,u,.07), point(s,u,1.21), .075, .075)
        }
        if (wood || merriam) {
          const n = Math.ceil(length / (merriam ? 6.3 : 2.8))
          const top = merriam ? 5.9 : 1.1
          for (let j = 0; j < n; j++) {
            const s = j * length / n, end = (j + 1) * length / n
            const l = side * (half + .09)
            const h = merriam && j === 0 ? .21 : top
            const k = merriam && j === n - 1 ? .21 : top
            beam(steel, point(s,l,h), point(end,l,k), .146, .17)
            if (j) beam(steel, point(s,l,-.4), point(s,l,h), .102, .121)
            beam(steel, point(s,l,j < n/2 ? h : .1), point(end,l,j < n/2 ? .1 : k), .081, .09)
            if (merriam && j) {
              beam(steel, point(s,-l,top), point(s,l,top), .157, .24)
              if (j < n - 1) beam(steel, point(s,-l,top), point(end,l,top), .057, .082)
            }
          }
        }
      }
    }
    finish()
  })
}

// Follow the dividing strip between the concrete footway and asphalt
// south of 26th. Leave the single-width opening under the railway clear.
export function olson(works) {
  const x0 = -2228.5, z0 = -231.8
  const { beam, box, lamp, finish } = works.site('Ole Olson trail', x0, z0)
  const steel = 0x3c4039
  strips((kind, half, line) => {
    const start = line[0]
    // Offsets in metres along the three surveyed curves. Omit
    // standards at narrow forks and beside the railway abutment.
    const distances = {
      '-2339.1': [72, 101],
      '-2228.5': [43, 72, 101, 130, 159],
      '-2106.6': [14, 43, 72, 101, 130, 159],
    }[start.x]
    if (kind !== 4 || !distances) return
    let slot = 0
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i]
      const length = b.station - a.station
      const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length
      while (distances[slot] < b.station) {
        const next = distances[slot++]
        const x = a.x + dx * (next - a.station) + dz * (half + .88)
        const z = a.z + dz * (next - a.station) - dx * (half + .88)
        const y = ground(x, z)
        const p = (u, h) => [x - x0 - u * dz, y + h, z - z0 + u * dx]
        box(0x9e998d, ...p(0,-.16), .4, .49, .4, .64)
        box(steel, ...p(0,.3), .22, .47, .22)
        beam(steel, p(0,.12), p(0,4.47), .099)
        beam(steel, p(0,4.41), p(.15,4.78), .09)
        beam(steel, p(.15,4.78), p(.42,4.97), .09)
        beam(steel, p(.42,4.97), p(.95,5.03), .09)
        beam(steel, p(.74,4.94), p(1.44,4.94), .34, .143)
        beam(0xffe6b6, p(.83,4.855), p(1.39,4.855), .26, .046, 1, 2.5)
        lamp(...p(1.12,4.78), 0xffcd89, .24, 6)
      }
    }
  })
  const obj = finish()
  if (obj.count) nearDetail(obj.geometry, 420)
}
