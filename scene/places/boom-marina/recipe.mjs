import { definePlace } from '../define.mjs'

const cream = 0xede9d8
const iron = 0x24443d
const sides = [-1, 1]

function docks({ make, landscape }) {
  const site = make.sections({ survey: [0, 0] })
  const detail = make.sections({ survey: [0, 0], range: 151 })
  function finger(x, z, u, v, w, head = 0.68, end = 0.68, hand = false) {
    const n = Math.ceil(Math.hypot(u - x, v - z) / 0.23)
    const point = (t, h = 0) => [x + (u - x) * t, head + (end - head) * t + h, z + (v - z) * t]
    site.beam(0x766450, point(0, -0.17), point(1, -0.17), w, 0.29)
    for (let j = 0; j < n; j++)
      detail.beam(j % 3 ? 0xb6a287 : 0xab9479, point(j / n), point((j + 0.956) / n), w + 0.044, 0.065)
    const l = Math.hypot(u - x, v - z)
    for (const side of sides) {
      const edge = (t, h) => {
        const a = point(t, h)
        a[0] += ((v - z) / l) * side * w * 0.5
        a[2] -= ((u - x) / l) * side * w * 0.5
        return a
      }
      site.beam(0xadb1ae, edge(0, -0.081), edge(1, -0.081), 0.094, 0.216)
      const count = Math.ceil(l / (hand ? 1.82 : 5.7))
      for (let j = 0; j <= count; j++) {
        const t = j / count
        if (hand) detail.beam(iron, edge(t, 0), edge(t, 1.04), 0.053)
        else {
          site.beam(0x62594b, edge(t, -1.47), edge(t, 0.62), 0.215)
          detail.beam(cream, edge(t, 0.57), edge(t, 0.69), 0.229)
        }
      }
      if (hand) for (const h of [0.5, 1.03]) site.beam(iron, edge(0, h), edge(1, h), 0.058)
    }
  }
  finger(-927.5, 110, -932.5, 125.4, 2.12, 1.93, 0.68, true)
  finger(-932.5, 125.4, -934, 129.7, 2.11)
  finger(-934, 129.7, -925.2, 132.5, 1.84)
  finger(-932.5, 125.4, -923.6, 128.3, 1.69)
  finger(-960, 32, -965, 64, 1.83)
  finger(-956, 38, -961.2, 38, 1.75, 1.91, 0.68, true)
  for (let j = 0; j < 5; j++) finger(-960 - j * 1.25, 32 + j * 8, -968 - j * 1.25, 30.75 + j * 8, 1.26)
  finger(-955, 91, -963, 89, 2.1, 1.93, 0.68, true)
  finger(-963, 89, -969, 108, 2.25)
  site.beam(0xb5ad9e, [-990.3, 1.11, 11], [-983.6, -0.46, 32.2], 5.8, 0.47)
  landscape.shade(-955, 91, 2, 0.64)
}

export const site = definePlace({
  id: 'boom-marina', origin: [-954, 80], floor: 0.68,
}, { skin: docks })
