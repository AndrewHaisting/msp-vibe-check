import {createCanvas} from '@napi-rs/canvas'
import {xSeam,ySeam,bulbs,stream,design} from './layout.mjs'
import {scars} from './marks.mjs'
import {anchors,connections} from './stations.mjs'
import {looms} from './loom.mjs'
import {haze,line,spot} from './patina.mjs'
import {encode} from './paint.mjs'

export async function reverseContact(shop,m){
  const canvas=createCanvas(5400,4320)
  const ctx=canvas.getContext('2d')
  ctx.scale(3,3)
  ctx.fillStyle='#ffffff'
  ctx.fillRect(0,0,1800,1440)
  const ink='10,10,10'
  const random=stream(4526)
  for(let i=-3;i<=3;i++)for(const [w,d] of [[25,.108],[12,.154],[6,.249],[3.8,.417]])line(ctx,xSeam(i),0,xSeam(i),1440,w,'rgba('+ink+','+d+')')
  for(let i=-3;i<=10;i++)for(const [w,d] of [[22,.108],[12,.154],[6,.249],[3.8,.417]])line(ctx,0,ySeam(i),1800,ySeam(i),w,'rgba('+ink+','+d+')')
  for(const {x,y,r} of scars)haze(ctx,x,y,r*1.81,ink,.65)
  for(const {x,y,key} of anchors)if(key!=='Frame')haze(ctx,x,y,4.3,ink,.79)
  for(const c of connections){
    const [x,y]=design(c.foot)
    if(c.key!=='Frame')haze(ctx,x,y,4.5,ink,.69)
  }
  for(const {x,y,route} of looms){
    for(const [s,a] of [[8,.06],[5,.13],[3,.25],[1,.55]]){
      ctx.fillStyle='rgba('+ink+','+a+')'
      ctx.fillRect(x-10-s,y-6-s,20+2*s,12+2*s)
    }
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i]
      line(ctx,a.x,a.y,b.x,b.y,3.7,'rgba(18,18,18,.046)')
    }
  }
  for(const {x,y,angle} of bulbs){
    haze(ctx,x,y,5.82,ink,.72)
    haze(ctx,x,y,3.43,ink,.76)
    const u=Math.sin(angle-.112)*2.65,v=Math.cos(angle-.112)*2.65
    line(ctx,x-u,y-v,x+u,y+v,1.71,'rgba(5,5,5,.54)')
  }
  m.cabinet=shop.material('Service panel · slate',0xffffff,1,1,{...m.back.maps})
  m.back.maps.occlusion=await encode(canvas,'Reverse · contact at folded lips and sockets','jpeg',95)
  m.back.maps.occlusionChannel=1
}
