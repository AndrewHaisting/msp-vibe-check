import { DataTexture, DynamicDrawUsage, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, RGBAFormat, Color } from 'three'

const across = 1024, rows = 256
const steps = [440, 170, 64, 26]

export function speciesBook(species) {
  const data = new Float32Array(species.length * 5 * 4), color = new Color()
  species.forEach(({ leaf, autumn, bark = 0x5f564a, bloom, heart = 0x3a2616, model }, i) => {
    const h = color.set(heart).toArray()
    const evergreen = model === 'grass' ? 1 : h[0]
    const put = (column, values) => data.set(values, (i * 5 + column) * 4)
    put(0, [...color.set(leaf).toArray(), model === 'grass' || model === 'daisy' ? 1 : h[0] * 0])
    put(1, [...color.set(autumn).toArray(), h[1]])
    put(2, [...color.set(bark).toArray(), h[2]])
    put(3, [...color.set(bloom?.color ?? 0xffffff).toArray(), bloom?.share ?? 0])
    put(4, [bloom?.from ?? 900, bloom?.to ?? 901, h[0], evergreen])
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
  let crowded = 0
  const spare = [[0, across * rows]]
  const models = catalog.models.map(entry => ({ ...entry, held: [], levels: [] }))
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
    return { first, count, where, kinds, free: () => give(first, count) }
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
        const b = { mesh, slots: new Uint32Array(256), count: 0 }
        beds.set(key, b)
      }
      return beds.get(key)
    }
    function fill(tiles, eye, scale, { coarsest = 0, smallest = 2.2, visible, within = Infinity } = {}) {
      for (const b of beds.values()) b.count = 0
      let total = 0
      for (const { tile, low, high } of tiles) {
        const { plants } = tile
        if (!plants || visible && !visible({ low, high })) continue
        const { where, kinds, first, count } = plants
        for (let i = 0; i < count; i++) {
          const dx = where[i * 4] - eye.x, dy = where[i * 4 + 1] - eye.y, dz = where[i * 4 + 2] - eye.z
          const height = where[i * 4 + 3], d2 = dx * dx + dy * dy + dz * dz
          if (d2 > within * within) continue
          const pixels = height * scale / Math.sqrt(d2 + .01)
          if (pixels < smallest) continue
          const model = kinds[i]
          let order = coarsest
          while (order < 4 && pixels < steps[order]) order++
          order = closest(model, order)
          if (order < 0) continue
          const b = bed(model, order)
          if (b.count === b.slots.length) {
            const wider = new Uint32Array(b.count * 2)
            wider.set(b.slots)
            b.slots = wider
          }
          b.slots[b.count++] = first + i
          total++
        }
      }
      return total
    }
    function meshes(material, order) {
      const out = []
      for (const b of beds.values()) {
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
        b.mesh.renderOrder = order
        out.push(b.mesh)
      }
      return out
    }
    return { fill, meshes }
  }
  return { plant, lists, models, adopt, wanted, get bare() { return models.some(m => !m.held[0]) }, get crowded() { return crowded } }
}
