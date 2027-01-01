import { performance } from 'node:perf_hooks'
import { load, counts } from './input.mjs'
import { save } from './output.mjs'
import { hybrid } from './hybrid.mjs'
import { detail } from './detail.mjs'
import { compress } from './compress.mjs'
import { validate } from '../validate.mjs'

export async function original(id) {
  if (!/^[a-z0-9][a-z0-9_-]*$/.test(id)) throw Error('Invalid asset ID: ' + id)
  const file = 'library/out/originals/' + id + '.glb'
  try {
    return await load(file)
  } catch (error) {
    if (error.code === 'ENOENT') throw Error('Missing ' + file + '. Run ./msp-vibe-check library build ' + id + ' first.')
    throw error
  }
}

export { load }

export async function compile(scene, meters, output, region = false) {
  const start = performance.now()
  const pixel = meters * 2 * Math.tan(25 * Math.PI / 180) / 900
  const model = await (region ? detail : hybrid)(scene, pixel)
  const written = await save(output, model)
  await validate(output)
  const bytes = await compress(output, pixel)
  const seconds = (performance.now() - start) / 1000
  return { output, meters, pixel, ...counts(model), ...written, bytes, seconds, diagnostics: model.diagnostics }
}
