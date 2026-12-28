import { DataTexture, FloatType, RGBAFormat, Vector4 } from 'three'

const side = 24, density = 4, radius = side / (2 * density)
const bucketWidth = 4
const bucket = n => Math.floor(n / bucketWidth)
const key = (x, y, z) => x + '/' + y + '/' + z

export function contactGrid() {
  const bins = new Map()
  let ids, distance
  const map = new DataTexture(new Float32Array(4), 1, 1, RGBAFormat, FloatType)
  map.needsUpdate = true
  const corner = new Vector4(0, 0, 0, 0)
  let anchor

  function add(index, position, normal, offset) {
    if (!ids) {
      ids = new Float32Array(side ** 3 * 4)
      distance = new Float32Array(ids.length)
      map.image = { data: ids, width: side, height: side * side }
    }
    const x = position[0] - normal.x * offset
    const y = position[1] - normal.y * offset
    const z = position[2] - normal.z * offset
    const id = key(bucket(x), bucket(y), bucket(z))
    if (!bins.has(id)) bins.set(id, [])
    bins.get(id).push({ x, y, z, index })
  }

  function insert(i, id, d2) {
    if (d2 >= distance[i + 3]) return
    let k = i + 3
    while (k > i && distance[k - 1] > d2) {
      distance[k] = distance[k - 1]
      ids[k] = ids[k - 1]
      k--
    }
    distance[k] = d2
    ids[k] = id + 1
  }

  function mark(item) {
    const x = (item.x - corner.x) * density
    const y = (item.y - corner.y) * density
    const z = (item.z - corner.z) * density
    const col = Math.floor(x), row = Math.floor(y), slice = Math.floor(z)
    if (col < -2 || col >= side + 2 || row < -2 || row >= side + 2 || slice < -2 || slice >= side + 2) return
    for (let h = Math.max(0, slice - 2); h < Math.min(side, slice + 3); h++) {
      const dz = z - h - .5
      for (let j = Math.max(0, row - 2); j < Math.min(side, row + 3); j++) {
        const dy = y - j - .5
        const yz = dy * dy + dz * dz
        for (let i = Math.max(0, col - 2); i < Math.min(side, col + 3); i++) {
          const dx = x - i - .5
          const d2 = dx * dx + yz
          if (d2 < 7) insert(((h * side + j) * side + i) * 4, item.index, d2)
        }
      }
    }
  }

  function update(eye) {
    if (!bins.size) return
    const x = Math.round(eye.x), y = Math.round(eye.y), z = Math.round(eye.z)
    const id = key(x, y, z)
    if (anchor === id) return
    anchor = id
    corner.set(x - radius, y - radius, z - radius, 0)
    for (let i = bucket(x - 4); i <= bucket(x + 4); i++)
      for (let j = bucket(y - 4); j <= bucket(y + 4); j++)
        for (let k = bucket(z - 4); k <= bucket(z + 4); k++) {
          const items = bins.get(key(i, j, k))
          if (!items) continue
          if (!corner.w) {
            ids.fill(0)
            distance.fill(Infinity)
            corner.w = density
          }
          for (const item of items) mark(item)
        }
    if (corner.w) map.needsUpdate = true
  }

  return { map, corner, add, update }
}
