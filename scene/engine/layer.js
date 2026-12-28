import { retainedResource } from './pool.js'
import { projectedFinish } from '../library/porcelain/projection.js'
import * as T from 'three'
import { retention } from './pool.js'
import { advanceReveal } from './reveal.js'
import { approachDistance, releaseDistance } from './space.js'
import { finishes } from './catalog.js'
import { receiver } from '../library/light.js'
import { lettering } from '../library/letters.js'
import { poseTable } from './poses.js'
import { writeTransforms } from './instances.js'
import { assemble } from './mesh.js'
import { showShape, scaleReflection } from './shapes.js'

function detach(row) {
  for (const mesh of row.meshes ?? []) {
    mesh.material.unbind?.(mesh.userData.inputs)
    mesh.userData.retire?.()
    mesh.removeFromParent()
    mesh.dispose?.()
  }
  row.meshes = null
  row.step = 0
}

function request(row, pool, priority) {
  row.entry = pool.want(row.page, priority)
  const asset = row.page.pattern ?? row.page.ink
  if (asset) row.asset = pool.want(asset, priority, row.page.tier)
}

function skip(row) {
  row.entry = null
  if (row.meshes) detach(row)
}

export function refine(pool, budget) {
  if (budget.cost > budget.extra) budget.rows.sort((a, b) => a.covered - b.covered || a.depth - b.depth)
  for (const row of budget.rows) {
    if (row.cost > budget.extra) {
      skip(row)
      continue
    }
    budget.extra -= row.cost
    request(row, pool, row.page.tier * 10000 + row.depth)
  }
}

