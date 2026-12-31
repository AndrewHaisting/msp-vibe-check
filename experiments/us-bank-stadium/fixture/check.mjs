import assert from 'node:assert/strict'
import {readFile,writeFile} from 'node:fs/promises'
import {inspect} from '../../../viewer/capture.mjs'
import sharp from 'sharp'

for (const suffix of ['', '-10','-50','-200']) {
  const files = ['three','blender'].map(tool => 'fixture/out/'+tool+suffix+'.glb')
  for (const file of files) {
    const b=await readFile(file)
    const g=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)))
    const batches=g.nodes.filter(n=>n.extensions?.EXT_mesh_gpu_instancing)
    assert.equal(batches.length,1)
    const attrib=batches[0].extensions.EXT_mesh_gpu_instancing.attributes
    assert.equal(g.accessors[attrib.TRANSLATION].count,1000)
    const primitive=g.meshes[batches[0].mesh].primitives[0]
    assert.equal(g.accessors[primitive.indices].count,36)
    const blend=g.materials.filter(m=>m.alphaMode==='BLEND'&&m.doubleSided)
    assert.deepEqual(blend.map(m=>m.pbrMetallicRoughness.baseColorFactor[3].toFixed(2)).sort(),['0.24','0.52'])
    assert.ok(g.materials.some(m=>m.emissiveFactor?.[0]===1 && m.extensions?.KHR_materials_emissive_strength?.emissiveStrength===3))
  }
  await inspect({a1:files[0],a2:files[1]},async page=>{
    page.setDefaultTimeout(6000)
    const draw=()=>page.evaluate(()=>{inspector.draw();return document.querySelector('#stats').textContent})
    const pose=()=>page.evaluate(()=>inspector.pose())
    for (const [i,key] of ['A1','A2'].entries()) {
      await page.evaluate(key=>{inspector.show(key);inspector.restore({eye:[12,13,34],target:[0,3,0],selected:false})},key)
      for(const night of [false,true]){
        const data=await page.evaluate(v=>{inspector.light(v);return inspector.screenshot()},night)
        const stats=await draw()
        console.log(files[i],night?'night':'day',stats)
        assert.equal(stats,'6 draws · 12,020 tris · 1,000 GPU instances')
        await sharp(Buffer.from(data.split(',')[1],'base64')).resize(540).png().toFile(files[i]+(night?'.night.png':'.day.png'))
      }
      await page.click('summary')
      const sections=page.locator('#sections input')
      assert.equal(await sections.count(),4)
      if(!suffix){
        const seats=page.locator('#sections label').filter({hasText:/Seat/}).locator('input')
        await seats.uncheck()
        assert.equal(await draw(),'5 draws · 20 tris · 0 GPU instances')
        await seats.check()
      }
      await page.click('summary')
    }
    if(!suffix){
      for(const name of ['Walk','Fly']){
        await page.getByRole('button',{name,exact:true}).click()
        const before=await pose()
        await page.keyboard.down('w')
        await page.waitForFunction(old=>inspector.pose().eye[2]!==old,before.eye[2])
        await page.keyboard.up('w')
        assert.equal((await pose()).eye[1]===before.eye[1],name==='Walk')
      }
    }
  })
}
