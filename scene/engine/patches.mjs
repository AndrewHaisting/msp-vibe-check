import { brushes, left, top, width } from '../geography/path-light.js'

export function paintPaths(marks, side, cell) {
  function at(x, z) {
    return cell(Math.floor(x / side), Math.floor(z / side))
  }
  let stroke
  const brush = brushes((u, v) => {
    const tile = at(u + left + .5, v + top + .5)
    const pixels = tile.pixels ??= new Set()
    pixels.add(v * width + u)
    const light = tile.light ??= { area: [u, v, u + 1, v + 1], strokes: [] }
    const { area, strokes } = light
    area[0] = Math.min(area[0], u)
    area[1] = Math.min(area[1], v)
    area[2] = Math.max(area[2], u + 1)
    area[3] = Math.max(area[3], v + 1)
    if (strokes.at(-1) !== stroke) strokes.push(stroke)
  })
  for (const mark of marks) {
    const [, kind, ...args] = mark
    if (kind === 'shade' || kind === 'pool') {
      stroke = [Number(kind === 'pool'), ...args]
      if (kind === 'shade') brush.dab(...args)
      else brush.pool(...args)
    } else if (kind === 'margin') {
      const [x, z, index, a, b, u, v, r, source] = args
      const tile = at(x, z)
      const spans = tile.margins ??= []
      if (spans.at(-1)?.[0] !== source) spans.push([source])
      const span = spans.at(-1)
      if (span.at(-1) === index) span[span.length - 1]++
      else span.push(index, index + 1)
      const bounds = tile.borders ??= []
      bounds.push([Math.min(a, u) - r, Math.min(b, v) - r, Math.max(a, u) + r, Math.max(b, v) + r])
    } else {
      const tile = at(args[0], args[1])
      tile.marks ??= []
      tile.marks.push(mark)
    }
  }
}

export function patch(layers) {
  const light = layers.map(layer => layer.light).filter(Boolean)
  if (!light.length) return
  const area = light[0].area.map((_, i) => (i < 2 ? Math.min : Math.max)(...light.map(p => p.area[i])))
  return { area, strokes: light.flatMap(p => p.strokes) }
}
