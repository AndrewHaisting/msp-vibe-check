import {createCanvas} from '@napi-rs/canvas'
import {field,physicalImage,heightNormal,haze,stain,line,scab,spot} from './patina.mjs'
import {stream,mix,clamp,TAU} from './layout.mjs'

export const gussetUV=(x,y)=>[(x+.108)/.412,.5-y/.48]
const n=1024
function boltGhosts(ctx,rng) {
  ctx.fillStyle='#ffffff'
  ctx.fillRect(0,0,n,n)
  for(const [x,y,r] of [
    [-.032,-.087,.023],[-.032,.087,.023],[.032,-.087,.023],[.032,.087,.023],
    [.127,-.102,.017],[.127,.102,.017],[.171,-.137,.016],[.171,.137,.016],
    [.065,0,.016],[.153,0,.018]
  ]){
    const [u,v]=gussetUV(x,y).map(k=>k*n)
    haze(ctx,u,v,r*3850,'43,17,9',.88)
    for(let i=0;i<4;i++){
      const w=1+rng()*16
      stain(ctx,u+r*.8*n*(rng()-.5),v+r*n,3+rng()*6,27+rng()**2*232,w,'rgba(113,38,19,'+(.06+rng()*.21)+')',rng)
    }
    for(let i=0;i<58;i++){
      const a=rng()*TAU,d=r*(1+rng()**3*.63)
      const [px,py]=gussetUV(x+d*Math.cos(a),y+d*Math.sin(a))
      scab(ctx,px*n,py*n,.5+rng()**2*7,rng,'rgba(135,69,20,.43)',8)
    }
  }
  for(const [x,y,w] of [[.299,0,.066],[.29,.235,.052],[.29,-.235,.052]]){
    const [a,b]=gussetUV(y===0?.063:.106,Math.sign(y)*.083)
    const [c,d]=gussetUV(x,y)
    for(const [s,alpha] of [[1.36,.11],[1.08,.24],[.83,.49]])line(ctx,a*n,b*n,c*n,d*n,s*w*n/.47,'rgba(22,29,33,'+alpha+')')
  }
}
export async function agedPlate(){
  const canvas=createCanvas(n,n)
  const ctx=canvas.getContext('2d')
  const rng=stream(541),q=field(708)
  boltGhosts(ctx,rng)
  const stains=canvas.data()
  const coat=Buffer.alloc(n*n*3),rough=Buffer.alloc(n*n*3)
  const heights=new Float32Array(n*n)
  let k=0
  for(let i=0;i<n*n;i++){
    const u=i%n,v=Math.floor(i/n)
    const area=q(u/147,v/206)*.6+q(u/87,v/65)*.4
    const pock=q(u/15,v/18)*.45+q(u/6,v/8)*.23+q(u*.46,v*.37)*.21+q(u,v)*.12
    const linear=q(u*.112,v/94)*.28+q(u*.38,v/234)*.18
    const tooth=rng()-.5
    const lift=(pock+.42*area+.29*linear+.14*tooth)
    const fleck=clamp(11*(lift-.543))
    const edge=clamp(1-Math.abs((lift-.522)*14))
    const dirt=1-stains[i*4+1]/255
    const red=(stains[i*4]-stains[i*4+1])/255
    const salt=clamp((Math.abs(tooth)*2-.98)*50)*.71
    const oxide=clamp(fleck+dirt*.081+edge*.12+salt*.23)
    const light=(pock*12+tooth*17+linear*27+area*8+salt*22+edge*26)
    const stain=(1-.84*dirt)
    coat[k]=clamp(Math.round(mix((68+light)*stain+red*60,101+oxideVariation(pock,tooth),oxide)),0,255)
    coat[k+1]=clamp(Math.round(mix((73+light)*stain+red*35,53+oxideVariation(pock,tooth)*.51,oxide)),0,255)
    coat[k+2]=clamp(Math.round(mix((79+light)*stain+red*13,29+oxideVariation(pock,tooth)*.34,oxide)),0,255)
    rough[k++]=255
    rough[k++]=clamp(Math.round(158+area*29+tooth*23+fleck*55+red*45+salt*22),0,255)
    rough[k++]=clamp(Math.round(92-fleck*54+edge*123+tooth*23),0,255)
    heights[i]=.095*tooth+.124*linear+.13*pock+.043*lift+.111*edge-.226*fleck
  }
  const [color,physical,normal]=await Promise.all([
    physicalImage('Gussets · rubbed paint',coat,n,n,95),
    physicalImage('Gussets · oxide and steel',rough,n,n,92),
    heightNormal('Gussets · pitting',n,n,heights)
  ])
  return {color,physical,normal}
}
function oxideVariation(pock,tooth){
  return 30*tooth+29*pock
}
