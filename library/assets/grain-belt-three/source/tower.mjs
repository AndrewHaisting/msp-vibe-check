import {V,clamp,TAU} from './layout.mjs'
import {X,Y,Z,rotation,align,along,solidBox,shift,joined,cylinder} from './shop.mjs'
import {pose,add,plus,reverse,lerp,move} from './steel.mjs'
import {projectUV} from './fabrication.mjs'

export const centers=[-5.736,-2.688,.36,3.408,6.456]
export const outside=[-8.784,9.504]
export const columns=[...centers.slice(0,2),...centers.slice(3)]
export const deck=-6.837
export const base=deck-9.7536
export const levels=Array.from({length:10},(_,i)=>deck+(i-4)*2.4384)
export const top=levels.at(-1)
export const frontZ=-.266
export const rearZ=-3.351
export const postWidth=.133
const half=postWidth*.5
const postGauge=.0095
const thickness=.011
const rearSlope=.153
export const rearAt=y=>rearZ+Math.max(0,y-deck)*rearSlope
export const datum=(x,y,back)=>V(x,y,back?rearAt(y):frontZ)
export const leftSide=x=>x===columns[0]||x===columns[2]
export const outward=x=>leftSide(x)?-1:1
export const footing=(x,back)=>back?-18.962+(x-centers[0])*.018:-21.035+(x-centers[0])*.028
const plate=[[-.073,-.209],[.056,-.222],[.208,-.214],[.253,-.155],[.253,.155],[.208,.214],[.056,.222],[-.073,.209]]
const joint='Tower · gussets'
const lace='Tower · diagonal braces'
const main='Tower · full height legs'
const sweep='Tower · shelf angles'
export function standardAxis(y,back){
  const up=V(0,1,back&&y>deck?rearSlope:0).normalize()
  const face=back?V(0,up.z,-up.y):Z.clone()
  return {up,face}
}
function leg(s,x,back) {
  const h0=footing(x,back)
  const sign=outward(x)*(back?-1:1)
  const profile=sign<0?'post-left':'post-right'
  const splice=datum(x,deck,back)
  const p0=datum(x,h0,back)
  const n=back?reverse(Z):Z
  s.roll(main,profile,p0,splice,n,postWidth,postWidth,postGauge)
  s.roll(main,profile,splice,datum(x,top+.11,back),standardAxis(top,back).face,postWidth,postWidth,postGauge)
  const side=V(outward(x),0,0)
  s.pad(main,'Splice cleats',add(splice,side,-half+.016),align(Z,side),.101,.521,.012)
  for(const y of [-.218,.218]){
    const start=add(datum(x,deck+y,back),side,half)
    s.fasten(start,side,.132,.0132,'through')
  }
}
function gusset(s,p,n,u,v,h=half) {
  const center=add(p,n,h)
  const q=pose(u,V().crossVectors(n,u),n)
  s.plate(joint,'Clipped gusset',add(center,n,thickness/2),q,plate,thickness,s.m.gusset)
  const surface=add(center,n,thickness)
  for(const a of [-1,1])for(const b of [-1,1]){
    const foot=plus(surface,u,.032*a,v,.087*b)
    s.fasten(foot,n,thickness+postGauge,.0154)
  }
  return surface
}
function cross(s,corners,n,dims={}) {
  const [a,b,c,d]=corners
  const width=dims.width??.057
  const h=dims.gauge??.007
  const standoff=dims.small?.077:.135
  const hardware=dims.small?.0096:.0124
  const joints=[]
  for(const [p,q,second] of [[a,d,false],[b,c,true]]) {
    const dir=q.clone().sub(p).normalize()
    const u=plus(p,dir,standoff,n,second?h:0)
    const v=plus(q,dir,-standoff,n,second?h:0)
    if(second)s.angle(lace,u,v,n,width,width*.84,h)
    else s.flat(lace,u,v,n,width,h)
    for(const [point,sign] of [[u,1],[v,-1]]){
      const distances=dims.small?[.037]:[.031,.083]
      for(const dist of distances) {
        const stem=add(point,dir,sign*dist)
        s.fasten(add(stem,n,h),n,thickness+(second?h*2:h),hardware,'through')
        if(second) {
          const start=add(stem,n,-h)
          s.shop.rod(joint,'Spacing washers',s.m.edge,start,stem,hardware*1.29,16)
        }
      }
    }
    joints.push([p,q])
  }
  const [p,q]=joints[0],r=joints[1][0],t=joints[1][1]
  const a1=q.clone().sub(p),a2=t.clone().sub(r)
  const f=V().crossVectors(r.clone().sub(p),a2).dot(n)/V().crossVectors(a1,a2).dot(n)
  s.fasten(add(lerp(p,q,f),n,h*2),n,h*2,hardware,'through')
}
function horizontal(s,a,b,n,mainGirt=false){
  const d=b.clone().sub(a).normalize()
  const first=add(a,d,.028),last=add(b,d,-.028)
  const t=mainGirt?.0095:.0065
  s.angle(sweep,first,last,n,mainGirt?.102:.067,mainGirt?.09:.055,t)
  for(const [p,k] of [[first,1],[last,-1]]){
    for(const shift of [.037,.124])s.fasten(plus(p,n,t,d,shift*k),n,t+thickness,mainGirt?.0144:.0118,'through')
  }
}
function bay(s,xs,depth,sideFace=false) {
  const width=sideFace?V(0,0,-1):X
  const shelves=[]
  const entries=sideFace?[false,true]:[depth,depth]
  for(const y of levels) {
    const info=standardAxis(y,depth)
    const n=sideFace?V(outward(xs[0]),0,0):info.face
    const v=sideFace?Y:info.up
    const seats=xs.map((x,i)=>gusset(s,datum(x,y,entries[i]),n,i?reverse(width):width,v))
    if(y!==base)horizontal(s,seats[0],seats[1],n,y===deck||y===top||y===levels[8])
    const previous=shelves.at(-1)
    if(previous){
      let lower=previous
      if(!sideFace&&depth&&previous.y===deck) {
        lower=previous.map(p=>add(p,Y,.0117))
      }
      cross(s,[...lower,...seats],n)
    }
    seats.y=y
    shelves.push(seats)
  }
  return shelves
}
function bottomFrame(s){
  const x0=columns[0],x1=columns.at(-1)
  for(const back of [false,true]){
    const n=back?reverse(Z):Z
    const y0=base-1.685
    const z=back?rearZ:frontZ
    const p=V(x0-.091,base,z+n.z*.142),q=V(x1+.091,base,z+n.z*.142)
    s.roll('Lower stage','beam',p,q,n,.264,.128,.012)
    const a=V(x0-.025,y0,z+n.z*.067),b=V(x1+.025,y0,z+n.z*.067)
    s.angle('Lower stage',a,b,n,.107,.079,.009)
    for(const x of columns){
      for(const dy of [-.064,.064])for(const dx of [-.034,.034]){
        s.fasten(V(x+dx,base+dy,z+n.z*.147),n,.09,.0165)
      }
      s.fasten(V(x,y0,z+n.z*.076),n,.0185,.0144)
    }
    for(const i of [0,2]){
      const xl=columns[i],xr=columns[i+1]
      cross(s,[V(xl,y0,z+n.z*.076),V(xr,y0,z+n.z*.076),V(xl,base-.126,z+n.z*.092),V(xr,base-.126,z+n.z*.092)],n,{small:true,width:.053})
      if(!back)cross(s,[V(xl,footing(xl,back)+.08,z+.067),V(xr,footing(xr,back)+.08,z+.067),V(xl,y0,z+.076),V(xr,y0,z+.076)],Z,{small:true})
    }
  }
  for(const x of columns){
    const n=V(outward(x),0,0)
    const a=V(x+n.x*.14,base,frontZ),b=V(x+n.x*.14,base,rearZ)
    s.roll('Lower stage','beam',a,b,n,.224,.125,.011)
    const p=V(x+n.x*.066,base-1.685,frontZ),q=V(x+n.x*.066,base-1.685,rearZ)
    s.angle('Lower stage',p,q,n,.076,.067,.009)
    cross(s,[add(p,n,.007),add(q,n,.007),V(p.x,base-.088,frontZ),V(q.x,base-.088,rearZ)],n,{width:.051,small:true})
    const l=V(p.x,footing(x,false)+.08,frontZ)
    s.flat('Lower stage',l,q,n,.067,.008)
  }
}
function footingAssembly(s,x,back) {
  const y=footing(x,back),n=back?reverse(Z):Z
  const p=datum(x,y,back)
  const group='Foundations'
  const q=align(Z,Y)
  const center=add(p,Y,-.536)
  s.shop.place(group,'Chamfered piers',s.m.cement,()=>projectUV(solidBox(.702,1,.702,.034,2),1.16),center,undefined,undefined,s.tone())
  s.pad(group,'Base plates',add(p,Y,-.018),q,.427,.427,.036,s.m.iron)
  s.pad(group,'Leveling pads',add(p,Y,-.056),q,.488,.49,.043,s.m.edge)
  for(const u of [-.153,.153]) for(const v of [-.153,.153]){
    const position=move(p,u,0,v)
    s.fasten(position,Y,.079,.0228)
    s.shop.rod(group,'Anchor tails',s.m.rust,add(position,Y,.032),add(position,Y,.049),.0128,18)
  }
  const side=V(outward(x),0,0)
  for(const a of [n,side]){
    const b=V().crossVectors(a,Y)
    const q=pose(a,Y,b)
    s.plate(group,'Triangular shoes',add(p,a,.066),q,[[0,0],[.121,0],[.121,.039],[.026,.21],[0,.21]],.013)
    for(const off of [-.044,.044]){
      const brace=plus(p,a,.067,b,off)
      s.angle(group,add(brace,Y,.006),add(brace,Y,.246),a,.041,.042,.007)
      for(const h of [.056,.17])s.fasten(plus(brace,Y,h,a,.007),a,.0165,.0129,'through')
    }
  }
}
function innerRails(s){
  for(const back of [false,true]) {
    const x=centers[2]
    const first=datum(x,deck,back),last=datum(x,top,back)
    const n=standardAxis(top,back).face
    s.roll('Center spine','channel',first,last,n,.119,.066,.008)
    for(const y of levels.slice(1)){
      const n=standardAxis(y,back).face
      const a=add(datum(columns[1],y,back),n,.079)
      const b=add(datum(columns[2],y,back),n,.079)
      const major=y===deck||y===top
      s.angle('Center spine',a,b,n,major?.096:.054,major?.084:.046,.0064)
      for(const p of [a,b]) s.fasten(add(p,n,.0064),n,.0257,.012,'through')
      if(y>=deck){
        const center=lerp(a,b,.5)
        s.fasten(add(center,n,.0064),n,.03,.012,'through')
        s.pad('Center spine','Rail shims',add(center,n,-.006),align(Z,n),.094,.112,.013)
      }
    }
  }
}
export function towers(s) {
  for(const x of columns){
    for(const back of [false,true]){
      leg(s,x,back)
      footingAssembly(s,x,back)
    }
    bay(s,[x,x],false,true)
  }
  for(const back of [false,true]){
    bay(s,columns.slice(0,2),back)
    bay(s,columns.slice(2),back)
  }
  innerRails(s)
  bottomFrame(s)
}
