import { createHash } from 'node:crypto'
import grades from './trail-grades.json' with { type: 'json' }
import network from '../scene/geography/network.json' with { type: 'json' }

export function sampleRoute(parts) {
  const points = []
  for (const { nodes, profile } of parts) {
    let s = 0, k = 1
    for (let j = 1; j < nodes.length; j++) {
      const [, x, y, z] = nodes[j - 1], [, u, v, w] = nodes[j]
      const length = Math.hypot(u - x, w - z)
      const count = Math.ceil(length)
      for (let i = 0; i < count; i++) {
        const t = (i + .5) / count
        let floor = y + (v - y) * t
        if (profile) {
          const station = s + length * t
          while (k < profile.length - 1 && profile[k][0] < station) k++
          const [a, low] = profile[k - 1], [b, high] = profile[k]
          floor = low + (high - low) * (station - a) / (b - a)
        }
        points.push([x + (u - x) * t, floor, z + (w - z) * t])
      }
      s += length
    }
  }
  return points
}

export async function walks(page) {
  const routes = { west: network.west, east: network.east }
  for (const { name, deck, west, east } of network.crossings) {
    const label = name + ' ' + deck.way
    routes[label] = [deck]
    routes[label + ' west'] = west
    routes[label + ' east'] = east
  }
  const data = {}
  for (const [label, parts] of Object.entries(routes)) {
    const points = sampleRoute(parts)
    const heights = await page.evaluate(points => {
      const { view, world } = window.riverBench
      const p = view.camera.position.clone(), last = p.clone()
      return points.map(([x, y, z]) => {
        p.set(x, y + .1, z)
        last.set(x, y + 1.64, z)
        world.constrain(p, last)
        return Math.round(p.y * 1000)
      })
    }, points)
    const digest = createHash('sha256').update(JSON.stringify(points)).digest('hex')
    data[label] = { digest, heights }
  }
  return data
}

export function compareWalks(base, next) {
  const changes = []
  for (const [label, route] of Object.entries(base)) {
    const current = next[label]
    if (current?.digest !== route.digest || current.heights.length !== route.heights.length) throw Error('Route changed at ' + label)
    const differences = route.heights.map((value, i) => current.heights[i] - value).filter(Boolean)
    if (differences.length) changes.push({ label, count: differences.length, min: Math.min(...differences), max: Math.max(...differences) })
  }
  return changes
}

export function withTrailDecks(routes) {
  const updated = { ...routes }
  for (const [name, stretches] of Object.entries(grades)) {
    const heights = routes[name].heights.slice()
    for (const [start, values] of stretches) {
      for (const [i, height] of values.entries()) {
        const k = start + i
        if (!Number.isInteger(height) || !(height > heights[k])) throw Error('Invalid trail elevation ' + name + ' ' + k)
        heights[k] = height
      }
    }
    updated[name] = { ...routes[name], heights }
  }
  return updated
}
