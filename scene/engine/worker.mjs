import { workerData } from 'node:worker_threads'
import { compileBatch, writeSignatures } from './cache.mjs'

if (workerData.modelFile) await writeSignatures(workerData.modelFile)
else await compileBatch(workerData)
