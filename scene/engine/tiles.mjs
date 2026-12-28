import { parcels } from './coverage.js'
import { groundSheets } from './ground-sheets.mjs'
import { patch } from './patches.mjs'
import { createHash } from 'node:crypto'
import { serialize } from 'node:v8'
import { gunzipSync, gzipSync } from 'node:zlib'
import { packSigns } from './signs.mjs'
import { batches, meshPages } from './primitives.mjs'
import { author } from './author.mjs'
import { finishes, modelPages, pools, roofBoxes, surfacePages } from './compile.mjs'
import { bake } from './bake.mjs'
import { floorShading } from './occlusion.mjs'
import { sampleGrade, sampleGround } from './paving.mjs'
import { checkGround, openings } from './ownership.mjs'
import { frame, divide, overlaps, tileWidth } from './grid.mjs'
import { emptyBox, extent, union, measure, modelBounds } from './measure.mjs'
import { encodeManifest } from './manifest.js'
import { packet } from './packet.js'
import { distanceShapes, distancePages, outlines } from './distance.mjs'

export const digest = bytes => createHash('sha256').update(bytes).digest('hex')

function contentKey(input) {
  const metadata = JSON.stringify(input, (key, value) => {
    if (ArrayBuffer.isView(value)) return [value.constructor.name, digest(value)]
    if (value instanceof Map) return [...value]
    return value
  })
  return digest(metadata)
}

function save(packets, name, bytes) {
  const key = digest(bytes).slice(0, 16) + '-' + name + '.bin'
  packets.set(key, bytes)
  return './' + key
}

function validate({ id, origin, heading, floor, coverage, surround, vergeCut, shadowArea, closeArea, plantingOrder = 0, hold = 1 }) {
  if (typeof id !== 'string' || !/^[a-z][a-z0-9-]*$/.test(id)) throw Error('Invalid place ' + id)
  if (origin?.length !== 2 || ![...origin, heading, floor, hold, plantingOrder].every(Number.isFinite) || hold < 1)
    throw Error('Invalid frame for ' + id)
  if (closeArea?.length === 6) {
    if (!closeArea.every(Number.isFinite) || closeArea.slice(0, 3).some((n, i) => n >= closeArea[i + 3]))
      throw Error('Invalid focus volume for ' + id)
    closeArea = undefined
  }
  for (const area of [coverage, surround, vergeCut, shadowArea, closeArea]) {
    if (area && (area.length !== 4 || !area.every(Number.isFinite) ||
        area[0] >= area[2] || area[1] >= area[3])) throw Error('Invalid coverage for ' + id)
  }
}

function geometry(rows) {
  const corners = rows.reduce((n, r) => n + r.span.corners, 0)
  const count = rows.reduce((n, r) => n + r.span.vertices, 0)
  const index = new Uint32Array(corners), position = new Float32Array(count * 3), bytes = new Uint8Array(count * 12)
  let vertex = 0, cursor = 0
  const spans = rows.map(({ part, span, original }) => {
    const { start, first, corners, vertices } = span
    position.set(part.position.subarray(start * 3, (start + vertices) * 3), vertex * 3)
    bytes.set(part.bytes.subarray(start * 12, (start + vertices) * 12), vertex * 12)
    const entry = { ...span, start: vertex, first: cursor, source: span.source ?? part.source, surface: part.surface,
      original: original && { bounds: original.bounds, corners: original.corners, kind: original.kind } }
    for (let i = first; i < first + corners; i++) index[cursor++] = part.index[i] - start + vertex
    vertex += vertices
    return entry
  })
  return { position, bytes, index, spans }
}

function rows({ position, bytes, index, spans }) {
  const parts = new Map()
  return spans.map(span => {
    const { surface, original } = span
    if (!parts.has(surface)) parts.set(surface, { position, bytes, index, surface })
    return { part: parts.get(surface), span, original }
  })
}

