import { Box3, Matrix4, Vector3 } from 'three'

const unit = i=>new Vector3().setComponent(i,1)
const vector = ()=>new Vector3()

function candidates(primitives,pixel) {
  const bins=new Map()
  const a=vector(),b=vector(),c=vector(),n=vector()
  for (const {indices,attributes,bounds,instances} of primitives) {
    const pos=attributes.POSITION
    for (const {matrix} of instances) {
      if (bounds.clone().applyMatrix4(matrix).getSize(a).length()<pixel*6) continue
      for (let i=0;i<indices.length;i+=3) {
        a.fromArray(pos,indices[i]*3).applyMatrix4(matrix)
        b.fromArray(pos,indices[i+1]*3).applyMatrix4(matrix).sub(a)
        c.fromArray(pos,indices[i+2]*3).applyMatrix4(matrix).sub(a)
        n.crossVectors(b,c)
        const area=n.length()*.5
        if (area<pixel*pixel*.025) continue
        n.multiplyScalar(.5/area)
        const max=Math.max(Math.abs(n.x),Math.abs(n.y),Math.abs(n.z))
        if (n.toArray().includes(-max)) n.negate()
        const d=n.dot(a)
        const key=[Math.round(n.x*64),Math.round(n.y*64),Math.round(n.z*64),Math.round(d*4/pixel)].join()
        let bin=bins.get(key)
        if (!bin) {
          bin={normal:vector(),offset:0,area:0,extent:new Box3()}
          bins.set(key,bin)
        }
        bin.extent.expandByPoint(a).expandByPoint(b.add(a)).expandByPoint(c.add(a))
        bin.area+=area
        bin.normal.addScaledVector(n,area)
        bin.offset+=d*area
      }
    }
  }
  return [...bins.values()].sort((a,b)=>b.area-a.area)
}

export function splitLayer(scene,pixel,halfWidth) {
  const [peak]=candidates(scene.primitives,pixel)
  const axis=peak?.normal.normalize()
  const center=peak?.offset/peak?.area
  if (!peak || peak.area<32*pixel**2) return
  const seed=Math.abs(axis.x)>.8?unit(1):unit(0)
  const u=seed.addScaledVector(axis,-axis.dot(seed)).normalize()
  const v=vector().crossVectors(axis,u)
  const frame=new Matrix4().makeBasis(u,v,axis)
  const project=frame.clone().transpose()
  const extent=peak.extent.applyMatrix4(project)
  const margin=Math.max(halfWidth,extent.getSize(vector()).length()*.05)
  extent.expandByScalar(margin)
  const layer=[], rest=[]
  const bounds=new Box3()
  const exact=new Box3(),point=vector()
  for (const part of scene.primitives) {
    const shallow=[],deep=[]
    for (const ins of part.instances) {
      const matrix=project.clone().multiply(ins.matrix)
      const b=part.bounds.clone().applyMatrix4(matrix)
      if (b.min.z>center+halfWidth || b.max.z<center-halfWidth) {
        deep.push(ins)
        continue
      }
      if (b.min.z<center-halfWidth || b.max.z>center+halfWidth) {
        const pos=part.attributes.POSITION
        exact.makeEmpty()
        for (let i=0;i<pos.length;i+=3) {
          point.fromArray(pos,i).applyMatrix4(matrix)
          exact.expandByPoint(point)
          if (Math.abs(point.z-center)>halfWidth) break
        }
        if (exact.min.z<center-halfWidth || exact.max.z>center+halfWidth) {
          deep.push(ins)
          continue
        }
        b.copy(exact)
      }
      if (b.min.x<extent.min.x || b.min.y<extent.min.y || b.max.x>extent.max.x || b.max.y>extent.max.y) {
        deep.push(ins)
        continue
      }
      bounds.union(b)
      shallow.push({...ins,matrix})
    }
    if (shallow.length) layer.push({...part,instances:shallow})
    if (deep.length) rest.push({...part,instances:deep})
  }
  const span=bounds.getSize(vector())
  if (!layer.length || peak.area<span.x*span.y*.055 || Math.min(span.x,span.y)<pixel*5) return
  return {frame,bounds,center,layer,rest,area:peak.area}
}
