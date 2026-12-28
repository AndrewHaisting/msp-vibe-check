import * as T from 'three'
import { spatialIndex, approachDistance, releaseDistance } from './space.js'

export function parcels(sites) {
  const areas = sites.filter(site => site.surround || site.coverage).map(site => {
    const [a, b, c, d] = site.surround ?? site.coverage
    return { ...site, extent: [a, b, c - a, d - b] }
  })
  const lookup = spatialIndex(areas, 0)
  const point = new T.Vector3()
  const local = new T.Vector3()
  function inside(box) {
    return box && local.x > box[0] && local.z > box[1] && local.x < box[2] && local.z < box[3]
  }
  return (x, z) => {
    point.set(x, 0, z)
    let edge
    for (const site of lookup(point)) {
      local.copy(point).applyMatrix4(site.inverse)
      if (inside(site.coverage)) return { id: site.id, replaced: true }
      if (inside(site.surround)) edge = { id: site.id, replaced: false }
    }
    return edge
  }
}

const paving = [0x746d60, 0xa69f91, 0x777942, 0x8a725f].map(hex => new T.Color(hex))

export function apron({ coverage, pavingGrid, floor, frame, openings }, material) {
  const [x, z, u, v] = coverage
  const [w, h, data] = pavingGrid
  const codes = atob(data)
  const geometry = new T.PlaneGeometry(u - x, v - z, w - 1, h - 1)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate((u + x) / 2, 0, (v + z) / 2)
  const paint = new T.BufferAttribute(new Float32Array(w * h * 3), 3)
  const front = new T.BufferAttribute(new Float32Array(w * h * 3), 3)
  for (let i = 0; i < w * h; i++) {
    const value = codes.charCodeAt(i)
    const color = paving[value & 3]
    paint.setXYZ(i, color.r, color.g, color.b)
    front.setX(i, -3)
    geometry.attributes.position.setY(i, floor + ((value >> 2) - 32) * .2 + .045)
  }
  geometry.setAttribute('front', front)
  geometry.setAttribute('paint', paint)
  geometry.applyMatrix4(frame)
  const mesh = new T.Mesh(geometry, material)
  mesh.layers.set(1)
  mesh.userData.lower = ({ bounds: [x, z, u, v], at }, lowest = Infinity) => {
    const p = geometry.attributes.position
    const dx = (u - x) / (w - 1), dz = (v - z) / (h - 1)
    for (let i = 0; i < p.count; i++) {
      const a = i % w / (w - 1), b = Math.floor(i / w) / (h - 1)
      const px = x + (u - x) * a, pz = z + (v - z) * b
      const under = openings?.some(([left, top, right, bottom]) =>
        px + dx >= left && pz + dz >= top && px - dx <= right && pz - dz <= bottom)
      const height = at(a, b)
      p.setXYZ(i, px, (under ? Math.min(lowest, height) : height) - 1.2, pz)
    }
    p.applyMatrix4(frame)
    p.needsUpdate = true
    geometry.computeBoundingSphere()
  }
  return mesh
}

function surveyedRoof(site, group) {
  const { coverage, origin, heading, floor } = site
  if (!coverage || !group.children.length) return
  const [x, z, u, v] = coverage
  const frame = new T.Matrix4().makeRotationY(heading).setPosition(origin[0], 0, origin[1])
  const area = new T.Box3(new T.Vector3(x - 40, floor - 15, z - 40), new T.Vector3(u + 40, floor + 60, v + 40))
  area.applyMatrix4(frame)
  let detail = 0
  const margin = site.hold > 1 ? releaseDistance - approachDistance : 0
  const outer = margin ? 510 : 535
  group.userData.distance = (eye, scale) => {
    const distance = area.distanceToPoint(eye) / scale
    const start = 1 - T.MathUtils.smoothstep(distance, 455, outer)
    const stop = 1 - T.MathUtils.smoothstep(distance - margin, 455, outer)
    detail = T.MathUtils.clamp(detail, start, stop)
    return Math.round(255 * detail) / 255
  }
  group.userData.replace = amount => {
    group.visible = amount < 1
    for (const mesh of group.children) mesh.userData.opacity = 1 - amount
  }
}

export function silhouettes(scene, shadows, material, resident, context) {
  const roofsBySite = new Map()
  for (const tile of resident.tiles) for (const [id, ...roof] of tile.roofs ?? []) {
    if (!roofsBySite.has(id)) roofsBySite.set(id, [])
    roofsBySite.get(id).push({ key: tile.key, roof })
  }
  const box = new T.BoxGeometry()
  const matrix = new T.Matrix4()
  const standins = Object.create(null)
  for (const site of resident.sites) {
    const { id, pavingGrid, origin, heading, floor } = site
    const surroundings = context.get(id)
    const roofs = roofsBySite.get(id)
    if (!roofs?.length && !surroundings && !pavingGrid) continue
    const group = new T.Group()
    if (pavingGrid) group.userData.apron = site => apron(site, material)
    if (surroundings) group.add(surroundings)
    if (roofs?.length) {
      const mass = new T.InstancedMesh(box, material, roofs.length)
      mass.position.set(origin[0], 0, origin[1])
      mass.rotation.y = heading
      mass.updateMatrix()
      mass.userData.sunCaster = true
      mass.userData.fogCull = true
      const page = { surface: 'facade', instance: 'box', attributes: true, sources: [], ends: [], tiles: [], parts: [],
        shader: 'scene/library/facade.glsl', texture: 'Surveyed roof' }
      mass.userData.source = { site: id, page, surface: page.surface }
      for (const [i, { key, roof: [x, u, z, v, top, source] }] of roofs.entries()) {
        const part = { surface: page.surface, tier: 0, triangles: 12, memory: 64, url: key + '/' + id + '/roof/' + i }
        page.sources.push(source)
        page.ends.push(i + 1)
        page.tiles.push(key)
        page.parts.push(part)
        resident.add(key, id, part, mass, true)
        const bottom = floor - 4
        matrix.makeScale(u - x, top - bottom, v - z).setPosition((x + u) / 2, (top + bottom) / 2, (z + v) / 2)
        mass.setMatrixAt(i, matrix)
      }
      group.add(mass)
      shadows.instances(mass)
    }
    surveyedRoof(site, group)
    scene.add(group)
    standins[id] = group
  }
  scene.userData.standins = standins
}
