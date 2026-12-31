import * as T from 'three'
import {V,P,bulbs,stream,TAU,clamp,design,scale,closestX,closestY} from './layout.mjs'
import {shape,offset,inside} from './polygons.mjs'
import {contours,lightPath} from './traces.mjs'
import {frameSpans,framePoint} from './border.mjs'
import {scars} from './marks.mjs'

const strong=offset(shape,-1.56)
const inner=offset(shape,-.93)
const center=V(0,0,1)
const normalize=(d,len)=>(d%len+len)%len
export function chain(points,loop=false){
  const line=points.slice()
  if(loop&&line.at(-1).distanceTo(line[0])>1e-7) line.push(line[0])
  const sums=[0]
  for(let i=1;i<line.length;i++) sums.push(sums[i-1]+line[i].distanceTo(line[i-1]))
  const length=sums.at(-1)
  function point(d){
    const s=loop?normalize(d,length):clamp(d,0,length)
    let low=0,high=line.length-1
    while(low+1<high) {
      const mid=(low+high)>>1
      if(sums[mid]>s)high=mid
      else low=mid
    }
    const t=(s-sums[low])/(sums[high]-sums[low])
    return line[low].clone().lerp(line[high],t)
  }
  function at(s){
    const p=point(s)
    const tangent=point(s+.006).sub(point(s-.006)).normalize()
    const normal=V().crossVectors(center,tangent).normalize()
    const q=new T.Quaternion().setFromAxisAngle(center,Math.atan2(tangent.y,tangent.x))
    const [x,y]=design(p)
    return {p,x,y,s,q,tangent,normal}
  }
  return {at,point,length,points,loop}
}
function frameCircuit(side){
  const points=[]
  for(const span of frameSpans){
    const n=span.curve?92:32
    for(let i=0;i<n;i++)points.push(framePoint(span.start+(span.end-span.start)*i/n,side*.107,.063))
  }
  return {key:'Frame',name:side>0?'Border · outer':'Border · inner',z:.063,side,...chain(points,true)}
}
function suitable(tap,sturdy=true){
  const {x,y}=tap
  if(!inside([x,y],sturdy?strong:inner)) return false
  const gap=sturdy?2.25:1.16
  if(Math.abs(closestX(x)-x)<gap||Math.abs(closestY(y)-y)<gap)return false
  if(bulbs.some(b=>Math.hypot(b.x-x,b.y-y)<(sturdy?5.64:4.46)))return false
  if(scars.some(b=>Math.hypot(b.x-x,b.y-y)<b.r+1.14))return false
  return true
}
const built=[]
function support(t,s,frame,circuit){
  const result=t.at(s)
  const between=t.point(s-.024).distanceTo(t.point(s+.024))
  if(between<.0466)return false
  if(!frame&&!suitable(result,true))return false
  if(frame&&frameSpans.some(p=>result.p.distanceTo(framePoint(p.start,t.side*.107,.063))<.079))return false
  if(built.some(p=>p.p.distanceToSquared(result.p)<.073**2))return false
  const mount={...result,name:t.name,key:t.key,circuit}
  built.push(mount)
  t.supports.push(mount)
  return true
}
function feed(t,where,dir,frame) {
  const at=t.at(where)
  const d=at.tangent.clone().multiplyScalar(dir)
  let foot
  search:for(const distance of [.043,.057,.076,.099,.13,.155]){
    for(const angle of [0,.65,-.65,1.17,-1.17,1.72,-1.72,2.4,-2.4,3.14]){
      const p=at.p.clone().addScaledVector(d.clone().applyAxisAngle(center,angle),distance)
      const [x,y]=design(p)
      if(frame&&Math.abs(Math.sin(angle)*distance)>.026)continue
      if(!frame&&!suitable({x,y},false))continue
      if(built.some(item=>item.p.distanceToSquared(p)<.046**2))continue
      foot=p.setZ(0)
      break search
    }
  }
  if(!foot) throw Error('Unseated termination on '+t.name+' at '+where)
  const end={...at,out:d,foot,name:t.name,key:t.key}
  t.feeds.push(end)
  built.push({...end,p:foot.clone().setZ(t.z)})
}
function arrange(circuits){
  const rng=stream(290)
  for(const [i,t] of circuits.entries()){
    const border=t.key==='Frame'
    const n=Math.ceil(t.length/(border?.56:.46))
    const span=t.loop?t.length/n:(t.length-.16)/n
    const base=t.loop?span*.33:.08
    t.supports=[]
    t.feeds=[]
    for(let j=0;j<(t.loop?n:n+1);j++){
      const s=base+span*j+span*(rng()-.5)*.08
      for(let k=0;k<23;k++){
        const test=s+span*.0205*Math.ceil(k/2)*(k%2===0?-1:1)
        if(!t.loop&&(test<.041||test>t.length-.041))continue
        if(support(t,test,border,i))break
      }
    }
  }
  for(const t of circuits){
    const frame=t.key==='Frame'
    if(!t.loop){
      feed(t,0,-1,frame)
      feed(t,t.length,1,frame)
    } else {
      const n=Math.max(1,Math.ceil(t.length/13.2))
      for(let i=0;i<n;i++) feed(t,t.length*(i+.31)/n,1,frame)
    }
  }
  return circuits
}
export const circuits=arrange([
  ...contours.map(t=>({...t,...chain(lightPath(t),t.closed)})),
  frameCircuit(1),frameCircuit(-1)
])
export const anchors=circuits.flatMap(t=>t.supports)
export const connections=circuits.flatMap(t=>t.feeds)
