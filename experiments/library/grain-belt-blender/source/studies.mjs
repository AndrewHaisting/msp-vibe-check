import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { Box3, BufferAttribute, BufferGeometry, DoubleSide, FrontSide, Group, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { validateBytes } from 'gltf-validator'
import assert from 'node:assert/strict'

const path = name => new URL('../' + name, import.meta.url)
const read = name => JSON.parse(readFileSync(path(name), 'utf8'))
const save = (name, value) => writeFileSync(path('evidence/' + name + '.json'), JSON.stringify(value, null, 2) + '\n')
const file = readFileSync(path('dist/master.glb'))
const jsonLength = file.readUInt32LE(12)
const gltf = JSON.parse(file.toString('utf8', 20, 20 + jsonLength))
const binaryStart = file.byteOffset + 28 + jsonLength
const fields = new Map()
function attribute(index) {
  if (fields.has(index)) return fields.get(index)
  const a = gltf.accessors[index]
  const v = gltf.bufferViews[a.bufferView]
  assert(!a.sparse && !v.byteStride && v.buffer === 0)
  const Data = {5126:Float32Array, 5125:Uint32Array, 5123:Uint16Array, 5121:Uint8Array}[a.componentType]
  const width = {VEC3:3, SCALAR:1}[a.type]
  const data = new Data(file.buffer, binaryStart + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), a.count * width)
  const result = new BufferAttribute(data, width)
  fields.set(index, result)
  return result
}

const materials = gltf.materials.map(m => new MeshBasicMaterial({name:m.name,side:m.doubleSided ? DoubleSide : FrontSide}))
const parts = gltf.meshes.map(m => m.primitives.map(p => {
  assert((p.mode ?? 4) === 4)
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', attribute(p.attributes.POSITION))
  geometry.setIndex(attribute(p.indices))
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return {geometry, material:materials[p.material], name:m.name}
}))
const scene = new Group()
let placements = 0
let primitives = 0
let triangles = 0
function place(index, parent) {
  const item = gltf.nodes[index]
  const node = new Group()
  if (item.translation) node.position.fromArray(item.translation)
  if (item.rotation) node.quaternion.fromArray(item.rotation)
  if (item.scale) node.scale.fromArray(item.scale)
  if (item.matrix) {
    node.matrix.fromArray(item.matrix)
    node.matrixAutoUpdate = false
  }
  parent.add(node)
  if (item.mesh !== undefined) {
    placements++
    for (const part of parts[item.mesh]) {
      const mesh = new Mesh(part.geometry, part.material)
      mesh.name = part.name
      mesh.userData.placement = item.name
      triangles += part.geometry.index.count / 3
      primitives++
      node.add(mesh)
    }
  }
  for (const k of item.children ?? []) place(k, node)
}
for (const node of gltf.scenes[gltf.scene].nodes) place(node, scene)
scene.updateMatrixWorld(true)
const bounds = new Box3().setFromObject(scene, true)
const raycast = (eye,target) => {
  const ray = new Raycaster(eye, target.clone().sub(eye).normalize(), .001, 2)
  const hit = ray.intersectObject(scene, true)[0]
  assert(hit, 'Missing surface at ' + eye.toArray())
  return hit
}
const vector = a => new Vector3().fromArray(a)
const poses = {}
const distances = {}
const surfaces = {}
for (const [name,seed] of Object.entries(read('source/route.json'))) {
  const eye = vector(seed.eye)
  const target = vector(seed.target)
  if (!seed.wide) {
    poses[name] = seed
    if (target.length() === 0) distances[name] = eye.length()
    continue
  }
  const anchor = raycast(eye, target).point
  for (const [key,distance,direction] of [[name,.1,eye.clone().sub(anchor)],[name+'1',1,vector(seed.wide)]]) {
    const origin = anchor.clone().addScaledVector(direction.normalize(),distance)
    const hit = raycast(origin, anchor)
    const error = hit.point.distanceTo(anchor)
    surfaces[key] = {
      mesh:hit.object.name, part:hit.object.userData.placement, finish:hit.object.material.name,
      rangeM:hit.distance, errorM:error, point:hit.point.toArray()
    }
    console.log(key,hit.object.name,hit.object.material.name,hit.distance.toFixed(6),error.toFixed(7))
    assert(error < .00001, 'Obstructed surface study ' + key)
    poses[key] = {eye:origin.toArray(),target:anchor.toArray()}
  }
}
assert(!gltf.cameras && !gltf.extensions?.KHR_lights_punctual)
assert(gltf.buffers.length === 1 && !gltf.buffers[0].uri)
assert(gltf.images.every(m => !m.uri && ['image/png','image/jpeg'].includes(m.mimeType)))
const emissive = gltf.materials.filter(m => m.emissiveFactor?.some(x=>x>0)).map(m => ({
  name:m.name, rgb:m.emissiveFactor, strength:m.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1
}))
assert.equal(emissive.length, 5)
const {issues} = await validateBytes(new Uint8Array(file), {maxIssues:0})
const info = {}
for (const m of issues.messages) info[m.code] = (info[m.code] ?? 0) + 1
assert.equal(issues.numErrors + issues.numWarnings, 0)
const totals = {
  placements, meshes:parts.length, primitives, triangles, images:gltf.images.length,
  materials:materials.length, bytes:file.length, sha256:createHash('sha256').update(file).digest('hex')
}
console.log(totals)
save('poses',poses)
save('inspection',{
  ...totals, extentsM:[bounds.min.toArray(),bounds.max.toArray()], extensions:gltf.extensionsUsed, emissive,
  errors:issues.numErrors, warnings:issues.numWarnings, info, distancesFromCenterM:distances, surfaces
})
