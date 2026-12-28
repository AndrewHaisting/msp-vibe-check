import { ImageLoader, Texture } from 'three'

export function surfaceMaps(renderer) {
  const loader = new ImageLoader()
  const pending = [], details = []
  function texture(source) {
    const map = new Texture()
    pending.push(Promise.resolve(source).then(url => loader.loadAsync(url)).then(image => {
      map.image = image
      map.needsUpdate = true
    }))
    if (source.detail) details.push({ ...source.detail, map, type: 'material', memory: 0 })
    return map
  }

  async function request(page, signal) {
    if (typeof createImageBitmap === 'function') {
      const response = await fetch(page.url, { priority: 'low', signal })
      if (!response.ok) throw Error('Material download failed ' + response.status)
      return createImageBitmap(await response.blob(), { imageOrientation: 'flipY', premultiplyAlpha: 'none' })
    }
    const image = new Image()
    image.fetchPriority = 'low'
    const cancel = () => image.removeAttribute('src')
    signal.throwIfAborted()
    signal.addEventListener('abort', cancel, { once: true })
    try {
      image.src = page.url
      await image.decode()
      return image
    } finally {
      signal.removeEventListener('abort', cancel)
    }
  }

  function install({ map }, image) {
    map.dispose()
    map.image = image
    map.needsUpdate = true
    if (!renderer.getContext().isContextLost()) renderer.initTexture(map)
    map.dispatchEvent({ type: 'detail' })
    return true
  }

  function select(cache) {
    for (const page of details) cache.want(page, 200 + page.bytes / 3000)
  }

  return { texture, select, request, install, ready: () => Promise.all(pending) }
}
