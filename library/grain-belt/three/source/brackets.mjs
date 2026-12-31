import * as T from 'three'
import {V,stream} from './layout.mjs'
import {Z,Y,X,solidBox,rotation,align,joined,colors,shift,flex,meshGeometry,cylinder} from './shop.mjs'
import {extrusion,mmShape,projectUV,boltUnit,platedRing,taperedHex} from './fabrication.mjs'
import {circuits,anchors,connections} from './stations.mjs'
import {conduit} from './conduit.mjs'
const mountGroup='Standoffs · bases'
const postGroup='Standoffs · porcelain'
const clipGroup='Standoffs · spring saddles'
const cableGroup='Tracery · feeds and end ferrules'
const bracketRotation=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(Y,Z,X))

function saddle(inner,outer,sweep,span,count,flares) {
  const back=[],face=[]
  for(let i=0;i<=count;i++){
    const angle=sweep*(i/count*2-1)
    const pt=r=>[Math.sin(angle)*r*.001,-Math.cos(angle)*r*.001]
    back.push(pt(inner))
    face.push(pt(outer))
  }
  const lip=flares?[[.01038,.00684],[.01164,.00907],[.01283,.00958],[.01327,.00878],[.01238,.00791],[.01149,.0063]]:[]
  const poly=[...back,...lip,...face.reverse(),...lip.toReversed().map(([x,y])=>[-x,y])]
  const g=extrusion(poly,span)
  g.applyQuaternion(bracketRotation)
  return projectUV(g,39)
}
function baseFoot() {
  const corners=[[-.021,-.006],[-.017,-.01],[.017,-.01],[.021,-.006],[.021,.006],[.017,.01],[-.017,.01],[-.021,.006]]
  const plate=projectUV(extrusion(corners,.0019,.00026).translate(0,0,.00168),21)
  const stud=platedRing(3.2,8.73,2.58,2.87,20,.47)
  return joined([plate,stud])
}
function panScrews() {
  const fastener=mmShape([[0,2.52],[4.01,2.52],[4.31,2.84],[4.29,3.16],[3.88,3.53],[3.43,3.58],[3.24,4.97],[2.74,5.86],[1.5,6.24],[0,6.28]],14)
  return joined([-1,1].map(sign=>fastener.clone().translate(sign*.01516,0,0)))
}
function panSlots() {
  return joined([-1,1].flatMap(sign=>[0,Math.PI*.5].map(a=>solidBox(.00074,.00412,.00025).rotateZ(a-.53*sign).translate(.01516*sign,0,.006233))))
}
function bushing(){
  const p=[[0,0],[7.66,0],[8.65,.032],[8.73,.105],[8.27,.151],[6.52,.194],[6.04,.321],[6.01,.658],[6.78,.752],[7.87,.789],[8.21,.823],[8.11,.868],[7.51,.889],[6.59,.909],[6.43,.979],[6.23,1],[0,1]]
  const g=mmShape(p.map(([r,z])=>[r,40*z]),20)
  return colors(g,v=>{
    const h=v.z/.04
    return h<.08?.51:h<.2?.91:h<.68?.74+h*.21:h<.8?.79:h<.88?1:.72
  })
}
function upperClamp(){
  const grip=taperedHex(.007,.00329,.00088).translate(0,0,-.01638)
  const washer=platedRing(2.4,6.03,-13.21,1.25,18,.16)
  return joined([grip,washer])
}
function rearFeet() {
  const stud=boltUnit(.0041,'nut',10).rotateY(Math.PI)
  const plate=solidBox(.041,.016,.00166).translate(0,0,-.00284)
  return joined([plate,...[-1,1].map(s=>stud.clone().translate(s*.01516,0,-.00363))])
}
function clamp(shop,m,anchor,tint) {
  const {q,p,key}=anchor
  const base=p.clone().setZ(0)
  const top=p.clone().setZ(.00532)
  const shaftLength=p.z-.01633-.00532
  shop.place(mountGroup,'Backing pads',m.rubber,()=>solidBox(.0432,.0216,.00097,.00032).translate(0,0,.00032),base,q)
  shop.place(mountGroup,'Stamped galvanized feet',m.zinc,baseFoot,base,q,undefined,tint)
  shop.place(mountGroup,'Pan heads',m.steel,panScrews,base,q,undefined,tint)
  shop.place(mountGroup,'Driver slots',m.black,panSlots,base,q)
  shop.place(postGroup,'Stepped insulators',m.ceramic,bushing,top,q,V(1,1,shaftLength/.04),tint)
  shop.place(clipGroup,'Jam nuts',m.bronze,upperClamp,p,q,undefined,tint)
  shop.place(clipGroup,'Spring straps',m.steel,()=>saddle(11.53,12.57,2.104,.0118,24,true),p,q,undefined,tint)
  shop.place(clipGroup,'Rubber cradles',m.rubber,()=>saddle(10.61,11.62,1.917,.0131,18,false),p,q)
  shop.place(mountGroup,'Rear straps',m.zinc,rearFeet,key==='Frame'?base.clone().setZ(-.061):base,q,undefined,tint)
}
function ferrule(){
  return mmShape([[10.54,-9.2],[11.62,-9.2],[11.99,-8.46],[12,-6.72],[11.39,-5.57],[11.37,4.63],[10.67,6.2],[6.3,7.17],[5.31,9.7],[4.3,10.2],[0,10.2]],18)
}
function coupler(){
  return mmShape([[10.6,-7],[11.39,-6.74],[11.62,-5.53],[11.61,-4.27],[11.22,-4.01],[11.22,4.01],[11.61,4.27],[11.62,5.53],[11.39,6.74],[10.6,7]],18)
}
function passage(){
  return mmShape([[0,-.5],[10.47,-.5],[10.91,.73],[10.89,2.51],[10.02,3.1],[7.52,3.1],[7.12,6.7],[6.33,7.8],[3.93,8.1],[0,8.1]],18)
}
function power(shop,m,t,connector) {
  const {p,tangent,foot,out}=connector
  const q=align(Z,out)
  if(t.loop)shop.place(cableGroup,'Splice sleeves',m.ceramic,coupler,p,q)
  else shop.place(cableGroup,'End boots',m.resin,ferrule,p,q)
  const start=t.loop?p.clone().addScaledVector(Z,-.008):p.clone().addScaledVector(out,.008)
  const ahead=t.loop?Z.clone().negate():out
  const finish=foot.clone().addScaledVector(Z,.0068)
  const arch=new T.CubicBezierCurve3(start,start.clone().addScaledVector(ahead,.027),finish.clone().addScaledVector(Z,.028),finish)
  shop.add(cableGroup,m.lead,new T.TubeGeometry(arch,18,.00364,10))
  shop.place(cableGroup,'Sealed entries',m.rubber,passage,foot)
  const rear=foot.clone().setZ(t.key==='Frame'?-.0628:-.0021)
  shop.place(cableGroup,'Sealed entries',m.rubber,passage,rear,rotation(Y,Math.PI))
}
export function tubeSystem(shop,m) {
  const rng=stream(17126)
  for(const t of circuits) {
    shop.add('Contours',m[t.key],conduit(t.points,.0107,t.loop,t.key))
    for(const mount of t.supports){
      const tint=new T.Color().setScalar(.68+rng()*.31)
      clamp(shop,m,mount,tint)
    }
    for(const tap of t.feeds)power(shop,m,t,tap)
    for(let s=1.49;s<t.length-.21;s+=2.93+rng()*.3){
      const {p,tangent}=t.at(s)
      if(t.supports.concat(t.feeds).some(q=>q.p.distanceToSquared(p)<.077**2)) continue
      shop.place(cableGroup,'Expansion collars',m.ceramic,coupler,p,align(Z,tangent))
    }
  }
}
