const bin = value => Math.floor(value / 32)
const key = (x, z) => bin(x) * 65536 + bin(z)

export function floorGrid(tolerance = .00002) {
  const levels = new Map()

  function triangle([x, y, z], [r, s, t], [a, b, c], opening, clip, entries) {
    const dx = r - x, dz = t - z, ex = a - x, ez = c - z
    const area = dx * ez - dz * ex
    if (Math.abs(area) < 1e-7) return
    const face = { x, y, z, dx: dx / area, dz: dz / area, ex: ex / area, ez: ez / area, dy: s - y, ey: b - y, opening, clip }
    const left = Math.max(Math.min(x, r, a), clip?.[0] ?? -Infinity)
    const right = Math.min(Math.max(x, r, a), clip?.[2] ?? Infinity)
    const top = Math.max(Math.min(z, t, c), clip?.[1] ?? -Infinity)
    const bottom = Math.min(Math.max(z, t, c), clip?.[3] ?? Infinity)
    for (let i = bin(left); i <= bin(right); i++) for (let j = bin(top); j <= bin(bottom); j++) {
      const k = i * 65536 + j
      if (!levels.has(k)) levels.set(k, new Set())
      levels.get(k).add(face)
      entries.push([k, face])
    }
  }

  function add(rows, opening = false, clip) {
    const entries = []
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = rows[i - 1], [p, q] = rows[i]
      triangle(a, b, p, opening, clip, entries)
      triangle(p, q, b, opening, clip, entries)
    }
    return () => {
      for (const [k, face] of entries) {
        const cell = levels.get(k)
        if (cell?.delete(face) && !cell.size) levels.delete(k)
      }
    }
  }

  function height(x, z, limit, cut) {
    const cell = levels.get(key(x, z))
    let h = -Infinity
    if (cut) cut.bottom = Infinity
    if (cell) for (const t of cell) {
      const box = t.clip
      if (box && (x < box[0] || z < box[1] || x >= box[2] || z >= box[3])) continue
      const dx = x - t.x, dz = z - t.z
      const u = dx * t.ez - dz * t.ex
      if (u < -tolerance || u > 1 + tolerance) continue
      const v = dz * t.dx - dx * t.dz
      if (v < -tolerance || u + v > 1 + tolerance) continue
      const f = t.y + t.dy * u + t.ey * v
      if (f > h && f < limit) h = f
      if (t.opening && cut) cut.bottom = Math.min(cut.bottom, f)
    }
    return h
  }

  return { add, height, clear: () => levels.clear(), near: (x, z) => levels.has(key(x, z)), get size() { return levels.size } }
}

const decks = floorGrid()
const survey = floorGrid()
const trails = floorGrid()
const solid = floorGrid(1e-11)
const passages = new Map()
export const embankment = (x, z) => solid.height(x, z, Infinity)

function clearSurvey() {
  survey.clear()
  trails.clear()
  solid.clear()
  passages.clear()
}

export function surveyDecks(tiles) {
  clearSurvey()
  for (const { decks } of tiles) for (const deck of decks ?? []) {
    if (deck.walkOnly) trails.add(deck.rows)
    else if (deck.solid) solid.add(deck.rows)
    else if (deck.above !== undefined) {
      if (!passages.has(deck.above)) passages.set(deck.above, floorGrid(1e-11))
      passages.get(deck.above).add(deck.rows)
    } else survey.add(deck)
  }
}
export const deckFloor = rows => decks.add(rows)
export function clearFloors() {
  decks.clear()
  clearSurvey()
}
export const closeDeck = (x, z, y) => Math.max(decks.height(x, z, y + .68), survey.height(x, z, y + .68))

export const walkingDeck = (x, z, y) => Math.max(closeDeck(x, z, y), trails.height(x, z, y + .68))

export function crossingHeight(x, z, y) {
  let height = walkingDeck(x, z, y)
  for (const [above, grid] of passages) if (y >= above) height = Math.max(height, grid.height(x, z, Infinity))
  return height
}

export function walkways(ground) {
  const grid = floorGrid()
  const cut = {}
  function mount(walks, { frame, inverse, clip }) {
    const m = frame.elements
    const world = (x, y, z) => [m[0] * x + m[8] * z + m[12], y, m[2] * x + m[10] * z + m[14]]
    const release = []
    for (const { bounds, levels, opening } of walks) {
      const [x, z, u, v] = bounds
      release.push(grid.add([
        [world(x, levels[0], z), world(u, levels[1], z)],
        [world(x, levels[2], v), world(u, levels[3], v)],
      ], opening, clip))
      if (opening && ground) release.push(ground.cut(bounds, inverse, clip))
    }
    const leave = () => release.forEach(remove => remove())
    leave.show = opacity => release.forEach(remove => remove.show?.(opacity))
    return leave
  }
  function support(x, z, above, outdoor) {
    const floor = grid.height(x, z, above + .36, cut)
    if (cut.bottom !== Infinity) return Math.max(floor, cut.bottom)
    return Math.max(floor, outdoor)
  }
  function near(x, z) {
    return survey.near(x, z) || trails.near(x, z) || decks.near(x, z) ||
      (grid.size > 0 && (grid.near(x, z) || ground?.height(x, z) !== undefined))
  }
  return { mount, near, support }
}
