import {V,TAU} from './layout.mjs'
import {meshGeometry,Z} from './shop.mjs'
export function conduit(points,r,closed=false,kind='pipe',sides=16) {
  const p=[],ix=[],normal=[],uv=[]
  const vertices=points.filter((q,i)=>!i||q.distanceToSquared(points[i-1])>1e-11)
  if(closed&&vertices[0].distanceToSquared(vertices.at(-1))<1e-10)vertices.pop()
  const n=vertices.length
  let length=0
  for(let i=0;i<n+(closed?1:0);i++){
    const a=vertices[i%n]
    const b=vertices[(i+n-1)%n],c=vertices[(i+1)%n]
    if(i) length+=a.distanceTo(b)
    const l=a.clone().sub(b).normalize()
    const t=c.clone().sub(a).normalize()
    const tangent=(!closed&&i===0?t:!closed&&i===n-1?l:l.add(t)).normalize()
    const across=V().crossVectors(Z,tangent).normalize()
    const front=V().crossVectors(tangent,across).normalize()
    for(let j=0;j<=sides;j++){
      const fraction=j/sides
      const angle=TAU*(fraction-.5)
      const norm=across.clone().multiplyScalar(Math.sin(angle)).addScaledVector(front,Math.cos(angle))
      p.push(...a.clone().addScaledVector(norm,r).toArray())
      normal.push(...norm.toArray())
      if(kind==='Frame') uv.push(length/7.5,.012+fraction*.055)
      else if(kind==='pipe') uv.push(length,fraction)
      else uv.push(.024,.01+fraction*.059)
      const k=i*(sides+1)+j
      if(i<n-1+Number(closed)&&j<sides) ix.push(k,k+sides+1,k+1,k+1,k+sides+1,k+sides+2)
    }
  }
  return meshGeometry(p,ix,uv,normal)
}
