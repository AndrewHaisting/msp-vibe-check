function parcel({ id, origin, heading }, [x, z, u, v]) {
  const c = Math.cos(heading), s = Math.sin(heading)
  return {
    id, x: origin[0] + (c * (x + u) + s * (z + v)) / 2,
    z: origin[1] + (c * (z + v) - s * (x + u)) / 2,
    axes: [[c, -s, (u - x) / 2], [s, c, (v - z) / 2]],
  }
}

function separate(a, b) {
  const dx = a.x - b.x, dz = a.z - b.z
  return a.axes.some(([u, v, width]) => {
    const reach = b.axes.reduce((w, [x, z, half]) => w + half * Math.abs(u * x + v * z), width)
    return Math.abs(u * dx + v * dz) >= reach - 1e-7
  })
}

export function checkGround(sites) {
  const owners = []
  for (const site of sites) {
    const survey = site.surround ?? site.coverage
    const areas = site.graded ? [survey] : []
    for (const rect of areas.concat(site.openings ?? [], site.claims ?? [])) {
      if (!Array.isArray(rect) || rect.length !== 4 || !rect.every(Number.isFinite) ||
          rect[0] >= rect[2] || rect[1] >= rect[3]) throw Error('Invalid ground parcel in ' + site.id)
      const shape = parcel(site, rect)
      for (const other of owners) {
        if (other.id === site.id || separate(shape, other) || separate(other, shape)) continue
        throw Error('Ground ownership overlaps between ' + other.id + ' and ' + site.id)
      }
      owners.push(shape)
    }
  }
}

export function walkSurface(bounds, elevation, { opening = false } = {}) {
  const levels = Array.isArray(elevation) ? elevation : Array(4).fill(elevation)
  if (bounds?.length !== 4 || levels.length !== 4 || ![...bounds, ...levels].every(Number.isFinite) ||
      bounds[0] >= bounds[2] || bounds[1] >= bounds[3] || typeof opening !== 'boolean')
    throw Error('Expected floor bounds and one elevation or four corner elevations')
  return { bounds, levels, opening }
}

export function openings(walks = [], site, ground) {
  const holes = []
  for (const { bounds, levels, opening } of walks) {
    if (opening) {
      holes.push(bounds)
      continue
    }
    const [x, z, u, v] = bounds
    for (const i of [0, 1, 2, 3]) {
      const px = i % 2 ? u : x, pz = i > 1 ? v : z
      if (levels[i] < (ground ? ground(px, pz) : site.floor) - .01)
        throw Error('Below-ground floor needs an opening in ' + site.id)
    }
  }
  return holes.length ? holes : undefined
}
