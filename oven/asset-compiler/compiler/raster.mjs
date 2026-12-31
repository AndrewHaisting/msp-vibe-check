import sharp from 'sharp'
import { Vector3 } from 'three'
import { rim } from './rim.mjs'
import { identity, maps } from './output.mjs'

const linear=Float64Array.from({length:256},(_,i)=>i<=10 ? i/3294.6 : ((i/255+.055)/1.055)**2.4)
const unit=Float64Array.from({length:256},(_,i)=>i/255)
const white=[1,1,1]
const black=[0,0,0]
const byte=x=>Math.round(Math.max(0,Math.min(1,x))*255)
const srgb=x=>byte(x<=.0031308 ? 12.92*x : 1.055*x**(1/2.4)-.055)

async function decode(layer,textures,limit) {
  const cache=new Map(),images=[]
  for (const {material} of layer) for (const {index} of maps(material)) {
    const {image,sampler}=textures[index]
    if (!cache.has(image)) {
      const {data,info}=await sharp(image.bytes)
        .resize(limit,limit,{fit:'inside',withoutEnlargement:true})
        .removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true})
      if (info.channels!==3) throw Error('Expected RGB after conversion')
      cache.set(image,{data,width:info.width,height:info.height})
    }
    images[index]={...cache.get(image),sampler}
  }
  return images
}

function wrap(n,length,mode) {
  if (n>=0 && n<length) return n
  if (mode===33071) return Math.max(0,Math.min(length-1,n))
  if (mode===33648) {
    const m=((n%(2*length))+2*length)%(2*length)
    return m>=length ? 2*length-m-1 : m
  }
  return (n%length+length)%length
}

function sample(out,image,u,v,table) {
  const {data,width,height,sampler}=image
  const x=u*width-.5,y=v*height-.5
  const i=Math.floor(x),j=Math.floor(y)
  const dx=x-i,dy=y-j
  const x0=wrap(i,width,sampler.wrapS)*3,x1=wrap(i+1,width,sampler.wrapS)*3
  const y0=wrap(j,height,sampler.wrapT)*width*3,y1=wrap(j+1,height,sampler.wrapT)*width*3
  const a=(1-dx)*(1-dy),b=dx*(1-dy),c=(1-dx)*dy,d=dx*dy
  for (let k=0;k<3;k++) {
    out[k]=a*table[data[y0+x0+k]]+b*table[data[y0+x1+k]]+c*table[data[y1+x0+k]]+d*table[data[y1+x1+k]]
  }
  return out
}

function target(length) {
  return {
    depth:new Float32Array(length).fill(-Infinity),
    item:new Uint32Array(length),
    triangle:new Uint32Array(length),
    u:new Float32Array(length),v:new Float32Array(length)
  }
}

function draw(front,back,width,height,vertices,indices,item,reverse,twoSided) {
  for (let i=0;i<indices.length;i+=3) {
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
    const x=vertices[a],y=vertices[a+1],z=vertices[a+2]
    const bx=vertices[b]-x,by=vertices[b+1]-y,bz=vertices[b+2]-z
    const cx=vertices[c]-x,cy=vertices[c+1]-y,cz=vertices[c+2]-z
    const det=bx*cy-by*cx
    if (Math.abs(det)<1e-12) continue
    const x0=Math.max(0,Math.ceil(x+Math.min(0,bx,cx)-.5))
    const x1=Math.min(width-1,Math.floor(x+Math.max(0,bx,cx)-.5))
    const y0=Math.max(0,Math.ceil(y+Math.min(0,by,cy)-.5))
    const y1=Math.min(height-1,Math.floor(y+Math.max(0,by,cy)-.5))
    if (x0>x1 || y0>y1) continue
    const facing=(det>0)!==reverse
    for (let pass=0;pass<(twoSided ? 2 : 1);pass++) {
      const isFront=pass ? !facing : facing
      const dest=isFront?front:back
      const sign=isFront?1:-1
      for (let row=y0;row<=y1;row++) {
        const dy=row+.5-y, base=row*width
        for (let col=x0;col<=x1;col++) {
          const dx=col+.5-x
          const u=(dx*cy-dy*cx)/det,v=(dy*bx-dx*by)/det
          if (u<-1e-7 || v<-1e-7 || u+v>1.0000001) continue
          const index=base+col
          const depth=sign*(z+bz*u+cz*v)
          if (depth<dest.depth[index]) continue
          dest.depth[index]=depth
          dest.item[index]=item
          dest.triangle[index]=i
          dest.u[index]=u
          dest.v[index]=v
        }
      }
    }
  }
}

