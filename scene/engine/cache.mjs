import { build } from 'esbuild'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { serialize, deserialize } from 'node:v8'
import { Worker } from 'node:worker_threads'
import { publish } from './world.mjs'
import { recipes } from '../places/files.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const cache = resolve(root, 'node_modules/.cache/river')
const compiler = 'scene/engine/cache.mjs'

export async function fingerprints(paths = recipes) {
  const entries = paths.map(path => fileURLToPath(path).slice(root.length))
  const { metafile: { inputs } } = await build({
    absWorkingDir: root, entryPoints: [compiler, ...entries], bundle: true, platform: 'node',
    packages: 'external', format: 'esm', write: false, outdir: 'dist', metafile: true,
  })
  const files = new Map()
  await Promise.all([...Object.keys(inputs), 'package-lock.json'].map(async path => {
    const bytes = await readFile(resolve(root, path))
    files.set(path, createHash('sha256').update(bytes).digest('hex'))
  }))
  return entries.map(entry => {
    const seen = new Set(['package-lock.json'])
    function add(path) {
      if (seen.has(path)) return
      seen.add(path)
      for (const dep of inputs[path].imports) if (!dep.external) add(dep.path)
    }
    add(compiler)
    add(entry)
    const key = createHash('sha256').update(process.version)
    for (const path of [...seen].sort()) key.update(path).update(files.get(path))
    return key.digest('hex')
  })
}

export async function compileBatch(jobs) {
  const shared = new Map()
  for (const { path, file } of jobs) {
    const { site } = await import(path)
    const packets = new Map()
    const result = publish((name, bytes) => packets.set(name, bytes), [site], undefined, shared)
    const temp = file + '.' + randomUUID()
    await writeFile(temp, serialize({ ...result, packets }))
    await rename(temp, file)
  }
}

function parallel(jobs) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: jobs, execArgv: [] })
    worker.once('error', reject)
    worker.once('exit', code => code ? reject(Error('District worker failed')) : resolve())
  })
}

export async function cachedCity(write, workers = Number(process.env.RIVER_WORKERS ?? 1)) {
  if (!Number.isInteger(workers) || workers < 1 || workers > 8) throw Error('Expected 1–8 workers')
  await mkdir(cache, { recursive: true })
  const keys = await fingerprints()
  const jobs = recipes.map((path, i) => ({ path: path.href, file: resolve(cache, keys[i]) }))
  async function load(job) {
    job.data = deserialize(await readFile(job.file))
  }
  await Promise.all(jobs.map(job => load(job).catch(error => {
    if (error.code && error.code !== 'ENOENT') throw error
  })))
  const misses = jobs.filter(job => !job.data)
  if (workers === 1 || misses.length < 2) await compileBatch(misses)
  else {
    const batches = Array.from({length: Math.min(workers, misses.length)}, () => [])
    misses.forEach((job, i) => batches[i % batches.length].push(job))
    await Promise.all(batches.map(parallel))
  }
  await Promise.all(misses.map(load))
  const sites = [], programs = new Set(), sent = new Set()
  for (const { data } of jobs) {
    const [site] = data.sites
    if (sites.some(other => other.id === site.id)) throw Error('Duplicate place ' + site.id)
    sites.push(site)
    for (const program of data.programs) programs.add(program)
    for (const [name, bytes] of data.packets) {
      if (!sent.has(name)) write(name, bytes)
      sent.add(name)
    }
  }
  return { sites, programs: [...programs], compiled: misses.map(job => job.data.sites[0].id) }
}
