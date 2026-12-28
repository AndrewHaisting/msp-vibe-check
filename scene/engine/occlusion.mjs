import { mason, WINDOW } from '../library/mason.js'
import { models } from '../library/models.mjs'
import { floorSize } from '../library/probe.js'
import { fill } from './raster.mjs'

function heights(parts, placements, shapes, room, width, height) {
  const [x, floor, z, right, ceiling, bottom] = room
  const sx = width / (right - x), sz = height / (bottom - z)
  const depth = new Float32Array(width * height).fill(-Infinity)
  const screen = new Float32Array(9)

  function draw({ position, index, spans }, tx, ty, tz, cos, sin, scale) {
    for (const { kind, bounds, first, corners } of spans) {
      if (kind === WINDOW || ty + scale * bounds[1] > 3 || ty + scale * bounds[4] <= .002) continue
      if (cos === 1 && sin === 0 && (tx + bounds[3] < 0 || tz + bounds[5] < 0 ||
          tx + bounds[0] > right - x || tz + bounds[2] > bottom - z)) continue
      for (let i = first; i < first + corners; i += 3) {
        for (let j = 0; j < 3; j++) {
          const k = index[i + j] * 3, u = position[k], v = position[k + 2]
          screen[3 * j] = (tx + u * cos + v * sin) * sx
          screen[3 * j + 1] = (tz + v * cos - u * sin) * sz
          screen[3 * j + 2] = -(ty + scale * position[k + 1])
        }
        fill(screen, width, height, -Math.min(3, ceiling - floor), .084, depth)
      }
    }
  }

  for (const part of parts) if (part.surface === 'skin') draw(part, -x, -floor, -z, 1, 0, 1)
  for (const { model, at, width, height, seed, yaw = seed * 2.399963 } of placements) {
    const [u, y, v] = at
    const margin = 2 * width * height
    if (u < x - margin || v < z - margin || u > right + margin || v > bottom + margin ||
        y > floor + 3 || y < floor - .5) continue
    const spec = models[model]
    if (spec.surface !== 'skin') continue
    if (!shapes.has(model)) {
      const make = mason()
      spec.draw(make)
      shapes.set(model, make.finish())
    }
    const scale = height / (spec.size ?? 1)
    draw(shapes.get(model), u - x, y - floor, v - z, width * scale * Math.cos(yaw), width * scale * Math.sin(yaw), scale)
  }
  return depth
}

function filter(depth, room, width, height) {
  const light = new Float32Array(width * height)
  const stride = width + 1
  const integral = new Float32Array((height + 1) * stride)
  const sx = width / (room[3] - room[0]), sz = height / (room[5] - room[2])

  function spread(limit, radius, strength) {
    for (let y = 0; y < height; y++) {
      let sum = 0
      for (let x = 0; x < width; x++) {
        const k = (y * 2 * width + x) * 2
        for (const p of [k, k + 1, k + 2 * width, k + 2 * width + 1])
          sum += Math.max(0, Math.min(1, 1 + depth[p] / limit)) * .25
        const i = (y + 1) * stride + x + 1
        integral[i] = integral[i - stride] + sum
      }
    }
    const dx = Math.round(sx * radius), dz = Math.round(sz * radius)
    for (let y = 0; y < height; y++) {
      const a = Math.max(0, y - dz), b = Math.min(height, y + dz + 1)
      for (let x = 0; x < width; x++) {
        const l = Math.max(0, x - dx), r = Math.min(width, x + dx + 1)
        const sum = integral[b * stride + r] - integral[b * stride + l] - integral[a * stride + r] + integral[a * stride + l]
        light[y * width + x] += strength * Math.max(0, sum / ((b - a) * (r - l)))
      }
    }
  }
  spread(.17, 0, .76)
  spread(.37, .087, .52)
  spread(1.38, .22, .73)
  spread(3.2, .63, .68)
  return Uint8Array.from(light, occlusion => Math.round(50 * Math.exp(-occlusion * 1.45)) * 5 + 5)
}

export function floorShading(parts, placements, rooms) {
  const [width, height] = floorSize(rooms)
  const shapes = new Map()
  return rooms.map(room => filter(heights(parts, placements, shapes, room, width * 2, height * 2), room, width, height))
}
