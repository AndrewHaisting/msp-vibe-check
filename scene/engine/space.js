import { Box3, Matrix4, Vector3 } from 'three'

const cell = n => Math.floor(n / 512)
export function spatialIndex(sites, radius, records) {
  const grid = new Map()
  for (const site of sites) {
    const [x, z] = site.origin
    const frame = new Matrix4().makeRotationY(site.heading).setPosition(x, 0, z)
    const [u, v, w, h] = site.extent
    const box = new Box3(new Vector3(u, site.floor - 15, v), new Vector3(u + w, site.floor + 60, v + h)).applyMatrix4(frame)
    const record = { ...site, box, frame, inverse: frame.clone().invert() }
    records?.set(site.id, record)
    for (let i = cell(box.min.x - radius); i <= cell(box.max.x + radius); i++)
      for (let j = cell(box.min.z - radius); j <= cell(box.max.z + radius); j++) {
        const key = i + ',' + j
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(record)
      }
  }
  return position => grid.get(cell(position.x) + ',' + cell(position.z)) ?? []
}

export const approachDistance = 490
export const releaseDistance = 580
export const searchDistance = releaseDistance

export function tileIndex(tiles) {
  const grid = new Map()
  for (const tile of tiles) {
    const { bounds } = tile
    tile.box = new Box3(new Vector3().fromArray(bounds), new Vector3().fromArray(bounds, 3))
    const radius = searchDistance * (tile.hold ?? 1)
    const reach = tile.sheets ? Math.max(radius, 3 * tile.sheets.range + 96) : radius
    if (tile.sheets) {
      tile.entry = tile.box.clone().expandByScalar(66)
      tile.exit = tile.box.clone().expandByScalar(165)
    }
    for (let i = cell(bounds[0] - reach); i <= cell(bounds[3] + reach); i++)
      for (let j = cell(bounds[2] - reach); j <= cell(bounds[5] + reach); j++) {
        const key = i + ',' + j
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(tile)
      }
  }
  return position => grid.get(cell(position.x) + ',' + cell(position.z)) ?? []
}
