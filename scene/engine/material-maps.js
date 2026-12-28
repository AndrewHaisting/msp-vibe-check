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

  let relight = false
  function install({ map, alpha }, image) {
    map.dispose()
    map.image = image
    map.needsUpdate = true
    if (!renderer.getContext().isContextLost()) renderer.initTexture(map)
    if (alpha) relight = true
    return true
  }

  function select(cache) {
    for (const page of details) cache.want(page, 200 + page.bytes / 3000)
  }

  function refresh(sun) {
    if (relight) sun.reset()
    relight = false
  }

  return { texture, select, request, install, refresh, ready: () => Promise.all(pending) }
}
