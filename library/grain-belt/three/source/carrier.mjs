import * as T from 'three'
import {V,P,TAU,pivot,tilt,scale,xSeam,ySeam,frameSize,frameWidth,bendRadius,stream,design} from './layout.mjs'
import {X,Y,Z,rotation,align,along,solidBox,cylinder,joined,shift} from './shop.mjs'
import {shape,inside} from './polygons.mjs'
import {frameSpans,framePoint} from './border.mjs'
import {pose,move,plus,add,reverse,lerp} from './steel.mjs'
import {frontZ,centers,outside,columns,deck,top,levels,rearAt,datum,postWidth} from './tower.mjs'

const rear=reverse(Z)
const rowDir=V(Math.cos(tilt),Math.sin(tilt),0)
const rowUp=V(-Math.sin(tilt),Math.cos(tilt),0)
const depth=-.064
const stripGroup='Apron · sloping girts'
const uprightGroup='Apron · vertical joints'
const grill='Border · support angles'
const x0=frameSize[0]/2-frameWidth/2
const y0=frameSize[1]/2-frameWidth/2
const allColumns=[outside[0],...centers,outside[1]]
const faceAt=(row,x,z=depth)=>V(x,pivot[1]+(x-pivot[0])*Math.tan(tilt)-(ySeam(row)-540)/(scale*Math.cos(tilt)),z)
function distance(p){
  const a=Math.abs(p.x)-(x0-bendRadius),b=Math.abs(p.y)-(y0-bendRadius)
  return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(0,Math.max(a,b))-bendRadius
}
function endpoint(row,left) {
  let a=0,b=(left?-1:1)*10.07
  for(let i=0;i<48;i++){
    const mid=(a+b)*.5
    if(distance(faceAt(row,mid))>0)b=mid
    else a=mid
  }
  return faceAt(row,a)
}
function endsAt(x){
  const crossings=[]
  for(const [ring] of shape)for(let i=0;i<ring.length;i++){
    const [u,v]=ring[i],[r,b]=ring[(i+1)%ring.length]
    if((u<=x&&r>x)||(r<=x&&u>x))crossings.push(v+(b-v)*(x-u)/(r-u))
  }
  return crossings.sort((a,b)=>a-b)
}
function girtSeat(s,p){
  s.pad(stripGroup,'Lug plates',move(p,0,0,-.108),rotation(Z,tilt),.11,.113,.008)
  const x=p.x
  const upper=p.y>top+.12
  const end=upper?-.218:frontZ+postWidth/2
  const begin=p.z-.1126
  s.shop.box(stripGroup,'Girt packing',s.m.edge,p.clone().setZ(-.139),.07,.036,.061,rotation(Z,tilt))
  const center=move(p,0,0,(begin+end)/2-p.z)
  s.shop.box(stripGroup,'Spacer blocks',s.m.edge,center,.063,.061,Math.abs(begin-end)+.001)
  s.fasten(move(p,0,0,end-.01),rear,.044,.0094,'through')
}
function ringSeat(s,p) {
  s.pad(grill,'Row ties',move(p,0,0,-.0489),rotation(Z,tilt),.121,.094,.009)
  for(const j of [-1,1]){
    const pt=plus(p,rowDir,j*.036,Z,-.0536)
    s.fasten(pt,rear,.021,.0082,'blind')
  }
}
function framework(s){
  for(let i=-2;i<=9;i++){
    const a=endpoint(i,true),b=endpoint(i,false)
    s.angle(stripGroup,a,b,rear,.043,.047,.0053)
    ringSeat(s,a)
    ringSeat(s,b)
    for(const x of centers) {
      const p=faceAt(i,x)
      if(x>a.x&&x<b.x&&p.y>deck-.028&&p.y<8.18)girtSeat(s,p)
    }
  }
  for(let i=-3;i<=3;i++) {
    const x=xSeam(i)
    const ys=endsAt(x)
    for(let j=0;j+1<ys.length;j+=2){
      const topY=ys[j]+1.56,lowY=ys[j+1]-1.56
      if(lowY-topY<5.6)continue
      const a=P(x,topY,-.112),b=P(x,lowY,-.112)
      s.roll(uprightGroup,'channel',a,b,rear,.053,.043,.005)
      for(const v of [a,b]){
        const p=v.clone().setZ(-.094)
        s.shop.box(uprightGroup,'Binding tabs',s.m.edge,p,.036,.028,.038,rotation(Z,tilt))
        s.fasten(v.clone().setZ(-.117),rear,.012,.008,'blind')
      }
      for(let row=-2;row<=9;row++){
        const y=ySeam(row)
        if(y<topY||y>lowY)continue
        const p=P(x,y,-.1176)
        s.fasten(p,rear,.054,.009,'through')
      }
    }
  }
  for(let r=-3;r<=9;r++){
    const y=ySeam(r)
    for(let col=-3;col<=2;col++)for(const d of [43,131,224]){
      const x=xSeam(col)+d
      if(r===-3||!inside([x,y],shape))continue
      const p=P(x,y,-.051)
      s.pad('Apron · folded cleats','Return anchors',p,rotation(Z,tilt),.071,.053,.027)
      s.fasten(P(x,y,-.071),rear,.041,.0081,'blind')
    }
  }
}
function topSteel(s) {
  const y=8.19,group='Crown · header'
  const left=-9.803,right=9.69
  s.angle(group,V(left,y,frontZ),V(right,y,frontZ),Z,.069,.074,.007)
  s.angle(group,V(left,y+.026,.022),V(right,y+.026,.022),rear,.083,.066,.006)
  s.angle(group,V(outside[0],6.598,-.23),V(outside[1],6.598,-.23),Z,.056,.051,.006)
  for(const x of allColumns){
    const lower=V(x,top+.055,frontZ),end=V(x,y,frontZ)
    s.angle(group,lower,end,Z,.097,.11,.008)
    s.angle(group,V(x,y+.014,frontZ),V(x,y+.014,.027),Y,.081,.068,.006)
    s.flat(group,V(x,y-.003,frontZ),V(x,y0,-.064),X,.061,.009)
    s.angle(group,datum(x,top,true),V(x,y,frontZ),X,.075,.071,.007)
    s.angle(group,V(x,6.6,frontZ),V(x,6.6,-.887),X,.047,.041,.005)
    s.fasten(V(x,y+.051,-.092),Y,.045,.011,'through')
    s.fasten(V(x,6.598,-.217),Z,.023,.011,'through')
    if(Math.abs(x)<7.65){
      s.pad(group,'Header hangers',V(x,y0,-.112),undefined,.121,.133,.099)
      s.fasten(V(x,y0,-.165),rear,.039,.0121,'through')
    }
  }
  for(const x of [centers[0],centers[1],centers[3],centers[4]]) {
    const p=V(x,top+.083,rearAt(top))
    s.angle(group,V(x,top,frontZ),V(x,6.6,-.887),reverse(X),.048,.042,.005)
    s.fasten(p,Y,.089,.0112,'through')
  }
}
function trussWing(s,left){
  const x0=left?columns[0]:columns.at(-1),x1=left?outside[0]:outside[1]
  const hi=top,lo=levels[8]
  const key='Crown · lattice wings'
  const mid=(hi+lo)/2
  for(const back of [false,true]){
    const a=datum(x0,lo,back),b=datum(x1,lo,back),c=datum(x0,hi,back),d=datum(x1,hi,back)
    const n=back?rear:Z
    s.angle(key,b,d,n,.077,.074,.007)
    for(const [p,q] of [[a,b],[c,d]]){
      s.angle(key,add(p,n,.008),add(q,n,.008),n,.094,.075,.008)
      s.angle(key,add(q,n,-.026),add(q,n,.008),Y,.062,.048,.006)
    }
    s.flat(key,add(a,n,.03),add(d,n,.03),n,.047,.006)
    s.angle(key,add(b,n,.036),add(c,n,.036),n,.043,.038,.005)
    s.flat(key,lerp(a,b,.5),lerp(c,d,.5),n,.042,.006)
    s.flat(key,lerp(a,c,.5),lerp(b,d,.5),n,.039,.006)
    s.fasten(add(lerp(a,d,.5),n,.045),n,.046,.011,'through')
    for(const p of [b,d]){
      s.pad(key,'Wing corner plates',add(p,n,.018),undefined,.151,.168,.015)
      for(const j of [-1,1]) s.fasten(plus(p,Y,.054*j,n,.026),n,.043,.012,'through')
    }
  }
  for(const y of [lo,hi]){
    for(const x of [x1,(x1+x0)/2])s.angle(key,datum(x,y,false),datum(x,y,true),Y,.063,.061,.006)
    s.flat(key,datum(x0,y,false),datum(x1,y,true),Y,.057,.007)
    s.flat(key,datum(x0,y,true),datum(x1,y,false),reverse(Y),.057,.007)
  }
  s.flat(key,datum(x1,lo,true),datum(x1,hi,false),X,.044,.006)
  s.flat(key,datum(x1,lo,false),datum(x1,hi,true),reverse(X),.044,.006)
  if(left)for(const [x,y] of [[-8.064,4.021],[-7.36,3.153]]){
    const p=V(x,y,frontZ+.031)
    s.pad('Crown · junctions','Bakelite boxes',p,rotation(Z,.114),.198,.18,.091,s.m.edge)
    s.pad('Crown · junctions','Lids',add(p,Z,.048),rotation(Z,.114),.201,.188,.013)
    for(const j of [-1,1]){
      const foot=faceAt(x< -7.7?-1:0,x+j*.074)
      s.flat(key,foot,add(p,X,j*.074),Z,.032,.007)
      s.fasten(plus(p,X,j*.069,Z,.056),Z,.018,.0068,'blind')
    }
  }
}
function lowerBorder(s){
  for(const x of centers) {
    const start=V(x,deck,frontZ),end=V(x,-y0,-.064)
    s.angle(grill,start,end,X,.075,.073,.007)
    s.fasten(add(end,rear,.009),rear,.021,.011,'blind')
    if(x!==centers[2])s.flat(grill,move(start,0,.05,-.15),end,reverse(X),.047,.006)
  }
  for(const side of [-1,1]) {
    const x=side<0?columns[0]:columns.at(-1)
    const joint=V(x,deck,frontZ)
    const ring=V(side*(x0-bendRadius+bendRadius*.77),-y0+bendRadius-bendRadius*Math.sqrt(1-.77**2),-.064)
    const upper=V(side*x0,-3.28,-.064)
    const a=V(x,levels[5],frontZ)
    const b=V(x,levels[6],frontZ)
    s.angle(grill,ring,joint,Y,.055,.054,.006)
    s.flat(grill,ring,a,Z,.048,.007)
    s.angle(grill,a,upper,Z,.055,.041,.006)
    s.flat(grill,b,upper,Z,.047,.007)
    s.flat(grill,V(side*x0,.65,-.064),datum(x,levels[8],false),Z,.039,.006)
    for(const p of [ring,upper]){
      s.pad(grill,'Outer straps',move(p,0,0,-.007),rotation(Z,side*.304),.103,.128,.014)
      s.fasten(move(p,0,0,-.015),rear,.037,.011,'blind')
    }
  }
}
export function carrier(s){
  framework(s)
  topSteel(s)
  trussWing(s,true)
  trussWing(s,false)
  lowerBorder(s)
}
