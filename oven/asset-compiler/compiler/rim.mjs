import { Vector3 } from 'three'
import { identity } from './output.mjs'

function boundary(mask,w,h) {
  const edges=new Map()
  function add(first,last) {
    if (!edges.has(first)) edges.set(first,[])
    edges.get(first).push(last)
  }
  for (let y=1;y<h-1;y++) for (let x=1;x<w-1;x++) {
    const i=y*w+x
    if (!mask[i]) continue
    if (!mask[i-w]) add(i,i+1)
    if (!mask[i+1]) add(i+1,i+1+w)
    if (!mask[i+w]) add(i+1+w,i+w)
    if (!mask[i-1]) add(i+w,i)
  }
  const loops=[]
  for (const [start,exits] of edges) while (exits.length) {
    const ring=[]
    let area=0,i=start
    do {
      const a={x:i%w,y:Math.floor(i/w)}
      ring.push(a)
      i=edges.get(i)?.pop()
      if (i===undefined) break
      area+=a.x*Math.floor(i/w)-a.y*(i%w)
    } while (i!==start)
    if (i===start && Math.abs(area)>64 && ring.length>24) loops.push(ring)
  }
  return loops.sort((a,b)=>b.length-a.length)
}

function simplify(ring) {
  const result=[]
  function split(first,last) {
    const a=ring[first],b=ring[last%ring.length]
    const dx=b.x-a.x,dy=b.y-a.y
    const length=dx*dx+dy*dy
    let largest=1.5**2,pos
    for (let i=first+1;i<last;i++) {
      const vx=ring[i].x-a.x,vy=ring[i].y-a.y
      const t=length?Math.max(0,Math.min(1,(dx*vx+dy*vy)/length)):0
      const distance=(vx-t*dx)**2+(vy-t*dy)**2
      if (distance>largest) {
        largest=distance
        pos=i
      }
    }
    if (pos===undefined) result.push(a)
    else {
      split(first,pos)
      split(pos,last)
    }
  }
  split(0,ring.length)
  return result
}

export function rim(plane,rect,raster,scale,colors) {
  const w=rect.width,h=rect.height
  const mask=new Uint8Array(w*h),front=new Float32Array(w*h),back=new Float32Array(w*h)
  for (let y=0;y<h;y++) for (let x=0;x<w;x++) {
    const i=y*w+x
    let n=0
    for (let dy=0;dy<scale;dy++) for (let dx=0;dx<scale;dx++) {
      const j=(y*scale+dy)*raster.width+x*scale+dx
      const a=raster.front.depth[j],b=-raster.back.depth[j]
      if (a<=b) continue
      front[i]+=a
      back[i]+=b
      n++
    }
    if (n>=scale*scale*.45) {
      mask[i]=1
      front[i]/=n
      back[i]/=n
    }
  }
  function profile({x,y}) {
    let n=0,a=0,b=0
    const color=[0,0,0]
    for (let j=y-3;j<y+3;j++) for (let k=x-3;k<x+3;k++) {
      const i=j*w+k
      if (!mask[i]) continue
      a+=front[i]
      b+=back[i]
      for (let c=0;c<3;c++) color[c]+=(colors[4*i+c]/255)**2.2
      n++
    }
    if (!n) return
    const p=new Vector3(rect.x+x*rect.texel,rect.y+y*rect.texel,a/n)
    const q=p.clone().setZ(b/n)
    return {a:p.applyMatrix4(plane.frame),b:q.applyMatrix4(plane.frame),color:color.map(c=>c/n)}
  }
  const position=[],normal=[],tint=[],indices=[]
  for (const ring of boundary(mask,w,h)) {
    const shape=simplify(ring).map(profile).filter(Boolean)
    if (shape.length<3 || shape.length*2+indices.length/3>600) continue
    for (let i=0;i<shape.length;i++) {
      const p=shape[i],q=shape[(i+1)%shape.length]
      const n=new Vector3().subVectors(p.b,p.a).cross(new Vector3().subVectors(q.a,p.a)).normalize()
      if (!n.lengthSq()) continue
      const base=position.length/3
      for (const v of [p.a,p.b,q.b,q.a]) {
        position.push(...v.toArray())
        normal.push(...n.toArray())
        tint.push(...(v===p.a || v===p.b?p:q).color)
      }
      indices.push(base,base+1,base+2,base,base+2,base+3)
    }
  }
  if (!indices.length) return
  const attributes={POSITION:new Float32Array(position),NORMAL:new Float32Array(normal),COLOR_0:new Float32Array(tint)}
  const material={doubleSided:true,pbrMetallicRoughness:{metallicFactor:0,roughnessFactor:.78}}
  return {indices:new Uint32Array(indices),attributes,material,instances:[identity]}
}
