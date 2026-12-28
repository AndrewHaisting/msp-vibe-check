import { brushes, left, top, width } from '../geography/path-light.js'

export function paintPaths(marks, side, cell) {
  const brush = brushes((u, v, channel, value) => {
    const tile = at(u + left + .5, v + top + .5)
    const levels = tile.levels ??= new Map()
    const index = 2 * (v * width + u) + channel
    levels.set(index, Math.min(255, (levels.get(index) ?? 0) + value))
  })
  function at(x, z) {
    return cell(Math.floor(x / side), Math.floor(z / side))
  }
  for (const mark of marks) {
    const [, kind, ...args] = mark
    if (kind === 'shade') brush.dab(...args)
    else if (kind === 'pool') brush.pool(...args)
    else {
      const tile = at(args[0], args[1])
      tile.marks ??= []
      tile.marks.push(mark)
    }
  }
}

export function patch(layers) {
  let x = Infinity, y = Infinity, u = -Infinity, v = -Infinity
  for (const { levels } of layers) {
    if (!levels) continue
    for (const index of levels.keys()) {
      const col = (index >> 1) % width, row = Math.floor(index / (2 * width))
      x = Math.min(x, col)
      y = Math.min(y, row)
      u = Math.max(u, col + 1)
      v = Math.max(v, row + 1)
    }
  }
  if (!Number.isFinite(x)) return
  const data = new Uint8Array(2 * (u - x) * (v - y))
  for (const { levels } of layers) {
    if (!levels) continue
    for (const [index, level] of levels) {
      const offset = 2 * ((Math.floor(index / (2 * width)) - y) * (u - x) - x) + index % (width * 2)
      data[offset] = Math.min(255, data[offset] + level)
    }
  }
  return { area: [x, y, u, v], data }
}
