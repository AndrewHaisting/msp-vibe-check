import { mkdir, writeFile } from 'node:fs/promises'
import { load } from '../../oven/asset-compiler/compiler/input.mjs'
import { subdivide } from '../../oven/spatial-compiler/regions.mjs'

const out = 'out/stadium-tiles'
await mkdir(out, { recursive: true })
const scene = await load('out/stadium-three/master.glb')
const root = await subdivide(scene, out)
await writeFile(out + '/tileset.json', JSON.stringify({ asset: { version: '1.1' }, geometricError: 400, root }))
