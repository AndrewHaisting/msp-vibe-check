import { RepeatWrapping, TextureLoader } from 'three'
import { camera, earthRadius } from './navigation.js'
import meridian from './assets/flight/meridian.avif'
import lamps from './assets/flight/lamps.avif'
import earth from './assets/flight/earth.avif'
import night from './assets/flight/night.avif'
import clouds from './assets/flight/clouds.avif'
import air from './air.glsl'
import survey from './survey.glsl'
import planet from './planet.glsl'

export const mapShader = `
  const float R = ${earthRadius};
  const vec2 column = vec2(${camera.position.x}, ${camera.position.z.toFixed(1)});
  ${survey}
  ${air}
`

export const earthShader = mapShader + planet

export async function atlas() {
  const loader = new TextureLoader()
  const maps = { meridian, lamps, land: earth, cities: night, weather: clouds }
  const entries = await Promise.all(Object.entries(maps).map(async ([name, url]) => {
    const texture = await loader.loadAsync(url)
    texture.name = name
    texture.flipY = false
    texture.wrapS = RepeatWrapping
    if (name === 'weather') texture.wrapT = RepeatWrapping
    texture.anisotropy = name === 'meridian' ? 4 : 2
    return [name, { value: texture }]
  }))
  return Object.fromEntries(entries)
}
