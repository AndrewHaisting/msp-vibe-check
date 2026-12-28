import { Box3, MathUtils, Matrix4, Vector3 } from 'three'

const cell = n => Math.floor(n / 512)
export function spatialIndex(sites, radius, records) {
  const grid = new Map()
  for (const site of sites) {
    const [x, z] = site.origin
    const frame = new Matrix4().makeRotationY(site.heading).setPosition(x, 0, z)
    const [u, v, w, h] = site.extent
    const box = new Box3(new Vector3(u, site.floor - 15, v), new Vector3(u + w, site.floor + 60, v + h)).applyMatrix4(frame)
    if (site.focusHeight) [box.min.y, box.max.y] = site.focusHeight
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

export function focusIndex(sites) {
  const regions = []
  for (const site of sites) {
    if (site.closeArea?.length === 6) {
      const [x, y, z, u, v, w] = site.closeArea
      regions.push({ ...site, extent: [x, z, u - x, w - z], focusHeight: [y, v] })
    } else if (site.closeArea) {
      const [x, z, u, v] = site.closeArea
      regions.push({ ...site, extent: [x, z, u - x, v - z] })
    } else if (site.closeFocus) regions.push(site)
  }
  return spatialIndex(regions, 128)
}

export function focusPlane({ box, floor, focusHeight }, position) {
  const distance = box.distanceToPoint(position)
  if (focusHeight) return MathUtils.lerp(.085, .64, MathUtils.smoothstep(distance, .6, 2.25))
  return .085 + Math.max(distance, position.y - floor - 13) * .032
}

export const approachDistance = 490
export const releaseDistance = 580
export const searchDistance = releaseDistance
const altitudeAllowance = 550

export function detailDistance(distance, height, base = 0) {
  return distance - Math.min(altitudeAllowance, Math.max(0, height - Math.max(0, base) - 100) * .82)
}

const pavingSpan = 384

function volume(bounds) {
  return new Box3(new Vector3().fromArray(bounds), new Vector3().fromArray(bounds, 3))
}

export function anchors(sites, tiles) {
  const homes = new Map()
  const points = new Map(sites.map(({ id, origin: [x, z], floor }) => [id, new Vector3(x, floor, z)]))
  for (const tile of tiles) {
    const [left, top, right, bottom] = tile.clip
    for (const id of tile.layers) {
      const point = points.get(id)
      const home = homes.get(id)
      const streamed = Boolean(tile.url && !tile.onlyGround && (tile.detail ?? tile.layers).includes(id))
      if (home?.streamed && !streamed) continue
      const inside = point.x >= left && point.x < right && point.z >= top && point.z < bottom
      const distance = inside ? -1 : tile.box.distanceToPoint(point)
      if (streamed === home?.streamed && distance >= home.distance) continue
      homes.set(id, { key: tile.key, tile, streamed, distance })
    }
  }
  return homes
}

export function tileIndex(tiles) {
  const grid = new Map(), approaches = new Map()
  for (const tile of tiles) {
    tile.box = volume(tile.bounds)
    if (!tile.sheets) continue
    const [x, z, u, v] = tile.clip
    const region = Math.floor((x + u) * .5 / pavingSpan) + ',' + Math.floor((z + v) * .5 / pavingSpan)
    if (!approaches.has(region)) approaches.set(region, new Box3())
    const pavement = volume(tile.sheets.bounds)
    tile.pavement = pavement.clone()
    tile.approach = approaches.get(region).union(pavement)
    tile.entry = pavement.clone().expandByScalar(66)
    tile.exit = pavement.expandByScalar(165)
  }
  for (const tile of tiles) {
    if (tile.type === 'tile' && !tile.url && !tile.sheets) continue
    const radius = searchDistance * (tile.hold ?? 1) + altitudeAllowance
    const bounds = tile.box.clone().expandByScalar(radius)
    if (tile.sheets) bounds.union(tile.approach.clone().expandByScalar(3 * tile.sheets.range + 96))
    for (let i = cell(bounds.min.x); i <= cell(bounds.max.x); i++)
      for (let j = cell(bounds.min.z); j <= cell(bounds.max.z); j++) {
        const key = i + ',' + j
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key).push(tile)
      }
  }
  return position => grid.get(cell(position.x) + ',' + cell(position.z)) ?? []
}
