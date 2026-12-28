import { BARK, BLADE, LEAF, PETAL, STONE } from './finishes.js'
import { stride, tone } from '../compile/soup.js'

export const random = seed => () => {
  seed = seed + 0x6d2b79f5 | 0
  let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
  return ((t ^ t >>> 14) >>> 0) / 4294967296
}

const unit = v => { const l = Math.hypot(...v) || 1; return v.map(n => n / l) }
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const plain = tone(0xffffff)
const thinning = [1, .3, .1, .03, .0085]

const habits = {
  oval: { stems: 1, trunk: .2, lean: .74, rise: .68, skirt: .45, branches: 5, forks: 3, depth: 3, reach: .34, spray: .066, droop: .02, seat: .55 },
  spreading: { stems: 1, trunk: .15, lean: .95, rise: .62, branches: 6, forks: 3, depth: 3, reach: .37, spray: .064, droop: -.05, seat: .46, skirt: .72 },
  vase: { stems: 1, trunk: .3, lean: .6, rise: .95, branches: 5, forks: 3, depth: 3, reach: .36, spray: .065, droop: -.16, seat: .6 },
  multistem: { stems: 4, trunk: .24, lean: .34, rise: .85, branches: 3, forks: 3, depth: 2, reach: .3, spray: .082, droop: .03, seat: .5 },
  shrub: { stems: 6, trunk: .16, lean: .7, rise: .5, branches: 3, forks: 2, depth: 1, reach: .4, spray: .15, droop: 0, seat: .4 },
}

function limbs(habit, roll) {
  const branches = [], tips = []
  function limb(from, direction, length, radius, depth) {
    const steps = depth ? 3 : 4, path = [from]
    let at = from, d = unit(direction)
    for (let i = 0; i < steps; i++) {
      d = unit([d[0] + (roll() - .5) * .34, d[1] + (depth ? habit.droop : .03), d[2] + (roll() - .5) * .34])
      at = at.map((v, k) => v + d[k] * length / steps)
      path.push(at)
      if (depth >= habit.depth - 1 && i) tips.push([at, d])
    }
    branches.push({ path, radius, depth })
    if (depth >= habit.depth) return
    const count = depth ? habit.forks : habit.branches, turn = roll() * 6.283
    for (let i = 0; i < count; i++) {
      const a = turn + (i + roll() * .5) / count * 6.283
      const origin = path[path.length - 1 - (i % (depth ? 2 : 2))]
      const lean = habit.lean * (.7 + roll() * .6)
      limb(origin, [Math.cos(a) * lean + d[0] * .4, habit.rise * (.6 + roll() * .7), Math.sin(a) * lean + d[2] * .4], length * (.62 + roll() * .2), radius * .52, depth + 1)
    }
    if (depth === 0 && habit.stems === 1) limb(path.at(-1), [d[0], 1, d[2]], length * .8, radius * .6, 1)
  }
  for (let i = 0; i < habit.stems; i++) {
    const a = i * 2.4 + roll(), out = habit.stems > 1 ? .012 : 0
    limb([Math.cos(a) * out, -.02, Math.sin(a) * out], habit.stems > 1 ? [Math.cos(a) * .35, 1, Math.sin(a) * .35] : [0, 1, 0], habit.trunk, .021 / Math.sqrt(habit.stems), 0)
  }
  return { branches, tips }
}

function fitted({ branches, tips }, habit) {
  let top = 0, wide = 0
  for (const [p] of tips) { top = Math.max(top, p[1]); wide = Math.max(wide, Math.hypot(p[0], p[2])) }
  const up = (1 - habit.spray * .6) / top, out = (habit.reach - habit.spray * .3) / wide
  const fit = p => [p[0] * out, p[1] * up, p[2] * out]
  return { branches: branches.map(b => ({ ...b, path: b.path.map(fit) })), tips: tips.map(([p, d]) => [fit(p), d]) }
}

