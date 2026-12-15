// Optional preparation of the six leaf tiles used by sprig.js.
// Source: Poly Haven Island Tree 01, 1K foliage diffuse and opacity JPEGs.
// Keep the four-pixel gutters and tile order in sync with the petioles.
import { chromium } from 'playwright-core'
import { readFileSync, writeFileSync } from 'node:fs'

const [colorPath, alphaPath, output] = process.argv.slice(2)
if (!output) throw new Error('Expected color and alpha JPEG paths and a new WebP output path')
const data = [colorPath, alphaPath].map(
  (path) => 'data:image/jpeg;base64,' + readFileSync(path).toString('base64'),
)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const result = await page.evaluate(async ([diff, alpha]) => {
    async function load(s) {
      const i = new Image()
      i.src = s
      await i.decode()
      if (i.width !== 1024 || i.height !== 1024) throw new Error('Expected 1024 × 1024 maps')
      return i
    }
    const W = 384,
      H = 256
    const rects = [
      [9, 14, 148, 406],
      [158, 16, 198, 392],
      [362, 18, 145, 359],
      [521, 38, 155, 341],
      [701, 13, 144, 420],
      [415, 600, 173, 415],
    ]
    function raster(img) {
      const cv = document.createElement('canvas')
      cv.width = W
      cv.height = H
      const ctx = cv.getContext('2d', { willReadFrequently: true })
      ctx.imageSmoothingQuality = 'high'
      rects.forEach(([x, y, w, h], i) =>
        ctx.drawImage(img, x, y, w, h, (i % 3) * 128 + 5, Math.floor(i / 3) * 128 + 4, 118, 120),
      )
      return ctx
    }
    const c = raster(await load(diff)),
      a = raster(await load(alpha))
    const color = c.getImageData(0, 0, W, H),
      mask = a.getImageData(0, 0, W, H).data
    // Unpremultiply dark borders and tint the green channel for the foliage shader.
    for (let p = 0; p < mask.length; p += 4) {
      const opacity = mask[p]
      const base = 255 / Math.max(128, opacity)
      const green = color.data[p + 1] * base
      color.data[p] = (0.55 * color.data[p] * base + 0.45 * green) * 1.65
      color.data[p + 1] = green * 1.74
      color.data[p + 2] = (0.3 * green + 0.7 * color.data[p + 2] * base) * 1.88
      color.data[p + 3] = opacity < 25 ? 0 : opacity > 235 ? 255 : opacity
    }
    c.putImageData(color, 0, 0)
    return c.canvas.toDataURL('image/webp', 0.92)
  }, data)
  if (!result.startsWith('data:image/webp;')) throw new Error('WebP encoder unavailable')
  writeFileSync(output, Buffer.from(result.split(',')[1], 'base64'), { flag: 'wx' })
} finally {
  await browser.close()
}
