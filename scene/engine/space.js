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
const maxMargin = 180
export const searchDistance = approachDistance + maxMargin

export function releaseDistance({ extent: [, , width, depth] }) {
  return approachDistance + Math.min(maxMargin, Math.max(90, Math.max(width, depth) / 3))
}
