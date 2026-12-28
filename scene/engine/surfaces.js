import { Frustum, Matrix4, MathUtils } from 'three'
import { advanceReveal } from './reveal.js'
import { readTile } from './packet.js'
import { readShape, drawShape } from './shapes.js'

export function readSheets(directory, bytes) {
  const [{ pages }] = readTile(bytes)
  const rows = pages.map(({ data, ...page }) => {
    page.url = directory.url
    return { page, shape: readShape(page, data) }
  })
  return { rows, dispose() { for (const { shape } of rows) shape.dispose() } }
}

export function surfaceLayer(parent, { materials, renderer }) {
  const active = new Map()
  const view = new Frustum(), screen = new Matrix4()

  function retire(key) {
    const job = active.get(key)
    if (!job) return
    for (const mesh of job.meshes ?? []) mesh.removeFromParent()
    active.delete(key)
  }

  function select(candidates, cache, camera, pixels, limits) {
    if (camera) view.setFromProjectionMatrix(screen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const scale = Math.min(3, pixels * 1.2 / renderer.domElement.height)
    const choices = []
    for (const { tile, distance } of candidates) {
      if (!tile.sheets) continue
      const resident = active.get(tile.key)
      const range = tile.sheets.range * scale
      if (distance > range + (resident ? 96 : 0)) continue
      if (camera && distance > 135 && !view.intersectsBox(resident ? tile.exit : tile.entry)) continue
      choices.push({ tile, distance, range })
    }
    choices.sort((a, b) => a.distance - b.distance)
    let draws = 0, memory = 0
    const keep = new Set()
    for (const { tile, distance, range } of choices) {
      const page = tile.sheets
      if (draws + page.draws > limits.draws * .28 || memory + page.memory > limits.memory * .25) continue
      draws += page.draws
      memory += page.memory
      keep.add(tile.key)
      if (!active.has(tile.key)) active.set(tile.key, { tile })
      const job = active.get(tile.key)
      job.entry = cache.want(page, distance)
      job.range = range
    }
    for (const key of active.keys()) if (!keep.has(key)) retire(key)
    return { draws, memory }
  }

  function update(eye, work) {
    let fading = 0, waiting = false
    for (const [key, job] of active) {
      const unit = job.entry.value
      if (!unit || job.entry.blocked) {
        if (job.meshes) retire(key)
        continue
      }
      if (!job.meshes) {
        if (!work.begin()) {
          waiting = true
          continue
        }
        job.meshes = unit.rows.map(({ page, shape }) => {
          const mesh = drawShape(page, shape, materials[page.surface])
          mesh.userData.source = { page, tile: key }
          parent.add(mesh)
          return mesh
        })
      }
      if (advanceReveal(job, work.preparing)) fading++
      const depth = job.tile.box.distanceToPoint(eye)
      const opacity = Math.min(job.opacity, 1 - MathUtils.smoothstep(depth, job.range, job.range + 96))
      for (const mesh of job.meshes) mesh.userData.opacity = opacity
    }
    return { fading, waiting }
  }

  function inspect(ray, hits) {
    for (const job of active.values()) for (const mesh of job.meshes ?? [])
      if (mesh.visible && mesh.userData.opacity) mesh.raycast(ray, hits)
  }

  return {
    active, select, update, inspect,
    reset() { for (const key of active.keys()) retire(key) },
    replace(tiles) {
      for (const [key, job] of active) {
        const tile = tiles.get(key)
        if (job.tile.sheets.url === tile?.sheets?.url) job.tile = tile
        else retire(key)
      }
    },
  }
}
