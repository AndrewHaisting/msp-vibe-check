import { existsSync, readFileSync, renameSync, utimesSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { deserialize, serialize } from 'node:v8'
import { parentPort, workerData } from 'node:worker_threads'
import { combine, grow, ready, saver } from './tiles.js'

await ready
const save = saver(workerData.tiles)
parentPort.on('message', ({ id, key, kind, x, z, size, content, results }) => {
  const known = join(workerData.store, key)
  if (existsSync(known)) {
    utimesSync(known, new Date(), new Date())
    return parentPort.postMessage({ id, result: deserialize(readFileSync(known)), reused: true })
  }
  const result = kind === 'grow' ? grow(content, x, z, size, save, workerData.kinds, workerData.landmarks) : combine(results, size, save, workerData.kinds, workerData.landmarks)
  writeFileSync(known + '.' + id, serialize(result))
  renameSync(known + '.' + id, known)
  const buffers = result ? [...new Set([result.content.position.buffer, result.content.traits.buffer, result.content.index.buffer])] : []
  parentPort.postMessage({ id, result }, buffers)
})
