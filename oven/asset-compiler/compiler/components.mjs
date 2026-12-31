import { MeshoptSimplifier } from 'meshoptimizer'
import { Box3, Vector3 } from 'three'

export function components({attributes,indices}) {
  const positions=attributes.POSITION
  const roots=MeshoptSimplifier.generatePositionRemap(positions,3)
  function root(i) {
    while (roots[i]!==i) {
      roots[i]=roots[roots[i]]
      i=roots[i]
    }
    return i
  }
  for (let i=0;i<indices.length;i+=3) {
    const a=root(indices[i])
    roots[root(indices[i+1])]=a
    roots[root(indices[i+2])]=a
  }
  const parts=new Map()
  for (let i=0;i<indices.length;i+=3) {
    const id=root(indices[i])
    let part=parts.get(id)
    if (!part) {
      part={indices:[],vertices:[],bounds:new Box3()}
      parts.set(id,part)
    }
    part.indices.push(indices[i],indices[i+1],indices[i+2])
  }
  const point=new Vector3()
  for (let i=0;i<roots.length;i++) {
    const part=parts.get(root(i))
    if (!part) continue
    part.vertices.push(i)
    part.bounds.expandByPoint(point.fromArray(positions,i*3))
  }
  return [...parts.values()]
}

export async function collect(parts,pixel) {
  await MeshoptSimplifier.ready
  const result=[]
  const size=new Vector3()
  for (const part of parts) {
    const instances=part.instances.filter(ins=>part.bounds.clone().applyMatrix4(ins.matrix).getSize(size).length()>=pixel*.48)
    if (!instances.length) continue
    for (const piece of components(part)) for (const ins of instances) {
      const bounds=piece.bounds.clone().applyMatrix4(ins.matrix)
      const length=bounds.getSize(size).length()
      if (length<pixel*.48) continue
      result.push({part,piece,ins,bounds,length})
    }
  }
  return result
}
