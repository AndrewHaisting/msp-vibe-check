import { parseArgs } from 'node:util'
import { serve } from './server.mjs'
import { capture } from './capture.mjs'

const file = { type: 'string' }
const world = {
  options: { port: { type: 'string' }, tiles: { type: 'boolean' } },
  usage: 'Usage: npm run viewer -- world [--tiles] [--port number]',
  help: `Fly between the landmarks in out/world/ on a local port.

  npm run oven -- world
  npm run viewer -- world [--tiles] [--port number]

Add --tiles to both commands for the subdivided stadium.
Open the printed URL. Visit /debug for landmark buttons, grid and diagnostics.
See npm run viewer:export -- --help for the Cloudflare build.`
}
const inspecting = {
  options: { a1: file, a2: file, port: { type: 'string' } },
  usage: 'Usage: npm run viewer -- [--a1 file.glb] [--a2 file.glb] [--port number]. See npm run viewer -- --help',
  help: `Inspect one or two GLBs in a local browser. Supply at least one slot.

  npm run viewer -- [--a1 file.glb] [--a2 file.glb] [--port number]
  npm run oven -- stadium-three
  npm run viewer -- --a1 out/stadium-three/master.glb

Open the printed URL. The port defaults to an available local port.
See npm run viewer -- world --help to explore the compiled world.
See npm run viewer -- capture --help for screenshots.`
}
const capturing = {
  options: { a1: file, a2: file, out: { type: 'string' }, poses: file },
  usage: 'Usage: npm run viewer -- capture [--a1 file.glb] [--a2 file.glb] --out directory [--poses poses.json]. See npm run viewer -- capture --help',
  help: `Save day and night PNGs using Chrome. Supply at least one slot.

  npm run viewer -- capture [--a1 file.glb] [--a2 file.glb] --out directory [--poses poses.json]
  npm run oven -- stadium-three
  npm run viewer -- capture --a1 out/stadium-three/master.glb --out evidence

The fitted view is included automatically. See viewer/README.md for pose JSON.
Set CHROME_PATH to use a specific Chrome executable.`
}

function parse(args, options) {
  try {
    return parseArgs({ args, options }).values
  } catch (error) {
    console.error(error.message)
  }
}

const args = process.argv.slice(2)
const isCapture = args[0] === 'capture'
const isWorld = args[0] === 'world'
const { options, usage, help } = isWorld ? world : isCapture ? capturing : inspecting
if (args.some(arg => arg === '--help' || arg === '-h')) {
  console.log(help)
  process.exit(0)
}
const values = parse(isWorld || isCapture ? args.slice(1) : args, options)
if (!values || !(isWorld || values.a1 || values.a2) || (isCapture && !values.out)) {
  console.error(usage)
  process.exit(1)
}
if (isWorld) {
  const { serveWorld } = await import('./world/serve.mjs')
  await serveWorld(values)
} else if (isCapture) await capture(values)
else console.log('Open ' + (await serve(values)).url)