function spray(soup, base, axis, size, roll, center, tile, seed, finish = LEAF) {
  const side = unit(cross(axis, [roll() - .5, roll() - .5, roll() - .5]))
  const lift = unit(cross(side, axis))
  const crown = unit([base[0] - center[0], (base[1] - center[1]) * 1.1 + .06, base[2] - center[2]])
  const shade = Math.min(1, Math.hypot(base[0] - center[0], (base[1] - center[1]) * .8, base[2] - center[2]) / .34)
  const flutter = [roll() - .5, roll() * .9 - .35, roll() - .5]
  const n = unit(crown.map((c, k) => c + flutter[k] * 1.25 + lift[k] * .35))
  const reach = Math.min(1, size * 1.08), middle = base.map((c, k) => c + axis[k] * .42 * size)
  const corners = [[-.5, 0], [.5, 0], [.5, 1], [-.5, 1]].map(([u, v], corner) => {
    const bow = (v ? .16 : 0) * size
    const offset = axis.map((a, k) => side[k] * u * size + a * (v - .5) * size + lift[k] * bow)
    const at = soup.vertex(middle, n, offset.map(o => 127.5 + 127 * o / reach), finish, seed, tile << 2 | corner, Math.round(60 + 195 * shade))
    soup.traits[at * stride + 3] = Math.round(255 * reach)
    return at
  })
  soup.join(corners[0], corners[1], corners[2])
  soup.join(corners[0], corners[2], corners[3])
}

function woody(kind) {
  const habit = habits[kind]
  return (make, soup, seed, share, order) => {
    const roll = random(seed)
    const { branches, tips } = fitted(limbs(habit, roll), habit)
    for (const { path, radius, depth } of branches) {
      if (depth > 3 - order) continue
      const line = order > 1 ? [path[0], path.at(-1)] : path
      make.tube(BARK, line, t => radius * (1 - t * .5), 0xffffff, [7, 5, 4, 3, 3][Math.min(4, order + (depth > 1 ? 1 : 0))], seed & 255)
    }
    const center = [0, habit.seat, 0]
    const total = Math.round((kind === 'shrub' ? 420 : kind === 'multistem' ? 900 : 2300))
    const kept = Math.max(6, Math.round(total * share)), scale = Math.sqrt(total / kept) ** .92
    const pick = random(seed + 77)
    for (let i = 0; i < kept; i++) {
      const [p, d] = tips[Math.floor(pick() * tips.length)]
      const a = pick() * 6.283, out = unit([Math.cos(a) + d[0], pick() * 1.7 - .85 + d[1] * .4, Math.sin(a) + d[2]])
      const hang = pick() < .5 ? pick() * (habit.skirt ?? 0) * Math.min(1, Math.hypot(p[0], p[2]) / .3) : 0
      const size = habit.spray * (.72 + pick() * .56) * scale
      const inset = Math.min(.8, scale * .09)
      const base = p.map((v, k) => v + (center[k] - v) * inset + (pick() - .5) * habit.spray * .5 - out[k] * size * .3 - (k === 1 ? hang * Math.max(0, p[1] - .12) : 0))
      spray(soup, base, out, size, pick, center, Math.floor(pick() * 16), Math.floor(pick() * 255))
    }
  }
}

function blade(soup, x, z, angle, lean, height, width, seed, y = 0, finish = BLADE) {
  const c = Math.cos(angle), s = Math.sin(angle), w = width / 2
  const n = unit([c * .5, .8, s * .5])
  const rows = [[0, 0, 1], [lean * .3, .62, .8], [lean, 1, 0]].map(([out, up, wide]) => [-1, 1].map(sideways =>
    soup.vertex([x + c * out * height - s * w * wide * sideways, y + up * height, z + s * out * height + c * w * wide * sideways], n, plain, finish, seed, 0, Math.round(90 + up * 165))))
  soup.join(rows[0][0], rows[0][1], rows[1][1])
  soup.join(rows[0][0], rows[1][1], rows[1][0])
  soup.join(rows[1][0], rows[1][1], rows[2][0])
}

