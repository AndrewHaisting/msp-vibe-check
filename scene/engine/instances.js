import { Box3, Color, DynamicDrawUsage, Matrix4, Sphere, Vector3 } from 'three'

const sphere = new Sphere()
const matrix = new Matrix4()
const scale = new Vector3()
const color = new Color()

function transform(mesh, i, item, size) {
  const { at, height, width, seed, yaw } = item
  const y = height / size
  matrix.makeRotationY(yaw ?? seed * 2.399963)
  matrix.scale(scale.set(width * y, y, width * y))
  matrix.setPosition(...at)
  mesh.setMatrixAt(i, matrix)
  if (mesh.instanceColor) mesh.setColorAt(i, color.setHex(item.disk ?? 0xffffff))
}

export function instanceGroups(placements) {
  const models = new Map()
  for (const item of placements) {
    if (!models.has(item.model)) models.set(item.model, { cells: new Map(), bounds: new Box3(), scale: 0 })
    const group = models.get(item.model)
    const [x, y, z] = item.at
    const key = Math.floor(x / 128) + ':' + Math.floor(z / 128)
    if (!group.cells.has(key)) group.cells.set(key, [])
    group.cells.get(key).push(item)
    const radius = item.height * Math.max(item.width, 1)
    group.bounds.expandByPoint(scale.set(x - radius, y - radius, z - radius))
    group.bounds.expandByPoint(scale.set(x + radius, y + radius, z + radius))
    group.scale = Math.max(group.scale, radius)
  }
  return models
}

const prepared = new WeakMap()

function transforms(items, size) {
  const cached = prepared.get(items)
  if (cached) return cached
  const count = items.length
  const matrices = new Float32Array(count * 16)
  const radii = new Float32Array(count), distances = new Float32Array(count)
  const visible = new Uint32Array(count)
  const bounds = new Box3()
  let radius = 0
  for (let i = 0; i < count; i++) {
    const { at, height, width, seed, yaw } = items[i]
    const vertical = height / size
    const spin = yaw ?? seed * 2.399963
    const c = Math.cos(spin) * width * vertical, s = Math.sin(spin) * width * vertical
    const offset = i * 16
    matrices[offset] = matrices[offset + 10] = c
    matrices[offset + 2] = -s
    matrices[offset + 5] = vertical
    matrices[offset + 8] = s
    matrices.set(at, offset + 12)
    matrices[offset + 15] = 1
    radii[i] = height * Math.max(1, width)
    radius = Math.max(radius, radii[i])
    bounds.expandByPoint(scale.fromArray(at))
  }
  bounds.expandByScalar(radius * 1.2)
  const record = { matrices, bounds, radius, visible, distances, length: 0, select }
  function select(eye, frustum, turn) {
    if (turn !== undefined && record.turn === turn) return
    record.turn = turn
    let n = 0
    if (!frustum || frustum.intersectsBox(bounds)) {
      for (let i = 0; i < count; i++) {
        const offset = i * 16, r = radii[i]
        const x = matrices[offset + 12], y = matrices[offset + 13], z = matrices[offset + 14]
        if (frustum) {
          sphere.center.set(x, y, z)
          sphere.radius = r * 1.2
          if (!frustum.intersectsSphere(sphere)) continue
        }
        const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z
        distances[i] = (dx * dx + dy * dy + dz * dz) / (r * r)
        visible[n++] = i
      }
    }
    record.length = n
  }
  prepared.set(items, record)
  return record
}

export function placeInstances(mesh, items, { size, error, surface, role }) {
  if (surface === 'plant') mesh.setColorAt(0, color.setHex(0xffffff))
  if (!error && role !== 'shell') {
    for (let i = 0; i < items.length; i++) transform(mesh, i, items[i], size)
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
    return
  }
  const batch = transforms(items, size)
  if (!error) mesh.instanceMatrix.array.set(batch.matrices)
  if (surface === 'hardware') {
    mesh.boundingBox = batch.bounds
    mesh.boundingSphere = batch.bounds.getBoundingSphere(new Sphere())
  } else {
    for (let i = 0; i < items.length; i++) transform(mesh, i, items[i], size)
    mesh.computeBoundingBox()
    mesh.computeBoundingSphere()
  }
  const active = mesh.userData.active = new Uint8Array(items.length)
  const displayed = []
  mesh.instanceMatrix.setUsage(DynamicDrawUsage)
  mesh.userData.filter = (eye, pixels, frustum, finer, turn) => {
    const range = error ? pixels * error / size + 1 : Infinity
    const limit = range * range
    let count = 0, changed = false
    if (mesh.boundingBox.distanceToPoint(eye) <= range * 1.5 * batch.radius) {
      batch.select(eye, frustum, turn)
      const { matrices, visible, distances, length } = batch
      const dest = mesh.instanceMatrix.array
      for (let k = 0; k < length; k++) {
        const i = visible[k]
        if (finer?.[i] || distances[i] > limit * (active[i] ? 1.69 : 1)) {
          active[i] = 0
          continue
        }
        active[i] = 1
        const item = items[i]
        if (displayed[count] !== item) {
          for (let j = 0; j < 16; j++) dest[count * 16 + j] = matrices[i * 16 + j]
          if (mesh.instanceColor) mesh.setColorAt(count, color.setHex(item.disk ?? 0xffffff))
          displayed[count] = item
          changed = true
        }
        count++
      }
    } else active.fill(0)
    if (changed) {
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, count * 16)
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
    displayed.length = count
    mesh.count = count
    mesh.visible = count > 0
    mesh.userData.source.items = displayed
  }
}
