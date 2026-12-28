import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { cpus } from 'node:os'
import { existsSync, linkSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs'
import { deserialize, serialize } from 'node:v8'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { Worker } from 'node:worker_threads'
import { species, speciesNames } from '../library/species.js'
import { models, thinning } from '../library/plants.js'
import { Soup, mason, stride } from './soup.js'
import { pack } from './pack.js'
import { merge, paginate, quarters, ready, saver } from './tiles.js'
import { fold } from './pages.js'
import { typeface } from './letters.js'
import { city as collector } from './city.js'
import { renumber } from './crafts.js'
import { png } from './png.js'

const scene = fileURLToPath(new URL('../', import.meta.url))
const cache = fileURLToPath(new URL('../../node_modules/.cache/minneapolis/', import.meta.url))
export const tileStore = join(cache, 'tiles')
export const world = { x: -8192, z: -8192, size: 16384, cell: 128 }

const own = fileURLToPath(new URL('./', import.meta.url)), library = join(scene, 'library')

export async function bundlePlace(place, options) {
  const { outputFiles: [{ contents }] } = await build({
    entryPoints: [place], absWorkingDir: scene,
    bundle: true, format: 'esm', platform: 'node', target: 'es2022', write: false, logLevel: 'error', ...options,
    external: ['three', 'opentype.js', 'meshoptimizer'],
    loader: { '.webp': 'empty', '.jpg': 'empty', '.avif': 'empty', '.bin': 'binary', '.glsl': 'text' },
  })
  return contents
}

function hashFiles(hash, folder, names) {
  for (const name of names) hash.update(readFileSync(join(folder, name)))
  return hash
}

export function loadType() {
  const font = weight => Uint8Array.from(readFileSync(new URL(`../../node_modules/@fontsource/inter/files/inter-latin-${weight}-normal.woff`, import.meta.url))).buffer
  return typeface({ 400: font(400), 700: font(700) })
}

async function buildPlace(source, code, type, work) {
  const own_ = hashFiles(createHash('sha256').update(code), own, ['soup.js', 'letters.js', 'glow.js', 'city.js', 'crafts.js']).digest('hex').slice(0, 20)
  const known = join(cache, 'parts', 'place-' + own_)
  if (existsSync(known)) {
    utimesSync(known, new Date(), new Date())
    return deserialize(readFileSync(known))
  }
  const file = join(work, 'place-' + own_ + '.mjs')
  writeFileSync(file, code)
  const city = collector({ type, species: new Set(speciesNames) })
  const { default: place } = await import(pathToFileURL(file).href)
  await place(city, { type })
  rmSync(file)
  const built = portable(city)
  writeFileSync(known, serialize(built))
  return built
}

const portable = ({ soups, lamps, instances, landmarks, crafts }) => ({
  lamps, instances, landmarks, crafts,
  soups: soups.map(({ name, soup }) => {
    const { position, traits } = soup.take()
    return { name, soup: { position, traits, index: soup.index.slice(0, soup.corners), corners: soup.corners, vertices: soup.vertices } }
  }),
})

function prune() {
  const byAge = (folder, wanted) => readdirSync(folder).filter(name => wanted.test(name)).map(name => {
    const { mtimeMs, size } = statSync(join(folder, name))
    return { name, path: join(folder, name), at: mtimeMs, size }
  }).sort((x, y) => y.at - x.at)
  const outputs = byAge(cache, /^[0-9a-f]{16}$/)
  for (const { path } of outputs.slice(6)) rmSync(path, { recursive: true })
  const used = new Set(outputs.slice(0, 6).filter(o => existsSync(join(o.path, 'files.json'))).flatMap(o => JSON.parse(readFileSync(join(o.path, 'files.json'), 'utf8'))))
  let kept = 0
  for (const { path, size } of byAge(join(cache, 'parts'), /./)) if ((kept += size) > 3e9) rmSync(path)
  if (kept > 3e9) {
    rmSync(join(cache, 'parts'), { recursive: true })
    for (const { name, path } of byAge(tileStore, /./)) if (!used.has(name)) rmSync(path)
  }
}

function fingerprint(code, sources, extra) {
  const hash = createHash('sha256').update(code).update(JSON.stringify(sources)).update(extra?.toString() ?? '')
  for (const folder of [own, library]) for (const name of readdirSync(folder).sort()) if (/\.m?js$/.test(name) && !/\.test\./.test(name)) hash.update(readFileSync(join(folder, name)))
  return hash.digest('hex').slice(0, 16)
}

async function tool() {
  const { outputFiles: [worker] } = await build({ entryPoints: [join(own, 'worker.mjs')], bundle: true, write: false, platform: 'node', format: 'esm', packages: 'external', minify: true })
  return createHash('sha256').update(worker.contents).update(JSON.stringify(speciesNames)).digest('hex')
}

function digest(message, contents, seed) {
  const hash = createHash('sha256').update(seed).update(JSON.stringify(message))
  for (const { position, traits, index, ...rest } of contents) {
    for (const list of [position, traits, index]) hash.update(new Uint8Array(list.buffer, list.byteOffset, list.byteLength))
    hash.update(JSON.stringify(rest))
  }
  return hash.digest('hex').slice(0, 24)
}

function crew(tooling, landmarks) {
  const store = join(cache, 'parts')
  mkdirSync(store, { recursive: true })
  const near = ({ kind, x, z, size }) => landmarks.filter(l => kind === 'combine' || (l.x + l.radius > x && l.x - l.radius < x + size && l.z + l.radius > z && l.z - l.radius < z + size))
  let reused = 0
  const size = Math.max(1, Math.min(8, cpus().length - 2))
  const waiting = [], open = new Map(), idle = []
  let next = 0
  const workers = Array.from({ length: size }, () => {
    const worker = new Worker(new URL('./worker.mjs', import.meta.url), { workerData: { tiles: tileStore, store, kinds: speciesNames, landmarks } })
    worker.on('message', ({ id, result, reused: again }) => { if (again) reused++; open.get(id).resolve(result); open.delete(id); idle.push(worker); feed() })
    worker.on('error', error => { for (const job of open.values()) job.reject(error) })
    idle.push(worker)
    return worker
  })
  function feed() {
    while (idle.length && waiting.length) {
      const job = waiting.shift()
      idle.pop().postMessage(job.message, job.transfer)
    }
  }
  return {
    run(message, contents) {
      const id = next++
      return new Promise((resolve, reject) => {
        open.set(id, { resolve, reject })
        const transfer = [...new Set(contents.flatMap(c => [c.position.buffer, c.traits.buffer, c.index.buffer]))]
        const key = digest(message.kind === 'grow' ? { ...message, content: 0 } : { ...message, results: message.results.map(r => [r.node.file, r.node.error]) }, contents, tooling + JSON.stringify(near(message)))
        waiting.push({ message: { ...message, id, key }, transfer })
        feed()
      })
    },
    get reused() { return reused },
    close: () => Promise.all(workers.map(w => w.terminate())),
  }
}

function modelFiles(save) {
  const list = []
  const catalog = Object.entries(models).map(([name, { variants, grow }]) => {
    const first = list.length
    for (let v = 0; v < variants; v++) {
      const parts = [[2, 3, 4], [0, 1]].map(orders => {
        const soup = new Soup(), make = mason(soup), groups = []
        for (const order of orders) {
          const from = soup.corners
          grow(make, soup, 811 + v * 97 + name.length * 13, thinning[order], order)
          groups.push({ order, index: soup.index.slice(from, soup.corners) })
        }
        const { position, traits } = soup.take()
        const { bytes } = pack(position, traits, groups, {}, [], 1 / 2048)
        return { file: save(bytes, 'tile'), bytes: bytes.length, triangles: groups.map(g => g.index.length / 3) }
      })
      list.push({ name, parts })
    }
    return [name, { first, variants }]
  })
  return { list, catalog: Object.fromEntries(catalog) }
}

function sort({ soups, instances, lamps }, catalog) {
  const cells = new Map()
  const cell = (x, z) => {
    const limit = world.size / world.cell - 1
    const i = Math.max(0, Math.min(limit, Math.floor((x - world.x) / world.cell))), j = Math.max(0, Math.min(limit, Math.floor((z - world.z) / world.cell)))
    const key = j * 1024 + i
    if (!cells.has(key)) cells.set(key, { i, j, corners: 0, instances: [], lamps: [], pieces: [] })
    return cells.get(key)
  }
  for (const { soup } of soups) {
    const { position, index, corners } = soup, triangles = corners / 3
    const owner = new Array(triangles)
    for (let t = 0; t < triangles; t++) {
      const [a, b, c] = [index[t * 3] * 3, index[t * 3 + 1] * 3, index[t * 3 + 2] * 3]
      const home = owner[t] = cell((position[a] + position[b] + position[c]) / 3, (position[a + 2] + position[b + 2] + position[c + 2]) / 3)
      home.count = (home.count ?? 0) + 3
    }
    const lists = new Map()
    for (let t = 0; t < triangles; t++) {
      const home = owner[t]
      let list = lists.get(home)
      if (!list) lists.set(home, list = { data: new Uint32Array(home.count), at: 0 })
      for (let k = 0; k < 3; k++) list.data[list.at++] = index[t * 3 + k]
    }
    const remap = new Int32Array(soup.vertices).fill(-1), stamp = new Int32Array(soup.vertices).fill(-1)
    let turn = 0
    for (const [home, { data }] of lists) {
      turn++
      let count = 0
      const back = []
      for (let i = 0; i < data.length; i++) {
        const v = data[i]
        if (stamp[v] !== turn) { stamp[v] = turn; remap[v] = count++; back.push(v) }
        data[i] = remap[v]
      }
      const p = new Float32Array(count * 3), t = new Uint8Array(count * stride)
      back.forEach((v, i) => {
        p.set(position.subarray(v * 3, v * 3 + 3), i * 3)
        t.set(soup.traits.subarray(v * stride, (v + 1) * stride), i * stride)
      })
      home.pieces.push({ position: p, traits: t, index: data, instances: [], lamps: [], sparks: [], error: 0 })
      home.count = 0
    }
  }
  for (const plant of instances) {
    const { first, variants } = catalog[species[plant.kind].model]
    cell(plant.x, plant.z).instances.push({ ...plant, model: first + Math.abs(Math.round(plant.x * 7.3 + plant.z * 3.1)) % variants })
  }
  for (const lamp of lamps) cell(lamp.spot[0], lamp.spot[2]).lamps.push(lamp)
  return [...cells.values()]
}

const alive = pid => {
  try {
    process.kill(pid, 0)
    return true
  } catch (error) {
    return error.code === 'EPERM'
  }
}

const wait = ms => new Promise(done => setTimeout(done, ms))

export async function alone(file, work, { pause = 200, waiting = () => {} } = {}) {
  const mine = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}`
  writeFileSync(mine, String(process.pid))
  try {
    for (let told = false; ; await wait(pause)) {
      try {
        linkSync(mine, file)
        break
      } catch (error) {
        if (error.code !== 'EEXIST') throw error
      }
      let holder
      try { holder = Number(readFileSync(file, 'utf8')) } catch { continue }
      if (!alive(holder)) {
        const stale = mine + '.stale'
        try { renameSync(file, stale) } catch { continue }
        if (Number(readFileSync(stale, 'utf8')) !== holder) try { linkSync(stale, file) } catch {}
        rmSync(stale, { force: true })
        continue
      }
      if (!told) waiting(holder)
      told = true
    }
  } finally {
    rmSync(mine, { force: true })
  }
  try {
    return await work()
  } finally {
    rmSync(file, { force: true })
  }
}

const share = 150000

async function grown(team, { x, z, size, content }) {
  if (content.index.length / 3 <= share || size <= 8) return team.run({ kind: 'grow', x, z, size, content }, [content])
  const results = (await Promise.all(quarters(content, x, z, size).map(part => grown(team, part)))).filter(Boolean)
  return team.run({ kind: 'combine', size, results }, results.map(r => r.content))
}

export const places = ['./places/riverfront/place.js', './places/tyler-street/place.js']

export async function compile({ sources = places, extra, quiet = false } = {}) {
  mkdirSync(cache, { recursive: true })
  const codes = await Promise.all(sources.map(bundlePlace))
  const folder = join(cache, fingerprint(Buffer.concat(codes), sources, extra))
  const built = () => existsSync(join(folder, 'city.json'))
  if (built()) {
    utimesSync(folder, new Date(), new Date())
    return folder
  }
  const waiting = pid => quiet || console.log(`waiting for the build in process ${pid}`)
  return alone(join(cache, 'building'), () => built() ? folder : assemble({ folder, codes, sources, extra, quiet }), { waiting })
}

async function assemble({ folder, codes, sources, extra, quiet }) {
  const started = performance.now(), log = (...words) => quiet || console.log(`${((performance.now() - started) / 1000).toFixed(1).padStart(6)} s`, ...words)
  const work = folder + '.partial'
  rmSync(work, { recursive: true, force: true })
  mkdirSync(work, { recursive: true })
  await ready
  mkdirSync(tileStore, { recursive: true })
  const files = new Set(), keep = saver(tileStore)
  const save = (bytes, kind) => { const name = keep(bytes, kind); files.add(name); return name }
  const type = loadType()
  mkdirSync(join(cache, 'parts'), { recursive: true })
  const city = { soups: [], lamps: [], instances: [], landmarks: [], crafts: [] }
  const include = built => {
    for (const { soup } of built.soups) renumber(soup.traits, stride, city.crafts.length)
    for (const list of Object.keys(city)) for (const item of built[list]) city[list].push(item)
  }
  for (const [i, source] of sources.entries()) include(await buildPlace(source, codes[i], type, work))
  if (extra) {
    const more = collector({ type, species: new Set(speciesNames) })
    await extra(more, { type })
    include(portable(more))
  }
  const triangles = city.soups.reduce((n, { soup }) => n + soup.corners / 3, 0)
  log(`collected ${triangles.toLocaleString()} triangles, ${city.instances.length.toLocaleString()} plants, ${city.lamps.length.toLocaleString()} lamps`)
  const { list, catalog } = modelFiles(save)
  const cells = sort(city, catalog)
  const sources_ = city.soups.map(({ name, soup }) => ({ name, vertices: soup.vertices }))
  city.soups.length = 0
  log(`sorted into ${cells.length} cells`)
  const team = crew(await tool(), city.landmarks)
  let level = await Promise.all(cells.map(async ({ i, j, pieces, instances, lamps }) => {
    const content = { ...merge(pieces), instances, lamps, sparks: [] }
    pieces.length = 0
    const result = await grown(team, { x: world.x + i * world.cell, z: world.z + j * world.cell, size: world.cell, content })
    return result && { i, j, result }
  }))
  level = level.filter(Boolean)
  log('cells done')
  for (let size = world.cell * 2; size <= world.size; size *= 2) {
    const groups = new Map()
    for (const { i, j, result } of level) {
      const key = (j >> 1) * 1024 + (i >> 1)
      if (!groups.has(key)) groups.set(key, { i: i >> 1, j: j >> 1, results: [] })
      groups.get(key).results.push(result)
    }
    level = await Promise.all([...groups.values()].map(async ({ i, j, results }) => ({ i, j, result: await team.run({ kind: 'combine', size, results }, results.map(r => r.content)) })))
  }
  await team.close()
  log(`${team.reused} parts reused`)
  const root = level[0].result.node
  let nodes = 0, bytes = 0
  const count = node => { nodes++; if (!files.has(node.file)) { files.add(node.file); bytes += node.bytes } node.children?.forEach(count) }
  count(root)
  const facts = { triangles, nodes, tileBytes: bytes, plants: city.instances.length, lamps: city.lamps.length, places: sources_, seconds: Math.round((performance.now() - started) / 100) / 10 }
  const crafts = city.crafts.map(({ textures, ...craft }) => ({ ...craft, textures: Object.fromEntries(Object.entries(textures).map(([name, picture]) => [name, save(png(picture), 'png')])) }))
  writeFileSync(join(work, 'city.json'), JSON.stringify({ crafts, tree: fold([paginate(root, save)]), models: list, species: speciesNames.map(name => ({ name, ...species[name] })) }))
  writeFileSync(join(work, 'files.json'), JSON.stringify([...files]))
  writeFileSync(join(work, 'facts.json'), JSON.stringify(facts, null, 2))
  rmSync(folder, { recursive: true, force: true })
  renameSync(work, folder)
  prune()
  log(`${nodes} tiles, ${(bytes / 1e6).toFixed(1)} MB`)
  return folder
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) console.log(await compile())
