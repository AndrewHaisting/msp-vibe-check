import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { writeFile } from 'node:fs/promises'

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
const scene = new T.Scene()
function add(name,mesh,x,y,z) {
  mesh.name = name
  mesh.material.name = name
  mesh.position.set(x,y,z)
  scene.add(mesh)
  return mesh
}
function panel(name,w,h,color,alpha,x,y,z) {
  const material = new T.MeshStandardMaterial({color:new T.Color(...color),side:T.DoubleSide,transparent:true,opacity:alpha,depthWrite:false})
  return add(name,new T.Mesh(new T.PlaneGeometry(w,h),material),x,y,z)
}
panel('Glass',22,6,[.18,.46,.65],.24,0,3,9)
panel('Roof',22,18,[.75,.86,.95],.52,0,7,0).rotation.x=-Math.PI/2
add('Sign',new T.Mesh(new T.BoxGeometry(6,1,.2),new T.MeshStandardMaterial({color:new T.Color(.45,.1,.04),emissive:new T.Color(1,.22,.05),emissiveIntensity:3})),0,5,7)
const seats=add('Seats',new T.InstancedMesh(new T.BoxGeometry(.44,.42,.48),new T.MeshStandardMaterial({color:new T.Color(.25,.04,.55)}),1000),0,0,0)
for(let i=0;i<1000;i++){
  const row=Math.floor(i/40)
  seats.setMatrixAt(i,new T.Matrix4().makeTranslation((i%40-19.5)*.53,.25+row*.15,7.8-row*.65))
}
await writeFile('fixture/out/three.glb',new Uint8Array(await new GLTFExporter().parseAsync(scene,{binary:true})))
