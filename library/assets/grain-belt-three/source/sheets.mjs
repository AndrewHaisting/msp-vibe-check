import * as T from 'three'
import {V,P,TAU,sheetDepth,stream,clamp,bulbs} from './layout.mjs'
import {artwork,panels,overlap,shape,offset} from './polygons.mjs'
import {skin,meshGeometry,Z,colors,joined,cylinder,solidBox,rotation,shift} from './shop.mjs'
import {scars} from './marks.mjs'
import {mmShape,platedRing,boltUnit} from './fabrication.mjs'

const returnSection=[
  [0,0,.73],[.00124,-.00065,.88],[.0017,-.00194,1],
  [.0017,-.033,.81],[.00123,-.0351,.78],[-.001,-.0368,.71],[-.012,-.0368,.67],
  [-.012,-.0348,.5],[-.0014,-.0348,.45],[-.0005,-.0341,.44],[-.0005,-.003,.54],[0,-sheetDepth,.6]
]
const bandSection=[
  [.0038,-.0009,.88],[.006,-.003,1],[.006,-.079,.78],[.004,-.082,.8],
  [-.033,-.082,.82],[-.035,-.078,.84],[-.035,-.071,.73],[-.031,-.071,.49],
  [-.031,-.077,.43],[.0017,-.077,.59],[.0017,-.0028,.72],[.0038,-.0009,.71]
]
function brake(ring,section,phase=0) {
  const path=ring.map(([x,y])=>P(x,y))
  const len=path.length
  const normals=path.map((p,i)=>{
    const e=path[(i+1)%len].clone().sub(p).normalize()
    return V().crossVectors(Z,e)
  })
  const vertices=[],indices=[],uv=[],color=[]
  const m=section.length
  let u=phase
  for(let i=0;i<=len;i++){
    const p=path[i%len]
    const n1=normals[(i+len-1)%len],n2=normals[i%len]
    const mid=n1.clone().add(n2).normalize()
    mid.multiplyScalar(1/Math.max(.35,mid.dot(n2)))
    if(i) u+=p.distanceTo(path[i-1])
    let v=0
    for(let j=0;j<m;j++) {
      const [d,z,k]=section[j]
      const q=p.clone().addScaledVector(mid,d)
      vertices.push(q.x,q.y,z)
      if(j>0) v+=Math.hypot(d-section[j-1][0],z-section[j-1][1])
      uv.push(u*1.94,v*1.94)
      color.push(k,k,k)
      if(j===m-1||i===len)continue
      const a=i*m+j
      indices.push(a,a+m,a+1,a+1,a+m,a+m+1)
    }
  }
  return meshGeometry(vertices,indices,uv,null,color)
}
function oldSeat() {
  const g=mmShape([[.525,-.2],[1.09,-.2],[1.101,1.07],[.932,1.75],[.796,1.41],[.77,.55]],16)
  return colors(g,p=>p.z<.00067?.64:1)
}
function fixings(shop,m) {
  const rng=stream(409)
  for(const {x,y,r,cap} of scars){
    const size=r/.09
    const q=rotation(Z,rng()*TAU)
    const s=V(size,size,1.04+size*.011)
    const p=P(x,y)
    const tint=new T.Color().setScalar(.4+rng()*.6)
    shop.place('Retired fittings','Oxidized eyelets',m.rust,oldSeat,p,q,s,tint)
    if(cap) {
      shop.place('Retired fittings','Plugs',m.ceramic,()=>mmShape([[.82,.22],[.82,1.41],[.76,2.39],[.61,2.97],[0,3.3]],14),p,q,s)
    } else {
      shop.place('Retired fittings','Disused seats',m.black,()=>cylinder(.0008,.00044,16).translate(0,0,.00026),p,q,s)
    }
    if(r>1.3)shop.place('Retired fittings','Interior washers',m.edge,()=>mmShape([[0,-4.9],[.64,-4.83],[1,-3.8],[1.05,-2.1],[0,-1.85]],12),p,q,s,tint)
  }
}
export function sheets(shop,m) {
  const random=stream(527)
  for(const {face} of panels()){
    for(const [key,zone] of Object.entries(artwork)){
      for(const p of overlap([face],zone)) shop.add('Enamel sheets',m[key],skin(p,0))
    }
    const finish=.8+random()*.2
    const reverse=skin(face,-sheetDepth,false,(x,y)=>[x/136,y/136])
    const ao=reverse.attributes.uv.clone()
    for(let i=0;i<ao.count;i++)ao.setXY(i,ao.getX(i)*136/1800,ao.getY(i)*136/1440)
    reverse.setAttribute('uv1',ao)
    shop.add('Enamel backs',m.back,colors(reverse,()=>finish))
    for(const ring of face) shop.add('Bends · folded returns',m.edge,brake(ring,returnSection,random()))
  }
  for(const [boundary] of shape)shop.add('Bends · perimeter binding',m.edge,brake(boundary,bandSection))
  fixings(shop,m)
}
