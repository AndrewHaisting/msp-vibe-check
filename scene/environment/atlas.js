import { Box2, RepeatWrapping, Texture, Vector2 } from 'three'
import { charts, overview, skylight } from './charts.js'
import smallSkyURL from '../assets/sky.jpg'

function layer(name) {
  const texture = new Texture()
  texture.name = name
  texture.anisotropy = name === 'meridian' ? 4 : name === 'cloudField' ? 1 : 2
  texture.wrapS = RepeatWrapping
  if (name === 'weather') texture.wrapT = RepeatWrapping
  texture.flipY = false
  return texture
}

async function openImage(packet, priority = 'auto') {
  const image = new Image()
  image.fetchPriority = priority
  image.src = typeof packet === 'string' ? packet : await packet
  await image.decode()
  return image
}

async function flightImage(packet, signal) {
  const response = await fetch(await packet, { priority: 'low', signal })
  if (!response.ok) throw Error('Map request failed')
  const blob = await response.blob()
  if (typeof createImageBitmap === 'function') return createImageBitmap(blob)
  const url = URL.createObjectURL(blob)
  try {
    return await openImage(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function atlas(renderer) {
  const maps = Object.fromEntries(Object.keys(charts).map(name => [name, { value: layer(name) }]))
  function upload(texture, image) {
    texture.image = image
    texture.needsUpdate = true
    if (!renderer.getContext().isContextLost()) renderer.initTexture(texture)
  }
  const sky = renderer.capabilities.maxTextureSize < 6144 ? smallSkyURL : charts.cloudField
  const illumination = openImage(skylight)
  const skyReady = openImage(sky, 'high').catch(() => openImage(smallSkyURL, 'high'))
    .then(image => upload(maps.cloudField.value, image))
  const opening = Object.entries(overview).map(async ([name, packet]) => upload(maps[name].value, await openImage(packet)))
  const status = Promise.allSettled([skyReady, ...opening])
  async function ready() {
    for (const result of await status) if (result.status === 'rejected') throw result.reason
  }

  const layers = [
    { names: ['meridian', 'lamps'], height: 24, radius: 3000 },
    { names: ['weather', 'land', 'cities'], height: 500, radius: 12000 },
  ].map(({ names, height, radius }) => ({
    height, radius, requests: names.map(name => ({ name, base: maps[name].value, retryAt: 0, attempts: 0 })),
  }))

  function release(layer) {
    for (const entry of layer.requests) {
      entry.loading?.abort()
      entry.loading = null
      const map = maps[entry.name]
      if (map.value !== entry.base) {
        map.value.dispose()
        map.value.image.close?.()
        map.value = entry.base
      }
      entry.ready = false
      entry.retryAt = entry.attempts = 0
    }
    layer.timer = null
    layer.active = false
  }

  async function uploadFlight(texture, image, signal) {
    const { width, height } = image
    const rows = Math.max(1, Math.floor(1048576 / width))
    if (height <= rows || width > renderer.capabilities.maxTextureSize) {
      upload(texture, image)
      return
    }
    texture.image = image
    texture.source.dataReady = false
    texture.mipmapsAutoUpdate = false
    texture.needsUpdate = true
    const source = new Texture(image)
    const area = new Box2(new Vector2(), new Vector2(width, 0))
    for (let y = 0; y < height; y += rows) {
      await new Promise(requestAnimationFrame)
      signal.throwIfAborted()
      if (renderer.getContext().isContextLost()) throw Error('Map transfer interrupted')
      area.min.y = y
      area.max.y = Math.min(height, y + rows)
      texture.mipmapsAutoUpdate = area.max.y === height
      renderer.copyTextureToTexture(source, texture, area, area.min)
    }
    texture.source.dataReady = true
  }

  function request(entry) {
    if (entry.ready || entry.loading || entry.attempts >= 3 || performance.now() < entry.retryAt) return
    const { name } = entry
    const transfer = new AbortController()
    const timeout = setTimeout(() => transfer.abort(), 12000)
    entry.loading = transfer
    flightImage(charts[name], transfer.signal).then(async image => {
      if (entry.loading !== transfer) return image.close?.()
      const texture = layer(name)
      try {
        await uploadFlight(texture, image, transfer.signal)
        transfer.signal.throwIfAborted()
      } catch (error) {
        texture.dispose()
        image.close?.()
        throw error
      }
      maps[name].value = texture
      entry.ready = true
    }).catch(() => {
      if (entry.loading === transfer) entry.retryAt = performance.now() + 500 * 2 ** entry.attempts++
    }).finally(() => {
      clearTimeout(timeout)
      if (entry.loading === transfer) entry.loading = null
    })
  }

  let failed = false
  function approach({ x, y, z }) {
    const radius = Math.hypot(x, z)
    let pending = false
    failed = false
    for (const layer of layers) {
      if (y < layer.height && radius < layer.radius) {
        if (layer.active && !layer.timer && y < layer.height * .8 && radius < layer.radius * .9)
          layer.timer = setTimeout(() => release(layer), 4500)
        continue
      }
      clearTimeout(layer.timer)
      layer.timer = null
      layer.active = true
      for (const entry of layer.requests) {
        request(entry)
        if (entry.attempts >= 3) failed = true
        else if (!entry.ready) pending = true
      }
    }
    return pending
  }

  function retry() {
    for (const { requests } of layers)
      for (const entry of requests) entry.attempts = entry.retryAt = 0
  }
  async function settle(position) {
    const deadline = performance.now() + 25000
    while (approach(position)) {
      if (performance.now() > deadline) throw Error('Timed out preparing maps')
      await new Promise(requestAnimationFrame)
    }
    if (failed) throw Error('Flight maps unavailable')
  }
  return { maps, ready, skyReady, illumination, approach, settle, retry, get failed() { return failed } }
}
