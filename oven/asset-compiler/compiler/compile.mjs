import { performance } from 'node:perf_hooks'
import { resolve } from 'node:path'
import { load, counts } from './input.mjs'
import { save } from './output.mjs'
import { hybrid } from './hybrid.mjs'

export async function compile(input,meters,output,algorithm=hybrid) {
  if (!input || !output || !Number.isFinite(meters) || meters<=0 || resolve(input)===resolve(output)) {
    throw Error('Usage: node compiler/compile.mjs INPUT.glb DISTANCE_METERS OUTPUT.glb')
  }
  const start=performance.now()
  const scene=await load(input)
  const pixel=meters*2*Math.tan(25*Math.PI/180)/900
  const model=await algorithm(scene,pixel)
  const written=await save(output,model)
  const seconds=(performance.now()-start)/1000
  return {input,meters,output,pixel,...counts(model),...written,seconds,diagnostics:model.diagnostics}
}

if (import.meta.main) {
  const [input,meters,output]=process.argv.slice(2)
  console.log(JSON.stringify(await compile(input,Number(meters),output)))
}
