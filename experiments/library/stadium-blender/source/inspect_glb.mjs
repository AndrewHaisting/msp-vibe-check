import { readFile } from 'node:fs/promises'

const bytes = await readFile(process.argv[2])
const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)))
const count = mesh => mesh.primitives.reduce((sum, p) => sum + gltf.accessors[p.indices ?? p.attributes.POSITION].count / 3, 0)
const batches = gltf.nodes.filter(n => n.extensions?.EXT_mesh_gpu_instancing).map(n => ({
  name: n.name,
  mesh: gltf.meshes[n.mesh].name,
  instances: gltf.accessors[Object.values(n.extensions.EXT_mesh_gpu_instancing.attributes)[0]].count,
  triangles: count(gltf.meshes[n.mesh]),
  scaled: 'SCALE' in n.extensions.EXT_mesh_gpu_instancing.attributes,
}))
const unique = gltf.meshes.reduce((sum, m) => sum + count(m), 0)
const instanced = batches.reduce((sum, b) => sum + b.instances * b.triangles, 0)
const roots = gltf.scenes[gltf.scene ?? 0].nodes.map(i => gltf.nodes[i])
console.log(JSON.stringify({
  bytes: bytes.length, nodes: gltf.nodes.length, meshes: gltf.meshes.length, uniqueTriangles: unique,
  instancedTriangles: instanced, submittedTriangles: unique - batches.reduce((s, b) => s + b.triangles, 0) + instanced,
  extensions: gltf.extensionsUsed, images: gltf.images?.map(i => i.name + ' ' + i.mimeType),
  primitivesWithoutMaterial: gltf.meshes.flatMap(m => m.primitives).filter(p => p.material === undefined).length,
  lights: gltf.extensions?.KHR_lights_punctual?.lights?.length ?? 0, cameras: gltf.cameras?.length ?? 0,
  uvTransforms: JSON.stringify(gltf.materials).includes('KHR_texture_transform'),
  sections: roots.map(n => n.name), batches,
}, null, 1))
