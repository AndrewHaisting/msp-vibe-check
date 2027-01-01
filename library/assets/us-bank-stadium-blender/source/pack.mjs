import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const [input, output] = process.argv.slice(2)
const bytes = await readFile(input)
const jsonLength = bytes.readUInt32LE(12)
const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength))
const body = bytes.subarray(28 + jsonLength)
const slice = view => body.subarray(view.byteOffset ?? 0, (view.byteOffset ?? 0) + view.byteLength)
let contents = gltf.bufferViews.map(slice)

function texturedOnFirstSet(material) {
  const { pbrMetallicRoughness: surface = {}, normalTexture, occlusionTexture, emissiveTexture } = material
  return [surface.baseColorTexture, surface.metallicRoughnessTexture, normalTexture, occlusionTexture, emissiveTexture]
    .some(texture => texture && (texture.texCoord ?? 0) === 0)
}

function dropUnusedCoordinates() {
  const plain = new Set(gltf.materials.filter(material => !texturedOnFirstSet(material)))
  for (const { attributes, material } of gltf.meshes.flatMap(mesh => mesh.primitives)) {
    if (!plain.has(gltf.materials[material])) continue
    delete attributes.TEXCOORD_0
    if (attributes.TEXCOORD_1 === undefined) continue
    attributes.TEXCOORD_0 = attributes.TEXCOORD_1
    delete attributes.TEXCOORD_1
  }
  for (const { occlusionTexture } of plain) if (occlusionTexture) occlusionTexture.texCoord = 0
}

function keepReferenced(list, holders) {
  const kept = [...new Set(holders.map(([holder, key]) => holder[key]))].sort((a, b) => a - b)
  const moved = new Map(kept.map((from, to) => [from, to]))
  for (const [holder, key] of holders) holder[key] = moved.get(holder[key])
  return kept.map(index => list[index])
}

function compact() {
  const accessorHolders = gltf.meshes.flatMap(mesh => mesh.primitives).flatMap(primitive => [
    ...Object.keys(primitive.attributes).map(key => [primitive.attributes, key]),
    ...(primitive.indices === undefined ? [] : [[primitive, 'indices']]),
  ])
  for (const node of gltf.nodes) {
    const { attributes } = node.extensions?.EXT_mesh_gpu_instancing ?? {}
    if (attributes) accessorHolders.push(...Object.keys(attributes).map(key => [attributes, key]))
  }
  gltf.accessors = keepReferenced(gltf.accessors, accessorHolders)
  const viewHolders = [...gltf.accessors, ...gltf.images].map(item => [item, 'bufferView'])
  const views = gltf.bufferViews.map((view, index) => ({ view, data: contents[index] }))
  const kept = keepReferenced(views, viewHolders)
  gltf.bufferViews = kept.map(({ view }) => view)
  contents = kept.map(({ data }) => data)
}

dropUnusedCoordinates()
compact()

const roles = new Map()
for (const { attributes, material } of gltf.meshes.flatMap(mesh => mesh.primitives)) {
  roles.set(attributes.NORMAL, 'normal')
  const { occlusionTexture } = gltf.materials[material]
  const occlusion = occlusionTexture && attributes[`TEXCOORD_${occlusionTexture.texCoord ?? 0}`]
  if (occlusion !== undefined) roles.set(occlusion, 'occlusion')
}

function floats(accessor) {
  const view = contents[accessor.bufferView]
  const start = view.byteOffset + (accessor.byteOffset ?? 0)
  const size = { VEC3: 3, VEC2: 2 }[accessor.type]
  return new Float32Array(view.buffer.slice(start, start + accessor.count * size * 4))
}

const encoders = {
  normal(accessor) {
    const from = floats(accessor), to = new Int8Array(accessor.count * 4)
    for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) to[i * 4 + k] = Math.round(from[i * 3 + k] * 127)
    return { data: to, componentType: 5120 }
  },
  occlusion(accessor) {
    const from = floats(accessor), to = new Uint8Array(accessor.count * 4)
    for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 2; k++) to[i * 4 + k] = Math.round(Math.min(1, Math.max(0, from[i * 2 + k])) * 255)
    return { data: to, componentType: 5121 }
  },
}

for (const [index, role] of roles) {
  const accessor = gltf.accessors[index]
  if (accessor.componentType !== 5126) throw new Error(`Unexpected ${role} component type`)
  const shared = gltf.accessors.filter(a => a.bufferView === accessor.bufferView).length
  if (shared !== 1) throw new Error('Shared buffer view')
  const { data, componentType } = encoders[role](accessor)
  contents[accessor.bufferView] = Buffer.from(data.buffer)
  Object.assign(accessor, { componentType, normalized: true })
  delete accessor.min
  delete accessor.max
  gltf.bufferViews[accessor.bufferView].byteStride = 4
}

for (const image of gltf.images) {
  const source = contents[image.bufferView]
  if (source.length < 1e6) continue
  contents[image.bufferView] = await sharp(source).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toBuffer()
  image.mimeType = 'image/jpeg'
}

let offset = 0
const pieces = contents.map((data, index) => {
  const padding = Buffer.alloc((4 - data.length % 4) % 4)
  Object.assign(gltf.bufferViews[index], { byteOffset: offset, byteLength: data.length })
  offset += data.length + padding.length
  return [data, padding]
}).flat()
for (const list of ['extensionsUsed', 'extensionsRequired']) gltf[list] = [...new Set([...(gltf[list] ?? []), 'KHR_mesh_quantization'])]
gltf.buffers = [{ byteLength: offset }]
let json = Buffer.from(JSON.stringify(gltf))
json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, ' ')])
const head = Buffer.alloc(20), chunk = Buffer.alloc(8)
head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + json.length + offset, 8)
head.writeUInt32LE(json.length, 12); head.write('JSON', 16)
chunk.writeUInt32LE(offset, 0); chunk.write('BIN\0', 4)
await writeFile(output, Buffer.concat([head, json, chunk, ...pieces]))
console.log(`${input} ${bytes.length} -> ${output} ${28 + json.length + offset}`)
