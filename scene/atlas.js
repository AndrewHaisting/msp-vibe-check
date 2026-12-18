import { RepeatWrapping, Texture } from 'three'
import { charts } from './charts.js'
import smallSkyURL from './assets/sky.jpg'

// Supply the final texture objects to all shader programs before the
// individual maps arrive. Warm the local scene during the second half
// of the transfer. Only reveal it when every chart is on the GPU.
export function atlas(renderer) {
  const maps = {}, loading = {}
  for (const [name, packet] of Object.entries(charts)) {
    const texture = new Texture()
    texture.name = name
    texture.anisotropy = name === 'meridian' ? 4 : name === 'cloudField' ? 1 : 2
    texture.wrapS = RepeatWrapping
    if (name === 'weather') texture.wrapT = RepeatWrapping
    texture.flipY = false
    maps[name] = { value: texture }
    loading[name] = prepare(texture, packet)
  }
  async function prepare(texture, packet) {
    const image = new Image()
    const sky = texture.name === 'cloudField'
    image.src = await (sky && renderer.capabilities.maxTextureSize < 6144 ? smallSkyURL : packet)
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
  return { maps, ready, skyReady: loading.cloudField }
}
