import * as T from 'three'
import {V,TAU,clamp,mix} from './layout.mjs'
import {X,Y,Z,align,rotation,joined,meshGeometry,colors,revolve,cylinder,shift,solidBox} from './shop.mjs'

export const mm=n=>n*.001
export const mmShape=(profile,sides=24)=>revolve(profile.map(([r,z])=>[mm(r),mm(z)]),sides)
export function platedRing(inner,outer,start,depth,segments=28,bevel=0) {
  const b=Math.min(bevel,depth*.47,(outer-inner)*.45)
  const end=start+depth
  return mmShape(b?[
    [inner,start],[outer-b,start],[outer,start+b],[outer,end-b],[outer-b,end],[inner+b,end],[inner,end-b],[inner,start]
  ]:[[inner,start],[outer,start],[outer,end],[inner,end],[inner,start]],segments)
}
export function taperedHex(r,h,bevel=.0014) {
  const p=[],uv=[],indices=[]
  const profile=[[r-bevel,0],[r,bevel*.71],[r,h-bevel],[r-bevel,h]]
  for(let i=0;i<6;i++){
    const ang=i*Math.PI/3,ang2=(i+1)*Math.PI/3
    const k=p.length/3
    for(let j=0;j<profile.length;j++){
      const [s,z]=profile[j]
      p.push(Math.cos(ang)*s,Math.sin(ang)*s,z,Math.cos(ang2)*s,Math.sin(ang2)*s,z)
      uv.push(i/6,z/h,(i+1)/6,z/h)
      if(j>0) {
        const m=k+2*j
        indices.push(m-2,m-1,m,m-1,m+1,m)
      }
    }
  }
  const top=p.length/3
  p.push(0,0,h)
  uv.push(.5,.5)
  for(let i=0;i<=6;i++){
    const u=Math.cos(i*Math.PI/3),v=Math.sin(i*Math.PI/3)
    p.push(u*(r-bevel),v*(r-bevel),h)
    uv.push(.5+.5*u,.5+.5*v)
    if(i>0)indices.push(top,top+i,top+i+1)
  }
  return meshGeometry(p,indices,uv)
}
export function boltUnit(r,side='hex',segments=16){
  const ring=colors(revolve([[.4*r,0],[1.29*r,0],[1.34*r,.09*r],[1.31*r,.173*r],[.4*r,.173*r]],segments),p=>p.z<r*.08?.43:.85)
  const head=taperedHex(r,.6*r,.107*r).translate(0,0,.163*r)
  const parts=[ring,head]
  if(side==='nut'){
    const tail=revolve([[.54*r,.72*r],[.56*r,.88*r],[.51*r,.96*r],[.56*r,1.016*r],[.5*r,1.105*r],[.565*r,1.17*r],[.5*r,1.225*r],[0,1.225*r]],segments)
    parts.push(colors(tail,p=>p.z<1.17*r?.57:.91))
  }
  return joined(parts)
}
export function projectUV(g,s,origin=V()){
  const n=g.attributes.normal,p=g.attributes.position
  const uv=[]
  for(let i=0;i<p.count;i++){
    const x=Math.abs(n.getX(i)),y=Math.abs(n.getY(i)),z=Math.abs(n.getZ(i))
    const a=(p.getX(i)-origin.x)*s,b=(p.getY(i)-origin.y)*s,c=(p.getZ(i)-origin.z)*s
    if(x>=z&&x>=y)uv.push(b,c)
    else if(y>z)uv.push(a,c)
    else uv.push(a,b)
  }
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return g
}
export function extrusion(vertices,length,bevel=0) {
  const shape=new T.Shape(vertices.map(p=>new T.Vector2(...p)))
  const g=new T.ExtrudeGeometry(shape,{depth:length-2*bevel,bevelEnabled:bevel>0,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel,steps:1})
  g.translate(0,0,bevel-length/2)
  g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
  return g
}
export function bead(radius,length,n=12){
  const g=revolve([[0,0],[radius,0],[radius,length-radius*.6],[radius*.78,length-radius*.2],[radius*.26,length],[0,length]],n)
  return g
}
