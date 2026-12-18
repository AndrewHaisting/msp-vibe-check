import { Texture } from 'three'

// The script comes first in the HTML, followed by the inline images.
// Materials and geometry can be made while the rest of the file arrives.
// Wait for decoded pixels before rendering anything, including shadows.
export function textureQueue() {
  const pending = []
  function load(source, fallback) {
    const texture = new Texture()
    pending.push({ texture, source, fallback })
    return texture
  }
  async function pixels(source) {
    const image = document.getElementById(source)
    if (!image) throw new Error('Missing scene image ' + source)
    await image.decode()
    return image
  }
  async function ready() {
    if (document.readyState === 'loading') {
      await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve, { once: true }))
    }
    await Promise.all(pending.map(async ({ texture, source, fallback }) => {
      texture.image = await (fallback ? pixels(source).catch(() => pixels(fallback)) : pixels(source))
      texture.needsUpdate = true
    }))
    pending.length = 0
  }
  return { load, ready }
}
