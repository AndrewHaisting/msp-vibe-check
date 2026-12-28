import { poseMask } from './poses.js'
import { DynamicDrawUsage, Sphere } from 'three'

const sphere = new Sphere()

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

export function placeInstances(mesh, batch, { size, error, role }) {
  const { length, bounds, radius, first } = batch
  mesh.boundingBox = bounds
  mesh.boundingSphere = bounds.getBoundingSphere(new Sphere())
  if (!error && role !== 'shell') {
    mesh.userData.item = batch.item
    return
  }
  const records = batch.prepared ??= prepare(batch)
  const active = mesh.userData.active = new Uint8Array(length)
  const buffer = mesh.geometry.attributes.placement
  const displayed = buffer.array
  mesh.userData.item = i => batch.item((displayed[i] & poseMask) - first)
  buffer.setUsage(DynamicDrawUsage)
  let previous = 0, available = 0
  mesh.userData.filter = (eye, pixels, frustum, finer, turn) => {
    const range = error ? pixels * error / size + batch.reach : Infinity
    const limit = range * range
    available = turn?.blend && error ? Math.min(63, available + 6) : 63
    let count = 0, changed = false
    if (previous || bounds.distanceToPoint(eye) <= range * 1.5 * radius) {
      records.select(eye, frustum, turn)
      const { visible, distances, length } = records
      for (let k = 0; k < length; k++) {
        const i = visible[k]
        const low = finer?.[i] ?? 0
        const ratio = distances[i] / limit
        const desired = ratio <= 1 ? 63 : ratio >= 1.69 ? 0 : Math.round((1.69 - ratio) * 63 / .69)
        const retiring = turn?.blend ? active[i] - 6 : 0
        const high = Math.max(low, retiring, Math.min(available, desired))
        if (turn && high !== Math.max(low, desired)) turn.pending = true
        active[i] = high
        if (high === low) continue
        const encoded = ((first + i) | (low << 20) | ((63 - high) << 26)) >>> 0
        if (count >= previous || displayed[count] !== encoded) {
          displayed[count] = encoded
          changed = true
        }
        count++
      }
    } else active.fill(0)
    if (changed) {
      buffer.clearUpdateRanges()
      buffer.addUpdateRange(0, count * buffer.itemSize)
      buffer.needsUpdate = true
    }
    previous = mesh.count = count
    mesh.visible = count > 0
  }
}