function resource(packets, name, fields) {
  const { body, memory } = encodeManifest({ pages: [], placements: [], fixtures: [], ...fields })
  const data = gzipSync(body)
  return { url: save(packets, name, data), memory, bytes: data.length }
}

function residentPages(items, packets) {
  const groups = batches(items)
  if (!groups) return
  const storage = new Map()
  return meshPages(groups, bytes => {
    const key = digest(bytes).slice(0, 16)
    storage.set(key, Buffer.from(bytes).toString('base64'))
    return key
  }).map(page => {
    if (page.range) throw Error('A resident surface cannot have a detail range')
    const pattern = page.pattern
    const model = pattern && gunzipSync(packets.get(pattern.url.slice(2))).toString('base64')
    return { ...page, modelData: model, data: storage.get(page.url) }
  })
}

export function preparePlace(source, shared = new Map(), width = tileWidth, compose = author) {
  const { recipe, ground, distant, ...site } = source
  validate(site)
  if (ground) site.surround ??= site.coverage
  const content = compose(recipe, site)
  const { parts, placements, rooms = [], walks, flora } = content
  const packets = content.packets ?? new Map()
  const pages = modelPages(placements, data => save(packets, 'mesh', data), shared)
  const sizes = modelBounds(pages)
  const models = [...sizes.keys()]
  const survey = ground && resource(packets, 'survey', { grade: sampleGrade(ground, site) })
  const atlas = rooms.length ? resource(packets, 'room', {
    rooms, reflections: bake(parts, rooms), floors: floorShading(parts, placements, rooms),
  }) : undefined
  const boxes = rooms.map(([x, , z, u, , v]) => [x - 4, z - 4, u + 4, v + 4])
  const fragments = new Map(), body = new Map()
  const whole = emptyBox(), bounds = emptyBox()
  const selected = distant ? null : outlines(parts, site.floor)
  content.primitives = packSigns(content.primitives ?? [], (book, memory) => {
    const data = gzipSync(JSON.stringify(book))
    return { type: 'ink', url: save(packets, 'ink', data), bytes: data.length, memory }
  }, width)
  const cells = divide(source, content, width)
  const { world } = frame(site)
  for (const roof of roofBoxes(parts, site.coverage)) {
    const [x, u, z, v] = roof
    const key = world((x + u) / 2, (z + v) / 2).map(n => Math.floor(n / width)).join(',')
    const tile = cells.get(key)
    if (!tile) throw Error('Roof outside tile in ' + site.id)
    tile.roofs ??= []
    tile.roofs.push([site.id, ...roof])
  }
  let alternative
  if (distant) {
    const version = compose(distant, site)
    if (version.walks.length || version.lettering.length || version.placements.length || version.claims?.length)
      throw Error('Use surfaces and lamps in a distant builder for ' + site.id)
    const root = content.primitives?.[0]?.layout.anchor
    const anchored = root && cells.size === 1 && content.primitives.every(p => p.layout.anchor === root)
    alternative = divide(site, version, width, anchored ? root : null)
    for (const [key, cell] of alternative) {
      if (!cells.has(key)) cells.set(key, { ...cell, rows: [], primitives: [], silhouette: cell })
    }
  }
  for (const cell of cells.values()) {
    const { key, clip, placements, lettering, walks, graded } = cell
    const { box, bounds: measured } = measure(source, cell.silhouette ?? cell, sizes)
    if (!box.every(Number.isFinite)) throw Error(`Invalid bounds in ${site.id} at ${key}`)
    union(whole, box)
    union(bounds, measured)
    const used = new Set(placements.map(item => item.model))
    const species = [...new Set(placements.map(item => item.species).filter(Boolean))]
    const local = [box[0], box[2], box[3], box[5]]
    const input = {
      id: site.id, extent: extent(box, 4), surfaces: geometry(cell.rows),
      blocks: cell.blocks, roofs: cell.roofs,
      resident: residentPages(cell.primitives.filter(item => item.layout.resident), packets),
      meshes: batches(cell.primitives.filter(item => !item.layout.resident)),
      margins: cell.margins, marks: cell.marks, light: cell.light, decks: cell.decks, rowLights: cell.rowLights,
      trees: cell.trees, imprints: cell.imprints, placements, lettering, pages: pages.filter(page => used.has(page.model)),
      walks: walks.length ? walks : undefined,
      flora: species.length ? Object.fromEntries(species.map(id => [id, flora[id]])) : undefined,
      atlas: boxes.some(room => overlaps(local, room)) ? atlas : undefined,
      survey: graded ? survey : undefined,
    }
    const reduced = alternative ? alternative.get(key) : cell
    if (reduced) input.distant = distanceShapes(site, reduced, selected)
    const raw = serialize(input)
    const hash = digest(raw)
    fragments.set(key, { hash, content: contentKey(input), bounds: measured, clip })
    body.set(hash, raw)
  }
  if (!fragments.size) throw Error('No geometry or floors in ' + site.id)
  const descriptor = {
    ...site, extent: extent(whole), bounds, models, graded: ground ? true : undefined,
    closeFocus: placements.length || parts.some(part => part.position.length) || rooms.length ? true : undefined,
    bottom: walks?.filter(w => w.opening).reduce((h, w) => Math.min(h ?? Infinity, ...w.levels), undefined),
    openings: openings(walks, site, ground),
    pavingGrid: sampleGround(parts, site, ground),
  }
  const lamps = content.fixtures.concat(pools(placements))
  return { record: { site: descriptor, packets, fragments, lamps, claims: content.claims }, body }
}

