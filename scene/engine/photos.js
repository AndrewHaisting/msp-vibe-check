import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace, UnsignedByteType, Vector3 } from 'three'

function shelf(count, size, tint, colorSpace) {
  const data = new Uint8Array(size * size * count * 4)
  for (let i = 0; i < data.length; i += 4) data.set(tint, i)
  const map = new DataArrayTexture(data, size, size, count)
  Object.assign(map, { format: RGBAFormat, type: UnsignedByteType, colorSpace, wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true })
  return map
}

export function photoShelves(renderer, load, { photos, weaves, size }) {
  const shelves = { photos: shelf(photos.length, size, [120, 116, 108, 255], SRGBColorSpace), weaves: shelf(weaves.length, size / 2, [128, 128, 255, 255], NoColorSpace) }
  const names = { photos, weaves }
  async function fill(kind, name, url) {
    const map = shelves[kind], { width } = map.image
    const picture = await load(url, { size: width, flip: true })
    renderer.initTexture(map)
    renderer.copyTextureToTexture(picture, map, null, new Vector3(0, 0, names[kind].indexOf(name)))
    picture.dispose()
  }
  return { shelves, fill }
}
