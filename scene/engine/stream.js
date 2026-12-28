import { imprintBook } from './imprints.js'
import { visibility } from './sight.js'
import { surfaceLayer } from './surfaces.js'
import { surveyDecks } from '../geography/floors.js'
import { groundLight } from './ground-light.js'
import { shapeSource } from './shapes.js'
import { Frustum, Matrix4, Vector3 } from 'three'
import { horizon } from './horizon.js'
import { sites, tiles, embedded, distant } from './catalog.js'
import { pool, unpack, admission, tileBudget } from './pool.js'
import { anchors, tileIndex, focusIndex, focusPlane, detailDistance, approachDistance, releaseDistance } from './space.js'
import { geometry } from './mesh.js'
import { projectionBook } from '../library/part-light.js'
import { broadShadows } from '../library/sunlight.js'
import { focusShadows } from '../library/focus.js'
import { skyExposure } from '../library/exposure.js'
import { layer, refine } from './layer.js'
import { drawingFrames, foundations } from './foundation.js'
import { noiseBook, fillNoise } from '../library/noise.js'

export function stream(parent, tools) {
  const { compact, renderer, maps, trees, resident } = tools
  const fixed = resident?.cost ?? { memory: 0, draws: 0, shadows: 0 }
  const forest = resident?.forest
  const residentBytes = fixed.memory + (trees?.memory ?? 0)
  const override = typeof BENCH_MIB === 'number' ? BENCH_MIB : 0
  const { pages, limits, capacity, inkBudget, detailReserve } = tileBudget(compact, residentBytes, override)
  const active = new Map()
  let stable
  let frames = drawingFrames(sites)
  surveyDecks(tiles)
  let search = tileIndex(tiles)
  let clearances = focusIndex(sites)
  let homes = anchors(sites, tiles)
  const cache = pool({
    fetch: (page, signal) => page.type === 'material' ? maps.request(page, signal) : unpack(page.url, embedded, signal),
    decode(page, data) {
      if (page.type === 'material') return maps.install(page, data)
      if (page.type === 'ink') return tools.materials.print.paint(JSON.parse(new TextDecoder().decode(data)))
      return geometry(page, data)
    },
    capacity, inkBudget,
  })
  const skyline = horizon(parent, tools, distant)
  const ground = surfaceLayer(parent, tools, visibility(parent, renderer))
  const covered = new Map(), coverage = new Map()
  const roofs = Object.entries(parent.userData.standins ?? {})
  tools.materials.riverWalk?.lampRow(tiles)
  const editable = typeof DISTRICT_RELOAD !== 'undefined' && DISTRICT_RELOAD
  const replaceLight = parent.userData.pathLight && groundLight(renderer, parent.userData.pathLight, tiles, editable)
  const grain = noiseBook()
  if (parent.userData.ground) parent.userData.ground.uniforms.vergeGrain.value = grain
  const focus = focusShadows(tools)
  let broad = broadShadows(tools, tiles)
  const projections = projectionBook(renderer, compact)
  const exposure = skyExposure(renderer)
  const imprints = imprintBook(tools.materials)
  const shared = { ...tools, imprints, grain, projections, depth: exposure.depth, ground: foundations(parent) }
  let noiseReady = false, preparing = false, stats = {}, failed = false
  let start = 0, pending = false
  const idle = { state: 'ready' }

  function retire(key) {
    const job = active.get(key)
    if (!job) return
    for (const piece of job.pieces ?? []) piece.block?.dispose()
    active.delete(key)
  }

  function replace(next, replacements, ranges = []) {
    if (preparing || next.length !== sites.length) return false
    const layout = ({ id, origin, heading, floor, coverage, surround, vergeCut, pavingGrid }) =>
      JSON.stringify([id, origin, heading, floor, coverage, surround, vergeCut, pavingGrid])
    if (next.some((site, i) => layout(site) !== layout(sites[i]))) return false
    const outlines = list => JSON.stringify(list.filter(t => t.resident || t.blocks || t.roofs).map(t => [t.key, t.resident, t.blocks, t.roofs]))
    if (outlines(tiles) !== outlines(replacements)) return false
    if (trees || replacements.some(tile => tile.trees)) {
      const foliage = list => JSON.stringify(list.filter(t => t.trees).map(t => [t.key, t.trees]))
      if (foliage(tiles) !== foliage(replacements)) return false
    }
    const gardens = list => JSON.stringify(list.filter(t => t.land || t.margins).map(t => [t.key, t.land, t.margins]))
    if (gardens(tiles) !== gardens(replacements)) return false
    if (next.some((site, i) => site.plantingOrder !== sites[i].plantingOrder)) return false
    tools.sun?.reset()
    imprints.reset()
    stable = null
    const fresh = new Map(replacements.map(tile => [tile.key, tile]))
    const changed = new Set(next.filter((site, i) =>
      String(site.lampHeights) !== String(sites[i].lampHeights)).map(s => s.id))
    for (const [key, job] of active)
      if (fresh.get(key)?.url !== job.tile.url || job.tile.layers.some(id => changed.has(id))) retire(key)
    sites.splice(0, sites.length, ...next)
    tiles.splice(0, tiles.length, ...replacements)
    frames = drawingFrames(sites)
    skyline.replace(ranges)
    surveyDecks(tiles)
    search = tileIndex(tiles)
    broad.reset()
    broad = broadShadows(tools, tiles)
    ground.replace(fresh)
    replaceLight?.(tiles)
    trees?.relight(tiles)
    tools.materials.riverWalk?.lampRow(tiles)
    clearances = focusIndex(sites)
    homes = anchors(sites, tiles)
    return true
  }

  const lastEye = new Vector3(), view = new Frustum(), screen = new Matrix4()
  function select(position, pixels, camera, work) {
    lastEye.copy(position)
    cache.begin()
    if (!work.opening) maps.select(cache)
    if (camera) view.setFromProjectionMatrix(screen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const candidates = [], surfaces = []
    for (const tile of search(position)) {
      if (work.opening && !work.opening.has(tile.url)) continue
      if ((tile.detail ?? tile.layers).every(id => coverage.get(id) === 0)) continue
      const distance = tile.box.distanceToPoint(position)
      if (tile.sheets) surfaces.push({ tile, distance, depth: tile.approach.distanceToPoint(position) })
      const range = active.has(tile.key) ? releaseDistance : approachDistance
      if (tile.url && !tile.onlyGround && detailDistance(distance, position.y, tile.box.min.y) < range * (tile.hold ?? 1)) candidates.push({ tile, distance })
    }
    const far = work.opening ? { memory: 0, draws: 0, shadows: 0 } : skyline.select(cache, position, camera, pages, preparing, coverage)
    const sheets = ground.select(surfaces, cache, camera, pixels, pages, preparing)
    const grove = trees?.select(position, Math.min(3, pixels * 1.2 / renderer.domElement.height)) ??
      { memory: 0, draws: 0, shadows: 0 }
    const selection = admission(candidates, {
      memory: capacity - detailReserve - far.memory - sheets.memory,
      draws: limits.draws - fixed.draws - far.draws - sheets.draws - grove.draws,
      extras: Math.ceil(pages.draws / 3),
      shadows: limits.shadows - fixed.shadows - far.shadows - grove.shadows,
    }, Math.min(3, pixels * 1.2 / renderer.domElement.height))
    selection.draws += fixed.draws + far.draws + sheets.draws + grove.draws
    selection.shadows += fixed.shadows + far.shadows + grove.shadows
    selection.grove = grove
    selection.distant = far
    const budget = { extra: limits.draws - selection.draws, distance: 0, cost: 0, rows: [] }
    const keep = new Set(selection.admitted.map(item => item.tile.key))
    for (const key of active.keys()) if (!keep.has(key)) retire(key)
    for (const { tile, distance } of selection.admitted) {
      const priority = camera && !view.intersectsBox(tile.box) ? distance + 140 : distance
      const entry = cache.want(tile, priority)
      if (active.get(tile.key)?.entry !== entry) {
        retire(tile.key)
        active.set(tile.key, { tile, entry })
      }
      const job = active.get(tile.key)
      if (!entry.value) continue
      job.pieces ??= entry.value.map(part => ({ part }))
      for (const piece of job.pieces) {
        const { part } = piece
        const atlas = part.atlas && cache.want(part.atlas, distance - 12)
        const survey = part.survey && cache.want(part.survey, distance - 12)
        if (!piece.block) {
          if (!noiseReady || atlas && !atlas.value || survey && !survey.value || !work.begin()) {
            for (const page of part.pages) if (!page.tier) {
              cache.want(page, distance)
              if (page.pattern) cache.want(page.pattern, distance)
            }
            continue
          }
          const frame = { ...frames.get(part.id), key: tile.key, clip: tile.clip, box: tile.box }
          piece.block = layer(parent, frame, part, shared, atlas?.value, survey?.value, entry)
        }
        budget.distance = distance
        piece.block.select(cache, position, pixels, preparing ? undefined : camera, budget)
      }
    }
    refine(cache, budget)
    selection.draws = limits.draws - budget.extra
    return selection
  }

  function tick(position, pixels, camera, opening) {
    const zoom = Math.max(1, pixels * 1.06 / renderer.domElement.height)
    for (const [id, mass] of roofs) coverage.set(id, mass.userData.distance?.(position, zoom) ?? 1)
    const jump = !preparing && lastEye.distanceToSquared(position) > 96 ** 2
    const deadline = performance.now() + (preparing ? 5 : jump ? .35 : 1.8)
    const work = {
      steps: 0, preparing, opening,
      begin() {
        if (opening) return ++this.steps
        if (this.steps && (this.steps >= (preparing ? 64 : 18) || performance.now() >= deadline)) return false
        this.steps++
        return true
      },
    }
    const reuse = stable && !preparing && camera && stable.left-- > 0 &&
      pixels === stable.pixels && camera.aspect === stable.aspect &&
      stable.position.distanceToSquared(position) < 4 &&
      Math.abs(stable.rotation.dot(camera.quaternion)) > .99985
    const plan = reuse ? stable.plan : select(position, pixels, camera, work)
    const { admitted, deferred, draws, shadows, distant } = plan
    let grove = plan.grove
    if (reuse) {
      lastEye.copy(position)
      for (const row of admitted) row.distance = row.tile.box.distanceToPoint(position)
      if (trees) {
        const cost = trees.select(position, Math.min(3, pixels * 1.2 / renderer.domElement.height))
        grove = cost
      }
    }
    let unfinished = !noiseReady && admitted.length > 0
    if (!noiseReady && !jump) {
      do {
        noiseReady = !fillNoise(grain)
      } while (unfinished && !noiseReady && performance.now() < deadline)
    }
    if (!reuse) stats = cache.advance(opening ? Infinity : Math.max(0, deadline - performance.now()), opening)
    Object.assign(stats, { deferred, draws: draws + grove.draws - plan.grove.draws, shadows, tiles: admitted.length, fading: 0, reused: Boolean(reuse) })
    stats.grove = grove
    stats.forest = forest
    covered.clear()
    const blocks = []
    for (const { tile, distance } of admitted) {
      const job = active.get(tile.key)
      if (!job.pieces) {
        unfinished = true
        continue
      }
      for (const piece of job.pieces) {
        if (!piece.block) {
          unfinished = true
          continue
        }
        const block = piece.block
        block.distance = distance
        if (reuse) block.track(position, pixels, camera)
        if (!block.advance(work, detailDistance(distance, position.y, tile.box.min.y), reuse, coverage.get(piece.part.id))) unfinished = true
        if (block.mounted) {
          if (block.fading) stats.fading++
          if (block.light) blocks.push(block)
          if (coverage.has(piece.part.id)) covered.set(piece.part.id, Math.max(block.opacity, covered.get(piece.part.id) ?? 0))
        }
      }
    }
    if (!reuse || tools.sun?.pending) tools.sun?.expose(active)
    stats.distant = { ...distant, ...skyline.update(active, covered, preparing, coverage) }
    stats.fading += stats.distant.fading
    const draped = ground.update(position, work)
    stats.fading += draped.fading
    stats.groundTiles = ground.active.size
    if (stats.fading || stats.distant.writes || draped.waiting) unfinished = true
    for (const [id, mass] of roofs) {
      const amount = covered.get(id) ?? 0
      if (mass.userData.replace) mass.userData.replace(amount)
      else mass.visible = amount < 1
    }
    stats.buildSteps = work.steps
    broad.update(position, blocks)
    focus.update(position, blocks)
    if (exposure.update(blocks, deadline, preparing)) unfinished = true
    stats.shadowBytes = blocks.reduce((sum, block) => sum + block.shadowBytes, focus.bytes + broad.bytes + projections.bytes)
    failed = Boolean(stats.failed)
    const waiting = Boolean(distant.queries || stats.waiting || stats.uploads || unfinished && !failed)
    if (waiting || failed || preparing || !camera) stable = null
    else if (!reuse) stable = { plan, pixels, left: 6, position: position.clone(), rotation: camera.quaternion.clone(), aspect: camera.aspect }
    if (waiting && !pending) start = performance.now()
    pending = waiting
    return pending
  }

  function prime(position, records) {
    if (!records?.size) return
    preparing = true
    try {
      while (!noiseReady) noiseReady = !fillNoise(grain)
      do {
        tick(position, renderer.domElement.height, null, records)
      } while (stats.uploads)
    } finally {
      records.clear()
      preparing = false
    }
  }

  async function prepare(position, pixels = 1800, pause = requestAnimationFrame, camera) {
    camera?.updateMatrixWorld()
    preparing = true
    try {
      const until = performance.now() + 25000
      while (tick(position, pixels, camera)) {
        if (performance.now() > until) throw Error('Timed out preparing view')
        await new Promise(pause)
      }
      if (failed) throw Error('Scenery unavailable')
    } finally {
      preparing = false
    }
  }

  renderer.domElement.addEventListener('webglcontextlost', () => {
    focus.reset()
    broad.reset()
    exposure.reset()
    stable = null
    skyline.reset()
    ground.reset()
    for (const key of active.keys()) retire(key)
    cache.releaseGraphics()
    pending = failed = false
  })

  function ready(id) {
    const home = homes.get(id)
    if (!home) return false
    const { key, streamed } = home
    if (streamed) return Boolean(active.get(key)?.pieces?.some(p => p.part.id === id && p.block?.mounted))
    if (resident?.active.get(key)?.owners.has(id)) return true
    if (home.tile.land?.some(([owner]) => owner === id) || home.tile.margins?.some(([owner]) => owner === id)) return true
    if (trees?.active.get(key)?.meshes.some(mesh => mesh.userData.source.page.owners.includes(id))) return true
    return Boolean(ground.active.get(key)?.meshes?.some(m => m.userData.source.page.owners.includes(id)))
  }

  return {
    prime, prepare, retry: cache.retry,
    replace: editable ? replace : undefined,
    near(position) {
      let limit = Infinity
      for (const region of clearances(position)) limit = Math.min(limit, focusPlane(region, position))
      return limit
    },
    snapshot(selected) {
      const nearby = search(lastEye).filter(t => ground.active.has(t.key) || active.has(t.key) ||
        t.box.distanceToPoint(lastEye) <= releaseDistance * (t.hold ?? 1))
      if (selected && !nearby.some(tile => tile.key === selected)) {
        const target = tiles.find(tile => tile.key === selected)
        if (target) nearby.push(target)
      }
      if (trees) for (const tile of tiles) if (trees.active.has(tile.key) && !nearby.includes(tile)) nearby.push(tile)
      const summaries = nearby.map(tile => {
        const job = active.get(tile.key)
        const sheets = ground.active.get(tile.key)
        const grove = trees?.active.get(tile.key)
        const fixed = resident?.active.get(tile.key)
        const visible = [...(sheets?.meshes ?? []), ...(grove?.meshes.filter(mesh => mesh.visible) ?? [])]
        const mounted = Boolean(job ? job.pieces?.every(p => p.block?.mounted) : visible.length || fixed)
        let triangles = (fixed?.triangles ?? 0) + visible.reduce((n, m) => n + m.userData.source.page.triangles, 0)
        let enabled = visible.length + (fixed?.draws ?? 0)
        for (const { block } of job?.pieces ?? []) {
          if (!block?.mounted) continue
          for (const mesh of block.group.children) {
            if (!mesh.visible) continue
            const page = mesh.userData.source?.page
            enabled++
            triangles += page ? page.triangles * (page.model ? mesh.count : 1) :
              (mesh.geometry.index?.count ?? mesh.geometry.attributes.position.count) / 3
          }
        }
        return { key: tile.key, clip: tile.clip, min: tile.box.min.toArray(), max: tile.box.max.toArray(), layers: tile.layers,
          mounted, admitted: Boolean(job || sheets || grove || fixed), enabled, triangles, draws: tile.draws + (fixed?.draws ?? 0) + (tile.sheets?.draws ?? 0) + (grove?.levels.length ?? 0),
          shadows: tile.shadows + (fixed?.shadows ?? 0) + (grove?.shadows ?? 0), memory: tile.baseMemory + (fixed?.memory ?? 0) + (tile.sheets?.memory ?? 0) + (grove?.memory ?? 0) }
      })
      const owners = new Set(nearby.flatMap(tile => tile.layers))
      return { ...this.stats, inventory: cache.inventory(), residentBytes, capacity: limits.memory + inkBudget, limits: { ...limits, inkBudget }, tiles: summaries, sites: [...owners].map(id => {
        const pages = new Map()
        let triangles = 0, admitted = false
        for (const job of active.values()) {
          if (!(job.tile.detail ?? job.tile.layers).includes(id)) continue
          admitted = true
          const block = job.pieces?.find(p => p.part.id === id)?.block
          for (const mesh of block?.group.children ?? []) {
            const page = mesh.userData.source?.page
            if (!page) continue
            pages.set(page.url, { url: page.url, model: page.model, tier: page.tier, bytes: page.memory })
            if (page.ink) pages.set(page.ink.url, { url: page.ink.url, tier: page.tier, bytes: page.ink.memory })
            if (mesh.visible) triangles += page.triangles * (page.model ? mesh.count : 1)
          }
        }
        for (const job of ground.active.values()) {
          if (!job.tile.layers.includes(id)) continue
          for (const mesh of job.meshes ?? []) {
            const { page } = mesh.userData.source
            for (const [i, owner] of page.owners.entries()) if (owner === id) {
              admitted = true
              pages.set(page.url, { url: page.url, tier: page.tier, bytes: job.tile.sheets.memory })
              triangles += page.ends[i] - (page.ends[i - 1] ?? 0)
            }
          }
        }
        if (trees) for (const grove of trees.active.values()) for (const mesh of grove.meshes) {
          const { page } = mesh.userData.source
          if (!page.owners.includes(id)) continue
          admitted = true
          pages.set(page.url, { url: page.url, tier: page.tier, bytes: page.memory })
          if (mesh.visible) triangles += page.triangles
        }
        for (const { page, mesh } of resident?.owners.get(id) ?? []) {
          admitted = true
          pages.set(page.url, { url: page.url, tier: 0, bytes: page.memory })
          if (mesh?.visible) triangles += page.triangles
        }
        const { bounds } = frames.get(id)
        return { id, min: bounds.slice(0, 3), max: bounds.slice(3), mounted: ready(id), admitted, triangles,
          pages: pages.size, resources: [...pages.values()], meshBytes: [...pages.values()].reduce((a, b) => a + b.bytes, 0) }
      }), eye: lastEye.toArray() }
    },
    inspect(ray) {
      const hits = []
      ray.layers.set(1)
      for (const job of active.values()) for (const { block } of job.pieces ?? []) {
        if (!block?.mounted) continue
        for (const mesh of block.group.children) {
          if (mesh.visible && mesh.userData.opacity && mesh.userData.source && mesh.layers.isEnabled(1)) mesh.raycast(ray, hits)
        }
      }
      resident?.inspect(ray, hits)
      trees?.inspect(ray, hits)
      ground.inspect(ray, hits)
      skyline.inspect(ray, hits)
      if (!hits.length) return
      const hit = hits.reduce((a, b) => a.distance <= b.distance ? a : b)
      if (hit.detail) return hit.detail
      if (hit.distant) return hit.distant
      if (hit.object.userData.source.page?.attributes)
        return shapeSource(hit.object.userData.source.page, hit, hit.object.userData.source)
      const { site, tile, model, file, surface, sources, ends, flora, finishes, shadow } = hit.object.userData.source
      const item = hit.object.userData.item?.(hit.instanceId)
      const source = item?.source ?? sources[ends.findIndex(end => hit.faceIndex < end)]
      const finish = finishes[hit.object.geometry.getAttribute('trait').getX(hit.face.a)]
      const { page } = hit.object.userData.source
      const cost = page && { tier: page.tier, role: page.role, triangles: page.triangles,
        meshBytes: page.memory, poseBytes: model ? 32 : 0, indexBytes: model ? 4 : 0, url: page.url }
      const users = model && sites.filter(site => site.models?.includes(model)).map(site => site.id)
      const shader = 'scene/library/' + (shadow ? 'hardware.glsl' : surface === 'window' ? 'window.js' :
        finish === 'stainless' ? 'probe.glsl' : finish === 'painted_steel' ? 'painted-steel.glsl' : 'fabric.glsl')
      const texture = surface === 'lettering' ? 'scene/library/letters.js' : 'scene/library/noise.js'
      return { cost, users, shader, texture, site, tile, model, file, surface, hardware: Boolean(shadow), source, item, species: flora?.[item?.species], finish, point: hit.point.toArray() }
    },
    update(camera) {
      if (preparing) return true
      camera.updateMatrixWorld()
      return tick(camera.position, renderer.domElement.height * camera.projectionMatrix.elements[5] / 2, camera)
    },
    get mounted() {
      return Object.fromEntries(sites.map(site => [site.id, ready(site.id)]))
    },
    get status() {
      if (failed) return { state: 'failed' }
      if (!pending || performance.now() - start < 300) return idle
      return { state: 'loading', remaining: stats.waiting }
    },
    get stats() {
      const usage = cache.stats()
      usage.memory += residentBytes
      usage.peak += residentBytes
      return { ...stats, ...usage, resident: fixed }
    },
  }
}
