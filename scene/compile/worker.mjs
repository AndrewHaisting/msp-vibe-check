import { parentPort, workerData } from 'node:worker_threads'
import { combine, grow, ready, saver } from './tiles.js'

await ready
const save = saver(workerData.folder)
parentPort.on('message', ({ id, kind, x, z, size, content, results }) => {
  const result = kind === 'grow' ? grow(content, x, z, size, save, workerData.kinds) : combine(results, size, save, workerData.kinds)
  const buffers = result ? [...new Set([result.content.position.buffer, result.content.traits.buffer, result.content.index.buffer])] : []
  parentPort.postMessage({ id, result }, buffers)
})
