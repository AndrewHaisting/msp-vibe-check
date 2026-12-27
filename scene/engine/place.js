import * as T from 'three'
import { partLight } from '../library/part-light.js'
import { fabric, letteringMaterial, surfaces } from '../library/fabric.js'
import { blockLight } from '../library/light.js'
import { lettering } from '../library/letters.js'
import { poseTable } from './poses.js'
import { writeTransforms } from './instances.js'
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
  const { fixtures, rooms, reflections, floors } = manifest
  const light = blockLight({ renderer, toSun, night, turn, compact, floor, extent, grain, fixtures, rooms, reflections, floors })
  Object.assign(light.uniforms, tools.survey, {
    surveyBounds: { value: new T.Vector4().fromArray(site.surround ?? [0, 0, 0, 0]) },
  })
  const labels = []
  const materials = surfaces(light)
  const models = manifest.groups
  const pages = manifest.pages.map(page => ({
    page, bounds: new T.Box3(new T.Vector3().fromArray(page.bounds), new T.Vector3().fromArray(page.bounds, 3)),
  }))
  const lighting = new Map()
  for (const row of pages) {
    const { model, lighting: profile } = row.page
    if (!profile) continue
    if (!lighting.has(model)) {
      const shading = partLight(light, profile, renderer, compact)
      const poses = poseTable(models.get(model).cells, row.page.size)
      shading.uniforms.poses = { value: poses }
      lighting.set(model, { shading, poses, rows: [] })
      materials[model] = fabric(light, { hardware: shading.uniforms })
    }
    if (row.page.role !== 'shell' && row.page.role !== 'proxy') lighting.get(model).rows.push(row)
  }
  const eye = new T.Vector3()
  const casters = [], shadows = []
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
  let mounted = false, changed = false

  function detach(row) {
    for (const mesh of row.meshes ?? []) {
      mesh.removeFromParent()
      mesh.dispose?.()
    }
    row.meshes = null
  }

  let density, view
  function select(pool, position, pixels, camera) {
    view = camera && frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(site.frame))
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
        error: page.error, role: page.role, layer: page.layer, shadow: lighting.get(page.model)?.shading.uniforms.hasProjection,
        ends: page.ends, flora: manifest.flora, finishes: manifest.finishes }
      row.meshes.push(mesh)
      if (cast && page.surface !== 'paint' && page.surface !== 'window') {
        let caster = mesh
        if (page.lighting) {
          caster = new T.InstancedMesh(entry.value, light.depth, items.length)
          writeTransforms(items, page.size, caster.instanceMatrix.array)
          caster.boundingSphere = mesh.boundingSphere
          shadows.push(caster)
        }
        light.cast(caster, page.surface !== 'foliage' && page.surface !== 'plant')
        if (page.lighting) caster.matrixWorld.copy(site.frame)
        casters.push(caster)
      }
      group.add(mesh)
    }
    changed = true
  }

  function* build() {
    light.open()
    yield
    while (light.sortLamps()) yield
    yield* lettering(manifest.lettering, ({ shape, map, sources, ends }) => {
      const mesh = new T.Mesh(shape, letteringMaterial(light, map))
      mesh.layers.set(1)
      mesh.userData.source = { site: site.id, sources, ends, finishes: manifest.finishes }
      labels.push(mesh)
      group.add(mesh)
      renderer.initTexture(map)
    })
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
    function available() {
      return count === 0 || count < 4 && performance.now() < deadline
    }
    while (!mounted && available()) {
      count++
      if (builder.next().value === false) return true
    }
    if (!mounted) return
    for (const row of pages) {
      if (row.meshes && (!row.entry || row.entry.blocked)) detach(row)
      if (!row.meshes && row.entry?.value && !row.entry.blocked && available()) {
        count++
        attach(row, false)
      }
    }
    if (changed) {
      for (const { rows, shading } of lighting.values()) {
        if (rows.every(row => row.meshes && row.entry?.value)) shading.project(rows.map(row => row.entry.value))
      }
      group.updateMatrixWorld(true)
    }
    light.contact(eye)
    const frame = {}
    for (const rows of layers.values()) {
      let finer
      for (const { page, meshes } of rows) {
        if (!meshes) continue
        for (let i = 0; i < meshes.length; i++) {
          const near = finer?.[i].userData.active
          meshes[i].userData.filter(eye, density, page.surface === 'hardware' ? view : null, near, frame)
        }
        finer = meshes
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
    for (const mesh of labels) {
      mesh.geometry.dispose()
      mesh.material.map.dispose()
      mesh.material.dispose()
    }
    for (const material of Object.values(materials)) material.dispose()
    for (const { shading, poses } of lighting.values()) {
      shading.dispose()
      poses.dispose()
    }
    light.dispose()
  }

  return { select, advance, dispose, group, floor, light, casters, grade: manifest.grade,
    get shadowBytes() {
      let bytes = light.bytes
      for (const { shading } of lighting.values()) bytes += shading.shadowBytes
      return bytes
    },
    get mounted() { return mounted },
  }
}
