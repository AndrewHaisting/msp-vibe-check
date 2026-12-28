export function trailCrossing({ make }, { line, half }) {
  const start = line[0]
  const { beam } = make.sections({ survey: [start.x, start.z] })
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i]
    const length = b.station - a.station
    const dx = (b.x - a.x) / length,
      dz = (b.z - a.z) / length
    const point = (s, u, h) => [
      a.x - start.x + dx * s - dz * u,
      a.y + (s * (b.y - a.y)) / length + h,
      a.z - start.z + dz * s + dx * u,
    ]
    const steel = 0x586263
    const along = (color, u, h, w, d) => beam(color, point(0, u, h), point(length, u, h), w, d)
    along(0xaaa08e, 0, -0.18, half * 2 + 0.08, 0.33)
    for (const side of [-1, 1]) {
      const u = side * (half - 0.065)
      along(steel, u * 0.79, -0.44, 0.18, 0.61)
      along(steel, u * 0.79, -0.74, 0.31, 0.056)
      along(steel, u, 1.21, 0.093, 0.071)
      along(steel, u, 0.58, 0.056, 0.056)
      along(0xb5ad9a, u, 0.06, 0.17, 0.13)
      const panels = Math.ceil(length / 2.4)
      for (let j = 0; j <= panels; j++) {
        const s = (length * j) / panels
        beam(steel, point(s, u, 0.07), point(s, u, 1.21), 0.075, 0.075)
      }
    }
  }
}