function lampsInWorld(records) {
  const result = []
  for (const { site, lamps } of records) {
    const { world } = frame(site)
    for (const entry of lamps) {
      const [[x, , z], , , radius] = entry
      const [u, v] = world(x, z)
      result.push({ site, entry, u, v, radius })
    }
  }
  return result
}

function receivers(site, [x, , z, u, , v], lamps) {
  const fixtures = []
  const { local } = frame(site)
  for (const light of lamps) {
    const dx = Math.max(0, x - light.u, light.u - u)
    const dz = Math.max(0, z - light.v, light.v - v)
    if (dx * dx + dz * dz > (light.radius + 6) ** 2) continue
    if (light.site === site) {
      fixtures.push(light.entry)
      continue
    }
    const [[, height], tint, power, reach, aim = [0, -1, 0], ...rest] = light.entry
    const [a, b] = local(light.u, light.v)
    const angle = light.site.heading - site.heading
    const c = Math.cos(angle), s = Math.sin(angle)
    const axis = [aim[0] * c + aim[2] * s, aim[1], aim[2] * c - aim[0] * s]
    fixtures.push([[a, height, b], tint, power, reach, axis, ...rest])
  }
  return fixtures
}

export function planTiles(records) {
  const sites = records.map(record => record.site)
  const ids = new Set()
  for (const { id } of sites) {
    if (ids.has(id)) throw Error('Invalid or duplicate place ' + id)
    ids.add(id)
  }
  checkGround(records.map(({ site, claims }) => ({ ...site, claims })))
  const lamps = lampsInWorld(records)
  const tiles = new Map()
  for (const { site, fragments } of records) for (const [key, { clip, hash, content, bounds }] of fragments) {
    if (!tiles.has(key)) tiles.set(key, { key, clip, bounds: emptyBox(), layers: [] })
    const tile = tiles.get(key)
    union(tile.bounds, bounds)
    const fixtures = receivers(site, bounds, lamps)
    const { id, origin, heading, floor, hold } = site
    let field
    if (site.shadowArea) {
      const [x, z, u, v] = site.shadowArea
      const [a, b] = frame(site).world((x + u) / 2, (z + v) / 2)
      field = [a, floor + 1, b, Math.hypot(u - x, v - z)]
    }
    tile.layers.push({ id, origin, heading, floor, hold, hash, content, fixtures, bounds, field })
  }
  for (const tile of tiles.values()) {
    const layers = tile.layers.map(({ hash, ...description }) => description)
    tile.hash = digest(JSON.stringify({ ...tile, layers }))
  }
  return tiles
}

