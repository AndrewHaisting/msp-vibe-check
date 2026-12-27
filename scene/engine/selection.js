export const skeleton = 3

export function prepare(node, depth = 0, parent) {
  node.depth = depth
  node.parent = parent
  node.used = -1
  node.children?.forEach(child => prepare(child, depth + 1, node))
  return node
}

export function gap(node, x, y, z) {
  const u = Math.max(node.low[0] - x, 0, x - node.high[0])
  const v = Math.max(node.low[1] - y, 0, y - node.high[1])
  const w = Math.max(node.low[2] - z, 0, z - node.high[2])
  return Math.sqrt(u * u + v * v + w * w)
}

export function choose(root, { eye, scale, tolerance, inView, frame, want, open }) {
  const drawn = []
  const [x, y, z] = eye
  let missing = 0

  function need(node, urgency) {
    node.used = frame
    if (!node.tile) want(node, urgency)
  }

  function cover(node) {
    const distance = Math.max(.25, gap(node, x, y, z))
    const seen = inView(node)
    const pixels = node.error * scale / distance / (seen ? 1 : 5)
    const urgency = (seen ? 4 : 1) * Math.min(1e6, (node.high[0] - node.low[0] + 1) * scale / (distance + 2))
    const refine = pixels > tolerance && (node.children || node.page)
    const start = drawn.length
    if (refine) {
      if (!node.children) open(node, urgency)
      if (node.depth % skeleton === 0 || !node.children) need(node, urgency * 40)
      if (node.children) {
        let whole = true
        for (const child of node.children) if (!cover(child)) whole = false
        if (whole) {
          node.used = frame
          return true
        }
      }
      drawn.length = start
      if (node.tile) {
        node.used = frame
        drawn.push(node)
        return true
      }
      return false
    }
    need(node, urgency)
    if (node.tile) {
      drawn.push(node)
      return true
    }
    if (seen) missing++
    if (node.children && node.children.every(resident)) {
      for (const child of node.children) gather(child)
      return true
    }
    return false
  }

  const resident = node => Boolean(node.tile) || Boolean(node.children?.every(resident))
  function gather(node) {
    node.used = frame
    if (node.tile) drawn.push(node)
    else node.children.forEach(gather)
  }

  cover(root)
  return { drawn, missing }
}
