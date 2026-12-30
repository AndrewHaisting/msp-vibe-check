import { Frustum, Matrix4, MathUtils } from 'three'
import { advanceReveal } from './reveal.js'
import { readTile } from './packet.js'
import { readShape, drawShape, showShape } from './shapes.js'

export function readSheets(directory, bytes) {
  const [{ pages, projections }] = readTile(bytes)
  const rows = pages.map(({ data, ...page }) => {
    page.url = directory.url
    return { page, shape: readShape(page, data) }
  })
  return { rows, projections, dispose() { for (const { shape } of rows) shape.dispose() } }
}

export function surfaceLayer(parent, { materials, renderer, cover }, sight) {
  const active = new Map(), checks = new Map()
  const view = new Frustum(), screen = new Matrix4()

  function retire(key) {
    const job = active.get(key)
    if (!job) return
    for (const mesh of job.meshes ?? []) mesh.removeFromParent()
    active.delete(key)
  }

  function exposed(tile, camera) {
    let check = checks.get(tile.key)
    if (!check) {
      check = { box: tile.pavement, page: tile.sheets }
      checks.set(tile.key, check)
    }
    check.used = true
    return sight.check(check, camera)
  }

  const nearRange = 135

  function select(candidates, cache, camera, pixels, limits, preparing) {
    for (const check of checks.values()) check.used = false
    sight?.begin(6)
    if (camera) view.setFromProjectionMatrix(screen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const scale = Math.min(3, pixels * 1.2 / renderer.domElement.height)
    const choices = []
    for (const { tile, distance, depth = distance } of candidates) {
      if (!tile.sheets) continue
      const resident = active.get(tile.key)
      const range = tile.sheets.range * scale
      if (depth > range + (resident ? 96 : 24)) continue
      if (camera && distance > nearRange && !view.intersectsBox(resident ? tile.exit : tile.entry)) continue
      choices.push({ tile, distance })
    }
    choices.sort((a, b) => a.distance - b.distance)
    let draws = 0, memory = 0
    const keep = new Set()
    for (const { tile, distance } of choices) {
      const page = tile.sheets
      const cost = page.draws + (camera?.position.y > 86 ? page.overlays ?? 0 : 0)
      if (draws + cost > limits.draws * .48 || memory + page.memory > limits.memory * .3) continue
      if (sight && camera && !preparing && camera.position.y < 86 && !active.has(tile.key) &&
          !(page.reflected && distance <= nearRange) && !exposed(tile, camera)) continue
      draws += cost
      memory += page.memory
      keep.add(tile.key)
      if (!active.has(tile.key)) active.set(tile.key, { tile })
      const job = active.get(tile.key)
      job.entry = cache.want(page, distance + page.bytes / 1000)
      job.scale = scale
    }
    for (const key of active.keys()) if (!keep.has(key)) retire(key)
    for (const [key, check] of checks) if (!check.used) {
      sight.stop(check)
      checks.delete(key)
    }
    return { draws, memory }
  }

  function update(eye, work) {
    let fading = 0, waiting = Boolean(sight?.waiting)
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
        for (const { surface, row, data } of unit.projections ?? []) materials[surface].project(row, data)
        job.meshes = unit.rows.map(({ page, shape }) => {
          const mesh = drawShape(page, shape, materials[page.surface])
          mesh.userData.source = { page, tile: key }
          if (page.survey) mesh.userData.overlay = cover.project(mesh)
          parent.add(mesh)
          return mesh
        })
      }
      if (advanceReveal(job, work.preparing)) fading++
      const depth = job.tile.approach.distanceToPoint(eye)
      for (const mesh of job.meshes) {
        const range = mesh.userData.source.page.range * job.scale
        const opacity = Math.min(job.opacity, 1 - MathUtils.smoothstep(depth, range - 12, range + 24))
        mesh.visible = opacity > 0
        showShape(mesh, opacity)
        const overlay = mesh.userData.overlay
        if (overlay) overlay.visible = eye.y > 86
      }
    }
    return { fading, waiting }
  }

  function inspect(ray, hits) {
    for (const job of active.values()) for (const mesh of job.meshes ?? [])
      if (mesh.visible && mesh.userData.opacity) mesh.raycast(ray, hits)
  }

  function resetChecks() {
    for (const check of checks.values()) sight.stop(check)
    checks.clear()
  }

  return {
    active, select, update, inspect,
    reset() {
      resetChecks()
      for (const key of active.keys()) retire(key)
    },
    replace(tiles) {
      resetChecks()
      for (const [key, job] of active) {
        const tile = tiles.get(key)
        if (job.tile.sheets.url === tile?.sheets?.url) job.tile = tile
        else retire(key)
      }
    },
  }
}