export function buildTile({ key, clip, bounds, layers }, resolve) {
  const packets = new Map(), programs = new Set()
  const loaded = new Map(), shared = [], buffers = [], parts = [], shapes = []
  const margins = [], land = [], walks = [], rowLights = [], trees = [], blocks = [], resident = [], roofs = []
  const ranges = new Map()
  let draws = 0, extras = 0, shadows = 0, memory = 0, base = 0
  const inputs = layers.map(layer => resolve(layer.hash))
  const lit = [], detail = []
  for (const input of inputs) for (const { layout } of input.meshes ?? []) {
    const mode = layout.instance ? (layout.attributes.instanceColor ? 'color' : 'matrix') :
      (layout.attributes.normal ? 'mesh' : 'flat')
    programs.add('shape/' + mode + '/' + layout.surface)
  }
  const sheets = groundSheets(inputs, layers, raw => {
    const data = gzipSync(raw)
    return { url: save(packets, 'ground', data), bytes: data.length }
  })
  const light = patch(inputs)
  const onlyGround = (sheets || light) && inputs.every(row =>
    !row.meshes?.length && !row.surfaces.spans.length && !row.placements.length && !row.lettering.length &&
    !row.imprints && !row.walks && !row.decks && !row.survey && !row.atlas && !row.marks) || undefined
  function reserve(page) {
    if (!page || loaded.has(page.url)) return
    loaded.set(page.url, page.memory)
    if (page.model || !page.surface) shared.push([page.url.slice(2, 18), page.memory])
    base += page.memory
  }
  for (const [i, { fixtures }] of layers.entries()) {
    const { surfaces, meshes, marks, margins: borders, light, distant, decks, rowLights: lamps, trees: grove, blocks: plans, roofs: skyline, resident: fixed, ...input } = inputs[i]
    if (skyline) roofs.push(...skyline)
    if (plans) blocks.push(...plans)
    if (fixed) resident.push([input.id, fixed])
    if (borders) for (const span of borders) margins.push([input.id, ...span])
    if (marks) land.push([input.id, marks])
    if ((plans || fixed || marks || borders) && !surfaces.spans.length && !meshes && !input.survey && !input.lettering.length &&
        !input.placements.length && !input.walks && !input.imprints && !distant && !decks && !lamps && !grove && !light) continue
    if (decks) walks.push(...decks)
    if (lamps) rowLights.push(...lamps)
    if (grove) {
      trees.push(...grove)
      for (const surface of ['branch', 'pocket', 'spray', 'sprig']) programs.add('shape/color/' + surface)
      programs.add('shape/mesh/treeBark')
    }
    if (distant) shapes.push(...distant)
    const included = new Map()
    const pages = surfacePages(rows(surfaces), (data, raw) => {
      const url = './' + digest(data).slice(0, 16) + '-mesh.bin'
      included.set(url, { raw, data })
      return url
    })
    pages.push(...meshPages(meshes, (raw, layout) => {
      const data = gzipSync(raw)
      const key = createHash('sha256').update(JSON.stringify(layout)).update(data).digest('hex')
      const url = './' + key.slice(0, 16) + '-mesh.bin'
      included.set(url, { raw, data })
      return url
    }))
    for (const page of pages) {
      const { raw, data } = included.get(page.url)
      if (page.tier && data.length >= 2048) {
        page.bytes = data.length
        packets.set(page.url.slice(2), data)
      } else {
        page.slot = buffers.push(raw) - 1
        memory += page.tier ? raw.length : Math.max(page.memory, raw.length)
      }
    }
    pages.push(...input.pages)
    for (const page of pages) {
      if (!page.attributes) programs.add(page.lighting ? 'instance/hardware' : (page.model ? 'instance/' : '') + page.surface)
      if (!page.tier && page.selfShadow) shadows += page.triangles
      if (page.tier) extras++
      if (page.tier && !page.cast) continue
      const count = page.model ? input.placements.filter(item => item.model === page.model).length : 1
      if (page.cast !== false && page.surface !== 'window' && page.surface !== 'paint') {
        const cost = count * page.triangles * (page.cast === 'both' ? 2 : 1)
        shadows += cost
        if (page.tier && page.range && !page.model) {
          const radius = page.range * (page.fixedRange ? 1 : layers[i].hold ?? 1)
          ranges.set(radius, (ranges.get(radius) ?? 0) + cost)
        }
      }
      if (page.tier) continue
      if (page.slot == null) reserve(page)
      if (page.pattern) reserve(page.pattern)
      draws++
    }
    if (input.lettering.length || pages.some(page => !page.attributes))
      lit.push(layers[i].field ?? layers[i].bounds.map((n, i) => i < 3 ? Math.floor(n) : Math.ceil(n)))
    if (input.lettering.length) {
      programs.add('glyphs')
      draws++
    }
    reserve(input.survey)
    reserve(input.atlas)
    const manifest = encodeManifest({ ...input, fixtures, pages })
    memory += manifest.memory
    detail.push(input.id)
    parts.push(manifest.body)
  }
  const raw = packet(parts, buffers)
  const data = parts.length ? gzipSync(raw) : null
  const url = data ? save(packets, 'tile', data) : undefined
  const hold = Math.max(...layers.map(layer => layer.hold ?? 1))
  const tile = { key, clip, bounds, hold: hold > 1 ? hold : undefined, layers: layers.map(l => l.id), type: 'tile', sheets, onlyGround, light, url, bytes: data?.length ?? 0,
    detail: parts.length && parts.length !== layers.length ? detail : undefined,
    lit: lit.length ? lit : undefined,
    roofs: roofs.length ? roofs : undefined, resident: resident.length ? resident : undefined, blocks: blocks.length ? blocks : undefined,
    shadowRanges: ranges.size ? [...ranges] : undefined,
    memory, baseMemory: memory + base, draws, extras: extras || undefined, shadows, decks: walks.length ? walks : undefined,
    rowLights: rowLights.length ? rowLights : undefined, trees: trees.length ? trees : undefined,
    margins: margins.length ? margins : undefined, land: land.length ? land : undefined, shared: shared.length ? shared : undefined }
  return { tile, shapes, packets, programs: [...programs] }
}

