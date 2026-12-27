const grain = 10
const sides = [0, 1, 2]

export function fold(nodes) {
  const page = { tiles: [], pages: [], kinds: [], sizes: [], errors: [], low: [], high: [] }
  const add = (node, floor, ceiling) => {
    const low = node.low.map(v => Math.floor(v * grain)), high = node.high.map(v => Math.ceil(v * grain))
    page.tiles.push(node.file.split('.')[0])
    page.sizes.push(Math.ceil(node.bytes / 1000))
    page.errors.push(node.error && Number(node.error.toPrecision(3)))
    page.low.push(...sides.map(k => low[k] - floor[k]))
    page.high.push(...sides.map(k => ceiling[k] - high[k]))
    page.kinds.push(node.page ? -1 : node.children?.length ?? 0)
    if (node.page) page.pages.push(node.page.split('.')[0])
    node.children?.forEach(child => add(child, low, high))
  }
  nodes.forEach(node => add(node, [0, 0, 0], [0, 0, 0]))
  return page
}

export function unfold({ tiles, pages, kinds, sizes, errors, low, high }) {
  let at = 0, turned = 0
  const read = (floor, ceiling) => {
    const i = at++, kind = kinds[i]
    const from = sides.map(k => floor[k] + low[i * 3 + k]), to = sides.map(k => ceiling[k] - high[i * 3 + k])
    const node = { file: tiles[i] + '.tile', bytes: sizes[i] * 1000, error: errors[i], low: from.map(v => v / grain), high: to.map(v => v / grain) }
    if (kind < 0) node.page = pages[turned++] + '.json'
    else if (kind) node.children = Array.from({ length: kind }, () => read(from, to))
    return node
  }
  const nodes = []
  while (at < tiles.length) nodes.push(read([0, 0, 0], [0, 0, 0]))
  return nodes
}
