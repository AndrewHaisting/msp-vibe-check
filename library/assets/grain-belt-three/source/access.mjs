import * as T from 'three'
import {V,stream,clamp} from './layout.mjs'
import {X,Y,Z,solidBox,shift,joined,along,align,cylinder,rotation,colors,segment} from './shop.mjs'
import {reverse,move,add,lerp} from './steel.mjs'
import {frontZ,rearAt,deck,levels,top,base,centers,columns} from './tower.mjs'
import {projectUV} from './fabrication.mjs'

const group='Maintenance · open grating'
const ladder='Maintenance · ladder'
function grating(){
  const hx=.753,hy=.366
  const parts=[]
  for(const sign of [-1,1]) {
    const slope=.52*sign
    for(let v=-.728;v<.753;v+=.039) {
      const x1=Math.max(-hx,Math.min((-hy-v)/slope,(hy-v)/slope))
      const x2=Math.min(hx,Math.max((-hy-v)/slope,(hy-v)/slope))
      if(x2-x1<.006)continue
      const a=V(x1,.001*sign,slope*x1+v)
      const b=V(x2,.001*sign,slope*x2+v)
      const {center,q,length}=along(a,b,Y)
      parts.push(shift(solidBox(.0048,length,.008),center,q))
    }
  }
  for(const sign of [-1,1]){
    parts.push(solidBox(1.511,.031,.008).translate(0,-.011,sign*hy))
    parts.push(solidBox(.008,.031,.725).translate(sign*hx,-.011,0))
  }
  return joined(parts)
}
function walkway(s,y){
  const x0=centers[0],x1=centers.at(-1)
  const z0=rearAt(y)+.14,z1=z0+.734
  for(const z of [z0,z1]){
    const a=V(x0,y+.021,z),b=V(x1,y+.021,z)
    s.angle(group,a,b,Z,.093,.061,.007)
    for(const x of centers)s.fasten(V(x,y+.013,z+.007),Z,.033,.0098,'through')
  }
  for(let i=0;i<=8;i++){
    const x=x0+i*1.524
    s.angle(group,V(x,y+.039,z0),V(x,y+.039,z1),Y,.067,.045,.0053)
    if(!(i%2)) {
      const a=V(x,y+.026,frontZ),b=V(x,y+.026,rearAt(y))
      s.angle(group,a,b,Y,.063,.058,.008)
      if(x>centers[0]&&x<centers.at(-1)){
        const p=V(x+1.524,y+.026,rearAt(y))
        s.flat(group,a,p,reverse(Y),.063,.007)
      }
    }
    if(i===8)continue
    const center=V(x+.762,y+.089,(z0+z1)/2)
    s.shop.place(group,'Expanded steel decks',s.m.iron,grating,center,undefined,undefined,s.tone())
    for(const dx of [-.615,.615])for(const z of [z0,z1]){
      s.fasten(V(center.x+dx,y+.097,z),Y,.067,.0077,'through')
    }
  }
}
function ladderPoint(x,y){
  return V(x,y,rearAt(y)+1.012)
}
function climb(s){
  const x=.851,w=.438
  for(const xp of [x,x+w]){
    const a=ladderPoint(xp,base+.052),b=ladderPoint(xp,deck),c=ladderPoint(xp,levels[8]+1.03)
    for(const [p,q] of [[a,b],[b,c]])s.bar(ladder,p,q,Z,.026,.044,s.m.iron)
    for(const y of levels.slice(0,-1)){
      const pt=ladderPoint(xp,y+.068)
      const end=V(xp,y+.068,rearAt(y)+.034)
      s.angle(ladder,pt,end,Y,.036,.044,.0055)
      s.fasten(add(pt,Z,.023),Z,.061,.0086,'through')
      s.fasten(add(end,Z,.006),Z,.033,.0078,'through')
    }
  }
  for(let i=0;i<67;i++){
    const y=base+.178+.3048*i
    const a=ladderPoint(x-.017,y),b=ladderPoint(x+w+.017,y)
    s.shop.rod(ladder,'Fluted rungs',s.m.zinc,a,b,.0093,12,s.tone())
    for(const [p,sign] of [[a,-1],[b,1]])s.shop.rod(ladder,'Swaged ends',s.m.iron,add(p,X,-.009*sign),add(p,X,.002*sign),.0126,16)
  }
}
export function access(s) {
  walkway(s,deck)
  walkway(s,levels[8])
  walkway(s,base)
  climb(s)
}
