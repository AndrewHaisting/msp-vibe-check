import { readFile } from 'node:fs/promises'
import { validateBytes } from 'gltf-validator'
import assert from 'node:assert/strict'

export async function validate(file) {
  const bytes = await readFile(file)
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', 'Expected a GLB')
  const { issues } = await validateBytes(new Uint8Array(bytes), { uri: file })
  console.log(file, issues.numErrors, 'errors,', issues.numWarnings, 'warnings')
  if (issues.numWarnings || issues.numErrors) console.log(issues.messages.slice(0, 10))
  assert.equal(issues.numErrors, 0)
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
  for (const item of [...json.buffers, ...json.images ?? []]) {
    assert.ok(!item.uri || item.uri.startsWith('data:'), 'External resource: ' + item.uri)
  }
  return bytes
}

export async function runValidate(args) {
  if (args.some(arg => arg === '--help' || arg === '-h')) {
    console.log(`Check self-contained GLBs. Errors fail the command. Warnings are reported.

  npm run oven -- validate <file.glb> [more.glb ...]
  npm run oven -- stadium-three 200
  npm run oven -- validate out/stadium-three/200m.glb`)
    return
  }
  if (!args.length) {
    console.error('Usage: npm run oven -- validate <file.glb> [more.glb ...]. See npm run oven -- validate --help')
    process.exit(1)
  }
  for (const file of args) await validate(file)
}

if (import.meta.main) await runValidate(process.argv.slice(2))
