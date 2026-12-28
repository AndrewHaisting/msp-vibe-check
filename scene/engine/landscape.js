import { parcels } from './coverage.js'
import { margins } from '../geography/margins.js'

export function plantingPlan({ tiles, sites }, markStrip) {
  const paved = parcels(sites.filter(site => site.vergeCut).map(site => ({
    ...site, coverage: site.vergeCut, surround: undefined,
  })))
  const order = new Map(sites.map(({ id, plantingOrder = Infinity }) => [id, plantingOrder]))
  const gardens = [], plantings = [], grasses = [], spans = []
  for (const tile of tiles) {
    for (const [site, source, ...series] of tile.margins ?? []) {
      const owner = { site, source, tile: tile.key }
      for (let i = 0; i < series.length; i += 2) {
        for (let j = series[i]; j < series[i + 1]; j++) spans[j] = owner
      }
    }
    for (const [site, entries] of tile.land ?? []) for (const [sequence, kind, ...data] of entries) {
      if (kind === 'clear') {
        markStrip({ x: data[0], z: data[1] }, { x: data[2], z: data[3] }, data[4])
        continue
      }
      const source = data.pop()
      const owner = { site, source, tile: tile.key, sequence }
      if (kind === 'garden') gardens.push({ data, owner })
      if (kind === 'tree') plantings.push({ data, owner })
      if (kind === 'grass') grasses.push({ data, owner })
    }
  }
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
  return { gardens, plantings, grasses, paved, borders }
}
