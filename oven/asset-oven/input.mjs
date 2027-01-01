import { readFile } from 'node:fs/promises'
import { Box3, Matrix4, Quaternion, Vector3 } from 'three'

const components = {SCALAR:1, VEC2:2, VEC3:3, VEC4:4}
const formats = {
  5120:[Int8Array,127],
  5121:[Uint8Array,255],
  5122:[Int16Array,32767],
  5123:[Uint16Array,65535],
  5125:[Uint32Array,4294967295],
  5126:[Float32Array,1]
}

function transform(trs) {
  if (trs.matrix) return new Matrix4().fromArray(trs.matrix)
  return new Matrix4().compose(
    new Vector3(...(trs.translation ?? [0,0,0])),
    new Quaternion(...(trs.rotation ?? [0,0,0,1])),
    new Vector3(...(trs.scale ?? [1,1,1]))
  )
}

function binary(bytes) {
  if (bytes.toString('ascii',0,4) !== 'glTF' || bytes.readUInt32LE(4) !== 2) throw Error('Expected a GLB 2.0 file')
  const end = 20 + bytes.readUInt32LE(12)
  const doc = JSON.parse(bytes.toString('utf8',20,end))
  if (doc.buffers.length !== 1 || doc.buffers[0].uri || bytes.toString('ascii',end+4,end+8) !== 'BIN\0') throw Error('Expected one embedded buffer')
  const data = bytes.subarray(end+8)
  const cache = new Map()
  function view(index) {
    const {byteOffset=0,byteLength} = doc.bufferViews[index]
    return data.subarray(byteOffset,byteOffset+byteLength)
  }
  function accessor(index) {
    if (cache.has(index)) return cache.get(index)
    const {componentType,count,type,normalized,bufferView,byteOffset=0,sparse} = doc.accessors[index]
    if (sparse || bufferView == null || !components[type]) throw Error('Unsupported accessor layout')
    const width = components[type]
    const [Typed,limit] = formats[componentType]
    const b = view(bufferView)
    const stride = doc.bufferViews[bufferView].byteStride / Typed.BYTES_PER_ELEMENT || width
    const source = new Typed(b.buffer,b.byteOffset+byteOffset,(count-1)*stride+width)
    const array = normalized || stride !== width
      ? Float32Array.from({length:count*width},(_,i)=>{
          const v = source[Math.floor(i/width)*stride + i%width]
          return normalized ? Math.max(-1,v/limit) : v
        })
      : source
    cache.set(index,array)
    return array
  }
  return {doc,view,accessor}
}

export async function load(file) {
  const bytes = await readFile(file)
  const {doc,view,accessor} = binary(bytes)
  if (doc.animations?.length || doc.skins?.length) throw Error('Expected static geometry')
  const materials = [...(doc.materials ?? []),{}]
  const supported=new Set(['KHR_mesh_quantization','KHR_materials_emissive_strength','KHR_materials_specular','EXT_mesh_gpu_instancing'])
  if ((doc.extensionsRequired ?? []).some(ext=>!supported.has(ext))) throw Error('Required extension is unsupported')
  for (const material of materials) {
    const ext=material.extensions ?? {}
    const spec=ext.KHR_materials_specular
    if (Object.keys(ext).some(k=>!supported.has(k)) || spec?.specularTexture || spec?.specularColorTexture || spec?.specularColorFactor) throw Error('Unsupported PBR extension')
    for (const obj of [material,material.pbrMetallicRoughness ?? {}]) {
      if (Object.values(obj).some(map=>map?.index!=null && (map.extensions || map.texCoord>1))) throw Error('Unsupported UV mapping')
    }
  }
  const images = (doc.images ?? []).map(image=>{
    if (image.bufferView == null || !['image/jpeg','image/png'].includes(image.mimeType)) throw Error('Expected an embedded PNG or JPEG')
    return {mimeType:image.mimeType,bytes:view(image.bufferView)}
  })
  const textures = (doc.textures ?? []).map(({source,sampler})=>({image:images[source],sampler:doc.samplers?.[sampler] ?? {}}))
  const primitives = []
  const meshes = new Map()
  function geometry(index) {
    if (meshes.has(index)) return meshes.get(index)
    const list = doc.meshes[index].primitives.map(prim=>{
      if ((prim.mode ?? 4) !== 4 || prim.targets) throw Error('Expected static triangles')
      const attributes = Object.fromEntries(Object.entries(prim.attributes).map(([k,i])=>[k,accessor(i)]))
      const positions = attributes.POSITION
      if (!(positions instanceof Float32Array)) throw Error('Expected float positions')
      const indices = prim.indices == null ? Uint32Array.from({length:positions.length/3},(_,i)=>i) : new Uint32Array(accessor(prim.indices))
      const bounds = new Box3().setFromArray(positions)
      const material = materials[prim.material ?? (materials.length-1)]
      const item = {attributes,indices,material,bounds,instances:[]}
      primitives.push(item)
      return item
    })
    meshes.set(index,list)
    return list
  }
  const bounds = new Box3()
  function visit(index,parent) {
    const node = doc.nodes[index]
    const matrix = parent.clone().multiply(transform(node))
    if (node.mesh != null) {
      const parts = geometry(node.mesh)
      const inst = node.extensions?.EXT_mesh_gpu_instancing?.attributes
      const count = inst ? doc.accessors[Object.values(inst)[0]].count : 1
      const slice = (key,i)=>{
        if (inst?.[key] == null) return
        const width = components[doc.accessors[inst[key]].type]
        return accessor(inst[key]).subarray(i*width,i*width+width)
      }
      for (let i=0;i<count;i++) {
        const world = inst ? matrix.clone().multiply(transform({
          translation:slice('TRANSLATION',i),rotation:slice('ROTATION',i),scale:slice('SCALE',i)
        })) : matrix
        const instance = {matrix:world,color:slice('_COLOR_0',i)}
        for (const part of parts) {
          part.instances.push(instance)
          bounds.union(part.bounds.clone().applyMatrix4(world))
        }
      }
    }
    for (const child of node.children ?? []) visit(child,matrix)
  }
  for (const index of doc.scenes[doc.scene ?? 0].nodes) visit(index,new Matrix4())
  if (!primitives.length || bounds.isEmpty()) throw Error('Empty scene')
  return {bounds,primitives,materials,textures,images,bytes:bytes.length}
}

export function counts(scene) {
  let triangles=0, draws=0, instances=0, unique=0
  for (const part of scene.primitives) {
    const count = part.instances.length
    triangles+=part.indices.length*count/3
    unique+=part.indices.length/3
    instances+=count
    draws++
  }
  return {triangles,unique,instances,draws}
}
