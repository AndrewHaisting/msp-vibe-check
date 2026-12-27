import { GLOW } from '../library/finishes.js'
import { stride } from './soup.js'

const facingShare = .3
const linear = byte => (byte / 255) ** 2

function eachGlow({ position, traits, index, corners = index.length }, visit) {
  for (let i = 0; i < corners; i += 3) {
    const t = index[i] * stride
    if (traits[t + 8] !== GLOW) continue
    const [a, b, c] = [index[i] * 3, index[i + 1] * 3, index[i + 2] * 3]
    const u = [0, 1, 2].map(k => position[b + k] - position[a + k]), v = [0, 1, 2].map(k => position[c + k] - position[a + k])
    const area = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 2
    const power = area * facingShare * traits[t + 11] / 100 * 12
    visit([0, 1, 2].map(k => (position[a + k] + position[b + k] + position[c + k]) / 3), [4, 5, 6].map(k => linear(traits[t + k]) * power), area, i)
  }
}

function cluster(points, cell) {
  const groups = new Map()
  for (const { at, energy, area } of points) {
    const key = at.map(v => Math.floor(v / cell)).join()
    const weight = energy[0] + energy[1] + energy[2] + 1e-9
    let g = groups.get(key)
    if (!g) groups.set(key, g = { at: [0, 0, 0], energy: [0, 0, 0], area: 0, weight: 0 })
    g.weight += weight
    g.area += area
    for (let k = 0; k < 3; k++) {
      g.at[k] += (at[k] - g.at[k]) * weight / g.weight
      g.energy[k] += energy[k]
    }
  }
  return [...groups.values()]
}

export function distill(content, cell) {
  const points = content.sparks.slice(), dropped = new Set()
  eachGlow(content, (at, energy, area, corner) => {
    dropped.add(corner)
    points.push({ at, energy, area })
  })
  const index = dropped.size ? content.index.filter((_, i) => !dropped.has(i - i % 3)) : content.index
  return { ...content, index, sparks: cluster(points, cell).map(({ at, energy, area }) => ({ at, energy, area })) }
}

export function radiate(soup, lamps, { cell = 1.6, faintest = .02 } = {}) {
  const points = []
  eachGlow(soup, (at, energy, area) => points.push({ at, energy, area }))
  for (const { at, energy } of cluster(points, cell)) {
    const light = energy.map(v => v / Math.PI), peak = Math.max(...light)
    if (peak < faintest) continue
    lamps.push({ spot: at, light, reach: Math.min(16, Math.max(1.5, Math.sqrt(peak / .012))), aim: [0, -1, 0], spread: -2, along: [0, 0, 0] })
  }
}

export function sparkBlock(sparks) {
  const data = new Float32Array(sparks.length * 7)
  sparks.forEach(({ at, energy, area }, i) => data.set([...at, Math.sqrt(area * facingShare), ...energy], i * 7))
  return data
}