function rasterize(layer,rect,scale) {
  const width=rect.width*scale,height=rect.height*scale
  const front=target(width*height),back=target(width*height)
  const items=[null]
  const point=new Vector3()
  for (const {attributes,indices,material,instances} of layer) {
    const positions=attributes.POSITION
    const vertices=new Float64Array(positions.length)
    const color=attributes.COLOR_0
    const stride=color ? (color.length*3/positions.length) : 0
    const uv=[attributes.TEXCOORD_0,attributes.TEXCOORD_1]
    const pbr=material.pbrMetallicRoughness ?? {}
    const strength=material.extensions?.KHR_materials_emissive_strength?.emissiveStrength ?? 1
    const emission=(material.emissiveFactor ?? black).map(x=>x*strength)
    for (const {matrix,color:factor=white} of instances) {
      for (let j=0;j<positions.length;j+=3) {
        point.fromArray(positions,j).applyMatrix4(matrix)
        vertices[j]=(point.x-rect.x)*scale/rect.texel
        vertices[j+1]=(point.y-rect.y)*scale/rect.texel
        vertices[j+2]=point.z
      }
      const tint=white.map((_,i)=>factor[i]*(pbr.baseColorFactor?.[i] ?? 1))
      const id=items.push({indices,material,pbr,uv,tint,color,stride,emission})-1
      draw(front,back,width,height,vertices,indices,id,matrix.determinant()<0,material.doubleSided)
    }
  }
  return {front,back,items,width,height}
}

function texel(out,images,map,coords,a,b,c,t,u,v,table) {
  if (!map) return white
  const uv=coords[map.texCoord ?? 0]
  const x=uv[a*2]*t+uv[b*2]*u+uv[c*2]*v
  const y=uv[a*2+1]*t+uv[b*2+1]*u+uv[c*2+1]*v
  return sample(out,images[map.index],x,y,table)
}

function shade(sum,values,images,items,target,i) {
  const item=items[target.item[i]]
  if (!item) return 0
  const {indices,material,pbr,uv,tint,color,stride,emission}=item
  const tri=target.triangle[i]
  const a=indices[tri],b=indices[tri+1],c=indices[tri+2]
  const u=target.u[i],v=target.v[i],t=1-u-v
  const base=texel(values,images,pbr.baseColorTexture,uv,a,b,c,t,u,v,linear)
  for (let k=0;k<3;k++) {
    const multiplier=color ? color[a*stride+k]*t+color[b*stride+k]*u+color[c*stride+k]*v : 1
    sum[k]+=base[k]*tint[k]*multiplier
  }
  const glow=texel(values,images,material.emissiveTexture,uv,a,b,c,t,u,v,linear)
  for (let k=0;k<3;k++) sum[k+3]+=glow[k]*emission[k]
  const brightness=Math.max(glow[0]*emission[0],glow[1]*emission[1],glow[2]*emission[2])
  const orm=texel(values,images,pbr.metallicRoughnessTexture,uv,a,b,c,t,u,v,unit)
  sum[7]+=orm[1]*(pbr.roughnessFactor ?? 1)
  sum[8]+=orm[2]*(pbr.metallicFactor ?? 1)
  const ao=texel(values,images,material.occlusionTexture,uv,a,b,c,t,u,v,unit)
  sum[6]+=1+(ao[0]-1)*(material.occlusionTexture?.strength ?? 1)
  sum[10]+=brightness**2
  sum[9]+=material.extensions?.KHR_materials_specular?.specularFactor ?? 1
  return 1
}

