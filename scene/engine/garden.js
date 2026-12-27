import { DataTexture, DynamicDrawUsage, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RGBAFormat, Color } from 'three'

const across = 1024, rows = 256
const resort = .02
const steps = { woody: [440, 170, 64, 26], fine: [120, 48, 20, 9] }
const fine = new Set(['grass', 'daisy'])

export function speciesBook(species) {
  const data = new Float32Array(species.length * 5 * 4), color = new Color()
  species.forEach(({ leaf, autumn, bark = 0x5f564a, bloom, heart = 0x3a2616, model }, i) => {
    const h = color.set(heart).toArray()
    const leafy = model === 'grass' || model === 'daisy' ? 1 : 0
    const put = (column, values) => data.set(values, (i * 5 + column) * 4)
    put(0, [...color.set(leaf).toArray(), h[0]])
    put(1, [...color.set(autumn).toArray(), h[1]])
    put(2, [...color.set(bark).toArray(), h[2]])
    put(3, [...color.set(bloom?.color ?? 0xffffff).toArray(), bloom?.share ?? 0])
    put(4, [bloom?.from ?? 900, bloom?.to ?? 901, leafy, 0])
  })
  const map = new DataTexture(data, 5, species.length, RGBAFormat, FloatType)
  map.needsUpdate = true
  return map
}

