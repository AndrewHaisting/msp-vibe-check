import { instanceGroups } from './instances.js'
import * as T from 'three'
import { partLight } from '../library/part-light.js'
import { fabric, surfaces } from '../library/fabric.js'
import { blockLight } from '../library/light.js'
import { letterer } from '../library/letters.js'
import { assemble } from './mesh.js'

export function place(parent, site, manifest, tools) {
  const { renderer, night, compact, toSun, grain } = tools
  const { floor, extent } = site
  const group = new T.Group()
  group.name = site.id
  group.matrixAutoUpdate = false
  group.matrix.copy(site.frame)
  const standin = parent.userData.standins?.[site.id]
  const turn = new T.Matrix4().makeRotationY(site.heading)
  const light = blockLight({ renderer, toSun, night, turn, compact, floor, extent, grain, fixtures: manifest.fixtures })
  Object.assign(light.uniforms, tools.survey, {
    surveyBounds: { value: new T.Vector4().fromArray(site.surround ?? [0, 0, 0, 0]) },
  })
  const letters = manifest.lettering.length ? letterer() : null
  const materials = surfaces(light, letters?.map ?? null)
  const models = instanceGroups(manifest.placements)
  const pages = manifest.pages.map(page => ({
    page, bounds: new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3)),
  }))
  const lighting = new Map()
  for (const row of pages) {
    const { model, lighting: profile } = row.page
    if (!profile) continue
    if (!lighting.has(model)) {
      const shading = partLight(light, profile, renderer, compact)
      lighting.set(model, { shading, rows: [] })
      materials[model] = fabric(light, { hardware: shading.uniforms })
    }
    if (row.page.role === 'body') lighting.get(model).body = row
    if (row.page.role !== 'shell') lighting.get(model).rows.push(row)
  }
  const eye = new T.Vector3()
  const casters = [], shadows = []
  const frustum = new T.Frustum(), clip = new T.Matrix4()
  const filtered = pages.filter(row => row.page.model && (row.page.error || row.page.role === 'shell'))
  filtered.sort((a, b) => Number(a.page.role === 'shell') - Number(b.page.role === 'shell'))
  let mounted = false, glyphs, changed = false

  function detach(row) {
    for (const mesh of row.meshes ?? []) {
      mesh.removeFromParent()
      if (mesh.isInstancedMesh) mesh.dispose()
    }
    row.meshes = null
  }

  let density, view, turnIndex = 0
  function select(pool, position, pixels, camera) {
    view = camera && frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(site.frame))
    turnIndex++
    density = pixels
    eye.copy(position).applyMatrix4(site.inverse)
    for (const row of pages) {
      const { page } = row
      const model = models.get(page.model)
      const depth = (model?.bounds ?? row.bounds).distanceToPoint(eye)
      const priority = page.tier * 10000 + depth
      const projected = page.error * pixels * (model ? model.scale / page.size : 1) / Math.max(.05, depth)
      if (!page.tier || projected >= (row.meshes ? .7 : 1)) {
        row.entry = pool.want(page, priority)
      } else {
        row.entry = null
        if (row.meshes) detach(row)
      }
    }
  }

  function attach(row, cast) {
    const { page, entry } = row
    const instances = page.model ? models.get(page.model).cells.values() : [null]
    row.meshes = []
    for (const items of instances) {
      const mesh = assemble(page, entry.value, materials[page.lighting ? page.model : page.surface], items)
      mesh.userData.source = { site: site.id, model: page.model, file: page.file, sources: page.sources,
        error: page.error, role: page.role, shadow: lighting.get(page.model)?.shading.uniforms.hasProjection,
        ends: page.ends, items, flora: manifest.flora, finishes: manifest.finishes }
      row.meshes.push(mesh)
      if (cast && page.surface !== 'paint') {
        light.cast(mesh, page.surface !== 'foliage' && page.surface !== 'plant')
        if (page.role === 'shell') {
          const shadow = new T.InstancedMesh(mesh.geometry, light.depth, mesh.count)
          shadow.instanceMatrix.copy(mesh.instanceMatrix)
          shadow.boundingSphere = mesh.boundingSphere
          shadow.layers.set(1)
          shadow.matrixWorld.copy(site.frame)
          shadows.push(shadow)
          casters.push(shadow)
        } else casters.push(mesh)
      }
      group.add(mesh)
    }
    changed = true
  }

  function* build() {
    light.open()
    yield
    while (light.sortLamps()) yield
    if (manifest.lettering.length) {
      const sources = [], ends = []
      for (const { source, args } of manifest.lettering) {
        sources.push(source)
        ends.push(letters.write(...args))
      }
      glyphs = letters.finish(materials.glyphs, group)
      glyphs.userData.source = { site: site.id, sources, ends, finishes: manifest.finishes }
      renderer.initTexture(letters.map)
      yield
    }
    const required = new Set(pages.filter(row => !row.page.tier))
    while (required.size) {
      for (const row of required) {
        if (!row.entry?.value || row.entry.blocked) continue
        attach(row, true)
        required.delete(row)
        yield
      }
      if (required.size) yield [...required].some(row => row.entry?.value && !row.entry.blocked)
    }
    while (light.bake()) yield
    parent.add(group)
    group.updateMatrixWorld(true)
    if (standin) standin.visible = false
    mounted = true
    changed = false
  }

  const builder = build()
  function advance(deadline) {
    let count = 0
    while (!mounted && performance.now() < deadline && count++ < 4) {
      if (builder.next().value === false) return true
    }
    if (!mounted) return
    for (const row of pages) {
      if (row.meshes && (!row.entry || row.entry.blocked)) detach(row)
      if (!row.meshes && row.entry?.value && !row.entry.blocked && performance.now() < deadline && count++ < 4)
        attach(row, false)
    }
    if (changed) {
      for (const { rows, shading } of lighting.values()) {
        if (rows.every(row => row.meshes && row.entry?.value)) shading.project(rows.map(row => row.entry.value))
      }
      group.updateMatrixWorld(true)
    }
    for (const { page, meshes } of filtered) {
      if (!meshes) continue
      const body = page.role === 'shell' ? lighting.get(page.model).body.meshes : null
      for (let i = 0; i < meshes.length; i++) {
        const near = body?.[i]?.userData.active
        meshes[i].userData.filter(eye, density, page.surface === 'hardware' ? view : null, near, turnIndex)
      }
    }
    changed = false
    return pages.every(row => !row.entry?.value || row.entry.blocked || row.meshes)
  }

  function dispose() {
    if (standin) standin.visible = true
    group.removeFromParent()
    for (const row of pages) detach(row)
    for (const shadow of shadows) shadow.dispose()
    glyphs?.geometry.dispose()
    for (const material of Object.values(materials)) material.dispose()
    for (const { shading } of lighting.values()) shading.dispose()
    letters?.map.dispose()
    light.dispose()
  }

  return { select, advance, dispose, group, floor, light, casters,
    get shadowBytes() {
      let bytes = light.bytes
      for (const { shading } of lighting.values()) bytes += shading.shadowBytes
      return bytes
    },
    get mounted() { return mounted },
  }
}
