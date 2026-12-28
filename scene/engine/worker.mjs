import { workerData } from 'node:worker_threads'
import { compileBatch } from './cache.mjs'

await compileBatch(workerData)
