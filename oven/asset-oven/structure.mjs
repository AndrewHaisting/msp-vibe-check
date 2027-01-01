import { Box3, Vector3 } from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'
import sharp from 'sharp'
import { collect } from './components.mjs'
import { identity } from './output.mjs'

const vec=()=>new Vector3()
const unit=i=>vec().setComponent(i,1)
const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4

async function finish(material,textures,tiles) {
  const pbr=material.pbrMetallicRoughness ?? {}
  async function mean(map,color) {
    if (!map) return [1,1,1]
    const {image}=textures[map.index]
    if (!tiles.has(image)) {
      const data=await sharp(image.bytes).removeAlpha().toColourspace('srgb').resize(64,64,{fit:'fill'}).raw().toBuffer()
      tiles.set(image,data)
    }
    const buffer=tiles.get(image)
    const sum=[0,0,0]
    for (let i=0;i<buffer.length;i++) sum[i%3]+=color?linear(buffer[i]/255):buffer[i]/255
    return sum.map(a=>a*3/buffer.length)
  }
  const base=await mean(pbr.baseColorTexture,true)
  const mr=await mean(pbr.metallicRoughnessTexture,false)
  const color=base.map((v,k)=>v*(pbr.baseColorFactor?.[k] ?? 1))
  const roughness=mr[1]*(pbr.roughnessFactor ?? 1)
  const metal=mr[2]*(pbr.metallicFactor ?? 1)
  const bucket=Number(roughness>.62)+2*Number(metal>.45)
  return {color,roughness,metal,bucket}
}

function component({piece,ins,part,length},style) {
  const {POSITION:pos,COLOR_0:colors}=part.attributes
  const tint=style.color.map((v,k)=>v*(ins.color?.[k] ?? 1))
  const count=piece.vertices.length
  const points=new Float32Array(count*3)
  const remap=new Map()
  const stride=colors?colors.length*3/pos.length:0
  const p=vec(),color=vec()
  const center=vec(),box=new Box3()
  for (let j=0;j<count;j++) {
    const index=piece.vertices[j]
    p.fromArray(pos,index*3).applyMatrix4(ins.matrix)
    p.toArray(points,j*3)
    center.add(p)
    box.expandByPoint(p)
    remap.set(index,j)
    if (colors) {
      color.x+=colors[index*stride]
      color.y+=colors[index*stride+1]
      color.z+=colors[index*stride+2]
    }
  }
  if (colors) for (let k=0;k<3;k++) tint[k]*=color.getComponent(k)/count
  center.multiplyScalar(1/count)
  const indices=Uint32Array.from(piece.indices,i=>remap.get(i))
  const a=vec(),b=vec(),c=vec()
  let area=0
  for (let j=0;j<indices.length;j+=3) {
    a.fromArray(points,3*indices[j])
    b.fromArray(points,3*indices[j+1]).sub(a)
    c.fromArray(points,3*indices[j+2]).sub(a)
    area+=b.cross(c).length()*.5
  }
  return {points,indices,center,area,tint,style,length,box}
}

function major(points,center,start,exclude) {
  const v=start.clone(),w=vec(),p=vec()
  for (let k=0;k<12;k++) {
    w.set(0,0,0)
    for (let i=0;i<points.length;i+=3) {
      p.fromArray(points,i).sub(center)
      w.addScaledVector(p,p.dot(v))
    }
    if (exclude) w.addScaledVector(exclude,-w.dot(exclude))
    if (w.lengthSq()<1e-20) break
    w.normalize()
    const done=Math.abs(v.dot(w))>.99999999
    v.copy(w)
    if (done) break
  }
  return v
}

function fit({points,center,box}) {
  const d=box.getSize(vec())
  const a=major(points,center,unit(d.toArray().indexOf(Math.max(d.x,d.y,d.z))))
  const p=vec(),q=vec(),seed=vec()
  for (let i=0;i<points.length;i+=3) {
    p.fromArray(points,i).sub(center)
    p.addScaledVector(a,-a.dot(p))
    if (p.lengthSq()>seed.lengthSq()) seed.copy(p)
  }
  if (seed.lengthSq()<1e-18) return
  const b=major(points,center,seed.normalize(),a)
  const c=vec().crossVectors(a,b).normalize()
  b.crossVectors(c,a).normalize()
  const local=new Box3()
  for (let i=0;i<points.length;i+=3) {
    p.fromArray(points,i).sub(center)
    local.expandByPoint(q.set(a.dot(p),b.dot(p),c.dot(p)))
  }
  const mid=local.getCenter(vec())
  const origin=center.clone().addScaledVector(a,mid.x).addScaledVector(b,mid.y).addScaledVector(c,mid.z)
  const dims=local.getSize(vec()).toArray()
  const axes=[a,b,c].map((v,i)=>v.multiplyScalar(dims[i]*.5)).sort((a,b)=>b.lengthSq()-a.lengthSq())
  if (p.crossVectors(axes[0],axes[1]).dot(axes[2])<0) axes[2].negate()
  const lengths=axes.map(v=>v.length()*2)
  return {origin,axes,lengths}
}

