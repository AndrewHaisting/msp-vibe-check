import { build } from 'esbuild'
import { createHash, randomUUID } from 'node:crypto'
import { mkdir, readFile, writeFile, rename, access } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { serialize, deserialize } from 'node:v8'
import { Worker } from 'node:worker_threads'
import { checkGround } from './ownership.mjs'
import { publish } from './world.mjs'
import { tileWidth } from './grid.mjs'
import { digest, preparePlace, planTiles, buildTile, collect } from './tiles.mjs'
import { models } from '../library/models.mjs'
import { mason } from '../library/mason.js'
import { recipes } from '../places/files.mjs'

const root = fileURLToPath(new URL('../../', import.meta.url))
const cache = resolve(root, 'node_modules/.cache/river')
const compiler = 'scene/engine/cache.mjs'

async function save(file, data) {
  const temp = file + '.' + randomUUID()
  await writeFile(temp, serialize(data))
  await rename(temp, file)
}

async function read(file) {
  let bytes
  try {
    bytes = await readFile(file)
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
    return
  }
  try {
    return deserialize(bytes)
  } catch {
    return
  }
}

async function signatures(key) {
  const file = resolve(cache, 'models-' + key)
  const hit = await read(file)
  if (hit) return hit
  const hashes = {}
  for (const [id, { draw, ...spec }] of Object.entries(models)) {
    const make = mason()
    draw(make)
    hashes[id] = createHash('sha256').update(serialize([spec, make.finish()])).digest('hex')
  }
  await save(file, hashes)
  return hashes
}

async function fingerprints(paths = recipes) {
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
  const library = 'scene/library/models.mjs'
  function dependencies(entry, skip) {
    const seen = new Set()
    function add(path) {
      if (seen.has(path) || path === skip) return
      seen.add(path)
      for (const dep of inputs[path].imports) if (!dep.external) add(dep.path)
    }
    add(entry)
    return seen
  }
  const common = [...dependencies(compiler, library), 'package-lock.json']
  function hash(entry) {
    const seen = new Set(entry ? [...common, ...dependencies(entry)] : common)
    const key = createHash('sha256').update(process.version)
    for (const path of [...seen].sort()) key.update(path).update(files.get(path))
    return key.digest('hex')
  }
  return { keys: entries.map(hash), hashes: await signatures(hash(library)), version: hash() }
}

const fragmentFile = hash => resolve(cache, 'fragment-' + hash)

async function saveInput(hash, bytes, force) {
  const file = fragmentFile(hash)
  if (!force) {
    try {
      await access(file)
      return
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
    }
  }
  const temp = file + '.' + randomUUID()
  await writeFile(temp, bytes)
  await rename(temp, file)
}

export async function compileBatch(jobs) {
  const shared = new Map()
  for (const { path, file, hashes, width, force } of jobs) {
    const { site } = await import(path)
    if (width) {
      const { record, body } = preparePlace(site, shared, width)
      const used = Object.fromEntries(record.site.models.map(id => [id, hashes[id]]))
      await Promise.all([...body].map(([hash, bytes]) => saveInput(hash, bytes, force)))
      await save(file, { record, used })
      continue
    }
    const packets = new Map()
    const result = publish((name, bytes) => packets.set(name, bytes), [site], undefined, shared)
    const used = Object.fromEntries(result.sites[0].models.map(id => [id, hashes[id]]))
    await save(file, { ...result, packets, used })
  }
}

function parallel(jobs) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: jobs, execArgv: [] })
    worker.once('error', reject)
    worker.once('exit', code => code ? reject(Error('District worker failed')) : resolve())
  })
}

async function buildRecords(workers, width) {
  if (!Number.isInteger(workers) || workers < 1 || workers > 8) throw Error('Expected 1–8 workers')
  await mkdir(cache, { recursive: true })
  const { keys, hashes, version } = await fingerprints()
  const prefix = width ? 'place-' + width + '-' : ''
  const jobs = recipes.map((path, i) => ({ path: path.href, file: resolve(cache, prefix + keys[i]), hashes, width }))
  async function load(job) {
    const data = await read(job.file)
    if (data?.used && Object.entries(data.used).every(([id, key]) => hashes[id] === key)) job.data = data
  }
  await Promise.all(jobs.map(load))
  const misses = jobs.filter(job => !job.data)
  if (workers === 1 || misses.length < 2) await compileBatch(misses)
  else {
    const batches = Array.from({length: Math.min(workers, misses.length)}, () => [])
    misses.forEach((job, i) => batches[i % batches.length].push(job))
    await Promise.all(batches.map(parallel))
  }
  await Promise.all(misses.map(load))
  if (jobs.some(job => !job.data)) throw Error('Scenery changed during compilation. Reload to retry.')
  return { jobs, misses, version }
}

async function input(hash, job) {
  const read = () => readFile(fragmentFile(hash))
  let bytes
  try {
    bytes = await read()
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  if (!bytes || digest(bytes) !== hash) {
    await compileBatch([{ ...job, force: true }])
    bytes = await read()
    if (digest(bytes) !== hash) throw Error('Invalid geometry cache')
  }
  return deserialize(bytes)
}

export async function tiledCity(write, workers = Number(process.env.RIVER_WORKERS ?? 1), width = tileWidth) {
  if (!(width > 0 && Number.isFinite(width))) throw Error('Invalid tile width')
  const { jobs, misses, version } = await buildRecords(workers, width)
  const records = jobs.map(job => job.data.record)
  const sources = new Map(jobs.map(job => [job.data.record.site.id, job]))
  const plans = [...planTiles(records).values()]
  const paths = plans.map(plan => resolve(cache, 'tile-' + version + '-' + plan.hash))
  const results = await Promise.all(paths.map(read))
  const rebuilt = []
  for (const [i, plan] of plans.entries()) {
    if (results[i]) continue
    const fragments = new Map()
    await Promise.all(plan.layers.map(async ({ hash, id }) => {
      fragments.set(hash, await input(hash, sources.get(id)))
    }))
    results[i] = buildTile(plan, hash => fragments.get(hash))
    await save(paths[i], results[i])
    rebuilt.push(plan.key)
  }
  return { ...collect(write, records, results), compiled: misses.map(job => job.data.record.site.id), rebuilt }
}

export async function cachedCity(write, workers = Number(process.env.RIVER_WORKERS ?? 1)) {
  const { jobs, misses } = await buildRecords(workers)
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
  checkGround(sites)
  return { sites, programs: [...programs], compiled: misses.map(job => job.data.sites[0].id) }
}