function dilate(base,orm,glow,width,height) {
  const valid=new Uint8Array(width*height)
  for (let i=0;i<valid.length;i++) valid[i]=base[i*4+3]?1:0
  for (let step=1;step<=5;step++) {
    for (let i=0;i<valid.length;i++) {
      if (valid[i]) continue
      let source=-1
      for (const offset of [-1,1,-width,width]) {
        const j=i+offset
        if (valid[j] && valid[j]<=step) {
          source=j
          break
        }
      }
      if (source<0) continue
      for (let k=0;k<3;k++) {
        base[i*4+k]=base[source*4+k]
        orm[i*3+k]=orm[source*3+k]
        glow[i*3+k]=glow[source*3+k]
      }
      valid[i]=step+1
    }
  }
}

function filterHighlights(energy,moment,glow,width,height,base,settings) {
  const radius=2
  const exposure=settings.exposure ?? 1.3
  for (let y=radius;y<height-radius;y++) for (let x=radius;x<width-radius;x++) {
    const pixel=y*width+x
    if (!energy[pixel]) continue
    let sum=0,squares=0,area=0
    for (let j=-radius;j<=radius;j++) for (let i=-radius;i<=radius;i++) {
      const e=energy[pixel+j*width+i]
      sum+=e
      squares+=moment[pixel+j*width+i]
      area+=base[(pixel+j*width+i)*4+3]/255
    }
    const mean=sum/(2*radius+1)**2
    const coverage=settings.dense ? (area/(2*radius+1)**2)**2 : base[4*pixel+3]/255
    const factor=(1+exposure*mean)/(1+exposure*squares/sum)
    const concentration=Math.min(1,mean/.25)
    const gain=1+(settings.retention??0)*coverage*(1-factor)*(settings.local?concentration:1)
    for (let k=0;k<3;k++) {
      const i=pixel*3+k
      glow[i]=srgb(linear[glow[i]]*factor*gain)
    }
  }
}

function prefilter(glow,width,height,sigma) {
  const values=new Float32Array(glow.length)
  const radius=Math.ceil(sigma*2.5)
  const weights=Array.from({length:radius*2+1},(_,i)=>Math.exp(-.5*((i-radius)/sigma)**2))
  const total=weights.reduce((a,b)=>a+b,0)
  for (let y=0;y<height;y++) for (let x=radius;x<width-radius;x++) {
    for (let c=0;c<3;c++) {
      const i=(y*width+x)*3+c
      let sum=0
      for (let j=-radius;j<=radius;j++) sum+=weights[j+radius]*linear[glow[i+3*j]]
      values[i]=sum/total
    }
  }
  for (let y=radius;y<height-radius;y++) for (let x=0;x<width;x++) {
    for (let c=0;c<3;c++) {
      const i=(y*width+x)*3+c
      let sum=0
      for (let j=-radius;j<=radius;j++) sum+=weights[j+radius]*values[i+3*j*width]
      glow[i]=srgb(sum/total)
    }
  }
}

