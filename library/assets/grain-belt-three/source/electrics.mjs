import * as T from 'three'
import {V,P,bulbs,tilt,stream,clamp,TAU,design,xSeam,ySeam,closestX} from './layout.mjs'
import {X,Y,Z,solidBox,align,rotation,shift,joined,flex,cylinder,along} from './shop.mjs'
import {add,plus,reverse,move,lerp} from './steel.mjs'
import {connections,chain} from './stations.mjs'
import {looms} from './loom.mjs'
import {framePoint,frameSpans} from './border.mjs'
import {frontZ,deck,base,rearAt,centers,levels} from './tower.mjs'
import {projectUV,mmShape,boltUnit,taperedHex} from './fabrication.mjs'
import {conduit} from './conduit.mjs'

const back=reverse(Z)
const slant=rotation(Z,tilt)
const axis=X.clone().applyQuaternion(slant)
const channel=Y.clone().applyQuaternion(slant)
const feeds='Electrical · contour circuits'
const wireway='Electrical · raceway'
const power='Electrical · supply'
const frame='Electrical · border wiring'
const enclosure='Electrical · transformer platform'
const clamps='Electrical · conduit clamps'
function roundRoute(points,radius,r,sides=10){
  const path=new T.CurvePath()
  let p=points[0]
  for(let i=1;i<points.length-1;i++){
    const a=points[i-1],b=points[i],c=points[i+1]
    const reach=Math.min(a.distanceTo(b)*.43,b.distanceTo(c)*.43,radius)
    if(reach<.00001)continue
    const u=add(b,a.clone().sub(b).normalize(),reach),v=add(b,c.clone().sub(b).normalize(),reach)
    path.add(new T.LineCurve3(p,u))
    path.add(new T.QuadraticBezierCurve3(u,b,v))
    p=v
  }
  path.add(new T.LineCurve3(p,points.at(-1)))
  const centers=path.getPoints(5)
  const curve=new T.CatmullRomCurve3(centers)
  const count=Math.max(24,Math.ceil(path.getLength()/.035),points.length*14)
  const geometry=new T.TubeGeometry(path,count,r,sides)
  return geometry
}
function hosing(s,name,points,r=.008,finish=s.m.lead,bend=.048){
  s.shop.add(name,finish,roundRoute(points,bend,r,r>.02?16:10))
}
function conduitRun(s,a,b,r,m,tag=power){
  s.shop.rod(tag,'Round feed · '+m.name,m,a,b,r,r>.019?20:12)
}
function keep(s,p,dir,r,metal=s.m.zinc){
  const a=add(p,dir,-r*.44),b=add(p,dir,r*.44)
  s.shop.rod(clamps,'Ferrule · '+metal.name,metal,a,b,r*1.125,16,s.tone())
}
function aircraftClamp(s,p,q=slant){
  s.shop.place(clamps,'Cable straps',s.m.zinc,()=>projectUV(solidBox(.009,.035,.008,.0015),25),p,q,undefined,s.tone())
  s.shop.place(clamps,'Harness stand-offs',s.m.edge,()=>solidBox(.012,.013,.055).translate(0,.011,.0295),p,q)
}
function tubeRuns(s) {
  const rng=stream(790)
  const rows=new Map()
  const perimeter=[]
  for(const port of connections){
    if(port.key==='Frame') {perimeter.push(port);continue}
    const [x,y]=design(port.foot)
    const i=clamp(Math.round((y-360.5)/105),-2,9)
    const j=ySeam(i)
    const at=P(x,y,-.0088)
    const anchor=P(x,j,-.1665)
    const reach=at.distanceTo(anchor)
    const a=at.clone().setZ(-.039)
    const p=lerp(a,anchor,.37).setZ(-.105-rng()*.023)
    p.x+=rng()*.057-.028
    p.y-=reach*(.063+.062*rng())
    const b=anchor.clone().setZ(-.14)
    b.addScaledVector(channel,j>y?.057:-.057)
    s.shop.add(feeds,s.m.lead,flex([at,a,p,b,anchor],.00456,9,22))
    if(!rows.has(i))rows.set(i,[])
    rows.get(i).push(x)
    const q=anchor.clone().setZ(-.1354)
    s.pad(feeds,'Tap boxes',q,slant,.073,.053,.051,s.m.edge)
    s.fasten(anchor,back,.018,.006,'blind')
  }
  for(const [row,points] of rows) {
    const y=ySeam(row)
    const a=P(Math.min(...points,901),y,-.1655),b=P(Math.max(...points,901),y,-.1655)
    conduitRun(s,a,b,.0061,s.m.rubber,wireway)
    const n=Math.ceil(a.distanceTo(b)/.586)
    for(let i=0;i<n;i++) {
      const p=lerp(a,b,(i+.5)/n)
      aircraftClamp(s,move(p,0,0,-.0052))
    }
    const p=P(901,y,-.1561)
    s.pad(wireway,'Vertical collectors',p,slant,.118,.108,.055,s.m.edge)
    s.pad(wireway,'Collector covers',add(p,back,.028),slant,.119,.111,.004,s.m.zinc)
    for(const x of [-1,1])s.fasten(plus(p,axis,x*.044,back,.031),back,.011,.005,'blind')
  }
  const rowKeys=[...rows.keys()]
  const first=P(901,ySeam(Math.min(...rowKeys)),-.17),last=P(901,ySeam(Math.max(...rowKeys)),-.17)
  conduitRun(s,first,last,.0118,s.m.edge)
  for(let y=ySeam(Math.min(...rowKeys))+48;y<ySeam(Math.max(...rowKeys));y+=52){
    const p=P(901,y,-.17)
    keep(s,p,channel,.0123)
    s.pad(clamps,'Tall cleats',move(p,0,0,.008),slant,.051,.012,.022)
  }
  const elbow=P(901,1288,-.17)
  hosing(s,power,[last,elbow,elbow.clone().setZ(-.405),V(.21,-6.434,-.405)],.013)
  const course=[]
  for(const span of frameSpans){
    const n=span.curve?39:20
    for(let i=0;i<n;i++)course.push(framePoint(span.start+(span.end-span.start)*i/n,0,-.087))
  }
  const path=chain(course,true)
  s.shop.add(frame,s.m.lead,conduit(course,.0065,true,'pipe',10))
  for(let i=.16;i<path.length;i+=.596){
    const {p,q}=path.at(i)
    s.pad(frame,'Border cable cleats',move(p,0,0,.008),q,.017,.036,.033,s.m.edge)
    s.fasten(move(p,0,0,-.01),back,.015,.0058,'blind')
  }
  for(const point of perimeter){
    const a=move(point.foot,0,0,-.069)
    const nearest=course.reduce((v,p)=>v.distanceToSquared(a)<p.distanceToSquared(a)?v:p)
    s.shop.add(frame,s.m.lead,flex([a,add(a,back,.027),add(lerp(a,nearest,.46),back,.054),nearest],.0042,10,18))
    s.shop.rod(frame,'Border junctions',s.m.edge,nearest,add(nearest,back,.021),.0168,15)
  }
  hosing(s,frame,[V(.018,-7.7698,-.087),V(.018,-7.7698,-.279),V(.09,-7.49,-.404),V(.15,-7.49,-.404)],.0087)
}
function lampFeeds(s) {
  for(const y of [590,802]) {
    const row=looms.filter(l=>l.y===y)
    const a=P(row[0].x,y,-.024).addScaledVector(axis,-.127)
    const b=P(row.at(-1).x,y,-.024).addScaledVector(axis,.128)
    s.shop.rod(wireway,'End plugs',s.m.rubber,b,add(b,axis,.015),.0092,14)
    const reach=add(a,axis,-.097)
    const railY=y===590?570.5:780.5
    const joint=P(901,railY,-.166)
    const connector=P(row[0].x-11,railY,-.164)
    hosing(s,wireway,[a,reach,reach.clone().setZ(-.111),connector,joint],.0069)
    for(let x=row[0].x+17;x<=880;x+=46)aircraftClamp(s,P(x,railY,-.169))
    for(let i=0;i<row.length-1;i++){
      const x=(row[i].x+row[i+1].x)/2
      const p=P(x,y,-.052)
      s.pad(wireway,'Trunk hangers',p.clone().setZ(-.028),slant,.014,.028,.055,s.m.edge)
      s.fasten(move(p,0,0,-.0071),back,.024,.0063,'blind')
    }
  }
}
function platform(s){
  const p=V(-.816,base-.724,-2.727)
  const exterior=p.z-.426
  const skin=s.m.edge
  s.pad(enclosure,'Oil cases',p,undefined,1.168,1.268,.852,skin)
  s.pad(enclosure,'Rain hood',move(p,0,.653,0),undefined,1.239,.05,.917,s.m.iron)
  s.pad(enclosure,'Closure seals',move(p,0,0,-.435),undefined,1.131,1.213,.026,s.m.rubber)
  s.pad(enclosure,'Painted doors',move(p,0,0,-.461),undefined,1.127,1.204,.036,s.m.cabinet)
  for(let i=0;i<12;i++){
    const y=p.y-.48+i*.043
    s.pad(enclosure,'Louver throats',V(p.x-.11,y,exterior-.055),undefined,.533,.024,.006,s.m.black)
    s.pad(enclosure,'Louver lips',V(p.x-.11,y+.011,exterior-.071),rotation(X,-.46),.552,.007,.037,skin)
  }
  for(const sign of [-1,1]){
    const x=p.x+.405*sign
    const a=V(x,base-.038,frontZ),b=V(x,base-.038,rearAt(base))
    s.roll(enclosure,'channel',a,b,Y,.126,.089,.01)
    for(const z of [p.z-.34,p.z+.34]){
      s.angle(enclosure,V(x,base-.04,z),V(x,base-.134,z),X,.062,.081,.006)
      s.fasten(V(x,base-.094,z),reverse(Y),.069,.0147)
    }
    const y=p.y+sign*.439
    const hinge=V(p.x+.56,y,exterior-.032)
    conduitRun(s,add(hinge,Y,-.089),add(hinge,Y,.089),.018,s.m.zinc)
    for(const t of [-1,1])s.fasten(V(p.x+.513,y+.038*t,exterior-.054),back,.021,.009,'blind')
    s.pad(enclosure,'Door stops',V(p.x-.561,y,exterior-.059),undefined,.064,.096,.019,s.m.steel)
  }
  const handle=V(p.x-.442,p.y+.091,exterior-.062)
  s.pad(enclosure,'Locks',handle,undefined,.085,.191,.023,s.m.zinc)
  hosing(s,enclosure,[move(handle,0,.05),move(handle,0,.05,-.061),move(handle,0,-.05,-.061),move(handle,0,-.05)],.009,s.m.steel,.029)
  const info=V(p.x-.05,p.y+.281,exterior-.061)
  s.pad(enclosure,'Nameplates',info,undefined,.318,.151,.008,s.m.zinc)
  for(const u of [-.132,.132])for(const v of [-.052,.052])s.fasten(move(info,u,v,-.005),back,.011,.005,'blind')
  for(const side of [-1,1]) {
    for(let j=0;j<8;j++) {
      const fin=move(p,side*.619,0,-.295+j*.082)
      s.pad(enclosure,'Cooling vanes',fin,undefined,.083,.973,.011,s.m.iron)
    }
  }
  return p
}
function risers(s,box) {
  const top=-6.434
  const bot=base+.133
  const q=V(.18,top,-.414)
  s.pad(power,'Service head',q,undefined,.397,.411,.181,s.m.edge)
  s.pad(power,'Service head cover',add(q,back,.094),undefined,.411,.421,.011,s.m.zinc)
  for(const x of [-.144,.144])for(const y of [-.156,.156])s.fasten(move(q,x,y,-.099),back,.026,.011,'blind')
  for(const [i,x] of [.039,.149,.263,.332].entries()){
    const kind=i===1?s.m.zinc:s.m.iron
    const r=[.022,.031,.023,.016][i]
    const a=V(x,top-.19,-.414),b=V(x,bot,-.414)
    conduitRun(s,a,b,r,kind)
    for(const k of [0,.16,.4,.7,.91,.992])keep(s,lerp(a,b,k),Y,r)
    const entry=V(box.x+.58,box.y+.41-i*.199,box.z-.23+.156*i)
    const turn=move(b,0,0,entry.z-b.z)
    hosing(s,power,[add(b,Y,.07),b,turn,V(x,entry.y,entry.z),entry],r,kind,.112)
    keep(s,move(entry,.028),X,r)
  }
  for(const y of [...levels.slice(0,5),-7.768,-8.536]){
    const at=V(.185,y,-.452)
    s.pad(power,'Pipe supports',at,undefined,.49,.061,.024,s.m.iron)
    for(const x of [-.026,.394]){
      s.bar(power,V(x,y,-.457),V(x,y,-.18),Y,.031,.036)
      s.fasten(V(x,y,-.465),back,.054,.011,'through')
    }
  }
  const p=V(-.11,-17.82,-2.808)
  conduitRun(s,p,V(-.11,-18.95,-2.808),.029,s.m.iron)
  hosing(s,power,[p,move(p,0,.212),V(box.x+.58,p.y+.212,p.z)],.029,s.m.iron,.066)
}
export function electrics(s) {
  tubeRuns(s)
  lampFeeds(s)
  risers(s,platform(s))
}
