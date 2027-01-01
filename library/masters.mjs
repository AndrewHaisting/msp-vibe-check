import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { copyFile, cp, mkdir, open, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises'
import { availableParallelism } from 'node:os'

const assets = 'library/assets/'
const cache = 'library/.cache/'
const originals = 'library/out/originals/'
const requiredBlender = '5.3.1'

export async function assetIds() {
  const entries = await readdir(assets, { withFileTypes: true })
  return entries.filter(entry => entry.isDirectory()).map(entry => entry.name).sort()
}

export async function placedIds() {
  const places = JSON.parse(await readFile('library/placements.json', 'utf8'))
  return [...new Set(places.map(place => place.asset))]
}

async function sourceFiles(id) {
  const root = assets + id + '/'
  const entries = await readdir(root + 'source', { recursive: true, withFileTypes: true })
  const sources = entries.filter(entry => entry.isFile() && entry.name !== '.DS_Store').map(entry => entry.parentPath + '/' + entry.name)
  return [root + 'build.sh', ...sources.sort()]
}

async function fingerprint(id) {
  const hash = createHash('sha256')
  const { dependencies } = JSON.parse(await readFile('package.json', 'utf8'))
  hash.update(JSON.stringify([process.version, dependencies]))
  if (await usesBlender(id)) hash.update(requiredBlender)
  for (const file of await sourceFiles(id)) {
    const bytes = await readFile(file)
    hash.update(JSON.stringify([file, bytes.length])).update(bytes)
  }
  return hash.digest('hex')
}

async function usesBlender(id) {
  return /blender/i.test(await readFile(assets + id + '/build.sh', 'utf8'))
}

function checkBlender(ids) {
  let version = 'none'
  try {
    version = execFileSync('blender', ['--version'], { encoding: 'utf8' }).match(/Blender (\S+)/)?.[1]
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  if (version !== requiredBlender) {
    throw Error(`Building ${ids.join(', ')} needs Blender ${requiredBlender} on PATH. Found ${version}.`)
  }
}

async function prepare(id) {
  const cwd = cache + id
  await mkdir(cwd, { recursive: true })
  for (const name of await readdir(cwd)) {
    if (name !== '.deps') await rm(cwd + '/' + name, { recursive: true, force: true })
  }
  await cp(assets + id + '/source', cwd + '/source', { recursive: true })
  await copyFile(assets + id + '/build.sh', cwd + '/build.sh')
  return cwd
}

async function runBuild(cwd) {
  const log = await open(cwd + '/build.log', 'w')
  try {
    return await new Promise((resolve, reject) => {
      const child = spawn('sh', ['build.sh'], { cwd, stdio: ['ignore', log.fd, log.fd] })
      child.on('error', reject)
      child.on('close', resolve)
    })
  } finally {
    await log.close()
  }
}

async function make(id, print) {
  const start = performance.now()
  const cwd = await prepare(id)
  const code = await runBuild(cwd)
  if (code !== 0) {
    const tail = (await readFile(cwd + '/build.log', 'utf8')).trim().split('\n').slice(-20).join('\n')
    throw Error(`${id} failed. Full log in ${cwd}/build.log\n${tail}`)
  }
  await mkdir(originals, { recursive: true })
  const partial = originals + id + '.partial'
  await copyFile(cwd + '/output/master.glb', partial)
  await rename(partial, originals + id + '.glb')
  await writeFile(cwd + '/fingerprint', print)
  console.log('Built', originals + id + '.glb', 'in', ((performance.now() - start) / 1000).toFixed(1) + 's')
}

async function isCurrent(id, print) {
  const stamp = cache + id + '/fingerprint'
  return existsSync(originals + id + '.glb') && existsSync(stamp) && await readFile(stamp, 'utf8') === print
}

export async function buildMasters(ids) {
  const stale = []
  for (const id of ids) {
    const print = await fingerprint(id)
    if (await isCurrent(id, print)) console.log('Current', originals + id + '.glb')
    else stale.push({ id, print })
  }
  const blenderIds = []
  for (const { id } of stale) if (await usesBlender(id)) blenderIds.push(id)
  if (blenderIds.length) checkBlender(blenderIds)

  const failures = []
  const worker = async () => {
    while (stale.length) {
      const { id, print } = stale.shift()
      console.log('Building', id)
      await make(id, print).catch(error => failures.push(error.message))
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(availableParallelism() / 3)) }, worker))
  if (failures.length) throw Error(failures.join('\n\n'))
}
