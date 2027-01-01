import {GLTFExporter} from 'three/addons/exporters/GLTFExporter.js'
import {writeFile,mkdir,rename} from 'node:fs/promises'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'

globalThis.FileReader=class {
  async readAsArrayBuffer(blob) {
    this.result=await blob.arrayBuffer()
    this.onloadend()
  }
}
const target=fileURLToPath(new URL('../output/master.glb',import.meta.url))
export async function exportAsset(scene){
  const exporter=new GLTFExporter()
  const imageCache=new Map()
  exporter.register(writer=>{
    async function imageIndex(image){
      if(imageCache.has(image)) return imageCache.get(image)
      const json=writer.json
      json.images??=[]
      json.textures??=[]
      json.samplers??=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}]
      const {bytes,mimeType,name}=image
      const bufferView=await writer.processBufferViewImage(new Blob([bytes],{type:mimeType}))
      json.bufferViews[bufferView].byteLength=bytes.length
      const source=json.images.push({name,mimeType,bufferView})-1
      const index=json.textures.push({source,sampler:0})-1
      imageCache.set(image,index)
      return index
    }
    return {
      async writeMaterialAsync(m,definition){
        const pbr=definition.pbrMetallicRoughness
        const {color,normal,strength=1,physical,emission,occlusion}=m.maps
        if(color) pbr.baseColorTexture={index:await imageIndex(color)}
        if(physical) pbr.metallicRoughnessTexture={index:await imageIndex(physical)}
        if(normal) definition.normalTexture={index:await imageIndex(normal),scale:strength,texCoord:m.maps.normalChannel??0}
        if(occlusion) definition.occlusionTexture={index:await imageIndex(occlusion),texCoord:m.maps.occlusionChannel??0}
        if(emission) definition.emissiveTexture={index:await imageIndex(emission)}
      }
    }
  })
  const glb=await exporter.parseAsync(scene,{binary:true,trs:true,onlyVisible:true})
  let count=0,triangles=0,draws=0
  scene.traverse(o=>{
    if(!o.isMesh) return
    const n=o.count??1
    count+=n
    triangles+=n*(o.geometry.index?.count??o.geometry.attributes.position.count)/3
    draws++
  })
  await mkdir(dirname(target),{recursive:true})
  await writeFile(target+'.part',Buffer.from(glb))
  await rename(target+'.part',target)
  console.log({count,triangles,draws,bytes:glb.byteLength,images:imageCache.size})
}
