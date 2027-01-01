import { Matrix3, Vector3 } from 'three'
import { identity } from './output.mjs'

export function merge(group) {
  const widths=new Map()
  let indexCount=0,count=0,colored=false
  for (const {attributes,indices,instances} of group) {
    const size=attributes.POSITION.length/3
    count+=size*instances.length
    indexCount+=indices.length*instances.length
    for (const [k,data] of Object.entries(attributes)) widths.set(k,data.length/size)
    if (attributes.COLOR_0 || instances.some(i=>i.color)) colored=true
  }
  if (colored) widths.set('COLOR_0',3)
  const attributes=Object.fromEntries([...widths].map(([key,width])=>[key,new Float32Array(count*width)]))
  const indices=new Uint32Array(indexCount)
  const p=new Vector3(),normal=new Matrix3()
  let offset=0,index=0
  for (const part of group) for (const {matrix,color} of part.instances) {
    const size=part.attributes.POSITION.length/3
    const mirrored=matrix.determinant()<0
    normal.getNormalMatrix(matrix)
    for (const [key,width] of widths) {
      const from=part.attributes[key],to=attributes[key]
      if (key==='COLOR_0') {
        const stride=from?from.length/size:0
        for (let i=0;i<size;i++) for (let k=0;k<3;k++) {
          to[(i+offset)*3+k]=(from?.[stride*i+k] ?? 1)*(color?.[k] ?? 1)
        }
      } else if (key==='POSITION' || key==='NORMAL' || key==='TANGENT') {
        for (let i=0;i<size;i++) {
          p.fromArray(from,i*width)
          if (key==='POSITION') p.applyMatrix4(matrix)
          if (key==='NORMAL') p.applyNormalMatrix(normal)
          if (key==='TANGENT') p.transformDirection(matrix)
          p.toArray(to,(i+offset)*width)
          if (width===4) to[(i+offset)*4+3]=from[i*4+3]*(mirrored?-1:1)
        }
      } else {
        to.set(from,offset*width)
      }
    }
    for (let i=0;i<part.indices.length;i+=3) {
      indices[index++]=part.indices[i]+offset
      indices[index++]=part.indices[i+(mirrored?2:1)]+offset
      indices[index++]=part.indices[i+(mirrored?1:2)]+offset
    }
    offset+=size
  }
  return {attributes,indices,instances:[identity],material:group[0].material}
}

export function batch(primitives) {
  const repeated=[],groups=new Map()
  for (const part of primitives) {
    const {attributes,instances,material}=part
    const surplus=(instances.length-1)*attributes.POSITION.length/3
    if (surplus>2048 && instances.every(ins=>ins.matrix.determinant()>0)) {
      repeated.push(part)
      continue
    }
    if (!groups.has(material)) groups.set(material,new Map())
    const layouts=groups.get(material)
    const key=Object.keys(attributes).filter(k=>k!=='COLOR_0').sort().join()
    if (!layouts.has(key)) layouts.set(key,[])
    layouts.get(key).push(part)
  }
  for (const layouts of groups.values()) for (const group of layouts.values()) repeated.push(merge(group))
  return repeated
}
