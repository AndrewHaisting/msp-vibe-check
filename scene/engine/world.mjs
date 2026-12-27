import { gzipSync } from 'node:zlib'
import { compile } from './compile.mjs'
import graco from '../graco/recipe.mjs'
import tyler from '../tyler/recipe.mjs'
import { heading, origin } from '../tyler/frame.js'

export const places = [
  { id: 'tyler', coverage: [-190, -112, 101, 100], recipe: tyler, origin, heading, extent: [-232, -160, 384, 296], floor: 14 },
  { id: 'graco', recipe: graco, origin: [-1137, 60], heading: 0, extent: [-36, -32, 72, 64], floor: 1 },
]

export function publish(store, sources = places) {
  return sources.map(({ recipe, ...site }) => {
    const { roofs, ...manifest } = compile(recipe, data => store('mesh.bin', data), site.coverage)
    const data = gzipSync(JSON.stringify(manifest))
    const url = store(site.id + '.bin', data)
    return { ...site, roofs, url, bytes: data.length }
  })
}