export function collect(write, records, results) {
  const sent = new Set(), programs = new Set()
  for (const { packets } of [...records, ...results]) {
    for (const [key, bytes] of packets) {
      if (!sent.has(key)) write(key, bytes)
      sent.add(key)
    }
  }
  for (const result of results) for (const name of result.programs) programs.add(name)
  const lamps = lampsInWorld(records)
  const sites = records.map(({ site }) => {
    if (!site.bounds) return site
    const lit = receivers(site, site.bounds, lamps)
    if (!lit.length) return site
    let low = Infinity, high = -Infinity
    for (const [[, y]] of lit) {
      low = Math.min(low, Math.fround(y))
      high = Math.max(high, Math.fround(y))
    }
    return { ...site, lampHeights: [low, high] }
  })
  const locate = parcels(sites)
  const tiles = results.map(({ tile }) => {
    if (!tile.blocks) return tile
    const blocks = []
    for (const block of tile.blocks) {
      const { path, shadowOnly } = block
      const mean = axis => path.reduce((total, point) => total + point[axis], 0) / path.length
      const owner = shadowOnly ? undefined : locate(mean(0), mean(1))
      if (!owner?.replaced) blocks.push(owner ? { ...block, edge: owner.id } : block)
    }
    return { ...tile, blocks: blocks.length ? blocks : undefined }
  })
  return { finishes, sites, distant: distancePages(write, results), tiles, programs: [...programs] }
}
