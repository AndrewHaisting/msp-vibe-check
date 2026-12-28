import { batches, meshPages } from './primitives.mjs'
import { emptyBox, extend } from './measure.mjs'
import { frame } from './grid.mjs'
import { encodeManifest } from './manifest.js'
import { packet } from './packet.js'

function project({ layout, data, index, sources, ends }, site) {
  const { world } = frame(site)
  const bounds = emptyBox()
  for (let i = 0; i < data.length; i += layout.stride) {
    const [x, z] = world(data[i], data[i + 2])
    data[i] = x
    data[i + 2] = z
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
  const rows = []
  for (const [i, input] of inputs.entries()) {
    if (!input.meshes?.some(row => row.layout.drape)) continue
    input.meshes = input.meshes.filter(row => {
      if (!row.layout.drape) return true
      if (row.layout.cast || row.layout.instance || row.layout.attributes.normal)
        throw Error('A draped surface needs positions and ground attributes')
      rows.push(project(row, layers[i]))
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
  const header = encodeManifest({ pages, placements: [], fixtures: [] })
  const raw = packet([header.body], buffers)
  const memory = pages.reduce((size, page) => size + page.memory, header.memory)
  const range = Math.max(...pages.map(page => page.range))
  return { type: 'drape', url: save(raw), memory, range, draws: pages.length }
}
