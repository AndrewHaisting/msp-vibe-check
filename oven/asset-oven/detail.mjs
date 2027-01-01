import { MeshoptSimplifier as simplify } from 'meshoptimizer'
import { Vector3 } from 'three'
import sharp from 'sharp'
import { batch, merge } from './batch.mjs'
import { maps } from './output.mjs'

const size = box=>box.getSize(new Vector3()).length()
const middlePixel = .1
const farPixel = 1
const crowdSize = 8
const crowdError = 1.25
const factor = instance=>instance.matrix.getMaxScaleOnAxis()

function simplifySurface({indices,attributes,material},target,error,flags) {
  const {POSITION,NORMAL}=attributes
  const count=POSITION.length/3
  const coords=[...new Set(maps(material).map(t=>t.texCoord??0))]
  const width=3+coords.length*2
  const surface=new Float32Array(count*width)
  const weights=Array(3).fill(error/2)
  if (NORMAL) for (let i=0;i<count;i++) for (let k=0;k<3;k++) surface[i*width+k]=NORMAL[i*3+k]
  for (const [slot,coord] of coords.entries()) {
    const uv=attributes['TEXCOORD_'+coord]
    for (let i=0;i<count;i++) for (let k=0;k<2;k++) surface[i*width+3+slot*2+k]=uv[i*2+k]
    const metersPerTexture=density({indices,attributes},coord,1)
    weights.push(metersPerTexture/2,metersPerTexture/2)
  }
  return simplify.simplifyWithAttributes(indices,POSITION,3,surface,width,weights,null,target,error,flags)
}

function reduce(part,instances,pixel) {
  const {indices,attributes,material} = part
  const pos=attributes.POSITION
  const scale=Math.max(...instances.map(factor))
  const length=size(part.bounds)*scale
  const emissive=material.emissiveFactor?.some(x=>x>0)
  const flags=['ErrorAbsolute']
  const locked=length>pixel*24 && pixel<middlePixel
  flags.push(locked ? 'LockBorder' : 'Permissive')
  const error=pixel*(emissive ? .2 : .38)/scale
  const target=Math.min(indices.length, length>pixel*24 ? 12 : 18)
  const guarded=pixel>=middlePixel && pixel<farPixel
  const [next]=indices.length<=target ? [indices.slice()]
    : guarded ? simplifySurface(part,target,error,flags)
    : simplify.simplify(indices,pos,3,target,error,flags)
  if (!next.length) return
  return {...compact(part,next),instances}
}

function compact({attributes,material},next) {
  const pos=attributes.POSITION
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
  return {indices:next,attributes:attrs,material}
}

function mergeCrowds(primitives,pixel) {
  const crowds=new Map(),rest=[]
  for (const part of primitives) {
    if (part.instances.length<crowdSize) {
      rest.push(part)
      continue
    }
    const key=Object.keys(part.attributes).filter(k=>k!=='COLOR_0').sort().join()
    if (!crowds.has(part.material)) crowds.set(part.material,new Map())
    const layouts=crowds.get(part.material)
    if (!layouts.has(key)) layouts.set(key,[])
    layouts.get(key).push(part)
  }
  for (const layouts of crowds.values()) for (const group of layouts.values()) {
    const crowd=merge(group)
    const pos=crowd.attributes.POSITION
    const error=pixel*crowdError/simplify.getScale(pos,3)
    const [next]=simplify.simplifySloppy(crowd.indices,pos,3,null,0,error)
    if (next.length) rest.push({...compact(crowd,next),instances:crowd.instances})
  }
  return rest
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
    const image=sharp(source.bytes,{ignoreIcc:true}).resize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)),{fit:'fill'})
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

function withoutOcclusion(primitives) {
  const materials=new Map()
  return primitives.map(part=>{
    if (!materials.has(part.material)) {
      const {occlusionTexture,...material}=part.material
      materials.set(part.material,material)
    }
    return {...part,material:materials.get(part.material)}
  })
}

export async function detail(scene,pixel) {
  await simplify.ready
  const far=pixel>=farPixel
  const source=far ? withoutOcclusion(scene.primitives) : scene.primitives
  const primitives=[]
  for (const part of source) {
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
  if (far) primitives.splice(0,Infinity,...mergeCrowds(primitives,pixel))
  if (!primitives.length) {
    const largest=source.reduce((a,b)=>size(a.bounds)>size(b.bounds)?a:b)
    primitives.push(largest)
  }
  return {primitives:batch(primitives),textures:await resizeTextures(primitives,scene.textures,pixel)}
}
