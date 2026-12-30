import { batches, meshPages } from './primitives.mjs'
import { emptyBox, extend, union } from './measure.mjs'
import { frame } from './grid.mjs'
import { encodeManifest } from './manifest.js'
import { packet } from './packet.js'

function project({ layout, data, index, sources, ends }, site) {
  const { c, s, world } = frame(site)
  const normal = layout.attributes.normal
  if (normal && (normal !== 3 || Object.keys(layout.attributes)[1] !== 'normal'))
    throw Error('Expected surface normals after positions')
  const bounds = emptyBox()
  for (let i = 0; i < data.length; i += layout.stride) {
    const [x, z] = world(data[i], data[i + 2])
    data[i] = x
    data[i + 2] = z
    if (normal && s) {
      const x = data[i + 3], z = data[i + 5]
      data[i + 3] = c * x + s * z
      data[i + 5] = c * z - s * x
    }
    extend(bounds, data[i], data[i + 1], data[i + 2])
  }
  return { layout, data, index, bounds, source: { id: site.id, sources, ends } }
}

function owners(page) {
  const groups = page.sources
  page.ends = []
  page.sources = []
  page.owners = []
  for (const group of groups) {
    const start = page.ends.at(-1) ?? 0
    for (const [i, source] of group.sources.entries()) {
      page.owners.push(group.id)
      page.sources.push(source)
      page.ends.push(start + group.ends[i])
    }
  }
}

export function groundSheets(inputs, layers, save) {
  const rows = [], projections = []
  for (const [i, input] of inputs.entries()) {
    if (!input.meshes?.some(row => row.layout.drape)) continue
    input.meshes = input.meshes.filter(row => {
      if (!row.layout.drape) return true
      if (row.layout.cast || row.layout.instance)
        throw Error('A draped surface needs positions and ground attributes')
      const { projection, ...layout } = row.layout
      if (projection) {
        const previous = projections.find(p => p.surface === layout.surface && p.row === projection.row)
        if (previous && previous.data !== projection.data) throw Error('Conflicting pavement projection')
        if (!previous) projections.push({ surface: layout.surface, ...projection })
      }
      rows.push(project({ ...row, layout }, layers[i]))
      return false
    })
  }
  if (!rows.length) return
  const buffers = []
  const pages = meshPages(batches(rows), bytes => buffers.push(bytes) - 1)
  for (const page of pages) {
    owners(page)
    page.slot = page.url
    delete page.url
  }
  const header = encodeManifest({ pages, projections: projections.length ? projections : undefined, placements: [], fixtures: [] })
  const raw = packet([header.body], buffers)
  const memory = pages.reduce((size, page) => size + page.memory, header.memory)
  const range = Math.max(...pages.map(page => page.range))
  const overlays = pages.filter(page => page.survey).length || undefined
  const bounds = rows.reduce((box, row) => union(box, row.bounds), emptyBox())
    .map((value, i) => i < 3 ? Math.floor(value) : Math.ceil(value))
  const reflected = pages.some(page => page.reflect) || undefined
  return { type: 'drape', reflected, bounds, ...save(raw), memory, range, draws: pages.length, overlays }
}
