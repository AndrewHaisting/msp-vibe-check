import { RepeatWrapping, Texture } from 'three'
import { charts } from './charts.js'
import smallSkyURL from './assets/sky.jpg'

export function atlas(renderer) {
  const maps = {}, loading = {}
  const remote = new Set(['weather', 'land', 'cities'])
  let flight, retryAt = 0, active = false
  for (const [name, packet] of Object.entries(charts)) {
    const texture = new Texture()
    texture.name = name
    texture.anisotropy = name === 'meridian' ? 4 : name === 'cloudField' ? 1 : 2
    texture.wrapS = RepeatWrapping
    if (name === 'weather') texture.wrapT = RepeatWrapping
    texture.flipY = false
    maps[name] = { value: texture }
    if (!remote.has(name)) loading[name] = prepare(texture, packet)
  }
  async function prepare(texture, packet) {
    const image = new Image()
    const sky = texture.name === 'cloudField'
    if (sky) image.fetchPriority = 'high'
    const source = sky && renderer.capabilities.maxTextureSize < 6144 ? smallSkyURL : packet
    image.src = typeof source === 'string' ? source : await source
    try {
      await image.decode()
    } catch (error) {
      if (!sky) throw error
      image.src = await smallSkyURL
      await image.decode()
    }
    texture.image = image
    texture.needsUpdate = true
    if (!renderer.getContext().isContextLost()) renderer.initTexture(texture)
  }
  const status = Promise.allSettled(Object.values(loading))
  async function ready() {
    for (const result of await status) {
      if (result.status === 'rejected') throw result.reason
    }
  }
  function distant(position) {
    return position.y >= 500 || Math.hypot(position.x, position.z) >= 12000
  }
  function approach(position) {
    if (!distant(position)) return false
    if (!flight && performance.now() >= retryAt) {
      active = true
      flight = Promise.all([...remote].filter(name => !maps[name].value.image).map(name => prepare(maps[name].value, charts[name])))
        .catch(error => {
          retryAt = performance.now() + 5000
          flight = null
          console.warn('Global maps unavailable', error)
        }).finally(() => { active = false })
    }
    return active || !flight
  }
  async function settle(position) {
    if (!distant(position)) return
    approach(position)
    await flight
    if (!flight) throw Error("Flight maps unavailable")
  }
  return { maps, ready, skyReady: loading.cloudField, approach, settle }
}
