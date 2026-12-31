import {gussetUV} from './steel-finish.mjs'
import * as T from 'three'
import {V,TAU,clamp,mix,stream} from './layout.mjs'
import {X,Y,Z,rotation,align,shift,segment,along,solidBox,joined,colors,meshGeometry,revolve,cylinder} from './shop.mjs'
import {taperedHex,projectUV,platedRing,mmShape,extrusion,boltUnit} from './fabrication.mjs'

export const pose=(u,v,n)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(u,v,n))
export const add=(p,dir,s)=>p.clone().addScaledVector(dir,s)
export const plus=(p,u,s,v,t)=>p.clone().addScaledVector(u,s).addScaledVector(v,t)
export const reverse=n=>n.clone().negate()
export const lerp=(a,b,t)=>a.clone().lerp(b,t)
export const move=(p,x=0,y=0,z=0)=>p.clone().add(V(x,y,z))
function softened(points,radius) {
  if(!radius)return points
  const path=points.map(p=>new T.Vector2(...p))
  return path.flatMap((p,i)=>{
    const u=path[(i+path.length-1)%path.length].clone().sub(p)
    const v=path[(i+1)%path.length].clone().sub(p)
    const r=Math.min(u.length()*.39,v.length()*.39,radius*(u.cross(v)>0?2:1))
    const a=u.setLength(r).add(p),b=v.setLength(r).add(p)
    return [a.toArray(),a.clone().lerp(b,.5).lerp(p,.5).toArray(),b.toArray()]
  })
}
function rolledSection(points,radius=.001,edgeFactor=.96) {
  const section=softened(points,radius)
  const n=section.length
  const v=[],uv=[],indices=[],rgb=[],normals=[]
  const push=(x,y,z,u,t,k,normal)=>{
    v.push(x,y,z)
    uv.push(u,t)
    rgb.push(k,k*.997,k*.984)
    normals.push(...normal)
  }
  const total=section.reduce((s,p,i)=>{
    const q=section[(i+1)%n]
    return s+Math.hypot(p[0]-q[0],p[1]-q[1])
  },0)
  let length=0
  for(let i=0;i<n;i++){
    const [x,z]=section[i],[x1,z1]=section[(i+1)%n]
    const l=Math.hypot(x1-x,z1-z)
    const norm=[(z1-z)/l,0,(x-x1)/l]
    const k=v.length/3
    const a=length/total,b=(length+l)/total
    const tint=l<radius*2.1?edgeFactor:l<radius*7?.69:.83
    push(x,-.5,z,a,0,tint,norm)
    push(x,.5,z,a,2.79,tint,norm)
    push(x1,-.5,z1,b,0,tint,norm)
    push(x1,.5,z1,b,2.79,tint,norm)
    indices.push(k,k+1,k+2,k+2,k+1,k+3)
    length+=l
  }
  const faces=T.ShapeUtils.triangulateShape(section.map(p=>new T.Vector2(...p)),[])
  for(const sign of [-1,1]){
    const k=v.length/3
    for(const [x,z] of section) push(x,sign*.5,z,x*4,z*4,.77,[0,sign,0])
    for(const [a,b,c] of faces) indices.push(k+a,k+(sign>0?c:b),k+(sign>0?b:c))
  }
  return meshGeometry(v,indices,uv,normals,rgb)
}
export function profile(type,w,d,t) {
  const a=w/2,b=d/2
  switch(type){
    case 'post-left':return [[-a,-b],[t-a,-b],[t-a,b-t],[a,b-t],[a,b],[-a,b]]
    case 'post-right':return [[a-t,-b],[a,-b],[a,b],[-a,b],[-a,b-t],[a-t,b-t]]
    case 'angle':return [[-a,0],[a,0],[a,t],[t-a,t],[t-a,d],[-a,d]]
    case 'angle-r':return [[-a,0],[a,0],[a,d],[a-t,d],[a-t,t],[-a,t]]
    case 'strap':return [[-a,0],[a,0],[a,d],[-a,d]]
    case 'beam':return [[-a,-b],[t-a,-b],[t-a,-t*.42],[a-t,-t*.42],[a-t,-b],[a,-b],[a,b],[a-t,b],[a-t,t*.42],[t-a,t*.42],[t-a,b],[-a,b]]
    case 'channel':return [[-a,0],[a,0],[a,d],[a-t,d],[a-t,t],[-a+t,t],[-a+t,d],[-a,d]]
    case 'bar':return [[-a,-b],[a,-b],[a,b],[-a,b]]
    default:throw Error('Unknown section '+type)
  }
}
function largeFastener(radius){
  const r=radius
  const washer=colors(revolve([[.45*r,0],[1.45*r,0],[1.5*r,.058*r],[1.5*r,.189*r],[1.445*r,.22*r],[.49*r,.22*r]],40),p=>p.z<.001?.59:.93)
  const nut=colors(taperedHex(r,r*.82,r*.116).translate(0,0,.21*r),v=>v.z<r*.26?.54:v.z>r*.923?.85:1)
  const stem=revolve([[.56*r,1.023*r],[.56*r,1.39*r],[.488*r,1.473*r],[0,1.473*r]],32)
  const thread=[]
  for(let i=0;i<=44;i++){
    const a=TAU*i/16
    thread.push(V(Math.cos(a)*r*.557,Math.sin(a)*r*.557,r*(1.044+i*.0081)))
  }
  const ridge=new T.TubeGeometry(new T.CatmullRomCurve3(thread),44,r*.036,5)
  return joined([washer,nut,colors(stem,()=>.57),ridge])
}
function head(r,stamp){
  const bolt=boltUnit(r,'hex',stamp?20:12)
  if(!stamp) return bolt
  const parts=[bolt]
  for(let i=0;i<3;i++){
    const line=solidBox(r*.29,r*.032,r*.026).translate(.59*r,0,.771*r).rotateZ(i*TAU/3)
    parts.push(line)
  }
  return joined(parts)
}
export class Steelwork {
  constructor(shop,materials){
    this.shop=shop
    this.m=materials
    this.rng=stream(5345)
  }
  tone(){
    const v=.69+.31*this.rng()
    return new T.Color().setRGB(v,v*(.86+.137*this.rng()),v*(.84+.16*this.rng()))
  }
  roll(group,type,a,b,N,w,d,t=.005,finish=this.m.iron){
    const {center,length,q}=along(a,b,N)
    const spec=[type,w,d,t,finish.name].join(' · ')
    if(!Number.isFinite(length)||length<.0001) throw Error('Empty rail in '+group)
    const r=Math.min(.0016,t*.28,w*.12,d*.24)
    this.shop.place(group,spec,finish,()=>rolledSection(profile(type,w,d,t),r),center,q,V(1,length,1),this.tone())
  }
  member(group,type,a,b,n,w,d,t,finish) {
    this.roll(group,type,a,b,n,w,d,t,finish)
  }
  flat(group,a,b,n,w,d,finish) {this.roll(group,'strap',a,b,n,w,d,Math.min(.005,d),finish)}
  angle(group,a,b,n,w=.054,d=.054,t=.006,flip=false) {this.roll(group,flip?'angle-r':'angle',a,b,n,w,d,t)}
  bar(group,a,b,n,w,d,finish) {this.roll(group,'bar',a,b,n,w,d,.006,finish)}
  fasten(face,n,through,r=.014,style='stud',finish=this.m.zinc){
    const q=align(Z,n).multiply(rotation(Z,this.rng()*TAU))
    const reverseQ=align(Z,reverse(n)).multiply(rotation(Z,this.rng()*TAU))
    const detailed=r>=.0143&&style==='stud'
    const name=finish.name+' · '+r
    const color=this.tone().multiplyScalar(.68+this.rng()*.29)
    const end=add(face,n,-through)
    if(style==='stud'){
      this.shop.place('Connections · threaded ends',name,finish,()=>detailed?largeFastener(r):boltUnit(r,'nut',12),face,q,undefined,color)
      this.shop.place('Connections · inside heads',name,finish,()=>head(r,detailed),end,reverseQ,undefined,color)
    } else {
      this.shop.place('Connections · cap screws',name,finish,()=>head(r,r>=.0143),face,q,undefined,color)
      if(style==='through')this.shop.place('Connections · inside nuts',name,finish,()=>boltUnit(r,'nut',12),end,reverseQ,undefined,color)
    }
    if(style!=='blind')this.shop.rod('Connections · studs','Shanks',this.m.iron,end,face,r*.52,10)
  }
  plate(group,name,p,q,outline,d,material=this.m.iron){
    const make=()=>{
      const g=extrusion(outline,d,Math.min(.00083,d*.15))
      projectUV(g,3.4)
      if(material===this.m.gusset){
        const {uv,position,normal}=g.attributes
        for(let i=0;i<position.count;i++) {
          if(normal.getZ(i)>.5)uv.setXY(i,...gussetUV(position.getX(i),position.getY(i)))
        }
      }
      return g
    }
    this.shop.place(group,name,material,make,p,q,undefined,this.tone())
  }
  pad(group,name,p,q,w,h,d,finish=this.m.iron) {
    this.shop.place(group,name,finish,()=>projectUV(solidBox(w,h,d,Math.min(.00175,d*.3)),2.12),p,q,undefined,this.tone())
  }
}
