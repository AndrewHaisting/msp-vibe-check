import { splitLayer } from './plane.mjs'
import { detail } from './detail.mjs'
import { counts } from './input.mjs'
import { structure } from './structure.mjs'
import { bake } from './raster.mjs'

export async function hybrid(scene,pixel,settings={retention:.9,sigma:1.3,dense:true}) {
  if (pixel<.1 || scene.materials.some(m=>m.alphaMode && m.alphaMode!=='OPAQUE')) return detail(scene,pixel)
  const plane=splitLayer(scene,pixel,pixel*1.25)
  if (!plane || plane.rest.some(p=>p.material.emissiveFactor?.some(v=>v>0))) return detail(scene,pixel)
  const textures=[]
  const {result,rect}=await bake(plane,scene,pixel,textures,settings)
  if (!result.length) return detail(scene,pixel)
  const surfaceTriangles=counts({primitives:result}).triangles
  const model=await structure({...scene,primitives:plane.rest},pixel,9900-surfaceTriangles)
  model.textures=textures
  model.primitives.push(...result)
  model.diagnostics={...model.diagnostics,rect,surfaceTriangles,flatTriangles:counts({primitives:plane.layer}).triangles}
  return model
}
