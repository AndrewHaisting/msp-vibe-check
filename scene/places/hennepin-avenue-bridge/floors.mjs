import { origin, skew, station, grade, bend, directions } from '../../geography/hennepin.js'

const c = Math.cos(skew), s = Math.sin(skew)

export function walkingStrip(make, rows) {
  const world = ({ x, y, z }) => [origin + x * c + z * s, y, z * c - x * s]
  make.deck(rows.map(pair => pair.map(world)), { walkOnly: true })
}

export function sidewalks({ make }) {
  for (const side of directions) {
    const rows = []
    for (let i = -4; i <= 37; i++) {
      const z = station(i)
      rows.push([15.85, 20.42].map(x => ({ x: bend(z) + side * x, y: grade(z), z })))
    }
    walkingStrip(make, rows)
  }
}

export function landing(make, x, y, z) {
  const rows = [[-5.96, 1.83], [-2.93, 4.86], [2.93, 4.86], [5.96, 1.83]]
  walkingStrip(make, rows.map(([d, w]) => directions.map(side => ({ x: x + side * w, y, z: z + d }))))
}
