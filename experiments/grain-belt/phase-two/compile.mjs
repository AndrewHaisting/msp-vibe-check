import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { weld, simplify } from '@gltf-transform/functions'
import { MeshoptSimplifier } from 'meshoptimizer'
import { mkdir, stat, writeFile } from 'node:fs/promises'
import { validate } from '../toolchains/validate.mjs'

function count(doc) {
  let triangles = 0
  doc.getRoot().getDefaultScene().traverse(node => {
    const instances = node.getExtension('EXT_mesh_gpu_instancing')?.listAttributes()[0].getCount() ?? 1
    for (const p of node.getMesh()?.listPrimitives() ?? []) {
      if (p.getMode() !== 4) throw Error('Expected triangles')
      triangles += instances * (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3
    }
  })
  return triangles
}

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
await MeshoptSimplifier.ready
await mkdir('out', { recursive: true })
const settings = { ratio: .1, error: .01 }
const rows = []
for (const id of ['A1','A2']) {
  const input = '../phase-one/' + id + '.glb'
  const output = 'out/' + id + '.glb'
  const doc = await io.read(input)
  const before = count(doc)
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ...settings }))
  await io.write(output, doc)
  await validate(output)
  const after = count(await io.read(output))
  if (!(after > 0 && after < before)) throw Error('No reduction')
  rows.push({ id, before, after, bytesBefore: (await stat(input)).size, bytesAfter: (await stat(output)).size })
}
await writeFile('out/metrics.json', JSON.stringify({ settings, rows }, null, 2))
