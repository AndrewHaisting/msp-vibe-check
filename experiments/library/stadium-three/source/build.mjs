import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { writeFile, mkdir } from 'node:fs/promises'
import { createMaterials } from './materials.mjs'
import { buildEnvelope } from './envelope.mjs'
import { buildWest } from './west.mjs'
import { buildRoof } from './roof.mjs'
import { buildBowl } from './bowl.mjs'
import { buildSite } from './site.mjs'

const M = await createMaterials()
const scene = new T.Scene()
scene.name = 'US Bank Stadium master'
const sections = [buildEnvelope, buildWest, buildRoof, buildBowl, buildSite].flatMap(build => build(M))
for (const section of sections) scene.add(section.finish())
scene.updateMatrixWorld(true)

const count = g => (g.index ? g.index.count : g.attributes.position.count) / 3
const stats = { nodes: 0, uniqueTriangles: 0, placedTriangles: 0, instancedBatches: 0, instances: 0, seats: 0, sections: {} }
const seen = new Set()
scene.traverse(node => {
  if (!node.isMesh) return
  const tris = count(node.geometry), copies = node.isInstancedMesh ? node.count : 1
  stats.nodes++
  if (!seen.has(node.geometry)) { seen.add(node.geometry); stats.uniqueTriangles += tris }
  stats.placedTriangles += tris * copies
  if (node.isInstancedMesh) { stats.instancedBatches++; stats.instances += copies }
  if (/seats/.test(node.name)) stats.seats += copies
  const row = stats.sections[node.parent.name] ??= { meshes: 0, placedTriangles: 0, instances: 0 }
  row.meshes++; row.placedTriangles += tris * copies; if (node.isInstancedMesh) row.instances += copies
})
const glb = new Uint8Array(await new GLTFExporter().parseAsync(scene, { binary: true, onlyVisible: true, maxTextureSize: 8192 }))
await mkdir('output', { recursive: true })
await writeFile('output/master.glb', glb)
stats.bytes = glb.byteLength
await writeFile('output/build-stats.json', JSON.stringify(stats, null, 2) + '\n')
console.log(JSON.stringify({ ...stats, sections: undefined }))
