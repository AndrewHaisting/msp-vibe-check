import { writeFile, mkdir } from 'node:fs/promises'
import { packed } from './pack.mjs'
import { dirname } from 'node:path'
import { Matrix4, Quaternion, Vector3 } from 'three'

export const identity = {matrix:new Matrix4()}
export const maps = material=>[
  material.pbrMetallicRoughness?.baseColorTexture,
  material.pbrMetallicRoughness?.metallicRoughnessTexture,
  material.normalTexture,material.emissiveTexture,material.occlusionTexture
].filter(Boolean)

function range(array,width) {
  const min = Array(width).fill(Infinity), max = Array(width).fill(-Infinity)
  for (let i=0;i<array.length;i++) {
    const k=i%width
    min[k]=Math.min(min[k],array[i])
    max[k]=Math.max(max[k],array[i])
  }
  if (![...min,...max].every(Number.isFinite)) throw Error('Invalid coordinates')
  return {min,max}
}

function aligned(n) {
  return n+(4-n%4)%4
}

export async function save(file,{primitives,textures}) {
  if (!primitives.length) throw Error('Compiler produced an empty model')
  const gltf = {
    asset:{version:'2.0',generator:'Layer and surface compiler'},
    scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],materials:[],
    accessors:[],bufferViews:[],buffers:[{byteLength:0}]
  }
  const used = new Set(), required = new Set()
  const data = []
  let length = 0
  function view(bytes,target) {
    const array = Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    data.push(array)
    const padding = aligned(array.length)-array.length
    if (padding) data.push(Buffer.alloc(padding))
    const index = gltf.bufferViews.push({buffer:0,byteOffset:length,byteLength:array.length,target})-1
    length+=array.length+padding
    return index
  }
  function accessor(array,width,bounds=false,index=false,key=null) {
    if (!array.length || array.length%width || width<1 || width>4) throw Error('Invalid attribute size')
    const type = width===1 ? 'SCALAR' : 'VEC'+width
    const count=array.length/width
    const {data,stride}=key ? packed(key,array,width) : {data:array}
    array=data
    if (array instanceof Int8Array) {
      used.add('KHR_mesh_quantization')
      required.add('KHR_mesh_quantization')
    }
    const componentType = array instanceof Int8Array ? 5120 : array instanceof Uint16Array ? 5123 : array instanceof Uint32Array ? 5125 : array instanceof Uint8Array ? 5121 : 5126
    if (componentType===5126 && !(array instanceof Float32Array)) throw Error('Expected float data')
    const record = {
      bufferView:view(array,index ? 34963 : 34962),componentType,type,count,
      ...(bounds ? range(array,width) : {}),
      ...(!index && componentType!==5126 ? {normalized:true} : {})
    }
    if (stride) gltf.bufferViews[record.bufferView].byteStride=stride
    return gltf.accessors.push(record)-1
  }
  const materialIds = new Map(), imageIds = new Map(), textureIds = new Map(), samplerIds = new Map()
  function textureId(index) {
    const {image,sampler={}} = textures[index]
    if (textureIds.has(index)) return textureIds.get(index)
    gltf.images ??= []
    gltf.samplers ??= []
    gltf.textures ??= []
    const key = JSON.stringify(sampler)
    if (!imageIds.has(image)) imageIds.set(image,gltf.images.push({mimeType:image.mimeType,bufferView:view(image.bytes)})-1)
    if (!samplerIds.has(key)) samplerIds.set(key,gltf.samplers.push(sampler)-1)
    const id = gltf.textures.push({source:imageIds.get(image),sampler:samplerIds.get(key)})-1
    textureIds.set(index,id)
    return id
  }
  function materialId(material) {
    if (materialIds.has(material)) return materialIds.get(material)
    const output = structuredClone(material)
    for (const map of maps(output)) {
      map.index = textureId(map.index)
      for (const ext of Object.keys(map.extensions ?? {})) used.add(ext)
    }
    for (const ext of Object.keys(output.extensions ?? {})) used.add(ext)
    const id = gltf.materials.push(output)-1
    materialIds.set(material,id)
    return id
  }
  for (const {attributes,indices,material,instances} of primitives) {
    const count = attributes.POSITION.length/3
    const prim = {attributes:{},material:materialId(material)}
    for (const [key,array] of Object.entries(attributes)) prim.attributes[key]=accessor(array,array.length/count,key==='POSITION',false,key)
    prim.indices=accessor(count<65536 ? new Uint16Array(indices) : new Uint32Array(indices),1,false,true)
    const node={mesh:gltf.meshes.push({primitives:[prim]})-1}
    if (instances.length===1 && !instances[0].color) {
      if (!instances[0].matrix.equals(identity.matrix)) node.matrix=instances[0].matrix.toArray()
    } else {
      const size = instances.length
      const translations = new Float32Array(size*3), rotations = new Float32Array(size*4), scales = new Float32Array(size*3)
      const colors = new Float32Array(size*3)
      let colored=false
      const t=new Vector3(),r=new Quaternion(),s=new Vector3()
      for (const [i,{matrix,color}] of instances.entries()) {
        matrix.decompose(t,r,s)
        if (s.x<0 || !new Matrix4().compose(t,r,s).elements.every((v,j)=>Math.abs(v-matrix.elements[j])<1e-5)) throw Error('Sheared or mirrored instance')
        t.toArray(translations,i*3)
        r.normalize().toArray(rotations,i*4)
        s.toArray(scales,i*3)
        colors.set(color?.subarray(0,3) ?? [1,1,1],i*3)
        if (color) colored=true
      }
      const attributes={TRANSLATION:accessor(translations,3,true),ROTATION:accessor(rotations,4),SCALE:accessor(scales,3)}
      if (colored) attributes._COLOR_0=accessor(colors,3)
      node.extensions={EXT_mesh_gpu_instancing:{attributes}}
      used.add('EXT_mesh_gpu_instancing')
      required.add('EXT_mesh_gpu_instancing')
    }
    gltf.scenes[0].nodes.push(gltf.nodes.push(node)-1)
  }
  if (used.size) gltf.extensionsUsed=[...used]
  if (required.size) gltf.extensionsRequired=[...required]
  gltf.buffers[0].byteLength=length
  const json=Buffer.from(JSON.stringify(gltf))
  const header=Buffer.alloc(28+aligned(json.length),32)
  header.write('glTF')
  header.writeUInt32LE(2,4)
  header.writeUInt32LE(header.length+length,8)
  header.writeUInt32LE(aligned(json.length),12)
  header.write('JSON',16)
  json.copy(header,20)
  header.writeUInt32LE(length,header.length-8)
  header.write('BIN\0',header.length-4)
  await mkdir(dirname(file),{recursive:true})
  await writeFile(file,Buffer.concat([header,...data]))
  return {bytes:header.length+length,images:imageIds.size,materials:materialIds.size}
}
