import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { validate } from './validate.mjs'
import { original, load, compile } from './asset-oven/compile.mjs'
import { world } from './spatial-oven/world.mjs'

export async function run(args) {
  if (!args.length || args.includes('-h') || args.includes('--help')) {
    console.log(`Usage: ./msp-vibe-check oven <command>

  world [--subdivide id] [--distances meters ...]   Bake placed originals into oven/out/world/
  asset <id|file.glb> [--distances meters ...]      Bake one model into oven/out/assets/
  validate <file.glb> [...]                        Check GLB integrity
  guide                                            Read the baking workflow

  ./msp-vibe-check library build
  ./msp-vibe-check oven world --distances 10 200 1000
  ./msp-vibe-check oven asset grain-belt-three --distances 200
  ./msp-vibe-check oven validate oven/out/assets/grain-belt-three/200m.glb
  ./msp-vibe-check viewer world`)
    return
  }
  const [command, ...rest] = args
  if (command === 'validate' && rest.length) {
    for (const file of rest) await validate(file)
    return
  }
  const input = command === 'asset' ? rest.shift() : undefined
  let split
  if (command === 'world' && rest[0] === '--subdivide') {
    rest.shift()
    split = rest.shift()
    if (!split) throw Error('Expected an asset ID after --subdivide')
  }
  const flag = rest.shift()
  if (flag !== undefined && flag !== '--distances') throw Error('See ./msp-vibe-check oven --help')
  const distances = flag ? rest.map(Number) : [10, 200, 1000]
  if (!distances.length || distances.some((n, i) => !Number.isFinite(n) || n <= 0 || n <= distances[i - 1])) {
    throw Error('Use increasing positive distances in meters, e.g. --distances 10 200 1000')
  }
  if (command === 'world') return world(distances, split)
  if (!input) throw Error('See ./msp-vibe-check oven --help')
  const file = /\.glb$/i.test(input)
  const dir = 'oven/out/assets/' + (file ? 'trial' : input)
  if (file && distances.some(meters => resolve(dir, meters + 'm.glb') === resolve(input))) {
    throw Error('The trial output would overwrite its input. Choose a different GLB or distance.')
  }
  const scene = file ? await load(input) : await original(input)
  await mkdir(dir, { recursive: true })
  for (const meters of distances) {
    const output = dir + '/' + meters + 'm.glb'
    const result = await compile(scene, meters, output)
    await writeFile(output + '.json', JSON.stringify({ input, ...result }, null, 2) + '\n')
  }
}
