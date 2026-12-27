import { Color, DynamicDrawUsage, Sphere } from 'three'

const sphere = new Sphere()
const color = new Color()

export function writeTransforms(batch, size, matrices) {
  const { data, length } = batch
  for (let i = 0; i < length; i++) {
    const offset = i * 16, k = i * 8
    const h = data[k + 3] / size
    const c = h * data[k + 4], s = h * data[k + 5]
    matrices[offset] = matrices[offset + 10] = c
    matrices[offset + 2] = -s
    matrices[offset + 5] = h
    matrices[offset + 8] = s
    matrices[offset + 12] = data[k]
    matrices[offset + 13] = data[k + 1]
    matrices[offset + 14] = data[k + 2]
    matrices[offset + 15] = 1
  }
}

function prepare(batch) {
  const { data, length, bounds } = batch
  const radii = new Float32Array(length), distances = new Float32Array(length)
  const visible = new Uint32Array(length)
  for (let i = 0; i < length; i++) {
    const k = i * 8
    radii[i] = data[k + 3] * Math.max(1, Math.hypot(data[k + 4], data[k + 5]))
  }
  const record = { visible, distances, length: 0, select }
  function select(eye, frustum, turn) {
    if (turn !== undefined && record.turn === turn) return
    record.turn = turn
    let n = 0
    if (!frustum || frustum.intersectsBox(bounds)) {
      for (let i = 0; i < length; i++) {
        const k = i * 8, r = radii[i]
        const x = data[k], y = data[k + 1], z = data[k + 2]
        if (frustum) {
          sphere.center.set(x, y, z)
          sphere.radius = r * batch.reach
          if (!frustum.intersectsSphere(sphere)) continue
        }
        const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z
        distances[i] = (dx * dx + dy * dy + dz * dz) / (r * r)
        visible[n++] = i
      }
    }
    record.length = n
  }
  return record
}

export function placeInstances(mesh, batch, { size, error, surface, role }) {
  const { data, styles, length, bounds, radius } = batch
  const tint = i => color.setHex(styles[data[i * 8 + 7]].disk ?? 0xffffff)
  if (surface === 'plant') mesh.setColorAt(0, color.setHex(0xffffff))
  mesh.boundingBox = bounds
  mesh.boundingSphere = bounds.getBoundingSphere(new Sphere())
  const placement = mesh.geometry.attributes.placement
  if (!error && role !== 'shell') {
    if (!placement) writeTransforms(batch, size, mesh.instanceMatrix.array)
    if (mesh.instanceColor) for (let i = 0; i < length; i++) mesh.setColorAt(i, tint(i))
    mesh.userData.item = batch.item
    return
  }
  const records = batch.prepared ??= prepare(batch)
  if (!placement && !records.matrices) {
    records.matrices = new Float32Array(16 * length)
    writeTransforms(batch, size, records.matrices)
  }
  const active = mesh.userData.active = new Uint8Array(length)
  const displayed = placement?.array ?? new Uint32Array(length)
  const first = placement ? batch.first : 0
  const buffer = placement ?? mesh.instanceMatrix
  mesh.userData.item = i => batch.item(displayed[i] - first)
  buffer.setUsage(DynamicDrawUsage)
  let previous = 0
  mesh.userData.filter = (eye, pixels, frustum, finer, turn) => {
    const range = error ? pixels * error / size + batch.reach : Infinity
    const limit = range * range
    let count = 0, changed = false
    if (bounds.distanceToPoint(eye) <= range * 1.5 * radius) {
      records.select(eye, frustum, turn)
      const { matrices, visible, distances, length } = records
      for (let k = 0; k < length; k++) {
        const i = visible[k]
        if (finer?.[i]) {
          active[i] = 1
          continue
        }
        if (distances[i] > limit * (active[i] ? 1.69 : 1)) {
          active[i] = 0
          continue
        }
        active[i] = 1
        if (count >= previous || displayed[count] !== first + i) {
          if (!placement) for (let j = 0; j < 16; j++) buffer.array[count * 16 + j] = matrices[i * 16 + j]
          if (mesh.instanceColor) mesh.setColorAt(count, tint(i))
          displayed[count] = first + i
          changed = true
        }
        count++
      }
    } else active.fill(0)
    if (changed) {
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(0, count * buffer.itemSize)
      buffer.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    previous = mesh.count = count
    mesh.visible = count > 0
  }
}
