import { parseArgs } from 'node:util'
import { serve } from './asset/serve.mjs'
import { capture } from './asset/capture.mjs'
import { buildSite, serveWorld } from './world/serve.mjs'

function model(id) {
  if (!id || /\.glb$/i.test(id)) return id
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(id)) throw Error('Supply an asset ID or GLB path')
  return 'library/out/originals/' + id + '.glb'
}

export async function run(args) {
  if (!args.length || args.includes('-h') || args.includes('--help')) {
    console.log(`Usage: ./msp-vibe-check viewer <command>

  world [--port n]                 Serve the baked world and /debug
  asset <model> [second] [--port n] Inspect one or two asset IDs or GLB files
  capture <model> [second] [--poses file.json] [--out dir]   Save day and night PNGs
  build                            Package viewer/out/site/ for static hosting
  guide                            Read flight controls and inspection tips

  ./msp-vibe-check viewer world
  ./msp-vibe-check viewer asset grain-belt-three grain-belt-blender
  ./msp-vibe-check viewer capture grain-belt-three --out viewer/out/captures
  ./msp-vibe-check viewer build
  See ./msp-vibe-check oven --help for world builds.`)
    return
  }
  const [command, ...flags] = args
  if (command === 'build' && !flags.length) return buildSite()
  const string = { type: 'string' }
  const options = command === 'capture' ? { poses: string, out: string } : { port: string }
  const { values, positionals } = parseArgs({ args: flags, allowPositionals: true, options })
  const port = Number(values.port ?? 0)
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw Error('Expected port 0 to 65535')
  if (command === 'world' && !positionals.length) return serveWorld(port)
  if (!['asset', 'capture'].includes(command) || !positionals.length || positionals.length > 2) {
    throw Error('See ./msp-vibe-check viewer --help')
  }
  const [a1, a2] = positionals.map(model)
  if (command === 'capture') return capture({ a1, a2, poses: values.poses, out: values.out ?? 'viewer/out/captures' })
  console.log('Open', (await serve({ a1, a2, port })).url)
}
