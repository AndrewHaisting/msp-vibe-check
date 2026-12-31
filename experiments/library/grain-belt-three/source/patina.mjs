import sharp from 'sharp'
import {createCanvas} from '@napi-rs/canvas'
import {clamp,stream,mix,TAU} from './layout.mjs'

export const physicalImage=async(name,bytes,width,height,quality=92,png=false)=>{
  const image=sharp(bytes,{raw:{width,height,channels:3}})
  const data=png?await image.png().toBuffer():await image.jpeg({quality,chromaSubsampling:'4:4:4'}).toBuffer()
  return {name,bytes:data,mimeType:png?'image/png':'image/jpeg'}
}
export function field(seed,n=256){
  const random=stream(seed)
  const lattice=new Float32Array(n*n)
  for(let i=0;i<lattice.length;i++)lattice[i]=random()*2-1
  const mask=n-1
  return (x,y,repeatX=n,repeatY=n)=>{
    const i=Math.floor(x),j=Math.floor(y)
    const a=i&(repeatX-1)&mask,b=(i+1)&(repeatX-1)&mask
    const c=(j&(repeatY-1)&mask)*n,d=((j+1)&(repeatY-1)&mask)*n
    const tx=x-i,ty=y-j,s=tx*tx*(3-2*tx),t=ty*ty*(3-2*ty)
    return mix(mix(lattice[c+a],lattice[c+b],s),mix(lattice[d+a],lattice[d+b],s),t)
  }
}
export function tileNoise(seed) {
  const source=field(seed,512)
  return (u,v,x,y=x)=>source(u*x,v*y,x,y)
}
export async function heightNormal(name,w,h,heights,strength=1) {
  const bytes=Buffer.alloc(w*h*3)
  let k=0
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const dx=(heights[(x+w-1)%w+w*y]-heights[(x+1)%w+w*y])*strength
    const dy=(heights[x+(y+h-1)%h*w]-heights[x+(y+1)%h*w])*strength
    const n=127.5/Math.sqrt(1+dx*dx+dy*dy)
    bytes[k++]=Math.round(127.5+dx*n)
    bytes[k++]=Math.round(127.5+dy*n)
    bytes[k++]=Math.round(127.5+n)
  }
  return physicalImage(name,bytes,w,h,97,true)
}
export async function enamelGrain(){
  const n=1024
  const q=tileNoise(1435),rng=stream(924)
  const heights=new Float32Array(n*n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n
    const tooth=q(u,v,256),coarse=q(u,v,64),micro=rng()-.5
    heights[y*n+x]=.12*q(u,v,8)+.063*coarse+.037*tooth+.017*micro+.085*Math.max(0,tooth-.58)+Math.min(0,micro+.498)*87
  }
  return heightNormal('Vitreous grain · orange peel',n,n,heights)
}
export const cache={}

export function spot(ctx,x,y,r,color) {
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.arc(x,y,r,0,TAU)
  ctx.fill()
}
export function haze(ctx,x,y,r,rgb,a){
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'rgba('+rgb+','+a+')')
  g.addColorStop(.43,'rgba('+rgb+','+a*.46+')')
  g.addColorStop(1,'rgba('+rgb+',0)')
  spot(ctx,x,y,r,g)
}
export function scab(ctx,x,y,r,rng,c,n=14) {
  ctx.beginPath()
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    const s=(.55+rng()*.63)*r
    const px=x+Math.cos(a)*s,py=y+Math.sin(a)*s
    if(!i) ctx.moveTo(px,py)
    else ctx.lineTo(px,py)
  }
  ctx.closePath()
  ctx.fillStyle=c
  ctx.fill()
}
export function line(ctx,x0,y0,x1,y1,w,c) {
  ctx.strokeStyle=c
  ctx.lineWidth=w
  ctx.beginPath()
  ctx.moveTo(x0,y0)
  ctx.lineTo(x1,y1)
  ctx.stroke()
}
export function stain(ctx,x,y,dx,dy,w,c,rng){
  const g=ctx.createLinearGradient(x,y,x+dx,y+dy)
  g.addColorStop(0,c)
  g.addColorStop(1,'rgba(69,31,8,0)')
  const n=Math.max(4,Math.ceil(Math.hypot(dx,dy)/3))
  ctx.beginPath()
  for(const sign of [-1,1])for(let i=0;i<=n;i++) {
    const t=sign<0?i/n:1-i/n
    const drift=Math.sin(12*t+x)*w*.16
    ctx.lineTo(x+dx*t+drift+sign*(.44+rng()*.54)*w*(1-t*.68),y+dy*t)
  }
  ctx.closePath()
  ctx.fillStyle=g
  ctx.fill()
}
