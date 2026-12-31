import {loomAngle} from './loom.mjs'
import * as T from 'three'
import {V,P,TAU,bulbs,stream,tilt,clamp,closestX,closestY} from './layout.mjs'
import {X,Y,Z,rotation,joined,colors,shift,solidBox,cylinder,revolve,meshGeometry,setUV} from './shop.mjs'
import {mmShape,platedRing,taperedHex,projectUV,extrusion} from './fabrication.mjs'

const shellHeight=.03545
const globeRadius=.022605
const baseHeight=shellHeight-Math.sqrt(globeRadius*globeRadius-.013*.013)
const globeCrown=shellHeight+globeRadius
const holder='Marquee · sockets'
const lampGroup='Marquee · polycarbonate lamps'
const backs='Marquee · clamps and glands'

function diffuser() {
  const profile=[]
  const start=-Math.acos(.013/globeRadius)
  for(let i=0;i<10;i++) {
    const angle=start*(1-i/10)
    profile.push([globeRadius*Math.cos(angle),shellHeight+globeRadius*Math.sin(angle)])
  }
  profile.push([globeRadius,shellHeight-.00034],[globeRadius+.000058,shellHeight-.00015],[globeRadius+.000068,shellHeight+.000085],[globeRadius,shellHeight+.00028])
  for(let i=1;i<=15;i++){
    const a=Math.PI*.5*i/15
    profile.push([globeRadius*Math.cos(a),shellHeight+globeRadius*Math.sin(a)])
  }
  const body=revolve(profile,36)
  const uv=body.attributes.uv.clone()
  const pos=body.attributes.position
  for(let i=0;i<uv.count;i++){
    const h=(pos.getZ(i)-baseHeight)/(globeCrown-baseHeight)
    const u=uv.getX(i)
    body.attributes.uv.setXY(i,.073+u*.04,.012+(1-h)*.057)
    uv.setXY(i,u*.55,h*.22)
  }
  body.setAttribute('uv1',uv)
  return colors(body,p=>{
    const d=Math.abs(p.z-shellHeight)
    const line=d<.00016?.955:1
    const t=clamp((p.z-baseHeight)/.009)
    return line*(.6+.4*Math.sqrt(t))
  })
}
function weatherseal() {
  const foot=mmShape([[14,-.4],[22.9,-.4],[23.25,.47],[23.01,1.28],[22.11,1.96],[19.95,2.04],[16,1.6]],30)
  const lip=mmShape([[13.51,11.6],[18.8,11.6],[18.85,12.36],[18.18,13.17],[16.7,13.14],[16.2,13.77],[15.31,15.62],[14.59,16.54],[13.65,16.88],[13.12,16.78],[12.55,15.64]],30)
  return joined([foot,colors(lip,p=>p.z<.0128?.63:.86)])
}
function knurl() {
  const p=[],uv=[],indices=[]
  const n=36,r0=.02102,r1=.02162
  for(let i=0;i<n;i++){
    const k=p.length/3
    const a=TAU*i/n
    for(const [offset,r] of [[-.048,r0],[-.021,r1],[.021,r1],[.048,r0]]){
      for(const z of [.00363,.00986]){
        p.push(Math.cos(a+offset)*r,Math.sin(a+offset)*r,z)
        uv.push((a+offset)/TAU,z*40)
      }
    }
    for(let j=0;j<3;j++){
      const a=k+2*j
      indices.push(a,a+2,a+1,a+1,a+2,a+3)
    }
    indices.push(k,k+6,k+4,k,k+4,k+2,k+1,k+3,k+5,k+1,k+5,k+7)
  }
  return meshGeometry(p,indices,uv)
}
function lockRing(){
  const rim=mmShape([[14,1.56],[21.24,1.56],[21.66,2.12],[21.66,3.28],[21.21,3.8],[21.17,9.7],[21.65,10.16],[21.65,11.52],[21.17,12.1],[19.84,12.32],[16.51,12.18],[15.32,12.12],[13.38,11.21]],36)
  colors(rim,p=>p.z<.00203?.43:p.z<.004?.69:1)
  return joined([rim,knurl()])
}
function screws() {
  const pieces=[]
  for(const sign of [-1,1]){
    const x=sign*.0286
    const pan=mmShape([[0,-6.48],[3.56,-6.48],[3.64,-8.24],[3.13,-9.03],[1.88,-9.54],[0,-9.54]].toReversed(),12)
    pan.translate(0,x,0)
    pieces.push(pan)
  }
  return joined(pieces)
}
function driver() {
  const parts=[]
  for(const sign of [-1,1]){
    const x=sign*.0286
    for(const angle of [0,Math.PI/2]){
      const bit=solidBox(.00102,.00415,.00036)
      bit.rotateZ(.41+angle)
      bit.translate(0,x,-.00951)
      parts.push(bit)
    }
  }
  return joined(parts)
}
function clampPlate(){
  const ear=extrusion([[-.009,-.015],[-.0068,-.031],[-.004,-.0345],[.004,-.0345],[.0068,-.031],[.009,-.015],[.009,.015],[.0068,.031],[.004,.0345],[-.004,.0345],[-.0068,.031],[-.009,.015]],.005,.00055)
  ear.translate(0,0,-.0046)
  const body=mmShape([[0,-41.8],[10,-41.8],[15,-40.6],[18.4,-37.7],[18.55,-24.4],[16.6,-21.6],[16.4,-12.8],[17.5,-11.3],[17.5,-8],[20.55,-7.25],[21,-5.91],[21,-3.05],[20.2,-1.97],[0,-1.97]],20)
  return joined([projectUV(ear,14),colors(body,p=>p.z>-.007?.55:p.z<-.04?.85:1)])
}
function glandPair(){
  const gland=mmShape([[7.5,15],[8.5,18],[8.5,19.5],[7.3,20],[7.3,24.8],[6.5,26],[5.4,26],[5.4,28.6],[4.15,29.1],[0,29.1]],12)
  const left=gland.clone().rotateY(-Math.PI*.5).translate(0,0,-.0318)
  const right=gland.rotateY(Math.PI*.5).translate(0,0,-.0318)
  return joined([left,right])
}
export const lampAngle=loomAngle
export function lamps(shop,m) {
  const rng=stream(44544)
  for(const point of bulbs) {
    const {x,y}=point
    const seat=P(x,y)
    const q=rotation(Z,lampAngle(point))
    const spin=rotation(Z,rng()*TAU)
    const variation=rng()
    const light=new T.Color().setRGB(.99-variation*.14,.994-variation*.19,.983-variation*.26)
    const rubber=new T.Color().setScalar(.62+rng()*.38)
    shop.place(lampGroup,'45 mm opal • G profile',m.Letters,diffuser,seat,spin,undefined,light)
    shop.place(holder,'Double lip gasket',m.rubber,weatherseal,seat,q,undefined,rubber)
    shop.place(holder,'Ribbed lock ring',m.resin,lockRing,seat,spin,undefined,rubber)
    shop.place(holder,'Crimped neck',m.collar,()=>mmShape([[12.8,14.9],[13.12,15.6],[13.12,16.91],[13.02,17.24],[12.7,17.5],[0,17.5]],24),seat,q)
    shop.place(backs,'Two-ear lamp holder',m.resin,clampPlate,seat,q,undefined,rubber)
    shop.place(backs,'Cable seals',m.rubber,glandPair,seat,q)
    shop.place(backs,'Machine screws',m.zinc,screws,seat,q)
    shop.place(backs,'Cross recesses',m.black,driver,seat,q)
  }
}
