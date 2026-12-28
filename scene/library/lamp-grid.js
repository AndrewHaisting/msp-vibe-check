import { contactGrid } from './contact-grid.js'
import { Color, DataTexture, FloatType, RGBAFormat, Vector3, Vector4 } from 'three'

const texture = (w, h) => new DataTexture(new Float32Array(w * h * 4), w, h, RGBAFormat, FloatType)

export function lampGrid(extent, lamps, rooms = []) {
  const [left, top, width, depth] = extent
  const wide = Math.ceil(width / 4), deep = Math.ceil(depth / 4)
  const records = lamps.length + rooms.length
  const columns = Math.max(1, Math.min(256, records))
  const book = texture(columns * 4, Math.max(1, Math.ceil(records / columns)))
  const low = lamps.length ? lamps.low ?? lamps.reduce((n, [at]) => Math.min(n, at[1]), Infinity) : 0
  const high = lamps.length ? lamps.high ?? lamps.reduce((n, [at]) => Math.max(n, at[1]), -Infinity) : 0
  const limit = Math.max(1, Math.min(Math.floor(2048 / deep), Math.floor(120000 / (wide * deep))))
  const layers = Math.min(limit, Math.floor((high - low) / 4) + 1)
  const pitch = Math.max(4, (high - low) / layers)
  const floor = (low + high - layers * pitch) / 2
  const levels = new Vector4(floor, pitch, lamps.length ? layers : 0, deep)
  const cells = lamps.length ? texture(wide * 2, deep * layers) : texture(1, 1)
  const contacts = contactGrid()
  const ids = cells.image.data
  const gains = new Float32Array(ids.length)
  const tint = new Color(), axis = new Vector3()
  let cursor = 0
  for (const [i, bounds] of rooms.entries()) {
    const offset = (lamps.length + i) * 16
    book.image.data.set(bounds.slice(0, 3), offset)
    book.image.data.set(bounds.slice(3), offset + 4)
  }

  function insert(i, [spot, color, power, reach, aim = [0, -1, 0], spread = -.2, softness = .6, backing = [0, 0, 0, 0]]) {
    tint.setHex(color).multiplyScalar(power)
    axis.fromArray(aim).normalize()
    if (backing[0] > 0) contacts.add(i, spot, axis, backing[0])
    book.image.data.set([...spot, reach, ...tint, softness, ...axis, spread, ...backing], i * 16)
    const x = spot[0] - left, z = spot[2] - top
    const row0 = Math.max(0, Math.floor((z - reach) / 4)), row1 = Math.min(deep - 1, Math.floor((z + reach) / 4))
    const column0 = Math.max(0, Math.floor((x - reach) / 4)), column1 = Math.min(wide - 1, Math.floor((x + reach) / 4))
    const y = spot[1] - floor
    const first = Math.max(0, Math.floor((y - reach) / pitch))
    const last = Math.min(layers - 1, Math.floor((y + reach) / pitch))
    for (let row = row0; row <= row1; row++) for (let column = column0; column <= column1; column++) {
      const dx = Math.max(0, Math.abs(column * 4 + 2 - x) - 2)
      const dz = Math.max(0, Math.abs(row * 4 + 2 - z) - 2)
      const horizontal = dx * dx + dz * dz
      if (horizontal >= reach * reach) continue
      for (let layer = first; layer <= last; layer++) {
        const height = (layer + .5) * pitch - y
        const dy = Math.max(0, Math.abs(height) - .5 * pitch)
        const d2 = horizontal + dy * dy
        if (d2 >= reach * reach) continue
        const gain = power * (1 - d2 / (reach * reach)) ** 2 / (horizontal + height * height + 4)
        const offset = ((layer * deep + row) * wide + column) * 8
        if (gain <= .004 || gain <= gains[offset + 7]) continue
        let k = offset + 7
        while (k > offset && gains[k - 1] < gain) {
          gains[k] = gains[k - 1]
          ids[k] = ids[k - 1]
          k--
        }
        gains[k] = gain
        ids[k] = i + 1
      }
    }
  }

  function advance() {
    const end = Math.min(lamps.length, cursor + 128)
    for (; cursor < end; cursor++) insert(cursor, lamps.at(cursor))
    if (cursor < lamps.length) return true
    book.needsUpdate = cells.needsUpdate = true
    return false
  }

  return { book, cells, levels, advance, contacts }
}