export function layer(parent, site, manifest, tools, atlas, survey, entry) {
  const { renderer, night, compact, toSun, grain } = tools
  const { floor, frame, box, hold = 1 } = site
  const group = new T.Group()
  group.name = site.id
  group.matrixAutoUpdate = false
  group.matrix.copy(site.frame)
  const turn = new T.Matrix4().makeRotationY(site.heading)
  const { fixtures, extent } = manifest
  const lamps = site.lampHeights ? { ...fixtures, low: site.lampHeights[0], high: site.lampHeights[1] } : fixtures
  const localLight = Boolean(manifest.lettering.length || manifest.pages.some(page => !page.attributes))
  const light = localLight && receiver({ renderer, toSun, night, turn, floor, extent, shadowArea: site.shadowArea, grain, fixtures: lamps, atlas, depth: tools.depth })
  if (light) Object.assign(light.uniforms, tools.survey, {
    surveyMargin: { value: borderWidth(site) },
    surveyBounds: { value: new T.Vector4().fromArray(site.surround ?? [0, 0, 0, 0]) },
  })
  const labels = []
  const models = manifest.groups
  const poses = poseTable(models, manifest.flora)
  if (light) light.uniforms.poses = { value: poses }
  const { materials } = tools
  const projector = manifest.pages.find(page => page.projector)?.projector
  const finish = projector && retainedResource(entry, manifest, () =>
    projectedFinish(manifest.pages, projector, frame, tools))
  const pages = manifest.pages.map(page => ({
    page, covered: false, bounds: new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3)),
  }))
  const variants = new Map()
  for (const row of pages) {
    const group = row.page.variant
    if (!group) continue
    if (!variants.has(group)) variants.set(group, [])
    variants.get(group).push(row)
  }
  for (const rows of variants.values()) rows.sort((a, b) => (a.page.range || Infinity) - (b.page.range || Infinity))
  const printing = manifest.imprints && tools.imprints.job(site, manifest.imprints)
  const lighting = new Map()
  for (const row of pages) {
    const { model, lighting: profile } = row.page
    if (!profile) continue
    if (!lighting.has(model)) {
      const { shading, release } = tools.projections.acquire(site.heading, profile, manifest.pages.filter(p => p.model === model))
      lighting.set(model, { shading, release, inputs: { ...light.uniforms, ...shading.uniforms }, rows: [] })
    }
    if (row.page.role !== 'shell' && row.page.role !== 'proxy') lighting.get(model).rows.push(row)
  }
  const eye = new T.Vector3()
  const casters = [], solids = [], shadows = []
  const frustum = new T.Frustum(), clip = new T.Matrix4()
  const layers = new Map()
  for (const row of pages) {
    const { model, error, role, layer } = row.page
    if (!model || (!error && role !== 'shell')) continue
    const id = model + ':' + layer
    if (!layers.has(id)) layers.set(id, [])
    layers.get(id).push(row)
  }
  for (const rows of layers.values()) rows.sort((a, b) => (a.page.error || Infinity) - (b.page.error || Infinity))
  let release, removeFloors
  const reveal = {}
  let mounted = false, changed = false, fading = false, opacity

  let density, view
  function track(position, pixels, camera) {
    view = camera && frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(site.frame))
    density = pixels * hold
    eye.copy(position).applyMatrix4(site.inverse)
  }

  function available(row) {
    return row.entry?.value && !row.entry.blocked && (!row.asset || row.asset.value && !row.asset.blocked)
  }

  function select(pool, position, pixels, camera, budget) {
    track(position, pixels, camera)
    printing?.select(pool, budget.distance)
    for (const row of pages) {
      const { page } = row
      if (!page.tier) {
        request(row, pool, budget.distance)
        continue
      }
      const model = models.get(page.model)
      const local = (model?.bounds ?? row.bounds).distanceToPoint(eye)
      const depth = page.range && page.cast && !model ? Math.max(budget.distance, local) : local
      const reach = page.range ? page.range * Math.min(3, pixels * 1.2 / renderer.domElement.height) * (page.ink || page.fixedRange ? 1 : hold) :
        page.error * density * (model ? model.scale / page.size : 1)
      const projected = reach / Math.max(.05, depth)
      const cost = model?.cells.length ?? 1
      if (projected < (row.meshes ? retention : 1)) {
        skip(row)
        continue
      }
      row.reach = reach
      row.depth = depth
      row.cost = cost
      budget.cost += cost
      budget.rows.push(row)
    }
    for (const rows of variants.values()) {
      let covered = false
      for (const row of rows) {
        row.covered = covered
        if (row.meshes && row.reach * retention >= row.depth && row.opacity === 1) covered = true
      }
    }
  }

  function attach(row, cast) {
    const { page, entry } = row
    const instances = page.model ? models.get(page.model).cells.values() : [null]
    const key = page.lighting ? 'instance/hardware' : page.model ? 'instance/' + page.surface : page.surface
    row.meshes = []
    for (const items of instances) {
      const material = finish && page.circuit != null ? finish.bind(page, materials[key]) : materials[key]
      const mesh = assemble(page, entry.value, material, items, row.asset?.value)
      mesh.userData.inputs = lighting.get(page.model)?.inputs ?? light?.uniforms
      mesh.userData.source = { page, site: site.id, tile: site.key, model: page.model, file: page.file, surface: page.surface, sources: page.sources,
        error: page.error, role: page.role, layer: page.layer, shadow: lighting.get(page.model)?.shading.uniforms.hasProjection,
        ends: page.ends, flora: manifest.flora, finishes }
      if (page.reflect === 'scaled') scaleReflection(mesh, parent.userData.registerMirror, site.frame)
      row.meshes.push(mesh)
      if (!page.attributes && cast && page.surface !== 'paint' && page.surface !== 'window') {
        let caster = mesh
        if (page.model) {
          caster = new T.InstancedMesh(entry.value, light.depth, items.length)
          writeTransforms(items, page.size, caster.instanceMatrix.array)
          caster.boundingSphere = mesh.boundingSphere
          shadows.push(caster)
        }
        caster.layers.set(1)
        if (page.model) caster.matrixWorld.copy(site.frame)
        casters.push(caster)
        if (!['foliage', 'plant', 'stems'].includes(page.surface)) solids.push(caster)
      }
      group.add(mesh)
    }
    changed = true
  }

  function* build() {
    const patch = yield* tools.ground.prepare(site, survey?.grade)
    while (light && light.sortLamps()) yield
    yield* lettering(manifest.lettering, ({ shape, map, sources, ends }) => {
      const mesh = new T.Mesh(shape, materials.glyphs)
      mesh.userData.inputs = { ...light.uniforms, map: { value: map } }
      mesh.layers.set(1)
      mesh.userData.source = { site: site.id, tile: site.key, surface: 'lettering', sources, ends, finishes }
      labels.push(mesh)
      group.add(mesh)
      renderer.initTexture(map)
    })
    const required = new Set(pages.filter(row => !row.page.tier))
    while (required.size) {
      for (const row of required) {
        if (!available(row)) continue
        attach(row, true)
        required.delete(row)
        yield
      }
      if (required.size) yield [...required].some(available)
    }
    release = tools.ground.mount(site, patch)
    if (manifest.walks) removeFloors = tools.walkways.mount(manifest.walks, site)
    parent.add(group)
    group.updateMatrixWorld(true)
    finish?.project(group)
    mounted = true
    changed = false
  }

  const builder = build()
  function advance(work, distance, settled, coverage = 1) {
    let count = 0
    function step() {
      return (work.opening || count < 4) && work.begin()
    }
    while (!mounted && step()) {
      count++
      if (builder.next().value === false) {
        work.steps--
        return true
      }
    }
    if (!mounted) return
    if (!settled) for (const row of pages) {
      if (row.meshes && !available(row)) detach(row)
      if (!row.meshes && available(row) && step()) {
        count++
        attach(row, false)
      }
    }
    if (changed) {
      for (const { rows, shading } of lighting.values()) {
        if (rows.every(row => row.meshes && row.entry?.value)) shading.project(rows.map(row => row.entry.value), light)
      }
      group.updateMatrixWorld(true)
    }
    const printed = !printing || printing.update(work)
    if (light) light.contact(eye)
    fading = advanceReveal(reveal, work.preparing)
    const strength = Math.min(reveal.opacity, coverage, 1 - T.MathUtils.smoothstep(distance / hold, approachDistance, releaseDistance))
    if (strength !== opacity) {
      opacity = strength
      release?.show?.(opacity)
      removeFloors?.show?.(opacity)
      for (const mesh of labels) mesh.userData.opacity = opacity
    }
    for (const row of pages) {
      if (!row.meshes) continue
      if (row.page.reflect === 'scaled') for (const mesh of row.meshes)
        mesh.userData.filterReflection(eye, density / hold, renderer.domElement.height)
      let amount = opacity
      if (row.page.tier && !row.page.model) {
        if (advanceReveal(row, work.preparing)) fading = true
        const projected = row.reach / Math.max(.05, row.bounds.distanceToPoint(eye))
        amount = Math.min(amount, row.opacity, T.MathUtils.smoothstep(projected, retention, 1))
      }
      if (row.page.visibleRange) {
        const reach = row.page.visibleRange * Math.min(3, density / hold * 1.2 / renderer.domElement.height)
        amount = Math.min(amount, T.MathUtils.smoothstep(reach / Math.max(.05, row.bounds.distanceToPoint(eye)), retention, 1))
      }
      if (row.page.attributes && !row.page.reflect && !row.page.motion && view && !view.intersectsBox(row.bounds)) amount = 0
      if (row.page.variant) row.amount = amount
      else for (const mesh of row.meshes) {
        if (row.page.attributes) mesh.visible = amount > 0
        showShape(mesh, amount)
      }
    }
    for (const rows of variants.values()) {
      let covered = 0
      for (const row of rows) {
        if (!row.meshes) continue
        for (const mesh of row.meshes) {
          showShape(mesh, row.amount, covered)
          mesh.visible = row.amount > covered
        }
        covered = Math.max(covered, row.amount)
      }
    }
    const frame = { blend: !work.preparing }
    for (const rows of layers.values()) {
      let finer
      for (const { meshes } of rows) {
        if (!meshes) continue
        for (let i = 0; i < meshes.length; i++) {
          const near = finer?.[i].userData.active
          meshes[i].userData.filter(eye, density, view, near, frame)
        }
        finer = meshes
      }
    }
    if (frame.pending) fading = true
    changed = false
    return printed && !fading && (settled || pages.every(row => !available(row) || row.meshes))
  }

  function dispose() {
    removeFloors?.()
    release?.()
    group.removeFromParent()
    for (const row of pages) detach(row)
    for (const shadow of shadows) shadow.dispose()
    for (const mesh of labels) {
      mesh.geometry.dispose()
      mesh.material.unbind(mesh.userData.inputs)
      mesh.userData.inputs.map.value.dispose()
    }
    for (const { release } of lighting.values()) release()
    poses?.dispose()
    if (light) light.dispose()
  }

  const halo = box.clone().expandByScalar(32)
  return { select, track, advance, dispose, group, floor, light, casters, solids, frame, box, halo, key: site.key,
    get shadowBytes() { return (light?.bytes ?? 0) + (finish?.bytes ?? 0) },
    get mounted() { return mounted },
    get opacity() { return opacity },
    get fading() { return fading },
  }
}

function borderWidth({ coverage, surround }) {
  if (!surround || !coverage) return 148
  const [x, z, u, v] = coverage
  return Math.max(2, Math.min(x - surround[0], z - surround[1], surround[2] - u, surround[3] - v))
}
