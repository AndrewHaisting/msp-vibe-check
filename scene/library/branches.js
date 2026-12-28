import * as T from 'three'
import { seedRandom } from './random.js'

const V = (x, y, z) => new T.Vector3(x, y, z)

export function branches(origin, encoded) {
  const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
  const data = new DataView(bytes.buffer)
  const coords = [V(...origin)]
  const nodes = [coords[0].clone().multiplyScalar(0.01)]
  const limbs = []
  for (let offset = 0; offset < data.byteLength; offset += 8) {
    const parent = data.getUint16(offset, true)
    const tip = coords[parent]
      .clone()
      .add(V(data.getInt8(offset + 2), data.getInt8(offset + 3), data.getInt8(offset + 4)))
    coords.push(tip)
    const p = tip.clone().multiplyScalar(0.01)
    nodes.push(p)
    limbs.push({
      a: nodes[parent],
      p,
      radius: data.getUint16(offset + 5, true) * 0.001,
      density: data.getUint8(offset + 7),
    })
  }
  return limbs
}
