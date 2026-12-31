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

if (import.meta.main) {
  assert.ok(process.argv.length > 2, 'Pass at least one GLB path')
  for (const file of process.argv.slice(2)) await validate(file)
}
