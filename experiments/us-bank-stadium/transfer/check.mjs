import {inspect} from '../../../viewer/capture.mjs'
import {validateBytes} from 'gltf-validator'
import {readFile,writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const results=[]
for(const d of [200,50,10]){
  const inputs=['s1','s2'].map(id=>'transfer/out/'+id+'-'+d)
  await inspect({a1:inputs[0]+'.glb',a2:inputs[1]+'.glb'},async page=>{
    for(const [i,name] of inputs.entries()){
      const data=await readFile(name+'.glb')
      const {issues}=await validateBytes(new Uint8Array(data),{maxIssues:0})
      const stats=await page.evaluate(key=>{
        inspector.show(key)
        inspector.fit()
        return [false,true].map(n=>{
          inspector.light(n)
          inspector.draw()
          return document.querySelector('#stats').textContent
        })
      },'A'+(i+1))
      const row={name,errors:issues.numErrors,warnings:issues.numWarnings,codes:[...new Set(issues.messages.filter(m=>m.severity<=1).map(m=>m.code))],stats}
      console.log(row)
      results.push(row)
      await writeFile('transfer/checks.json',JSON.stringify(results,null,2))
    }
  })
}
assert.ok(results.every(r=>!r.errors&&r.stats.every(t=>parseInt(t)>0)))
