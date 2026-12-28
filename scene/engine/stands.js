import { InstancedMesh, Matrix4, Color } from 'three'
import { seedRandom } from '../library/random.js'

export function stemBatch() {
  const shapes = new Map()
  function add(shape, position, size, rotation, tint, owner) {
    if (!shapes.has(shape)) shapes.set(shape, [])
    const matrix = new Matrix4().compose(position, rotation, size)
    shapes.get(shape).push({ matrix, color: new Color(tint ?? 0xffffff), owner })
  }
  function finish(parent, material, register) {
    for (const [shape, items] of shapes) {
      const shuffle = seedRandom(113)
      const buckets = Array.from({ length: 65 }, () => [])
      for (const item of items) {
        const e = item.matrix.elements
        buckets[Math.min(64, Math.floor(100 * Math.hypot(e[0], e[1], e[2])))].push(item)
      }
      const mesh = new InstancedMesh(shape, material, items.length)
      const ends = mesh.userData.branchEnds = new Uint32Array(buckets.length)
      let index = 0
      for (let j = buckets.length - 1; j >= 0; j--) {
        const set = buckets[j]
        for (let k = set.length - 1; k > 0; k--) {
          const partner = Math.floor(shuffle() * (k + 1))
          const tmp = set[partner]
          set[partner] = set[k]
          set[k] = tmp
        }
        for (const item of set) {
          items[index] = item
          mesh.setMatrixAt(index, item.matrix)
          mesh.setColorAt(index++, item.color)
        }
        ends[j] = index
      }
      mesh.castShadow = true
      mesh.receiveShadow = true
      register(mesh, items, 'branch')
      parent.add(mesh)
    }
    shapes.clear()
  }
  return { add, finish }
}

export function treePages(resident) {
  let number = 0
  const buffers = new Set()
  function bytes(columns) {
    let total = 0
    for (const attr of columns) {
      if (!attr || buffers.has(attr.array)) continue
      buffers.add(attr.array)
      total += attr.array.byteLength
    }
    return total
  }
  function register(mesh, items, surface, shadow = mesh.castShadow) {
    const g = mesh.geometry
    const shared = bytes([g.index, ...Object.values(g.attributes)])
    const stride = bytes([mesh.instanceMatrix, mesh.instanceColor]) / items.length
    const triangles = (g.index ?? g.attributes.position).count / 3
    const url = '/stand/' + number++
    const page = {
      attributes: true, instance: surface, surface, sources: [], owners: [], tiles: [], parts: [],
      rows: new Uint32Array(items.length), shader: 'scene/library/leaves.js',
      texture: 'scene/assets/' + (surface === 'branch' ? 'bark' : surface === 'sprig' ? 'blades' : 'sprays') + '.webp',
    }
    const members = new Map(), parts = new Map()
    for (let i = 0; i < items.length; i++) {
      const { owner } = items[i]
      if (!members.has(owner)) {
        const { tile, site, source } = owner
        const id = tile + '/' + site
        if (!parts.has(id)) parts.set(id, { tile, site, memory: parts.size ? 0 : shared,
          instance: surface, triangles: 0, tier: 0, url: id + url })
        members.set(owner, page.sources.length)
        page.sources.push(source)
        page.owners.push(site)
        page.tiles.push(tile)
        page.parts.push(parts.get(id))
      }
      const index = members.get(owner)
      page.rows[i] = index
      page.parts[index].triangles += triangles
      page.parts[index].memory += stride
    }
    mesh.userData.source = { page, site: page.owners[0], tile: page.tiles[0], surface }
    for (const part of parts.values()) resident.add(part.tile, part.site, part, mesh, shadow)
  }
  return { register, bytes }
}
