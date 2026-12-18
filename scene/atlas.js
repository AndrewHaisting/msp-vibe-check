import { RepeatWrapping, SRGBColorSpace, Texture } from 'three'
import { charts } from './charts.js'
import smallSkyURL from './assets/sky.jpg'

// The document parser is the loader. Start preparing each image as soon
// as its tag arrives, including when opened directly from disk. Keep the
// uniform objects stable across the prewarm pass and the visible scene.
function sheet(name) {
  const texture = new Texture()
  texture.name = name
  texture.anisotropy = name === 'meridian' || name === 'gravel' ? 4 : 2
  if (name === 'cloudField') texture.anisotropy = 1
  if (name !== 'sprays') texture.wrapS = RepeatWrapping
  if (name === 'weather' || name === 'gravel') texture.wrapT = RepeatWrapping
  if (name === 'gravel') texture.colorSpace = SRGBColorSpace
  texture.flipY = name === 'sprays' || name === 'gravel'
  return texture
}

export function atlas(renderer) {
  const maps = {}
  const pending = new Set(Object.keys(charts))
  const images = {}
  const observer = new MutationObserver(collect)
  function collect() {
    for (const name of pending) {
      const image = document.getElementById('chart-' + name)
      if (!image) continue
      pending.delete(name)
      images[name](image)
    }
    if (!pending.size || document.readyState !== 'loading') {
      observer.disconnect()
      for (const name of pending) images[name](null)
      pending.clear()
      document.removeEventListener('DOMContentLoaded', collect)
    }
  }
  const loading = {}
  for (const name of pending) {
    const texture = sheet(name)
    maps[name] = { value: texture }
    loading[name] = prepare(texture, name)
  }
  async function prepare(texture, name) {
    let image = await new Promise((resolve) => {
      images[name] = resolve
    })
    if (!image) throw Error('Missing ' + name + ' chart.')
    // Only the sky ships with a smaller alternative. Three can resize
    // the remaining charts if they exceed the device's texture limit.
    if (name === 'cloudField') {
      const fits = renderer.capabilities.maxTextureSize >= 6144
      const decoded = fits && (await image.decode().then(() => true, () => false))
      if (!decoded) {
        image = new Image()
        image.src = smallSkyURL
        await image.decode()
      }
    } else await image.decode()
    texture.image = image
    texture.needsUpdate = true
    if (!renderer.getContext().isContextLost()) renderer.initTexture(texture)
  }
  document.addEventListener('DOMContentLoaded', collect)
  observer.observe(document.body, { childList: true })
  collect()
  // A bad transfer can fail before the viewer has its first camera.
  // Observe all rejections here and surface them at the relevant stage.
  const status = Promise.allSettled(Object.values(loading))
  const ready = async () => {
    for (const result of await status) {
      if (result.status === 'rejected') throw result.reason
    }
  }
  return { maps, ready, skyReady: loading.cloudField, local: [loading.sprays, loading.gravel] }
}
