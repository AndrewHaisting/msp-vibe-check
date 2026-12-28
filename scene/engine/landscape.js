import { parcels } from './coverage.js'
import { margins } from '../geography/margins.js'

export function plantingPlan({ tiles, sites }, markStrip) {
  const paved = parcels(sites.filter(site => site.vergeCut).map(site => ({
    ...site, coverage: site.vergeCut, surround: undefined,
  })))
  const order = new Map(sites.map(({ id, plantingOrder = Infinity }) => [id, plantingOrder]))
  const gardens = [], plantings = [], grasses = [], spans = []
  const stands = [], fitted = [], crowns = [], bridges = []
  for (const tile of tiles) {
    for (const [site, source, ...series] of tile.margins ?? []) {
      const owner = { site, source, tile: tile.key }
      for (let i = 0; i < series.length; i += 2) {
        for (let j = series[i]; j < series[i + 1]; j++) spans[j] = owner
      }
    }
    for (const [site, entries] of tile.land ?? []) for (const [sequence, kind, ...data] of entries) {
      if (kind === 'span') {
        const [x, z, dx, dz, width, height] = data
        bridges.push({ x, z, dx, dz, width, height })
        continue
      }
      if (kind === 'clear') {
        markStrip({ x: data[0], z: data[1] }, { x: data[2], z: data[3] }, data[4])
        continue
      }
      const source = data.pop()
      const owner = { site, source, tile: tile.key, clip: tile.clip, sequence }
      if (kind === 'stand') stands.push({ data, owner })
      if (kind === 'branches') fitted.push({ data, owner })
      if (kind === 'crown') crowns.push({ data, owner })
      if (kind === 'garden') gardens.push({ data, owner })
      if (kind === 'tree') plantings.push({ data, owner })
      if (kind === 'grass') grasses.push({ data, owner })
    }
  }
  stands.sort((a, b) => a.data[5] - b.data[5])
  crowns.sort((a, b) => a.data[3] - b.data[3])
  fitted.sort((a, b) => a.data[3] - b.data[3])
  for (const group of [gardens, plantings, grasses])
    group.sort(({ owner: a }, { owner: b }) => order.get(a.site) - order.get(b.site) ||
      a.site.localeCompare(b.site) || a.sequence - b.sequence)
  function borders(visit) {
    if (!spans.length) return
    margins((index, a, b, half, flowers) => {
      const owner = spans[index]
      if (owner) visit(a, b, half, flowers, owner)
    })
  }
  return { gardens, plantings, grasses, paved, borders, crowns, stands, fitted, bridges }
}
