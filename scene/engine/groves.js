import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { barkMaterial, coating, leafMaterials, reflectedCrowns, spray } from '../library/leaves.js'
import { sprig } from '../library/sprig.js'
import { pathTree } from '../library/path-tree.js'
import { fadeMaterial } from './reveal.js'
import { showShape } from './shapes.js'

function lightAt(lamps, { elements: m }) {
  for (const [x, y, z] of lamps) {
    const dx = m[12] - x
    if (Math.abs(dx) > 7) continue
    const r = dx * dx + (m[14] - z) ** 2 + (m[13] - y) ** 2
    if (r < 49) return 2.1 / (4 + r) * (1 - r / 49)
  }
  return 0
}

function group(list, key) {
  const groups = new Map()
  for (const item of list) {
    const id = key(item)
    if (!groups.has(id)) groups.set(id, [])
    groups.get(id).push(item)
  }
  return groups
}

function foliage(tiles) {
  const trees = tiles.flatMap(tile => (tile.trees ?? []).map(tree => ({ ...tree, tile })))
  trees.sort((a, b) => a.seed - b.seed)
  const lamps = tiles.flatMap(tile => tile.rowLights ?? []).sort(([a], [b]) => a - b)
  const stands = new Map()
  for (const tree of trees) {
    const { section } = tree
    const growth = pathTree(tree)
    Object.assign(tree, growth)
    if (!stands.has(section)) stands.set(section, [])
    const leaves = stands.get(section)
    tree.tips = []
    tree.mirror = []
    for (const item of tree.leaves) {
      item.light = lightAt(lamps, item.matrix)
      if (item.individual) tree.tips.push(item)
      if (leaves.length % 19 === 0) tree.mirror.push(item)
      leaves.push(item)
    }
  }
  return { stands, trees }
}

const faces = geometry => (geometry.index ?? geometry.attributes.position).count / 3

function describe(tile, rows, field, surface, mesh, range, number) {
  const shape = mesh.geometry
  const owners = [], sources = [], ends = []
  const instance = mesh.isInstancedMesh ? field : undefined
  let end = 0
  for (const tree of rows) {
    const size = instance ? tree[field].length : faces(tree[field])
    if (!size) continue
    end += size
    if (sources.at(-1) !== tree.source || owners.at(-1) !== tree.owner) {
      sources.push(tree.source)
      owners.push(tree.owner)
    }
    ends[sources.length - 1] = end
  }
  const bounds = instance ? mesh : shape
  bounds.computeBoundingBox()
  bounds.boundingSphere = bounds.boundingBox.getBoundingSphere(new T.Sphere())
  const columns = [mesh.instanceMatrix, mesh.instanceColor, shape.index, ...Object.values(shape.attributes)]
  const memory = columns.reduce((sum, attr) => sum + (attr?.array.byteLength ?? 0), 0)
  const triangles = instance ? faces(shape) * end : end
  const texture = surface === 'sprig' ? 'blades' : surface === 'spray' ? 'sprays' : 'bark'
  const page = { instance, attributes: true, owners, sources, ends, memory, triangles, surface,
    url: tile.key + '/tree/' + number, tier: range < Infinity ? 1 : 0, range,
    shader: 'scene/library/leaves.js', texture: 'scene/assets/' + texture + '.webp' }
  mesh.userData.source = { page, tile: tile.key, site: owners[0], surface }
  mesh.layers.set(1)
  mesh.receiveShadow = mesh.material.isMeshStandardMaterial ?? false
  const fade = new T.InstancedBufferAttribute(new Float32Array([0, 1]), 2, false, instance ? end : 1)
  shape.setAttribute('tileOpacity', fade.setUsage(T.DynamicDrawUsage))
  return bounds.boundingBox
}

function instances(shape, items, material, poses) {
  const mesh = new T.InstancedMesh(shape, material, poses ? 0 : items.length)
  if (poses) {
    mesh.instanceMatrix = poses.instanceMatrix
    mesh.instanceColor = poses.instanceColor
    mesh.count = poses.count
    for (const key of ['cell', 'lamplight']) {
      const attr = poses.geometry.attributes[key]
      if (attr) shape.setAttribute(key, attr)
    }
  } else {
    items.forEach(({ matrix, pigment }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, pigment)
    })
    if (items[0].light !== undefined) {
      shape.setAttribute('lamplight', new T.InstancedBufferAttribute(Float32Array.from(items, leaf => leaf.light), 1))
      if (!shape.attributes.tone) {
        const cells = new Float32Array(items.length * 2)
        items.forEach(({ tile }, i) => {
          cells[i * 2] = tile % 4
          cells[i * 2 + 1] = tile >> 2
        })
        shape.setAttribute('cell', new T.InstancedBufferAttribute(cells, 2))
      }
    }
  }
  return mesh
}