function grass(make, soup, seed, share) {
  const roll = random(seed), total = 34, kept = Math.max(3, Math.round(total * share)), scale = (total / kept) ** .8
  for (let i = 0; i < kept; i++) {
    const a = roll() * 6.283, r = roll() * .16
    blade(soup, Math.cos(a) * r, Math.sin(a) * r, a, .2 + roll() * .5, .65 + roll() * .35, .016 * scale, Math.floor(roll() * 255))
  }
}

function daisy(make, soup, seed, share, order) {
  const roll = random(seed)
  const leaves = Math.max(3, Math.round(16 * share)), heads = order > 2 ? 2 : 4
  for (let i = 0; i < leaves; i++) blade(soup, 0, 0, roll() * 6.283, .5 + roll() * .5, .32 + roll() * .22, .035 * (16 / leaves) ** .6, Math.floor(roll() * 255))
  for (let i = 0; i < heads; i++) {
    const spot = random(seed * 31 + i), a = i * 2.4 + spot(), out = .06 + spot() * .16, top = .78 + spot() * .2
    const x = Math.cos(a) * out, z = Math.sin(a) * out
    if (order < 3) make.tube(BLADE, [[x * .1, 0, z * .1], [x * .6, top * .55, z * .6], [x, top, z]], .006, 0xffffff, 3 + (order ? 0 : 2), 40, 0, 160)
    const petals = [13, 9, 6, 4, 3][order], length = .1, width = [.034, .05, .08, .13, .18][order]
    for (let k = 0; k < petals; k++) {
      const b = k / petals * 6.283 + roll() * .1, c = Math.cos(b), s = Math.sin(b), droop = -.018 - roll() * .02
      const n = unit([c * .2, 1, s * .2])
      const at = (u, v, y) => [x + c * u - s * v, top + y, z + s * u + c * v]
      const ids = [at(.02, -width * .3, 0), at(.02, width * .3, 0), at(length * .75, width * .5, droop * .5), at(length, 0, droop), at(length * .75, -width * .5, droop * .5)].map(p => soup.vertex(p, n, plain, PETAL, Math.floor(roll() * 255), 0, 230))
      for (let j = 2; j < 5; j++) soup.join(ids[0], ids[j - 1], ids[j])
    }
    if (order < 3) make.ball(PETAL, x, top + .008, z, .028, 0xffffff, 9, 1)
    else make.disk(PETAL, [x, top + .02, z], .03, 0xffffff, 4, 9, 1, 1)
  }
}

function rock(make, soup, seed, share, order) {
  const roll = random(seed), sides = [7, 6, 5, 4, 3][order]
  const rings = [[-.25, .92], [.3, 1], [.78, .7]].slice(order > 2 ? 1 : 0).map(([y, r]) => Array.from({ length: sides }, (_, i) => {
    const a = (i + (roll() - .5) * .5) / sides * 6.283, w = r * (.42 + roll() * .16)
    return [Math.cos(a) * w, y + (roll() - .5) * .16, Math.sin(a) * w]
  }))
  const facet = points => {
    const [p, q, r] = points, n = unit(cross(q.map((v, k) => v - p[k]), r.map((v, k) => v - p[k])))
    const ids = points.map(v => soup.vertex(v, n, plain, STONE, Math.floor(roll() * 255), 0, 0))
    for (let i = 2; i < ids.length; i++) soup.join(ids[0], ids[i - 1], ids[i])
  }
  for (let r = 1; r < rings.length; r++) for (let i = 0; i < sides; i++) facet([rings[r - 1][i], rings[r][i], rings[r][(i + 1) % sides], rings[r - 1][(i + 1) % sides]])
  facet(rings.at(-1).slice().reverse())
}

export const models = {
  rock: { variants: 4, grow: rock },
  oval: { variants: 3, grow: woody('oval') },
  spreading: { variants: 3, grow: woody('spreading') },
  vase: { variants: 2, grow: woody('vase') },
  multistem: { variants: 2, grow: woody('multistem') },
  shrub: { variants: 3, grow: woody('shrub') },
  grass: { variants: 3, grow: grass },
  daisy: { variants: 3, grow: daisy },
}
export { thinning }
