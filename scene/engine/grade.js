import { direction } from './sun.js'
import { skyTable, sunlight } from './sky.js'

const opening = { azimuth: 268, elevation: 25.26 }
const evening = { sun: [6.46, 4.34, 2.4], ambient: [.33, .335, .36], sky: [.1, .24, .52] }
const photographed = { sunBearing: .607, sunHeight: 13, low: 3, high: 48 }

const divide = (a, b) => a.map((v, k) => v / Math.max(1e-6, b[k]))
const reference = { sun: sunlight(opening.elevation), ambient: skyTable().update(direction(opening))[0] }
const tint = { sun: divide(evening.sun, reference.sun), ambient: divide(evening.ambient, reference.ambient), sky: divide(evening.sky, reference.ambient) }
const brightness = (sun, up, ambient) => (sun[1] * tint.sun[1] * Math.max(0, up) / Math.PI + ambient[1] * tint.ambient[1])
const usual = brightness(reference.sun, Math.sin(opening.elevation * Math.PI / 180), reference.ambient)

export function graded(position, towardSun, ambient) {
  const sun = sunlight(position.elevation), day = Math.min(1, Math.max(0, (position.elevation + 6) / 8))
  const level = brightness(sun, towardSun[1], ambient[0]) / usual
  return {
    sun: sun.map((v, k) => v * tint.sun[k]),
    ambient: ambient.map(side => side.map((v, k) => v * tint.ambient[k])),
    skyTint: tint.sky,
    sunShift: divide(sun, reference.sun), skyShift: divide(ambient[0], reference.ambient),
    exposure: 1 + day * (1 / (.35 + .65 * Math.max(.12, level)) - 1),
  }
}

export function cloudFrame(towardSun, elevation, night) {
  const bearing = Math.atan2(towardSun[0], -towardSun[2]) / (2 * Math.PI), height = Math.min(photographed.high, Math.max(photographed.low, elevation))
  const offset = photographed.sunBearing - bearing
  return [(offset - Math.round(offset)) * (1 - night), (height / photographed.sunHeight - 1) / (1 - height / 90) * (1 - night)]
}

const valley = { day: .00084, night: .00107, top: 62 }, upper = { density: .00014, top: 800 }
export function hazeAt(height, night) {
  const y = Math.max(0, height)
  return (valley.day + (valley.night - valley.day) * night) / (1 + (y / valley.top) ** 2) + upper.density * (1 - .45 * night) / (1 + (y / upper.top) ** 2)
}
