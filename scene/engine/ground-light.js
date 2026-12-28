import { Box2, DataTexture, RGFormat, Vector2 } from 'three'
import { height, width } from '../geography/path-light.js'

export function groundLight(renderer, texture) {
  const pixels = texture.image.data
  const source = new DataTexture(pixels, width, height, RGFormat)
  return function mount({ area: [x, y, u, v], data }) {
    const region = new Box2(new Vector2(x, y), new Vector2(u, v))
    const span = 2 * (u - x)
    const previous = new Uint8Array(data.length)
    for (let i = y; i < v; i++) {
      const start = 2 * (i * width + x)
      previous.set(pixels.subarray(start, start + span), (i - y) * span)
    }
    let last = 0
    return function show(opacity) {
      if (last === opacity) return
      last = opacity
      for (let i = y, k = 0; i < v; i++) {
        const start = 2 * (i * width + x)
        for (let j = 0; j < span; j++, k++)
          pixels[start + j] = Math.min(255, previous[k] + Math.round(opacity * data[k]))
      }
      if (!renderer.getContext().isContextLost()) renderer.copyTextureToTexture(source, texture, region, region.min)
    }
  }
}