function resident(parent, tile, trees, stands, materials, shadow, night) {
  const root = new T.Group()
  root.name = 'trees/' + tile.key
  const levels = [], meshes = [], buffers = new Set()
  let shadows = 0, memory = 0
  function collect(mesh) {
    const shape = mesh.geometry
    for (const column of [shape.index, ...Object.values(shape.attributes), mesh.instanceMatrix, mesh.instanceColor]) {
      if (!column || buffers.has(column)) continue
      buffers.add(column)
      memory += column.array.byteLength
    }
    if (!mesh.parent) root.add(mesh)
  }
  function record(rows, field, name, range, near, far, distant = field) {
    const box = describe(tile, rows, field, name, near, range, meshes.length)
    meshes.push(near)
    collect(near)
    if (far) {
      describe(tile, rows, distant, name, far, Infinity, meshes.length)
      meshes.push(far)
      collect(far)
    }
    levels.push({ box, range, near, far })
    const original = range < 56 ? far : near
    if (!original) return
    const caster = original.isInstancedMesh ?
      instances(original.geometry, null, original.material, original) : new T.Mesh(original.geometry, original.material)
    caster.layers.set(3)
    if (name === 'spray') {
      caster.userData.walkCanopy = stands.get(rows[0].section)[0].matrix.elements[12] > 80
      caster.customDepthMaterial = shadow
    }
    caster.castShadow = !caster.userData.walkCanopy
    shadows += original.userData.source.page.triangles
    root.add(caster)
  }
  function cards(rows, field, name, range, shape, simple) {
    const items = rows.flatMap(tree => tree[field])
    if (!items.length) return
    const near = instances(shape(), items, materials[name])
    const far = simple && instances(simple(), items, materials[name], near)
    record(rows, field, name, range, near, far)
  }
  const limb = (top, sides) => () => new T.CylinderGeometry(top, 1, 1, sides, 1, true)
  for (const [index, rows] of group(trees, tree => tree.section)) {
    cards(rows, 'taper', 'branch', 32, limb(.83, 8), limb(.76, 3))
    cards(rows, 'shoot', 'branch', 18, limb(.42, 3))
    cards(rows, 'twig', 'branch', 49, limb(.66, 4))
    cards(rows, 'leaves', 'spray', 82, () => spray(2), () => spray(1))
    cards(rows, 'tips', 'sprig', 18, () => sprig(stands.get(index).find(item => item.individual).tile & 3))
  }
  for (const rows of group(trees, tree => Math.floor(tree.origin[0] / 5500)).values()) {
    const stem = key => new T.Mesh(mergeGeometries(rows.map(row => row[key])), materials.treeBark)
    record(rows, 'fine', 'treeBark', 37, stem('fine'), stem('coarse'), 'coarse')
  }
  cards(trees, 'rock', 'pocket', 57, () => new T.DodecahedronGeometry(1, 0))
  const mirror = reflectedCrowns(root, [trees.flatMap(tree => tree.mirror)], night, 1)
  collect(mirror)
  parent.add(root)
  root.updateMatrixWorld(true)
  return { key: tile.key, levels, meshes, mirror, memory, shadows }
}

export function treeCover(parent, tiles, { atlas, bark, blades }, time, night) {
  const { stands, trees } = foliage(tiles)
  if (!trees.length) return
  const { material, detailed, shadow } = leafMaterials(stands, atlas, blades, time, night, true)
  const pocket = new T.MeshStandardMaterial({ color: 0x928879, map: bark, roughness: .97 })
  pocket.userData.dappled = true
  const materials = {
    branch: fadeMaterial(barkMaterial(bark, time, night)),
    treeBark: fadeMaterial(coating(bark, time)), pocket: fadeMaterial(pocket), spray: material, sprig: detailed,
  }
  const active = new Map()
  for (const [tile, rows] of group(trees, tree => tree.tile))
    active.set(tile.key, resident(parent, tile, rows, stands, materials, shadow, night))
  const values = [...active.values()]
  const memory = values.reduce((n, row) => n + row.memory, material.uniforms.shade.value.image.data.byteLength)
  const shadows = values.reduce((n, row) => n + row.shadows, 0)
  function relight(tiles) {
    const lamps = tiles.flatMap(tile => tile.rowLights ?? []).sort(([a], [b]) => a - b)
    const pose = new T.Matrix4()
    for (const row of values) for (const { near } of row.levels) {
      const buffer = near.geometry.attributes.lamplight
      if (!buffer) continue
      for (let i = 0; i < near.count; i++) {
        near.getMatrixAt(i, pose)
        buffer.setX(i, lightAt(lamps, pose))
      }
      buffer.needsUpdate = true
    }
  }
  function select(eye, scale) {
    let draws = 0
    for (const row of values) {
      draws++
      for (const { box, range, near, far } of row.levels) {
        const amount = 1 - T.MathUtils.smoothstep(box.distanceToPoint(eye) / scale / range, 1, 1.16)
        near.visible = amount > 0
        if (near.visible) {
          showShape(near, amount)
          draws++
        }
        if (!far) continue
        far.visible = amount < 1
        if (far.visible) {
          showShape(far, 1, amount)
          draws++
        }
      }
    }
    return { draws, shadows, memory }
  }
  function inspect(ray, hits) {
    for (const row of values) for (const mesh of row.meshes) if (mesh.visible) mesh.raycast(ray, hits)
  }
  return { active, materials, memory, relight, select, inspect }
}
