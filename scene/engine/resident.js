import { follow } from './motion.js'
import { arrange } from './arrays.js'
import { Box3, Matrix4 } from 'three'
import { drawShape, readShape, instanceShape } from './shapes.js'

function bytes(data) {
  const raw = atob(data)
  const result = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) result[i] = raw.charCodeAt(i)
  return result
}

function instanceGroups(tiles, frames) {
  const groups = new Map()
  for (const tile of tiles) for (const [site, pages] of tile.resident ?? []) {
    for (const { data, modelData, ...page } of pages) {
      const { count, triangles, sources, ends, memory, bounds, url, ...layout } = page
      const key = page.instance && !page.motion ? JSON.stringify(layout) : page
      if (!groups.has(key)) groups.set(key, { layout, modelData, count: 0, members: [] })
      const group = groups.get(key)
      page.url = tile.key + '/' + site + '/' + page.surface + '/' + page.url
      group.count += page.count
      group.members.push({ page, data, site, key: tile.key, frame: frames.get(site) })
    }
  }
  return groups.values()
}

function mergeInstances({ layout, count, members }) {
  const { stride } = layout
  const values = new Float32Array(count * stride)
  const page = { ...layout, count, sources: [], owners: [], tiles: [], ends: [], parts: [], triangles: 0 }
  const matrix = new Matrix4(), bounds = new Box3(), local = new Box3()
  let start = 0
  for (const { page: part, frame, data, site, key } of members) {
    const offset = start * stride, end = offset + part.count * stride
    arrange(bytes(data), values.subarray(offset, end), 0, part.count * stride, stride, true)
    for (let k = offset; k < end; k += stride)
      matrix.fromArray(values, k).premultiply(frame).toArray(values, k)
    local.min.fromArray(part.bounds)
    local.max.fromArray(part.bounds, 3)
    bounds.union(local.applyMatrix4(frame))
    for (const [i, source] of part.sources.entries()) {
      page.sources.push(source)
      page.owners.push(site)
      page.tiles.push(key)
      page.ends.push(start + part.ends[i])
      page.parts.push(part)
    }
    page.triangles += part.triangles
    part.memory = part.stride * part.count * 4
    start += part.count
  }
  page.bounds = [...bounds.min, ...bounds.max]
  return { page, shape: instanceShape(page, values) }
}

export function residentTiles(tiles, sites) {
  const animations = []
  const objects = new Set(), owners = new Map(), active = new Map()
  const cost = { memory: 0, draws: 0, shadows: 0 }
  function add(key, site, page, mesh, shadow = false) {
    if (!active.has(key)) active.set(key, { memory: 0, draws: 0, shadows: 0, triangles: 0, owners: new Set() })
    if (!owners.has(site)) owners.set(site, [])
    const part = active.get(key)
    part.owners.add(site)
    owners.get(site).push({ page, mesh })
    part.memory += page.memory
    cost.memory += page.memory
    if (shadow) {
      part.shadows += page.triangles
      cost.shadows += page.triangles
    }
    if (!mesh) return
    part.triangles += page.triangles
    part.draws++
    objects.add(mesh)
    cost.draws = objects.size
  }
  function mount(parent, materials) {
    const models = new Map()
    const frames = new Map(sites.map(({ id, origin, heading }) => [
      id, new Matrix4().makeRotationY(heading).setPosition(origin[0], 0, origin[1]),
    ]))
    for (const group of instanceGroups(tiles, frames)) {
      const first = group.members[0]
      const { page, shape } = group.layout.instance && !group.layout.motion ? mergeInstances(group) :
        { page: first.page, shape: readShape(first.page, bytes(first.data)) }
      const url = page.pattern?.url
      let model = models.get(url)
      if (url && !model) {
        model = readShape(page.pattern, bytes(group.modelData))
        first.page.memory += page.pattern.memory
        models.set(url, model)
      }
      if (page.instance && !url) {
        first.page.memory = page.motion ? page.stride * page.count * 4 : first.page.memory
        first.page.memory += Object.values(shape.attributes).reduce((sum, attr) => sum + (attr.isInstancedBufferAttribute ? 0 : attr.array.byteLength), 0)
          + (shape.index?.array.byteLength ?? 0)
      }
      const material = materials[page.surface]
      if (!material) throw Error('Unknown skyline material ' + page.surface)
      if (page.motion) {
        for (const [i, offset] of page.motion.offsets.entries()) {
          const mesh = drawShape(page, shape, material)
          const part = i ? { ...page, memory: 0 } : page
          mesh.userData.source = { site: first.site, tile: first.key, page, surface: page.surface }
          const advance = follow(mesh, first.frame, page.motion, offset)
          animations.push(advance)
          advance(0)
          add(first.key, first.site, part, mesh)
          parent.add(mesh)
        }
        continue
      }
      const mesh = drawShape(page, shape, material, model)
      if (material.userData.tileFade) first.page.memory += 8
      mesh.layers.set(page.reflect ? 0 : 1)
      if (!page.instance) mesh.applyMatrix4(first.frame)
      mesh.castShadow = page.cast === 'directional'
      mesh.userData.sunCaster = page.cast === true
      mesh.userData.source = { site: first.site, tile: first.key, page, surface: page.surface }
      for (const member of group.members) add(member.key, member.site, member.page, mesh, Boolean(page.cast))
      parent.add(mesh)
    }
  }
  function share(mesh, memory) {
    objects.add(mesh)
    cost.memory += memory
    cost.draws = objects.size
  }
  function inspect(ray, hits) {
    for (const mesh of objects) {
      if (mesh.layers.mask & 3 && mesh.visible && mesh.parent.visible) mesh.raycast(ray, hits)
    }
  }
  function update(seconds) {
    for (const advance of animations) advance(seconds)
  }
  return { tiles, sites, add, share, cost, active, owners, mount, inspect, update }
}
