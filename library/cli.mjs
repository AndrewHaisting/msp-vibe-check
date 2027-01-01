import { execFileSync } from 'node:child_process'
import { dirname } from 'node:path'
import { masters } from './masters.mjs'

const [command, name, ...extra] = process.argv.slice(2)
if (process.argv.slice(2).some(arg => arg === '--help' || arg === '-h')) {
  console.log(`Rebuild a landmark from editable source. Reviewed snapshots stay unchanged.

  npm run library -- build <master>
  Masters: ${[...masters.keys()].join(', ')}

  npm run library -- build stadium-three
  npm run oven -- library/us-bank-stadium/three/output/master.glb 200

Grain Belt writes dist/master.glb and the stadium writes output/master.glb
under the source's parent directory. Rebuilding replaces generated files.
Blender builds use Blender 5.3.1. The stadium expects blender on PATH.
Grain Belt expects /Applications/Blender.app and uv.
The oven uses reviewed snapshots unless you pass it the rebuilt file, as above.
See npm run oven -- --help.`)
  process.exit(0)
}
if (command !== 'build' || !masters.has(name) || extra.length) {
  console.error('Usage: npm run library -- build <master>. See npm run library -- --help')
  process.exit(1)
}
const folder = dirname(masters.get(name).path)
execFileSync('sh', [folder + '/build.sh'], { cwd: new URL('.', import.meta.url), stdio: 'inherit' })
