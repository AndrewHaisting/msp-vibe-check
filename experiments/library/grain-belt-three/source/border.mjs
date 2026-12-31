import {createCanvas} from '@napi-rs/canvas'
import {V,frameSize,frameWidth,bendRadius,stream,TAU,clamp} from './layout.mjs'
import {encode} from './paint.mjs'
import {meshGeometry,Z,rotation} from './shop.mjs'
import {boltUnit} from './fabrication.mjs'

const halfW=(frameSize[0]-frameWidth)/2
const halfH=(frameSize[1]-frameWidth)/2
const a=halfW-bendRadius,b=halfH-bendRadius
const arc=bendRadius*Math.PI/2
const corners=[[a,b],[a,-b],[-a,-b],[-a,b]]
const runs=[2*a,2*b,2*a,2*b]
export const courseLength=runs.reduce((s,r)=>s+r+arc,0)
const tubeOffset=.107
const frontWidth=frameWidth-.012
const across=v=>.5-v/frontWidth*.68
export function framePoint(distance,d=0,z=0) {
  let s=(distance%courseLength+courseLength)%courseLength
  for(let side=0;side<4;side++){
    const c=corners[side]
    const start=TAU*(1-side)/4
    if(s<runs[side]){
      const u=Math.cos(start),v=Math.sin(start),h=s-runs[side]
      return V(c[0]+(bendRadius+d)*u+h*v,c[1]+(bendRadius+d)*v-h*u,z)
    }
    s-=runs[side]
    if(s<=arc || side===3){
      const t=start-s/bendRadius
      return V(c[0]+(bendRadius+d)*Math.cos(t),c[1]+(bendRadius+d)*Math.sin(t),z)
    }
    s-=arc
  }
}
export const frameSpans=[]
let start=0
for(const run of runs) {
  const n=run===runs[0]?6:4
  for(let i=0;i<n;i++) frameSpans.push({start:start+run*i/n,end:start+run*(i+1)/n,curve:false})
  start+=run
  for(let i=0;i<2;i++) frameSpans.push({start:start+arc*i/2,end:start+arc*(i+1)/2,curve:true})
  start+=arc
}
export async function frameMaps(){
  const w=4096,h=256,c=createCanvas(w,h),ctx=c.getContext('2d')
  const rng=stream(704)
  const y=v=>across(v)*h
  const map=ctx.createLinearGradient(0,0,0,h)
  for(const [st,color] of [[0,'#162e24'],[.2,'#183d31'],[.3,'#24503b'],[.56,'#2e634c'],[.72,'#295841'],[.83,'#193828'],[1,'#0d281b']]) map.addColorStop(st,color)
  ctx.fillStyle=map
  ctx.fillRect(0,0,w,h)
  for(let i=0;i<710;i++){
    const x=rng()*w,s=.5+rng()**2*42
    const g=ctx.createLinearGradient(x-s,0,x+s,0)
    const m=rng()<.67?'22,31,24':'116,137,98'
    g.addColorStop(0,'rgba('+m+',0)')
    g.addColorStop(.53,'rgba('+m+','+rng()*.117+')')
    g.addColorStop(1,'rgba('+m+',0)')
    ctx.fillStyle=g
    ctx.fillRect(x-s,0,2*s,h)
  }
  for(let i=0;i<1390;i++){
    const x=rng()*w
    const cy=y((rng()<.5?-1:1)*(.148-.073*rng()**4))
    ctx.fillStyle=rng()<.71?'rgba(36,25,17,.56)':'rgba(198,177,142,.42)'
    ctx.beginPath()
    ctx.ellipse(x,cy,.35+8*rng()**3,.4+2.6*rng()**3,rng()*.31,0,TAU)
    ctx.fill()
  }
  ctx.fillStyle='#bab39f'
  ctx.fillRect(0,0,w,23)
  const color=await encode(c,'Green porcelain · mineral deposits')
  const g=ctx.createLinearGradient(0,0,0,h)
  for(let j=0;j<h;j++){
    const d=Math.abs(Math.abs((.5-j/h)*frontWidth/.68)-tubeOffset)
    const value=Math.round(Math.min(248,21+74*Math.exp(-d/.052)+104*Math.exp(-d*d/.00036)))
    g.addColorStop(j/h,'rgb('+value+','+value+','+value+')')
  }
  ctx.fillStyle=g
  ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#ffffff'
  ctx.fillRect(0,0,w,23)
  const emission=await encode(c,'Frame · edge diffusion')
  return {color,emission}
}
function roll(span,section,painted,tint){
  const p=[],idx=[],uv=[],colors=[]
  const n=span.curve?72:120
  const m=section.length
  const u0=span.start+.004
  const u1=span.end-.004
  for(let i=0;i<=n;i++) {
    const s=u0+(u1-u0)*i/n
    const k=p.length/3
    for(let j=0;j<m;j++){
      const [d,z]=section[j]
      const pos=framePoint(s,d,z)
      p.push(...pos.toArray())
      uv.push(painted?s/7.5:s/1.47,painted?across(d):d+z)
      const nearEnd=Math.min(i,n-i)
      const v=painted?(nearEnd===0?.36:nearEnd===1?.69:1)*tint:1
      const worn=pos.x>9.23&&pos.y< -1.18&&pos.y> -4.15
      if(painted&&worn) colors.push(v*.39,v*.26,v*.24)
      else colors.push(v,v,v)
      if(i<n&&j<m-1){
        const a=k+j
        idx.push(a,a+m,a+1,a+m,a+m+1,a+1)
      }
    }
  }
  return meshGeometry(p,idx,uv,null,colors)
}
export function border(shop,m){
  const rng=stream(1090)
  const d=frontWidth/2,e=frameWidth/2
  const sections=[
    [[-d,0],[d,0]],
    [[d,0],[d+.003,-.0008],[e,-.005],[e,-.058],[d,-.063]],
    [[d,-.063],[-d,-.063]],
    [[-d,-.063],[-e,-.058],[-e,-.005],[-d-.003,-.0008],[-d,0]]
  ]
  for(const span of frameSpans){
    const shade=.83+rng()*.17
    for(let i=0;i<sections.length;i++) shop.add('Border · pressed channels',i===0?m.Frame:m.edge,roll(span,sections[i],i===0,shade))
    for(const delta of [-.046,.046]) for(const offset of [-.073,.073]) {
      const face=framePoint(span.start+delta,offset,0)
      const q=rotation(Z,span.start+offset*13)
      shop.place('Border · pressed channels','Splice screw heads',m.zinc,()=>boltUnit(.006,'hex',14),face,q)
    }
    const mid=framePoint(span.start,0,-.074)
    const dir=framePoint(span.start+.01).sub(framePoint(span.start-.01)).normalize()
    const q=rotation(Z,Math.atan2(dir.y,dir.x))
    shop.box('Border · pressed channels','Joint fillers',m.edge,framePoint(span.start,0,-.033),.012,.307,.06,q)
    shop.box('Border · pressed channels','Splice plates',m.iron,mid,.15,.287,.029,q)
  }

}
