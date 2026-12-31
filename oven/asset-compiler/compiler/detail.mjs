import { MeshoptSimplifier as simplify } from 'meshoptimizer'
import { Vector3 } from 'three'
import sharp from 'sharp'
import { batch } from './batch.mjs'
import { maps } from './output.mjs'

const size = box=>box.getSize(new Vector3()).length()
const factor = instance=>instance.matrix.getMaxScaleOnAxis()

function reduce(part,instances,pixel) {
  const {indices,attributes,material} = part
  const pos=attributes.POSITION
  const scale=Math.max(...instances.map(factor))
  const length=size(part.bounds)*scale
  const emissive=material.emissiveFactor?.some(x=>x>0)
  const flags=['ErrorAbsolute']
  if (length>pixel*24) flags.push('LockBorder')
  else flags.push('Permissive')
  const error=pixel*(emissive ? .2 : .38)/scale
  const target=Math.min(indices.length, length>pixel*24 ? 12 : 18)
  const [next]=indices.length>target ? simplify.simplify(indices,pos,3,target,error,flags) : [indices.slice()]
  if (!next.length) return
  const [remap,count]=simplify.compactMesh(next)
  const attrs={}
  const uvs=new Set(maps(material).map(t=>'TEXCOORD_'+(t.texCoord??0)))
  for (const [k,array] of Object.entries(attributes)) {
    if (k.startsWith('TEXCOORD_') && !uvs.has(k)) continue
    if (k==='TANGENT' && !material.normalTexture) continue
    const width=array.length/(pos.length/3)
    const data=new Float32Array(count*width)
    for (let i=0;i<remap.length;i++) {
      const j=remap[i]
      if (j>=count) continue
      for (let a=0;a<width;a++) data[j*width+a]=array[i*width+a]
    }
    attrs[k]=data
  }
  return {indices:next,attributes:attrs,instances,material}
}

function density(part,coord,aspect) {
  const pos=part.attributes.POSITION
  const uv=part.attributes['TEXCOORD_'+coord]
  if (!uv) throw Error('Missing texture coordinates')
  const histogram=new Float64Array(257)
  let sum=0
  const index=part.indices
  for (let i=0;i<index.length;i+=3) {
    const a=index[i], b=index[i+1], c=index[i+2]
    const ux=uv[2*b]-uv[2*a],uy=(uv[2*b+1]-uv[2*a+1])*aspect
    const vx=uv[2*c]-uv[2*a],vy=(uv[2*c+1]-uv[2*a+1])*aspect
    const det=ux*vy-vx*uy
    if (Math.abs(det)<1e-12) continue
    let u=0,v=0,aa=0,bb=0,ab=0
    for (let j=0;j<3;j++) {
      const x=pos[3*b+j]-pos[3*a+j],y=pos[3*c+j]-pos[3*a+j]
      u+=(x*vy-y*uy)**2
      v+=(y*ux-x*vx)**2
      aa+=x*x
      bb+=y*y
      ab+=x*y
    }
    const area=Math.sqrt(Math.max(0,aa*bb-ab*ab))
    const value=Math.sqrt(Math.max(u,v))/Math.abs(det)
    if (!value) continue
    histogram[Math.max(0,Math.min(256,128+Math.ceil(Math.log2(value)*8)))]+=area
    sum+=area
  }
  let cursor=0
  for (let j=0;j<histogram.length;j++) {
    cursor+=histogram[j]
    if (cursor>sum*.97) return 2**((j-128)/8)
  }
  return 0
}

export async function resizeTextures(primitives,textures,pixel) {
  const info = new Map()
  for (const part of primitives) {
    const mat=part.material
    const scale=Math.max(...part.instances.map(factor))
    const samples=new Map()
    for (const map of maps(mat)) {
      const {image}=textures[map.index]
      if (!info.has(image)) {
        const {width,height}=await sharp(image.bytes).metadata()
        info.set(image,{width,height,demand:0,color:false,limit:0})
      }
      const item=info.get(image)
      const aspect=item.height/item.width
      const uv=map.texCoord ?? 0
      const key=uv+','+aspect
      if (!samples.has(key)) samples.set(key,density(part,uv,aspect))
      const color=map===mat.pbrMetallicRoughness?.baseColorTexture || map===mat.emissiveTexture
      const width=samples.get(key)*scale*(color?1.85:1.05)/pixel
      item.demand=Math.max(item.demand,width)
      const near=pixel<.025
      const limit=map===mat.emissiveTexture ? (near?2048:768) : color ? (near?3072:1024) : (near?1280:512)
      item.limit=Math.max(item.limit,limit)
      item.color ||= color
    }
  }
  const resized=new Map()
  for (const [source,{width,height,demand,color,limit}] of info) {
    const requested=Math.max(64,Math.ceil(demand/16)*16)
    const scale=Math.min(1,requested/width,limit/Math.max(width,height))
    if (scale>.95) {
      resized.set(source,source)
      continue
    }
    const image=sharp(source.bytes).resize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)),{fit:'fill'})
    if (color) image.pipelineColourspace('scrgb').toColourspace('srgb')
    let mimeType=source.mimeType
    if (!color && mimeType==='image/png') {
      const {hasAlpha}=await sharp(source.bytes).metadata()
      if (!hasAlpha) mimeType='image/jpeg'
    }
    if (mimeType==='image/jpeg') image.jpeg({quality:color?92:94,chromaSubsampling:'4:4:4',optimiseCoding:true})
    else image.png()
    resized.set(source,{mimeType,bytes:await image.toBuffer()})
  }
  return textures.map(t=>({...t,image:resized.get(t.image)}))
}

export async function detail(scene,pixel) {
  await simplify.ready
  const primitives=[]
  for (const part of scene.primitives) {
    const groups=new Map()
    for (const ins of part.instances) {
      const diagonal=size(part.bounds.clone().applyMatrix4(ins.matrix))
      if (diagonal<pixel*.78) continue
      const bucket=Math.floor(Math.log2(factor(ins))/2)
      if (!groups.has(bucket)) groups.set(bucket,[])
      groups.get(bucket).push(ins)
    }
    for (const instances of groups.values()) {
      const reduced=reduce(part,instances,pixel)
      if (reduced) primitives.push(reduced)
    }
  }
  if (!primitives.length) {
    const largest=scene.primitives.reduce((a,b)=>size(a.bounds)>size(b.bounds)?a:b)
    primitives.push(largest)
  }
  return {primitives:batch(primitives),textures:await resizeTextures(primitives,scene.textures,pixel)}
}
