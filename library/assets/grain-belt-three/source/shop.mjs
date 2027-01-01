import * as T from 'three'
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {V,P,width,height,TAU,clamp} from './layout.mjs'

export const X=V(1,0,0)
export const Y=V(0,1,0)
export const Z=V(0,0,1)
export const white=new T.Color(0xffffff)
const axisScale=V(1,1,1)
export const rotation=(axis,angle)=>new T.Quaternion().setFromAxisAngle(axis,angle)
export const align=(from,to)=>new T.Quaternion().setFromUnitVectors(from,to.clone().normalize())
export const transform=(p,q=new T.Quaternion(),s=axisScale)=>new T.Matrix4().compose(p,q,s)
export const segment=(a,b)=>[a.clone().lerp(b,.5),b.clone().sub(a).normalize(),a.distanceTo(b)]
export function along(a,b,normal=Z) {
  const [center,y,length]=segment(a,b)
  const x=V().crossVectors(y,Math.abs(y.dot(normal))>.999?X:normal).normalize()
  const z=V().crossVectors(x,y).normalize()
  return {x,y,z,center,length,q:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))}
}
export function meshGeometry(vertices,indices,uv,normals,colors) {
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setIndex(indices)
  if(uv) g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  if(normals) g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  else g.computeVertexNormals()
  if(colors) g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}
