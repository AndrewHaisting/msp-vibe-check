import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const allowed = new Set(['EXT_mesh_gpu_instancing', 'KHR_materials_emissive_strength', 'KHR_mesh_quantization', 'KHR_materials_specular'])
const bytes = await readFile(process.argv[2] ?? 'output/master.glb')
const length = bytes.readUInt32LE(12)
const json = JSON.parse(bytes.toString('utf8', 20, 20 + length))
const body = bytes.subarray(20 + length + 8)
const kinds = { 5126: [Float32Array, 4], 5125: [Uint32Array, 4], 5123: [Uint16Array, 2], 5121: [Uint8Array, 1] }
const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }
function read(i) {
  const a = json.accessors[i], v = json.bufferViews[a.bufferView], [Kind, size] = kinds[a.componentType], n = width[a.type]
  assert.ok(!v.byteStride || v.byteStride === size * n, 'Interleaved view')
  const start = (v.byteOffset ?? 0) + (a.byteOffset ?? 0)
  return new Kind(body.buffer.slice(body.byteOffset + start, body.byteOffset + start + a.count * n * size))
}
const report = { bytes: bytes.length, extensions: json.extensionsUsed, nodes: json.nodes.length, topLevel: [], meshes: json.meshes.length, materials: json.materials.length, images: json.images?.map(i => i.name ?? i.mimeType).length, uniqueTriangles: 0, placedTriangles: 0, instancedBatches: 0, instances: 0, seatInstances: 0, reversedTriangles: {}, badTransforms: 0, nonFinite: 0 }
for (const e of json.extensionsUsed ?? []) assert.ok(allowed.has(e), 'Unexpected extension ' + e)
assert.ok(!json.cameras && !json.animations && !json.skins)
const triangles = new Map()
json.meshes.forEach((mesh, id) => {
  let total = 0
  for (const p of mesh.primitives) {
    assert.ok(p.material !== undefined, 'Missing material on ' + mesh.name)
    assert.ok((p.mode ?? 4) === 4, 'Non triangle primitive')
    const pos = read(p.attributes.POSITION), nor = read(p.attributes.NORMAL), idx = p.indices === undefined ? Uint32Array.from({ length: pos.length / 3 }, (_, i) => i) : read(p.indices)
    if (![...pos.subarray(0, 3e6)].every(Number.isFinite)) report.nonFinite++
    let bad = 0
    for (let i = 0; i < idx.length; i += 3) {
      const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3]
      const u = [0, 1, 2].map(k => pos[b + k] - pos[a + k]), v = [0, 1, 2].map(k => pos[c + k] - pos[a + k])
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
      if (Math.hypot(...n) > 1e-7 && n[0] * nor[a] + n[1] * nor[a + 1] + n[2] * nor[a + 2] < 0) bad++
    }
    const name = json.nodes.find(x => x.mesh === id)?.name ?? mesh.name
    if (bad) report.reversedTriangles[name] = bad
    total += idx.length / 3
  }
  triangles.set(id, total); report.uniqueTriangles += total
})
for (const node of json.nodes) if (node.mesh !== undefined) {
  const e = node.extensions?.EXT_mesh_gpu_instancing
  let copies = 1
  if (e) {
    const s = read(e.attributes.SCALE)
    copies = s.length / 3
    if (s.some(x => !(x > 0) || !Number.isFinite(x))) report.badTransforms++
    report.instancedBatches++; report.instances += copies
    if (/seats/.test(node.name)) report.seatInstances += copies
  }
  report.placedTriangles += copies * triangles.get(node.mesh)
}
report.topLevel = json.scenes[0].nodes.map(i => json.nodes[i].name)
assert.equal(report.badTransforms, 0); assert.equal(report.nonFinite, 0)
await writeFile('output/audit.json', JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify(report))
