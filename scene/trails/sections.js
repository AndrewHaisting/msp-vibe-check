import { Box3, BufferAttribute, Vector3 } from 'three'

export function sections(geometry, transform) {
  const position = geometry.attributes.position
  const index = geometry.index.array
  const bins = new Map()
  const point = new Vector3()
  const binAt = new Uint32Array(index.length / 3)
  const cells = []
  for (let i = 0; i < index.length; i += 3) {
    point.fromBufferAttribute(position, index[i])
    const x = Math.floor(point.x / 96)
    const z = Math.floor(point.z / 96)
    const key = x * 65536 + z
    let cell = bins.get(key)
    if (!cell) {
      cell = { box: new Box3(), order: 5 * x - 2 * z, id: cells.length, length: 0, end: 0 }
      bins.set(key, cell)
      cells.push(cell)
    }
    binAt[i / 3] = cell.id
    cell.box.expandByPoint(point)
    cell.box.expandByPoint(point.fromBufferAttribute(position, index[i + 1]))
    cell.box.expandByPoint(point.fromBufferAttribute(position, index[i + 2]))
    cell.length += 3
  }
  const ordered = cells.slice().sort((a, b) => a.order - b.order)
  let start = 0
  for (const cell of ordered) {
    cell.box.applyMatrix4(transform).expandByScalar(1.5)
    cell.end = start
    start += cell.length
  }
  const sorted = new index.constructor(index.length)
  for (let i = 0; i < index.length; i += 3) {
    const cell = cells[binAt[i / 3]]
    sorted[cell.end++] = index[i]
    sorted[cell.end++] = index[i + 1]
    sorted[cell.end++] = index[i + 2]
  }
  geometry.setIndex(new BufferAttribute(sorted, 1))
  return (visible) => {
    if (!visible) return geometry.setDrawRange(0, sorted.length)
    let lo = 0,
      hi = ordered.length - 1
    while (lo <= hi && !visible(ordered[lo].box)) lo++
    while (hi > lo && !visible(ordered[hi].box)) hi--
    const start = lo ? ordered[lo - 1].end : 0
    geometry.setDrawRange(start, lo > hi ? 0 : ordered[hi].end - start)
  }
}
