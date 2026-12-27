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

function standingIn(node) {
  let at = node.parent
  while (at && !at.tile) at = at.parent
  return at ? at.error : 1e6
}

const patient = 4, forgiving = 1500

export function choose(root, { eye, scale, tolerance, inView, frame, want, open, rough = Infinity }) {
  const drawn = []
  const [x, y, z] = eye
  let missing = 0, blur = 0

  function need(node, urgency) {
    node.used = frame
    if (!node.tile) want(node, urgency)
  }

  function cover(node, awaited = false) {
    const distance = Math.max(.25, gap(node, x, y, z))
    const seen = inView(node)
    const pixels = node.error * scale / distance / (seen ? 1 : 5)
    const shown = node.tile ? 0 : standingIn(node) * scale / distance
    const ranked = awaited ? Math.min(patient, shown * .01) : shown
    const urgency = seen ? ranked : Math.min(patient, ranked * .04)
    const leeway = 1 + distance / forgiving
    const opening = seen && !awaited && pixels <= rough * leeway && shown > rough * leeway
    const refine = pixels > tolerance && (node.children || node.page)
    const start = drawn.length
    if (refine) {
      if (!node.children) {
        open(node, pixels)
        if (seen) blur = Math.max(blur, (node.tile ? pixels : shown) / leeway)
      }
      if (opening) need(node, urgency)
      else if (!node.parent || node.depth % skeleton === 0 || !node.children) need(node, Math.min(patient, urgency))
      if (node.children) {
        let whole = true
        for (const child of node.children) if (!cover(child, awaited || opening)) whole = false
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
      return !seen
    }
    need(node, urgency)
    if (node.tile) {
      drawn.push(node)
      return true
    }
    if (seen) {
      missing++
      blur = Math.max(blur, shown / leeway)
    }
    if (node.children && node.children.every(resident)) {
      for (const child of node.children) gather(child)
      return true
    }
    return !seen
  }

  const resident = node => Boolean(node.tile) || Boolean(node.children?.every(resident))
  function gather(node) {
    node.used = frame
    if (node.tile) drawn.push(node)
    else node.children.forEach(gather)
  }

  cover(root)
  return { drawn, missing, blur }
}