export function skin(polygon,z,front=true,uvFunc=(x,y)=>[x/width,y/height]) {
  const loops=polygon.map(p=>p.map(([x,y])=>new T.Vector2(x,y)))
  const faces=T.ShapeUtils.triangulateShape(loops[0],loops.slice(1))
  const verts=[],normal=[],uv=[]
  for(const {x,y} of loops.flat()){
    verts.push(...P(x,y,typeof z==='function'?z(x,y):z).toArray())
    normal.push(0,0,front?1:-1)
    uv.push(...uvFunc(x,y))
  }
  return meshGeometry(verts,faces.flatMap(f=>front?f.reverse():f),uv,normal)
}
export function skirt(ring,z0,z1) {
  const verts=[],uv=[],idx=[]
  let dist=0
  for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length]
    const u=P(...a,z0),v=P(...b,z0)
    const start=verts.length/3
    verts.push(...u.toArray(),...P(...a,z1).toArray(),...P(...b,z1).toArray(),...v.toArray())
    const t=dist+u.distanceTo(v)
    uv.push(dist,0,dist,z1-z0,t,z1-z0,t,0)
    dist=t
    idx.push(start,start+1,start+2,start,start+2,start+3)
  }
  return meshGeometry(verts,idx,uv)
}
export function solidBox(w,h,d,r=0,steps=1){
  return r>0?mergeVertices(new RoundedBoxGeometry(w,h,d,steps,r),1e-6):new T.BoxGeometry(w,h,d)
}
export const cylinder=(r,h,sides=16,r2=r)=>new T.CylinderGeometry(r2,r,h,sides,1,false).rotateX(Math.PI/2)
export function revolve(profile,count=24){
  return new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),count).rotateX(Math.PI/2)
}
export function setUV(g,x,y,u=0,v=0) {
  const attr=g.getAttribute('uv')
  for(let i=0;i<attr.count;i++) attr.setXY(i,x+attr.getX(i)*u,y+attr.getY(i)*v)
  return g
}
export function shift(g,p,q,s=axisScale) {
  return g.applyMatrix4(transform(p,q,s))
}
export function pipe(points,radius,segments=10,closed=false){
  const path = new T.CurvePath()
  for(let k=1;k<points.length;k++) {
    if(points[k-1].distanceToSquared(points[k])>1e-12) path.add(new T.LineCurve3(points[k-1],points[k]))
  }
  if(closed) path.closePath()
  const n=Math.max(4,Math.ceil(path.getLength()/.025),points.length*2)
  return new T.TubeGeometry(path,n,radius,segments,closed)
}
export function flex(points,radius,sides=10,steps=Math.max(points.length*3,12),closed=false) {
  const curve=new T.CatmullRomCurve3(points,closed,'centripetal')
  curve.arcLengthDivisions=Math.max(200,steps*2)
  return new T.TubeGeometry(curve,steps,radius,sides,closed)
}
export const colors=(g,fn)=>{
  const pos=g.getAttribute('position'),nrm=g.getAttribute('normal')
  const a=new Float32Array(pos.count*3)
  for(let i=0;i<pos.count;i++){
    const color=fn(V().fromBufferAttribute(pos,i),V().fromBufferAttribute(nrm,i),i)
    if(typeof color==='number') a.fill(color,i*3,i*3+3)
    else color.toArray(a,i*3)
  }
  g.setAttribute('color',new T.BufferAttribute(a,3))
  return g
}
export function joined(geometries){
  if(geometries.length===1) return geometries[0]
  const anyColors=geometries.some(g=>g.getAttribute('color'))
  for(const g of geometries) {
    if(anyColors&&!g.getAttribute('color')) colors(g,()=>1)
    if(!g.index) g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i))
    if(!g.attributes.uv) g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
  }
  return mergeGeometries(geometries)
}
function tangents(g,material) {
  if(g.attributes.color) {
    const array=g.attributes.color.array
    if(array.some(c=>!Number.isFinite(c)||c<0||c>1)) throw Error('Vertex color out of range for '+material.name)
  }
  if(!material.maps?.normal) return
  const {normalChannel=0,grainSize=.47}=material.maps
  const {uv,normal}=g.attributes
  if(normalChannel===1) {
    if(!g.attributes.uv1) {
      const micro=uv.clone()
      for(let i=0;i<micro.count;i++){
        micro.setXY(i,uv.getX(i)*width/90/grainSize,uv.getY(i)*height/90/grainSize)
      }
      g.setAttribute('uv1',micro)
    }
    g.setAttribute('uv',g.attributes.uv1)
  }
  g.computeTangents()
  g.setAttribute('uv',uv)
  const t=g.attributes.tangent
  const point=V()
  for(let i=0;i<t.count;i++){
    point.fromBufferAttribute(t,i)
    if(point.lengthSq()<.99 || !Number.isFinite(point.x)) {
      const n=V().fromBufferAttribute(normal,i)
      point.crossVectors(Math.abs(n.y)<.97?Y:Z,n).normalize()
      t.setXYZW(i,point.x,point.y,point.z,1)
    }
  }
}
export class Workshop {
  scene=new T.Scene()
  parts=new Map()
  repeated=new Map()
  assemblies=new Map()
  materials={}
  constructor(){
    this.scene.name='Grain Belt · Nicollet Island'
  }
  material(key,color,roughness,metalness=0,textures={},light=null){
    const m=new T.MeshStandardMaterial({color,roughness,metalness})
    m.name=key
    m.maps=textures
    if(light) {
      m.emissive.setRGB(...light[0])
      m.emissiveIntensity=light[1]
    }
    this.materials[key]=m
    return m
  }
  group(name) {
    if(!this.assemblies.has(name)){
      const g=new T.Group()
      g.name=name
      this.assemblies.set(name,g)
      this.scene.add(g)
    }
    return this.assemblies.get(name)
  }
  add(group,material,geometry) {
    if(!geometry || !geometry.index?.count && !geometry.attributes.position.count) return
    const key=group+' / '+material.name
    if(!this.parts.has(key)) this.parts.set(key,{group,material,items:[]})
    this.parts.get(key).items.push(geometry)
  }
  place(group,part,material,make,p,q,s,tint){
    const key=group+' / '+part
    if(!this.repeated.has(key)) this.repeated.set(key,{group,part,material,geometry:make(),items:[]})
    const entry=this.repeated.get(key)
    if(entry.material!==material) throw Error('Conflicting materials for '+key)
    entry.items.push([transform(p,q,s),tint])
  }
  box(group,part,m,p,w,h,d,q,tint){
    this.place(group,part,m,()=>solidBox(1,1,1),p,q,V(w,h,d),tint)
  }
  beam(group,part,m,a,b,w,d,normal=Z,tint) {
    const {center,q,length}=along(a,b,normal)
    this.box(group,part,m,center,w,length,d,q,tint)
  }
  rod(group,part,m,a,b,r,sides=12,tint){
    const [mid,dir,length]=segment(a,b)
    this.place(group,part,m,()=>cylinder(1,1,sides),mid,align(Z,dir),V(r,r,length),tint)
  }
  finish(){
    for(const [key,{group,material,items}] of this.parts) {
      const g=joined(items)
      tangents(g,material)
      const mesh=new T.Mesh(g,material)
      mesh.name=key
      this.group(group).add(mesh)
    }
    for(const {group,part,material,geometry,items} of this.repeated.values()) {
      tangents(geometry,material)
      const mesh=new T.InstancedMesh(geometry,material,items.length)
      mesh.name=part
      const withColor=items.some(([,c])=>c)
      items.forEach(([matrix,c],i)=>{
        mesh.setMatrixAt(i,matrix)
        if(withColor) mesh.setColorAt(i,c??white)
      })
      this.group(group).add(mesh)
    }
    this.scene.updateMatrixWorld()
    return this.scene
  }
}