async function resolveMaps(raster,target,images,textures,scale,strength,settings) {
  const width=raster.width/scale,height=raster.height/scale
  const base=Buffer.alloc(width*height*4),orm=Buffer.alloc(width*height*3),glow=Buffer.alloc(width*height*3)
  const sum=new Float64Array(11),values=new Float64Array(3)
  let opaque=0,lit=false,occluded=false,specular=0
  const energy=new Float32Array(width*height),moment=new Float32Array(width*height)
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const pixel=y*width+x
    sum.fill(0)
    let count=0
    for (let v=0;v<scale;v++) {
      const offset=(y*scale+v)*raster.width+x*scale
      for (let u=0;u<scale;u++) count+=shade(sum,values,images,raster.items,target,offset+u)
    }
    if (!count) continue
    opaque++
    specular+=sum[9]/count
    moment[pixel]=sum[10]/count
    energy[pixel]=Math.max(sum[3],sum[4],sum[5])/count
    base[pixel*4+3]=byte(count/(scale*scale))
    for (let k=0;k<3;k++) {
      base[pixel*4+k]=srgb(sum[k]/count)
      glow[pixel*3+k]=srgb(sum[k+3]/count/strength)
      orm[pixel*3+k]=byte(sum[k+6]/count)
      if (glow[pixel*3+k]>0) lit=true
    }
    if (orm[pixel*3]<255) occluded=true
  }
  if (!opaque) return
  if (lit) filterHighlights(energy,moment,glow,width,height,base,settings)
  dilate(base,orm,glow,width,height)
  if (lit && settings.sigma) prefilter(glow,width,height,settings.sigma)
  async function add(data,channels) {
    const bytes=await sharp(data,{raw:{width,height,channels}}).png().toBuffer()
    const sampler={wrapS:33071,wrapT:33071}
    if (data===glow && settings.sigma) sampler.minFilter=9729
    return {index:textures.push({image:{mimeType:'image/png',bytes},sampler})-1}
  }
  const material={alphaMode:'BLEND',pbrMetallicRoughness:{
    baseColorTexture:await add(base,4),metallicRoughnessTexture:await add(orm,3)
  }}
  if (specular/opaque<.999) {
    material.extensions={KHR_materials_specular:{specularFactor:specular/opaque}}
  }
  if (occluded) material.occlusionTexture={...material.pbrMetallicRoughness.metallicRoughnessTexture}
  if (lit) {
    material.emissiveTexture=await add(glow,3)
    material.emissiveFactor=[1,1,1]
    material.extensions={...material.extensions,KHR_materials_emissive_strength:{emissiveStrength:strength}}
  }
  return {material,base}
}

function surface(plane,rect,material,sign) {
  const positions=[],normals=[],uv=[]
  for (const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
    const x=u?plane.bounds.max.x:plane.bounds.min.x
    const y=v?plane.bounds.max.y:plane.bounds.min.y
    const p=new Vector3(x,y,plane.center)
    positions.push(...p.applyMatrix4(plane.frame).toArray())
    normals.push(...new Vector3(0,0,sign).transformDirection(plane.frame).toArray())
    uv.push((x-rect.x)/(rect.width*rect.texel),(y-rect.y)/(rect.height*rect.texel))
  }
  const attributes={POSITION:new Float32Array(positions),NORMAL:new Float32Array(normals),TEXCOORD_0:new Float32Array(uv)}
  const indices=new Uint32Array(sign===1?[0,1,2,0,2,3]:[0,2,1,0,3,2])
  return {attributes,material,indices,instances:[identity]}
}

export async function bake(plane,scene,pixel,textures,settings={}) {
  const span=plane.bounds.getSize(new Vector3())
  const texel=Math.max(pixel/4,Math.max(span.x,span.y)/768)
  const rect={
    texel,x:plane.bounds.min.x-texel*4,y:plane.bounds.min.y-texel*4,
    width:Math.ceil(span.x/texel)+8,height:Math.ceil(span.y/texel)+8
  }
  const scale=4
  const images=await decode(plane.layer,scene.textures,Math.min(3072,Math.max(1024,rect.width*scale,rect.height*scale)))
  const raster=rasterize(plane.layer,rect,scale)
  const strength=raster.items.reduce((s,item)=>item?Math.max(s,...item.emission):s,1)
  const result=[]
  for (const sign of [1,-1]) {
    const target=sign>0?raster.front:raster.back
    const baked=await resolveMaps(raster,target,images,textures,scale,strength,settings)
    if (!baked) continue
    result.push(surface(plane,rect,baked.material,sign))
    if (sign===1) {
      const edge=rim(plane,rect,raster,scale,baked.base)
      if (edge) result.push(edge)
    }
  }
  return {result,rect}
}
