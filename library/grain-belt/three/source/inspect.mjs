import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {validateBytes} from 'gltf-validator'
import {bulbs} from './layout.mjs'
import {anchors,connections} from './stations.mjs'

const file=name=>readFileSync(new URL('../'+name,import.meta.url))
const digest=data=>createHash('sha256').update(data).digest('hex')
const bytes=file('dist/master.glb')
assert.equal(bytes.toString('ascii',0,4),'glTF')
assert.equal(bytes.readUInt32LE(4),2)
assert.equal(bytes.readUInt32LE(8),bytes.length)
const jsonEnd=20+bytes.readUInt32LE(12)
const g=JSON.parse(bytes.toString('utf8',20,jsonEnd))
assert.equal(g.asset.version,'2.0')
assert.equal(g.buffers.length,1)
assert.equal(g.buffers[0].uri,undefined)
assert.equal(bytes.toString('ascii',jsonEnd+4,jsonEnd+8),'BIN\0')
const binary=bytes.subarray(jsonEnd+8)
const {issues}=await validateBytes(new Uint8Array(bytes),{uri:'master.glb'})
assert.equal(issues.numErrors+issues.numWarnings,0)
const {numErrors,numWarnings,numInfos,numHints}=issues
const messages=[...new Set(issues.messages.map(m=>m.code))]
for(const image of g.images){
  assert.equal(image.uri,undefined)
  const view=g.bufferViews[image.bufferView]
  const offset=view.byteOffset??0
  assert.equal(view.buffer,0)
  assert.ok(offset+view.byteLength<=binary.length)
  assert.ok(['image/jpeg','image/png'].includes(image.mimeType))
  assert.equal(binary.readUInt16BE(offset),image.mimeType==='image/jpeg'?0xffd8:0x8950)
}
assert.deepEqual([...g.extensionsUsed].sort(),['EXT_mesh_gpu_instancing','KHR_materials_emissive_strength'])
const circuits=g.materials.filter(m=>m.emissiveFactor?.some(Boolean)).map(m=>{
  assert.ok(m.emissiveTexture&&m.pbrMetallicRoughness.baseColorTexture)
  return {name:m.name,rgb:m.emissiveFactor,strength:m.extensions.KHR_materials_emissive_strength.emissiveStrength}
})
assert.deepEqual(circuits.map(m=>m.name).sort(),['Cap','Diamond','Emblem','Frame','Letters'].map(k=>'Light · '+k))
const meshNodes=new Set()
let draws=0,triangles=0,placements=0,instancedNodes=0
function visit(id){
  const node=g.nodes[id]
  for(const child of node.children??[])visit(child)
  if(node.mesh===undefined)return
  meshNodes.add(node.mesh)
  const group=node.extensions?.EXT_mesh_gpu_instancing
  let count=1
  if(group){
    ++instancedNodes
    count=g.accessors[group.attributes.TRANSLATION].count
    assert.ok(count>0)
    for(const [semantic,index] of Object.entries(group.attributes)){
      const a=g.accessors[index]
      assert.equal(a.count,count)
      assert.equal(a.componentType,5126)
      const view=g.bufferViews[a.bufferView]
      const width={VEC3:3,VEC4:4}[a.type]
      assert.ok(width)
      for(let i=0;i<count;i++){
        const offset=(view.byteOffset??0)+(a.byteOffset??0)+i*(view.byteStride??width*4)
        const tuple=Array.from({length:width},(_,j)=>binary.readFloatLE(offset+4*j))
        assert.ok(tuple.every(Number.isFinite))
        if(semantic==='ROTATION')assert.ok(Math.abs(Math.hypot(...tuple)-1)<.00001)
        if(semantic==='SCALE')assert.ok(tuple.every(v=>v>0))
      }
    }
  }
  placements+=count
  for(const p of g.meshes[node.mesh].primitives){
    assert.equal(p.mode??4,4)
    const vertices=g.accessors[p.indices??p.attributes.POSITION].count
    assert.equal(vertices%3,0)
    triangles+=vertices/3*count
    ++draws
  }
}
for(const id of g.scenes[g.scene].nodes)visit(id)
assert.equal(meshNodes.size,g.meshes.length)
const studies=JSON.parse(file('studies.json'))
const measured={}
for(const [key,p] of Object.entries(studies)){
  const match=key.match(/-(500m|200m|50m|10m|1m|10cm)$/)
  if(!match)continue
  const distance=Math.hypot(...p.eye.map((v,i)=>v-p.target[i]))
  measured[key]=Number(distance.toFixed(6))
  assert.ok(Math.abs(distance-(match[1]==='10cm'?.1:parseInt(match[1])))<1e-7)
  assert.equal(p.selected,distance<2)
  if(distance>=2)assert.deepEqual(p.target,[0,0,0])
}
const captures={}
for(const name of ['fit',...Object.keys(studies)]){
  for(const light of ['day','night']){
    const filename=name+'-A1-'+light+'.png'
    const png=file('evidence/'+filename)
    assert.equal(png.toString('ascii',1,4),'PNG')
    assert.equal(png.readUInt32BE(16),1600)
    assert.equal(png.readUInt32BE(20),900)
    captures[filename]=digest(png)
  }
}
assert.equal(new Set(Object.values(captures)).size,Object.keys(captures).length)
console.log(JSON.stringify({
  master:{sha256:digest(bytes),bytes:bytes.length,extensionsUsed:g.extensionsUsed,extensionsRequired:g.extensionsRequired},
  validator:{numErrors,numWarnings,numInfos,numHints,messages},
  scene:{placements,triangles,draws,instancedNodes,materials:g.materials.length,images:g.images.length},
  layout:{lamps:bulbs.length,anchors:anchors.length,connections:connections.length},
  circuits,measured,captureCount:Object.keys(captures).length,captures
},null,2))
