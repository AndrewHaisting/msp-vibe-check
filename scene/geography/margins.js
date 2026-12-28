import { strips } from './lines.js'

export function margins(visit) {
  let index = 0
  strips((type, half, line) => {
    if (type === 6 || type === 16 || line[0].y !== null) return
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i]
      if (a.x < -1160 || a.x > 2310 || a.z < -1540 || a.z > 510 || !(b.station > a.station)) continue
      visit(index++, a, b, half, type >= 3)
    }
  })
}
