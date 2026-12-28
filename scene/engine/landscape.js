import { tiles } from './catalog.js'
import { markStrip } from '../geography/lines.js'

export function seedLandscape(field, ...places) {
  const marks = new Map()
  for (const tile of tiles) for (const [id, entries] of tile.land ?? []) {
    if (!marks.has(id)) marks.set(id, [])
    marks.get(id).push(...entries)
  }
  for (const id of places) {
    const entries = marks.get(id)
    if (!entries) continue
    entries.sort((a, b) => a[0] - b[0])
    for (const [, kind, ...data] of entries) {
      if (kind === 'garden') field.gardens.push(data)
      if (kind === 'tree') {
        const [x, z, y, h, w, shrub] = data
        field.plantings.push([x, y, z, h, w, Boolean(shrub)])
      }
      if (kind === 'grass') field.grasses.push(data)
      if (kind === 'clear') markStrip({ x: data[0], z: data[1] }, { x: data[2], z: data[3] }, data[4])
    }
  }
}
