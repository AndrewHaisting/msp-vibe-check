import { Box2, DataTexture, RGFormat, Vector2 } from 'three'
import { brushes, height, width } from '../geography/path-light.js'

function validate({ area, strokes }) {
  if (area?.length !== 4 || !area.every(Number.isInteger)) throw Error('Invalid light patch')
  const [x, y, u, v] = area
  if (x < 0 || y < 0 || u > width || v > height || u <= x || v <= y)
    throw Error('Invalid light patch bounds')
  for (const stroke of strokes) {
    const [kind] = stroke
    if (!stroke.every(Number.isFinite) || (kind === 1 ? stroke.length < 3 || stroke.length > 4 :
        kind !== 0 || stroke.length < 4 || stroke.length > 5)) throw Error('Invalid light stroke')
  }
}

export function groundLight(renderer, texture, tiles, editable = true) {
  const pixels = texture.image.data
  const active = new Map()
  const source = editable && new DataTexture(pixels, width, height, RGFormat)
  function copy([x, y, u, v]) {
    if (renderer.getContext().isContextLost()) return
    const region = new Box2(new Vector2(x, y), new Vector2(u, v))
    renderer.copyTextureToTexture(source, texture, region, region.min)
  }
  function paint(key, light) {
    const { area, strokes } = light
    const [x, y, u, v] = area
    if (editable) {
      const span = 2 * (u - x)
      const previous = new Uint8Array(span * (v - y))
      for (let i = y; i < v; i++) {
        const start = 2 * (i * width + x)
        previous.set(pixels.subarray(start, start + span), (i - y) * span)
      }
      active.set(key, { light, restore() {
        for (let i = y; i < v; i++)
          pixels.set(previous.subarray((i - y) * span, (i + 1 - y) * span), 2 * (i * width + x))
      } })
    }
    const brush = brushes((col, row, channel, value) => {
      if (col < x || row < y || col >= u || row >= v) return
      const index = 2 * (row * width + col) + channel
      pixels[index] = Math.min(255, pixels[index] + value)
    })
    for (const [kind, ...args] of strokes) {
      if (kind) brush.pool(...args)
      else brush.dab(...args)
    }
  }
  for (const { key, light } of tiles) if (light) {
    validate(light)
    paint(key, light)
  }
  if (!editable) return
  return function replace(tiles) {
    const next = new Map()
    for (const { key, light } of tiles) if (light) {
      validate(light)
      next.set(key, light)
    }
    const dirty = []
    for (const [key, entry] of active) {
      if (JSON.stringify(entry.light) === JSON.stringify(next.get(key))) {
        next.delete(key)
        continue
      }
      entry.restore()
      active.delete(key)
      dirty.push(entry.light.area)
    }
    for (const [key, light] of next) {
      paint(key, light)
      dirty.push(light.area)
    }
    for (const area of dirty) copy(area)
  }
}