function hull(shape,mode) {
  const [x,y,z]=shape.axes
  const points=[]
  const add=(a,b,c)=>points.push(...shape.origin.clone().addScaledVector(x,a).addScaledVector(y,b).addScaledVector(z,c).toArray())
  if (mode==='sheet' || mode==='cross') {
    for (const t of [-1,1]) {
      add(t,-1,0)
      add(t,1,0)
      if (mode==='cross') {
        add(t,0,-1)
        add(t,0,1)
      }
    }
    const indices=mode==='sheet'?[0,2,3,0,3,1]:[0,4,5,0,5,1,2,6,7,2,7,3]
    return {points,indices}
  }
  for (const t of [-1,1]) {
    add(t,-1,-1)
    add(t,1,-1)
    add(t,1,1)
    add(t,-1,1)
  }
  const indices=[0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]
  if (mode==='box') indices.push(0,2,1,0,3,2,4,5,6,4,6,7)
  return {points,indices}
}

function approximate(item,pixel) {
  const shape=fit(item)
  if (!shape) return
  const [l,w,h]=shape.lengths
  const boxArea=2*(l*w+l*h+w*h)
  const regular=item.area>boxArea*.40 && item.area<boxArea*2.5
  if (regular && h<Math.min(w*.34,pixel*.65)) return hull(shape,'sheet')
  if (regular && l>w*3 && w<pixel*1.45) return hull(shape,w<pixel*.27?'cross':'tube')
  if (regular && w<pixel*.85 && item.indices.length>36) return hull(shape,'box')
  const {points,indices}=item
  if (indices.length<=36) return {points,indices}
  const weld=MeshoptSimplifier.generatePositionRemap(points,3)
  const welded=indices.map(v=>weld[v])
  const [next]=MeshoptSimplifier.simplify(welded,points,3,24,pixel*.12,['ErrorAbsolute','Permissive'])
  if (!next.length) return
  return {points,indices:next}
}

function batch(parts) {
  const positions=[],normals=[],colors=[],indices=[]
  const a=vec(),b=vec(),c=vec(),n=vec(),side=vec()
  let metal=0,roughness=0,total=0
  for (const {mesh,tint,style,area} of parts) {
    const {points,indices:idx}=mesh
    total+=area
    metal+=style.metal*area
    roughness+=style.roughness*area
    for (let i=0;i<idx.length;i+=3) {
      a.fromArray(points,idx[i]*3)
      b.fromArray(points,idx[i+1]*3)
      c.fromArray(points,idx[i+2]*3)
      n.subVectors(b,a).cross(side.subVectors(c,a))
      if (n.lengthSq()<1e-24) continue
      n.normalize()
      for (const v of [a,b,c]) {
        indices.push(indices.length)
        positions.push(v.x,v.y,v.z)
        normals.push(n.x,n.y,n.z)
        colors.push(...tint)
      }
    }
  }
  const attributes={POSITION:new Float32Array(positions),NORMAL:new Float32Array(normals),COLOR_0:new Float32Array(colors)}
  const material={doubleSided:true,pbrMetallicRoughness:{metallicFactor:metal/total,roughnessFactor:roughness/total}}
  return {attributes,material,instances:[identity],indices:new Uint32Array(indices)}
}

export async function structure(scene,pixel,budget) {
  const candidates=await collect(scene.primitives,pixel)
  const styles=new Map(),tiles=new Map(),list=[]
  for (const candidate of candidates) {
    const material=candidate.part.material
    if (!styles.has(material)) styles.set(material,await finish(material,scene.textures,tiles))
    const item=component(candidate,styles.get(material))
    const coverage=item.area/(4*pixel*pixel)
    if (coverage<.075) continue
    const mesh=approximate(item,pixel)
    if (!mesh) continue
    const cost=mesh.indices.length/3
    const weight=coverage**.7*(item.length/pixel)**.65
    list.push({mesh,cost,score:weight/cost**.65,area:item.area,tint:item.tint,style:item.style})
  }
  list.sort((a,b)=>b.score-a.score)
  let left=budget,kept=0
  const buckets=new Map()
  for (const item of list) {
    if (item.cost>left) continue
    left-=item.cost
    kept++
    const key=item.style.bucket
    if (!buckets.has(key)) buckets.set(key,[])
    buckets.get(key).push(item)
  }
  const primitives=[...buckets.values()].map(batch).filter(p=>p.indices.length)
  return {primitives,textures:[],diagnostics:{candidates:candidates.length,kept}}
}
