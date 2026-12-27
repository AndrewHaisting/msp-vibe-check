import { InstancedMesh, Mesh } from 'three'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import * as finishes from '../library/finishes.js'
import { species, speciesNames } from '../library/species.js'
import { bundlePlace, loadType, places } from './compile.mjs'
import { city as collector } from './city.js'
import { stride } from './soup.js'

const project = fileURLToPath(new URL('../../', import.meta.url))
const finishNames = Object.fromEntries(Object.entries(finishes).filter(([, id]) => typeof id === 'number').map(([name, id]) => [id, name.toLowerCase()]))

export function hitTriangle({ position, index, corners }, [ox, oy, oz], [dx, dy, dz], limit = Infinity) {
  let corner = -1, nearest = limit
  for (let i = 0; i < corners; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3
    const ax = position[a], ay = position[a + 1], az = position[a + 2]
    const ux = position[b] - ax, uy = position[b + 1] - ay, uz = position[b + 2] - az
    const vx = position[c] - ax, vy = position[c + 1] - ay, vz = position[c + 2] - az
    const px = dy * vz - dz * vy, py = dz * vx - dx * vz, pz = dx * vy - dy * vx
    const det = ux * px + uy * py + uz * pz
    if (det > -1e-12 && det < 1e-12) continue
    const tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) / det
    if (u < 0 || u > 1) continue
    const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, v = (dx * qx + dy * qy + dz * qz) / det
    if (v < 0 || u + v > 1) continue
    const distance = (vx * qx + vy * qy + vz * qz) / det
    if (distance > .02 && distance < nearest) {
      nearest = distance
      corner = i
    }
  }
  return { corner, distance: nearest }
}

export function hitPlant(plants, [ox, oy, oz], [dx, dy, dz], limit = Infinity) {
  let plant = -1, nearest = limit
  plants.forEach(({ x, y, z, height, spread }, i) => {
    const wide = Math.max(.12, height * .28 * spread), tall = Math.max(.12, height * .5)
    const px = (ox - x) / wide, py = (oy - y - tall) / tall, pz = (oz - z) / wide
    const vx = dx / wide, vy = dy / tall, vz = dz / wide
    const a = vx * vx + vy * vy + vz * vz, b = px * vx + py * vy + pz * vz, c = px * px + py * py + pz * pz - 1, inside = b * b - a * c
    if (inside < 0) return
    const distance = (-b - Math.sqrt(inside)) / a
    if (distance > .02 && distance < nearest) {
      nearest = distance
      plant = i
    }
  })
  return { plant, distance: nearest }
}

class Found extends Error {}
const stackOf = error => error.stack.split('\n').slice(1)

function watched(city, { soup: wanted, corner, plant }) {
  let soups = 0, plants = 0
  return { ...city, place(...details) {
    const place = city.place(...details), order = soups++, { grow, soup } = place, { join: connect } = soup
    if (order === wanted) soup.join = (...ids) => {
      if (soup.corners === corner) throw Object.assign(new Found('here'), { part: soup.source })
      connect.apply(soup, ids)
    }
    return { ...place, grow(...growing) {
      if (plants++ === plant) throw new Found('here')
      grow(...growing)
    } }
  } }
}

function steps(stack, folder) {
  return stack.map(line => line.replaceAll(folder + '/', project + 'scene/')).map(line => /\(?((?:file:\/\/)?\/[^()]*?):(\d+):\d+\)?$/.exec(line.trim())).filter(Boolean).map(({ input, 1: path, 2: line }) => ({
    file: relative(project, path.startsWith('file:') ? fileURLToPath(path) : path), line: Number(line), name: /^at (?:new |async )?(?:Object\.)?([\w.$]+) /.exec(input)?.[1]?.replace(/\d+$/, ''),
  })).filter(({ file }) => file.startsWith('scene/') && !/^scene\/(compile\/|model\.js|places\/riverfront\/harvest)/.test(file))
}

