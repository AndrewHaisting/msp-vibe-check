import * as T from 'three'
import {V,P,bulbs,tilt,TAU,clamp,stream,closestX,closestY} from './layout.mjs'
import {X,Y,Z,rotation,shift,joined,solidBox,cylinder,flex,align,colors,meshGeometry,segment} from './shop.mjs'
import {mmShape,projectUV,boltUnit} from './fabrication.mjs'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const localX=X.clone().applyAxisAngle(Z,tilt)
const localY=Y.clone().applyAxisAngle(Z,tilt)
const moduleQ=rotation(Z,tilt)
const stations={G:291,R:462,A:602,I:747,N:860,B:1124,E:1289,L:1409,T:1546,b:679,e1:832,e2:976,r:1122}
function pathThrough(points,start,end){
  const pool=[...points]
  const ordered=[start]
  while(pool.length){
    let best=Infinity,index=0
    for(const [i,p] of pool.entries()){
      const d=distance(ordered.at(-1),p)
      if(d<best){index=i;best=d}
    }
    ordered.push(pool.splice(index,1)[0])
  }
  ordered.push(end)
  for(let pass=0;pass<24;pass++){
    let stable=true
    for(let i=0;i<ordered.length-3;i++)for(let j=i+2;j<ordered.length-1;j++) {
      const [a,b,c,d]=[ordered[i],ordered[i+1],ordered[j],ordered[j+1]]
      if(distance(a,b)+distance(c,d)>distance(a,c)+distance(b,d)+.00001) {
        ordered.splice(i+1,j-i,...ordered.slice(i+1,j+1).reverse())
        stable=false
      }
    }
    if(stable)break
  }
  return ordered
}
function computeAxis(index,route) {
  const a=route[index-1],b=route[index],c=route[index+1]
  const u=V(b.x-a.x,a.y-b.y,0).normalize()
  const v=V(c.x-b.x,b.y-c.y,0).normalize()
  const dir=u.add(v).normalize()
  let angle=Math.atan2(dir.y,dir.x)
  if(Math.min(Math.abs(closestX(b.x)-b.x),Math.abs(closestY(b.y)-b.y))<3.6) angle=(Math.floor(angle*2/Math.PI)+.5)*Math.PI/2
  return angle+tilt
}
export const looms=Object.entries(stations).map(([key,x])=>{
  const points=bulbs.filter(b=>b.glyph===key)
  const y=key===key.toUpperCase()?590:802
  const route=pathThrough(points,{x:x-6.4,y:y-7.04},{x:x+6.4,y:y-7.04})
  for(let i=1;i<route.length-1;i++) route[i].angle=computeAxis(i,route)
  return {x,y,key,route}
})
const progressions=new Map(looms.flatMap(({route})=>route.slice(1,-1).map(p=>[p,p.angle])))
export const loomAngle=p=>progressions.get(p)
export function leadCurve(a,d1,b,d2,lift=.019,sag=.003){
  const span=a.distanceTo(b)
  const l=Math.min(.033,span*.41)
  const m=a.clone().lerp(b,.5).addScaledVector(d1,l*.38).addScaledVector(d2,l*.38)
  m.y-=sag
  m.z=Math.min(a.z,b.z)-lift
  const p=a.clone().addScaledVector(d1,l*.68)
  const q=b.clone().addScaledVector(d2,l*.68)
  p.z-=lift*.48
  q.z-=lift*.48
  const pts=[a,a.clone().addScaledVector(d1,l*.27),p,m,q,b.clone().addScaledVector(d2,l*.27),b]
  return pts
}
function terminal(p,side){
  if(p.angle===undefined) return [P(p.x,p.y,-.028),localY]
  const dir=V(Math.cos(p.angle)*side,Math.sin(p.angle)*side,0)
  const center=P(p.x,p.y,-.0318)
  return [center.addScaledVector(dir,.02785),dir]
}
function wires(shop,m) {
  const rng=stream(8192)
  for(const {key,route} of looms){
    for(let i=0;i<route.length-1;i++){
      const [a,ad]=terminal(route[i],1),[b,bd]=terminal(route[i+1],-1)
      const d=a.distanceTo(b)
      const l=.012+Math.min(.011,d*.099)+rng()*.0045
      const pts=leadCurve(a,ad,b,bd,l,Math.min(.02,d*(.03+rng()*.055)))
      const wire=flex(pts,.0038,8,Math.max(14,Math.ceil(d*50)))
      const shade=.6+rng()*.38
      shop.add('Marquee leads · '+key,m.lead,colors(wire,()=>shade))
    }
  }
}
const distribution='Marquee · terminal enclosures'
function terminalBoxes(shop,m){
  const fastener=boltUnit(.0045,'hex',10).rotateY(Math.PI)
  const screws=joined([-1,1].flatMap(x=>[-1,1].map(y=>fastener.clone().translate(.103*x,.054*y,-.0542))))
  const glands=joined([-1,1].map(s=>mmShape([[9,0],[9,6],[7.4,7],[7.4,10.4],[6.9,11.6],[5.5,11.6],[5.5,15.2],[3.73,16],[0,16]],12).rotateX(-Math.PI*.5).translate(.0711*s,.064,-.028)))
  for(const {x,y,key} of looms) {
    const p=P(x,y)
    shop.place(distribution,'Branch housings',m.edge,()=>projectUV(solidBox(.23,.134,.043,.004).translate(0,0,-.023),4),p,moduleQ)
    shop.place(distribution,'Cover gasket',m.rubber,()=>solidBox(.234,.138,.0026,.0006).translate(0,0,-.0451),p,moduleQ)
    shop.place(distribution,'Screw covers',m.zinc,()=>projectUV(solidBox(.237,.141,.008,.0024).translate(0,0,-.0503),8),p,moduleQ,undefined,new T.Color(.65,.65,.66))
    shop.place(distribution,'Four cover bolts',m.steel,()=>screws,p,moduleQ)
    shop.place(distribution,'Paired strain reliefs',m.rubber,()=>glands,p,moduleQ)
    for(const side of [-1,1]){
      const dir=localX.clone().multiplyScalar(side)
      const base=p.clone().addScaledVector(dir,.112).setZ(-.024)
      shop.place(distribution,'Lateral conduit glands',m.zinc,()=>mmShape([[11,0],[11,8],[9,9],[9,16],[8,17],[6,17],[0,17]],14),base,align(Z,dir))
    }
  }
  for(const y of [590,802]){
    const row=looms.filter(t=>t.y===y)
    for(let i=0;i<row.length-1;i++){
      const a=P(row[i].x,y,-.024).addScaledVector(localX,.127)
      const b=P(row[i+1].x,y,-.024).addScaledVector(localX,-.127)
      const p=a.clone().lerp(b,.5).setZ(-.049)
      p.y-=.022
      const points=[a,a.clone().addScaledVector(localX,.028),a.clone().addScaledVector(localX,.118).setZ(-.048),p,b.clone().addScaledVector(localX,-.118).setZ(-.048),b.clone().addScaledVector(localX,-.028),b]
      shop.add('Letter trunks',m.lead,flex(points,.0068,12,58))
    }
  }
}
export function marqueeWiring(shop,m){
  wires(shop,m)
  terminalBoxes(shop,m)
}