export function garden(renderer, uniforms, catalog) {
  const map = new DataTexture(new Float32Array(across * 2 * rows * 4), across * 2, rows, RGBAFormat, FloatType)
  map.needsUpdate = true
  uniforms.garden = { value: map }
  uniforms.speciesBook = { value: speciesBook(catalog.species) }
  let crowded = 0, arrivals = 0
  const spare = [[0, across * rows]]
  const models = catalog.models.map(entry => ({ ...entry, steps: fine.has(entry.name) ? steps.fine : steps.woody, held: [], levels: [] }))
  const asked = new Set()

  function take(count) {
    const i = spare.findIndex(([, size]) => size >= count)
    if (i < 0) return -1
    const [at, size] = spare[i]
    if (size === count) spare.splice(i, 1)
    else spare[i] = [at + count, size - count]
    return at
  }

  function give(at, count) {
    spare.push([at, count])
    spare.sort((a, b) => a[0] - b[0])
    for (let i = spare.length - 1; i > 0; i--) if (spare[i - 1][0] + spare[i - 1][1] === spare[i][0]) {
      spare[i - 1][1] += spare[i][1]
      spare.splice(i, 1)
    }
  }

  function adopt(index, part, shape, groups, grid) {
    models[index].held[part] = true
    arrivals++
    for (const group of groups) models[index].levels[group.order] = { shape, group, grid }
  }

  function wanted(visit) {
    models.forEach(({ parts, held }, index) => parts.forEach(({ file, bytes }, part) => {
      if (!held[part] && (!part || asked.has(index))) visit(file, bytes, index, part)
    }))
  }

  function closest(model, order) {
    const { levels } = models[model]
    if (levels[order]) return order
    if (order < 2) asked.add(model)
    for (let step = 1; step < 5; step++) {
      if (levels[order + step]) return order + step
      if (levels[order - step]) return order - step
    }
    return -1
  }

  function plant({ origin, step }, words) {
    const count = words.length / 8
    if (!count) return
    const first = take(count)
    if (first < 0) {
      crowded++
      return
    }
    const bytes = new Uint8Array(words.buffer), data = new Float32Array(count * 8), where = new Float32Array(count * 4), kinds = new Uint8Array(count)
    for (let i = 0; i < count; i++) {
      const at = i * 16 + 8
      const x = words[i * 8] * step + origin[0], y = words[i * 8 + 1] * step + origin[1], z = words[i * 8 + 2] * step + origin[2], height = words[i * 8 + 3] / 200
      data.set([x, y, z, height, bytes[at + 2] / 255 * 6.2832, bytes[at + 3] / 64, bytes[at + 1], bytes[at + 4] / 255], i * 8)
      where.set([x, y + height * .5, z, height], i * 4)
      kinds[i] = bytes[at]
    }
    const gl = renderer.getContext()
    renderer.initTexture(map)
    renderer.state.activeTexture(gl.TEXTURE0)
    renderer.state.bindTexture(gl.TEXTURE_2D, renderer.properties.get(map).__webglTexture)
    renderer.state.pixelStorei?.(gl.UNPACK_ALIGNMENT, 4)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    for (let done = 0; done < count;) {
      const column = (first + done) % across, row = Math.floor((first + done) / across), run = Math.min(count - done, across - column)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, column * 2, row, run * 2, 1, gl.RGBA, gl.FLOAT, data, done * 8)
      done += run
    }
    return { first, count, where, kinds, sorted: new Map(), free: () => give(first, count) }
  }

  function lists() {
    const beds = new Map()
    function bed(model, order) {
      const key = model * 8 + order
      if (!beds.has(key)) {
        const { shape, group, grid } = models[model].levels[order], geometry = new InstancedBufferGeometry()
        geometry.setAttribute('words', shape.attributes.words)
        geometry.setIndex(shape.index)
        geometry.setDrawRange(group.start, group.count)
        const mesh = new Mesh(geometry)
        mesh.frustumCulled = mesh.matrixAutoUpdate = mesh.matrixWorldAutoUpdate = false
        mesh.matrixWorld.copy(grid)
        const b = { mesh, order, slots: new Uint32Array(256), count: 0 }
        beds.set(key, b)
      }
      return beds.get(key)
    }
    function sort({ where, kinds, first, count }, eye, scale, coarsest, smallest) {
      const sorted = new Map()
      for (let i = 0; i < count; i++) {
        const dx = where[i * 4] - eye.x, dy = where[i * 4 + 1] - eye.y, dz = where[i * 4 + 2] - eye.z
        const pixels = where[i * 4 + 3] * scale / Math.sqrt(dx * dx + dy * dy + dz * dz + .01)
        if (pixels < smallest) continue
        let order = coarsest
        const limits = models[kinds[i]].steps
        while (order < 4 && pixels < limits[order]) order++
        order = closest(kinds[i], order)
        if (order < 0) continue
        const key = kinds[i] * 8 + order
        if (!sorted.has(key)) sorted.set(key, [])
        sorted.get(key).push(first + i)
      }
      return [...sorted].map(([key, slots]) => [key, Uint32Array.from(slots)])
    }

    function fill(tiles, eye, scale, { coarsest = 0, smallest = 2.2 } = {}) {
      for (const b of beds.values()) b.count = 0
      const view = [Math.round(scale), coarsest, smallest, arrivals].join()
      let total = 0
      for (const { tile, low, high } of tiles) {
        const { plants } = tile
        if (!plants) continue
        const u = Math.max(low[0] - eye.x, 0, eye.x - high[0]), v = Math.max(low[1] - eye.y, 0, eye.y - high[1]), w = Math.max(low[2] - eye.z, 0, eye.z - high[2])
        const slack = resort * Math.max(4, Math.sqrt(u * u + v * v + w * w))
        let known = plants.sorted.get(beds)
        if (!known || known.view !== view || Math.hypot(known.x - eye.x, known.y - eye.y, known.z - eye.z) > slack) {
          known = { view, x: eye.x, y: eye.y, z: eye.z, groups: sort(plants, eye, scale, coarsest, smallest) }
          plants.sorted.set(beds, known)
        }
        for (const [key, slots] of known.groups) {
          const b = bed(key >> 3, key & 7)
          if (b.count + slots.length > b.slots.length) {
            const wider = new Uint32Array(Math.max(b.slots.length * 2, b.count + slots.length))
            wider.set(b.slots)
            b.slots = wider
          }
          b.slots.set(slots, b.count)
          b.count += slots.length
          total += slots.length
        }
      }
      return total
    }

    function meshes(material, turn = () => 0) {
      const out = []
      for (const b of [...beds.values()].sort((a, b) => a.order - b.order)) {
        if (!b.count) continue
        const { geometry } = b.mesh
        let attribute = geometry.attributes.slot
        if (!attribute || attribute.array.length < b.count) {
          attribute?.dispose?.()
          geometry.dispose()
          attribute = new InstancedBufferAttribute(new Uint32Array(b.slots.length), 1)
          attribute.setUsage(DynamicDrawUsage)
          geometry.setAttribute('slot', attribute)
        }
        attribute.array.set(b.slots.subarray(0, b.count))
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0, b.count)
        attribute.needsUpdate = true
        geometry.instanceCount = b.count
        b.mesh.material = material
        b.mesh.renderOrder = turn(b.order)
        out.push(b.mesh)
      }
      return out
    }
    return { fill, meshes }
  }
  return { plant, lists, models, adopt, wanted, get bare() { return models.some(m => !m.held[0]) }, get crowded() { return crowded } }
}