export async function trace({ eye, toward, sources = places, type = loadType() }) {
  process.setSourceMapsEnabled(true)
  const folder = mkdtempSync(join(project, 'node_modules/.cache/trace-'))
  const kinds = [Mesh.prototype, InstancedMesh.prototype], originals = kinds.map(kind => kind.updateMorphTargets)
  kinds.forEach((kind, i) => {
    kind.updateMorphTargets = function () {
      this.madeAt ??= new Error('made')
      return originals[i].call(this)
    }
  })
  const depth = Error.stackTraceLimit
  Error.stackTraceLimit = 30
  try {
    const built = await Promise.all(sources.map(async (source, i) => {
      const file = join(folder, `place-${i}.mjs`)
      writeFileSync(file, await bundlePlace(source, { sourcemap: 'inline' }))
      return { source, build: (await import(pathToFileURL(file).href)).default }
    }))
    let best = { distance: Infinity }
    for (const place of built) {
      const city = collector({ type, species: new Set(speciesNames) })
      await place.build(city, { type })
      city.soups.forEach(({ name, soup }, order) => {
        const { corner, distance } = hitTriangle(soup, eye, toward, best.distance)
        if (corner < 0) return
        const at = soup.index[corner] * stride
        best = { ...place, distance, name, soup: order, corner, finish: finishNames[soup.traits[at + 8]] }
      })
      const { plant, distance } = hitPlant(city.instances, eye, toward, best.distance)
      if (plant >= 0) best = { ...place, distance, plant, growing: city.instances[plant] }
    }
    if (!best.build) return
    const { distance, name, finish, growing, source } = best, answer = { distance, place: source, ...growing ? { plant: growing, species: species[growing.kind], kind: growing.kind } : { section: name, finish } }
    try {
      await best.build(watched(collector({ type, species: new Set(speciesNames) }), best), { type })
    } catch (error) {
      if (!(error instanceof Found)) throw error
      const maker = error.part?.madeAt
      answer.part = error.part?.name || undefined
      answer.steps = [...maker ? steps(stackOf(maker), folder) : [], ...steps(stackOf(error), folder)]
    }
    return answer
  } finally {
    Error.stackTraceLimit = depth
    kinds.forEach((kind, i) => { kind.updateMorphTargets = originals[i] })
    rmSync(folder, { recursive: true, force: true })
  }
}

const dates = { month: 'short', day: 'numeric', timeZone: 'UTC' }
const dateOf = yearDay => new Date(Date.UTC(2026, 0, yearDay)).toLocaleDateString('en-US', dates)

export function explain(found) {
  if (!found) return 'Nothing there but sky.'
  const { distance, kind, species: about, plant, section, finish, part, steps: [from, ...trail] = [], place } = found, lines = []
  if (kind) {
    lines.push(`${about.commonName ? `${about.commonName} (${about.scientificName})` : `Generic ${kind}`}, ${plant.height.toFixed(1)} m tall, ${distance.toFixed(1)} m away`)
    lines.push(plant.observed ? `Observed here: ${plant.observed}` : 'Chosen by the artist. Not a record of what grows here.')
    if (about.habit) lines.push(about.habit)
    if (about.bloom) lines.push(`Blooms ${dateOf(about.bloom.from)} to ${dateOf(about.bloom.to)}`)
    lines.push(`Species: scene/library/species.js, "${kind}". Model: scene/library/plants.js, "${about.model}"`)
    lines.push(...about.sources ?? [])
  } else lines.push(`${part ? part + ', ' : ''}${finish} surface in ${section}, ${distance.toFixed(1)} m away`)
  if (from) lines.push(`Placed at ${from.file}:${from.line}${from.name ? ' in ' + from.name : ''}`)
  for (const { file, line, name } of trail.slice(0, 4)) lines.push(`  from ${file}:${line}${name ? ' in ' + name : ''}`)
  if (!from) lines.push(`Place: scene/${place.replace('./', '')}`)
  return lines.join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const numbers = process.argv.slice(2).filter(Boolean).flatMap(text => text.split(',')).map(Number)
  if (![5, 6].includes(numbers.length) || !numbers.every(Number.isFinite)) {
    console.error('Use npm run trace -- X,Y,Z,YAW,PITCH or a direction in place of the two angles')
    process.exit(1)
  }
  const [x, y, z, ...aim] = numbers, [yaw, pitch] = aim
  const toward = aim.length === 3 ? aim : [Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)]
  console.log(explain(await trace({ eye: [x, y, z], toward })))
}
