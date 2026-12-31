import C from 'clipper-lib'
import {diamond,letters,silhouette,circle,wingT,samplePath,xSeam,ySeam} from './layout.mjs'

const factor=10000
const path=p=>p.map(([x,y])=>({X:Math.round(x*factor),Y:Math.round(y*factor)}))
const ring=p=>p.map(({X,Y})=>[X/factor,Y/factor])
const winding = (p,outer=true) => C.Clipper.Orientation(path(p))===outer?p:p.toReversed()
const asPaths=polys=>polys.flatMap(p=>p.map((q,i)=>path(winding(q,i===0))))
export const rect=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]
export function bounds(polygon) {
  const x=polygon.map(p=>p[0])
  const y=polygon.map(p=>p[1])
  return [Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]
}
export function inside([x,y],polygons) {
  const p={X:Math.round(x*factor),Y:Math.round(y*factor)}
  return polygons.some(poly=>C.Clipper.PointInPolygon(p,path(poly[0]))!==0 && !poly.slice(1).some(h=>C.Clipper.PointInPolygon(p,path(h))!==0))
}
function execute(subject,clip,operation) {
  if(!subject.length) return []
  const c = new C.Clipper()
  c.StrictlySimple=true
  c.AddPaths(asPaths(subject),C.PolyType.ptSubject,true)
  if(clip.length) c.AddPaths(asPaths(clip),C.PolyType.ptClip,true)
  const tree = new C.PolyTree()
  c.Execute(operation,tree,C.PolyFillType.pftNonZero,C.PolyFillType.pftNonZero)
  return C.JS.PolyTreeToExPolygons(tree).map(p=>[p.outer,...p.holes].map(ring))
}
export const union=(...p)=>execute(p.flat(),[],C.ClipType.ctUnion)
export const overlap=(a,b)=>execute(a,b,C.ClipType.ctIntersection)
export const minus=(a,b)=>execute(a,b,C.ClipType.ctDifference)
export function offset(shape,delta,rounded=true) {
  const c=new C.ClipperOffset(4,factor*.012)
  c.AddPaths(asPaths(shape),rounded?C.JoinType.jtRound:C.JoinType.jtMiter,C.EndType.etClosedPolygon)
  const out=new C.PolyTree()
  c.Execute(out,delta*factor)
  return C.JS.PolyTreeToExPolygons(out).map(p=>[p.outer,...p.holes].map(ring))
}
export const glyphs=letters.map(([name,d])=>[name,d.split('Z').filter(s=>s.trim()).map(item=>samplePath(item))])
export const letterAreas=union(glyphs.map(([,rings])=>[rings[0]]))
export const emblem=[[circle(901,230,87,120)]]
export const shape=union([[silhouette]],[[diamond]],letterAreas,[[wingT]])
export const artwork={
  Letters: overlap(shape,letterAreas),
  Emblem: emblem,
  Diamond: minus([[diamond]],union(letterAreas,emblem)),
  Cap: minus(shape,union([[diamond]],letterAreas,emblem))
}
export function panels() {
  const patches=[]
  for(let row=-4;row<=9;row++) for(let col=-4;col<=3;col++) {
    const x=xSeam(col),y=ySeam(row)
    const box=rect(x+.23,y+.23,xSeam(col+1)-.23,ySeam(row+1)-.23)
    const paths=overlap(shape,[[box]])
    for(const p of paths) {
      const [u,v,r,b]=bounds(p[0])
      if(r-u<1||b-v<1) continue
      patches.push({col,row,face:p,box:[x,y,xSeam(col+1),ySeam(row+1)]})
    }
  }
  return patches
}
