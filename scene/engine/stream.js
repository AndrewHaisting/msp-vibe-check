import { Vector3 } from 'three'
import { sites, embedded } from './catalog.js'
import { pool, unpack, admission } from './pool.js'
import { maximumPlaces } from './grade.js'
import { spatialIndex, searchDistance, approachDistance, releaseDistance } from './space.js'
import { geometry } from './mesh.js'
import { projectionBook } from '../library/part-light.js'
import { focusShadows } from '../library/focus.js'
import { place } from './place.js'
import { noiseBook, fillNoise } from '../library/noise.js'

export function stream(parent, tools, catalog = sites) {
  const { compact, renderer } = tools
  const records = typeof DISTRICT_RELOAD !== 'undefined' && DISTRICT_RELOAD ? new Map() : null
  const search = spatialIndex(catalog, searchDistance, records)
  const active = new Map()
  const override = typeof BENCH_MIB === 'number' && BENCH_MIB
  const capacity = (override || (compact ? 40 : 80)) * 1024 ** 2
  const cache = pool({
    fetch: (page, signal) => unpack(page.url, embedded, signal), decode: geometry,
    capacity,
  })
  const grain = noiseBook()
  if (parent.userData.ground) parent.userData.ground.uniforms.vergeGrain.value = grain
  const focus = focusShadows(tools)
  const projections = projectionBook(renderer, compact)
  let noiseReady = false, preparing = false, stats = {}, failed = false
  let start = 0, pending = false
  const idle = { state: 'ready' }

  function release(job) {
    job.grade?.release()
    job.edge?.removeFromParent()
    job.edge?.geometry.dispose()
    if (!job.apron) return
    job.apron.removeFromParent()
    job.apron.geometry.dispose()
    job.apron = null
  }

  function retire(site) {
    const job = active.get(site)
    if (!job) return
    release(job)
    job.place?.dispose()
    active.delete(site)
  }

  function replace(sites) {
    if (!records || preparing || sites.length !== catalog.length) return false
    const frame = ({ url, memory, bytes, baseMemory, models, ...rest }) => JSON.stringify(rest)
    if (sites.some((site, i) => frame(site) !== frame(catalog[i]))) return false
    for (const [i, site] of sites.entries()) {
      if (catalog[i].url === site.url) continue
      const record = records.get(site.id)
      retire(record)
      Object.assign(record, site)
      Object.assign(catalog[i], site)
    }
    return true
  }

  const lastEye = new Vector3()
  function select(position, pixels, camera) {
    lastEye.copy(position)
    cache.begin()
    const candidates = []
    for (const site of search(position)) {
      const distance = site.box.distanceToPoint(position)
      if (distance < (active.has(site) ? releaseDistance(site) : approachDistance)) candidates.push({ site, distance })
    }
    const { admitted, deferred } = admission(candidates, maximumPlaces, capacity)
    for (const site of active.keys()) if (!admitted.some(item => site === item.site)) retire(site)
    for (const { site, distance } of admitted) {
      const entry = cache.want(site, distance - 10000)
      if (!active.has(site)) {
        const mass = parent.userData.standins?.[site.id]
        const apron = mass?.userData.apron?.(site)
        const grade = site.graded && apron && parent.userData.ground?.add(site)
        if (grade) parent.add(apron)
        else if (apron) mass.add(apron)
        active.set(site, { apron, grade })
      }
      const job = active.get(site)
      if (!job.place && entry.value && noiseReady) job.place = place(parent, site, entry.value, { ...tools, grain, projections })
      job.place?.select(cache, position, pixels, camera)
    }
    return { admitted, deferred }
  }

  function tick(position, pixels, camera) {
    const deadline = performance.now() + 1.8
    const { admitted, deferred } = select(position, pixels, camera)
    let unfinished = !noiseReady && admitted.length > 0
    if (unfinished) {
      do {
        noiseReady = !fillNoise(grain)
      } while (!noiseReady && performance.now() < deadline)
    }
    stats = cache.advance(Math.max(0, deadline - performance.now()))
    stats.deferred = deferred
    const blocks = []
    for (const { site, distance } of admitted) {
      const job = active.get(site)
      if (job.place && !job.place.advance(deadline)) unfinished = true
      if (job.place?.mounted) {
        if (job.grade) {
          if (!job.surveyed) {
            const floor = job.grade.survey(job.place.grade)
            job.apron.userData.lower(floor, job.place.bottom)
            if (floor.mesh) {
              job.edge = floor.mesh
              parent.add(job.edge)
            }
            job.surveyed = true
          }
        } else release(job)
        job.place.distance = distance
        blocks.push(job.place)
      }
    }
    focus.update(position, blocks)
    stats.shadowBytes = blocks.reduce((sum, block) => sum + block.shadowBytes, focus.bytes + projections.bytes)
    failed = Boolean(stats.failed)
    const waiting = Boolean(stats.waiting || stats.uploads || unfinished)
    if (waiting && !pending) start = performance.now()
    pending = waiting
    return pending
  }

  async function prepare(position, pixels = 1800, pause = requestAnimationFrame) {
    preparing = true
    try {
      const until = performance.now() + 25000
      while (tick(position, pixels)) {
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
    for (const job of active.values()) {
      release(job)
      job.place?.dispose()
    }
    active.clear()
    cache.releaseGraphics()
    pending = failed = false
  })

  return {
    prepare, retry: cache.retry,
    replace: records ? replace : undefined,
    near(position) {
      let limit = Infinity
      for (const site of search(position)) {
        const distance = Math.max(site.box.distanceToPoint(position), position.y - site.floor - 13)
        limit = Math.min(limit, .085 + Math.max(0, distance) * .032)
      }
      return limit
    },
    snapshot() {
      return { ...this.stats, capacity, sites: search(lastEye).map(site => {
        const job = active.get(site)
        const pages = new Map()
        let triangles = 0
        for (const mesh of job?.place?.group.children ?? []) {
          const page = mesh.userData.source?.page
          if (!page) continue
          pages.set(page.url, { url: page.url, model: page.model, tier: page.tier, bytes: page.memory })
          if (mesh.visible) triangles += page.triangles * (page.model ? mesh.count : 1)
        }
        return { id: site.id, min: site.box.min.toArray(), max: site.box.max.toArray(),
          mounted: Boolean(job?.place?.mounted), admitted: Boolean(job), triangles,
          pages: pages.size, resources: [...pages.values()], meshBytes: [...pages.values()].reduce((a, b) => a + b.bytes, 0) }
      }), eye: lastEye.toArray() }
    },
    inspect(ray) {
      const hits = []
      ray.layers.set(1)
      for (const { place } of active.values()) {
        if (!place?.mounted) continue
        for (const mesh of place.group.children) {
          if (mesh.visible && mesh.userData.source) mesh.raycast(ray, hits)
        }
      }
      if (!hits.length) return
      const hit = hits.reduce((a, b) => a.distance <= b.distance ? a : b)
      const { site, model, file, surface, sources, ends, flora, finishes, shadow } = hit.object.userData.source
      const item = hit.object.userData.item?.(hit.instanceId)
      const source = item?.source ?? sources[ends.findIndex(end => hit.faceIndex < end)]
      const finish = finishes[hit.object.geometry.getAttribute('trait').getX(hit.face.a)]
      const { page } = hit.object.userData.source
      const cost = page && { tier: page.tier, role: page.role, triangles: page.triangles,
        meshBytes: page.memory, poseBytes: model ? 32 : 0, indexBytes: model ? 4 : 0, url: page.url }
      const users = model && catalog.filter(site => site.models?.includes(model)).map(site => site.id)
      const shader = 'scene/library/' + (shadow ? 'hardware.glsl' : surface === 'window' ? 'window.js' :
        finish === 'stainless' ? 'probe.glsl' : finish === 'painted_steel' ? 'painted-steel.glsl' : 'fabric.glsl')
      const texture = surface === 'lettering' ? 'scene/library/letters.js' : 'scene/library/noise.js'
      return { cost, users, shader, texture, site, model, file, surface, hardware: Boolean(shadow), source, item, species: flora?.[item?.species], finish, point: hit.point.toArray() }
    },
    update(camera) {
      if (preparing) return true
      camera.updateMatrixWorld()
      return tick(camera.position, renderer.domElement.height * camera.projectionMatrix.elements[5] / 2, camera)
    },
    get mounted() {
      return Object.fromEntries(catalog.map(site => [site.id, false]).concat(
        [...active].map(([site, job]) => [site.id, Boolean(job.place?.mounted)])))
    },
    get status() {
      if (failed) return { state: 'failed' }
      if (!pending || performance.now() - start < 300) return idle
      return { state: 'loading', remaining: stats.waiting }
    },
    get stats() { return { ...stats, ...cache.stats() } },
  }
}
