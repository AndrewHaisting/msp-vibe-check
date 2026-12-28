import { FILAMENT, GALVANIZED, RUBBER } from './mason.js'
import { turned, wire } from './turning.mjs'

const jacket = 0x252320
const brass = 0xbb8f50

function socket(make) {
  const lathe = (kind, profile, color, sides, age = 0) =>
    turned(make, kind, [0, 0, 0], profile, color, sides, 12, age, true)
  lathe(FILAMENT, [[.00001, -.143], [.011, -.14], [.02, -.132], [.023, -.119],
    [.022, -.104], [.014, -.081], [.013, -.066]], 0xffe5b4, 12)
  lathe(RUBBER, [[.013, -.069], [.017, -.066], [.017, -.033], [.009, -.024], [.008, .003]], jacket, 10)
  make.detail(.018, () => {
    lathe(GALVANIZED, [[.0122, -.076], [.0137, -.074], [.0137, -.066]], brass, 16, 28)
    make.box(RUBBER, -.02, .02, -.012, .007, -.008, .008, jacket, 14)
    const hook = Array.from({ length: 13 }, (_, i) => [.008 * Math.cos(i * Math.PI / 12), .006 + .009 * Math.sin(i * Math.PI / 12), 0])
    wire(make, RUBBER, hook, .00275, [0, 0, 1], 0x242424, 17, 0, 6)
    for (const h of [-.063, -.037, -.02])
      lathe(RUBBER, [[.015, h - .002], [.0182, h - .001], [.0182, h + .001], [.015, h + .002]], 0x373734, 14)
  })
  make.detail(.004, () => {
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6
      const at = h => [.0165 * Math.cos(a), h, .0165 * Math.sin(a)]
      make.tube(RUBBER, [at(-.059), at(-.041)], .001, 0x44433f, 5)
    }
    const threads = Array.from({ length: 73 }, (_, i) => {
      const a = i * Math.PI / 12
      return [.01385 * Math.cos(a), -.075 + i * .000094, .01385 * Math.sin(a)]
    })
    make.tube(GALVANIZED, threads, .00069, brass, 5, 9, 25)
    for (const sign of [-1, 1]) {
      turned(make, GALVANIZED, [sign * .013, -.003, .0079],
        [[.0026, 0], [.0026, .0009], [.00001, .0014]], 0x998776, 9, 1, 30)
      make.box(RUBBER, sign * .013 - .00035, sign * .013 + .00035, -.0045, -.0015, .0091, .0093, 0x151412)
    }
  })
}

export const bistro = {
  draw: socket, size: .143, surface: 'hardware', file: 'scene/library/bistro.mjs',
  lighting: { emitter: [0, -.116, 0, .025], length: .01, spill: [0xffbd74, .19, 12] },
}

export function strand(make, a, b, sag, bulbs) {
  const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]
  const yaw = -Math.atan2(b[2] - a[2], b[0] - a[0])
  const sockets = Array.from({ length: bulbs }, (_, i) => at((i + .5) / bulbs))
  make.tube(RUBBER, [a, ...sockets, b], .004, jacket, 5)
  for (const [index, position] of sockets.entries()) make.place('bistro', position, .143, index, 1, { yaw })
}
