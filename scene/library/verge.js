import { random } from './plants.js'

const cell = n => Math.floor(n / 16)
const key = (i, j) => i * 65536 + j

function roots(row, owners, patch, sample) {
  const { x, z, dx, dz, length, side, change, flowering } = patch
  const seed = Math.imul(Math.round(x * 100), 16777619) ^ Math.round(z * 100) ^ side
  const roll = random(seed)
  for (let t = roll() * .3; t < length; t += .14 + roll() * .23) {
    const wide = roll() ** 3
    const offset = side * (.025 + wide * 2.46 + change * t)
    const u = x + t * dx - dz * offset, v = z + t * dz + dx * offset
    const y = sample(u, v)
    if (y === undefined) continue
    const tuft = Math.sin(u * .52 + v * .17) + Math.cos(v * .41 - u * .16)
    const tall = flowering && wide > .12 && tuft > .67
    const height = (tall ? .19 + .25 * roll() : .049 + .067 * roll()) * (.86 + .14 * tuft)
    const angle = 6.28 * roll()
    row.push(u, y, v, height, Math.cos(angle), Math.sin(angle))
    owners.push(patch.owner)
  }
}

export function verge(sample) {
  const cells = new Map(), cache = new Map()
  function at(x, z) {
    const id = key(cell(x), cell(z))
    if (!cells.has(id)) cells.set(id, { patches: [], fixed: [], owners: [] })
    return cells.get(id)
  }

  function edge(a, b, half, flowering, owner) {
    const length = b.station - a.station
    if (!(length > 0)) return
    const dx = (b.x - a.x) / length, dz = (b.z - a.z) / length
    const width = a.half ?? half
    const change = ((b.half ?? half) - width) / length
    const step = length / Math.ceil(Math.hypot(length, change * length) / 12)
    for (const side of [-1, 1]) {
      const ux = dx - side * dz * change, uz = dz + side * dx * change
      for (let t = 0; t < length - 1e-7; t += step) {
        const x = a.x + t * ux - side * dz * width, z = a.z + t * uz + side * dx * width
        const bucket = at(x + .5 * step * ux, z + .5 * step * uz)
        bucket.patches.push({ x, z, dx, dz, change, side, length: step, flowering, owner })
      }
    }
  }

  function plant(x, y, z, height, angle, owner) {
    const bucket = at(x, z)
    bucket.owners.push(owner)
    bucket.fixed.push(x, y, z, -height, Math.cos(angle), Math.sin(angle))
  }

  function collect(x, z, output, deadline = Infinity, sources) {
    const cx = cell(x), cz = cell(z)
    let n = 0, pending = false
    for (let r = 0; r <= 3; r++)
      for (let i = -r; i <= r; i++)
        for (let j = -r; j <= r; j++) {
          if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue
          const id = key(cx + i, cz + j)
          const bucket = cells.get(id)
          if (!bucket) continue
          let group = cache.get(id)
          if (!group) {
            if (performance.now() >= deadline) {
              pending = true
              continue
            }
            const data = bucket.fixed.slice(), owners = bucket.owners.slice()
            for (const patch of bucket.patches) roots(data, owners, patch, sample)
            group = { row: new Float32Array(data), owners }
            cache.set(id, group)
          }
          const { row, owners } = group
          for (let p = 0; p < row.length && n < output.length; p += 6) {
            if ((x - row[p]) ** 2 + (z - row[p + 2]) ** 2 > 37 ** 2) continue
            if (sources) sources[n / 6] = owners[p / 6]
            for (let k = 0; k < 6; k++) output[n++] = row[p + k]
          }
        }
    for (const id of cache.keys()) {
      const i = Math.round(id / 65536)
      if (Math.abs(cx - i) > 4 || Math.abs(cz - (id - i * 65536)) > 4) cache.delete(id)
    }
    return { count: n / 6, pending }
  }

  return { edge, plant, collect, get resident() { return cache.size } }
}
