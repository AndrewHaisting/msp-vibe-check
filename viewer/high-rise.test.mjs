import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, MeshStandardMaterial, Scene, Vector3 } from 'three'
import { publish } from '../scene/engine/world.mjs'
import { shapeSource } from '../scene/engine/shapes.js'
import { residentTiles } from '../scene/engine/resident.js'
import { sortParts } from '../scene/footprint.js'
import { site as pinnacle } from '../scene/places/falls-and-pinnacle/recipe.mjs'
import { site as rive } from '../scene/places/la-rive/recipe.mjs'
import { site as hennepin } from '../scene/places/east-hennepin-towers/recipe.mjs'
import { site as terrace } from '../scene/places/university-terrace/recipe.mjs'
import { site as university } from '../scene/places/university-towers/recipe.mjs'
import { definePlace } from '../scene/places/define.mjs'

const towers = [pinnacle, rive, hennepin, terrace, university]

test('the same recessed panes, balcony runs and arched crowns survive a change in tile size', () => {
  for (const width of [96, 128, 192]) {
    const { tiles, sites } = publish(() => {}, towers, undefined, new Map(), width)
    assert.equal(tiles.flatMap(tile => tile.blocks ?? []).length, 14)
    const book = residentTiles(tiles, sites)
    const scene = new Scene()
    const finishes = ['towerPanel', 'towerRail', 'towerPorch', 'towerWindow', 'mortarBand']
    book.mount(scene, Object.fromEntries(finishes.map(key => [key, new MeshStandardMaterial()])))
    assert.equal(book.cost.draws, 8)
    assert.equal(book.cost.shadows, 8676)
    assert.equal(scene.children.reduce((n, mesh) => n + mesh.count, 0), 697)
    const glass = scene.children.find(mesh => mesh.userData.source.surface === 'towerWindow')
    assert.equal(glass.count, 9)
    const pose = new Matrix4(), pane = new Vector3()
    let hits = 0
    for (const mesh of scene.children) {
      const { page } = mesh.userData.source
      const map = mesh.geometry.userData.fitting = {}
      sortParts(mesh, map)
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, pose)
        const point = new Vector3().setFromMatrixPosition(pose)
        const result = shapeSource(page, { object: mesh, instanceId: i, point }, mesh.userData.source)
        assert.equal(result.tile, Math.floor(point.x / width) + ',' + Math.floor(point.z / width))
        assert.ok(result.source.startsWith('scene/places/' + result.site + '/recipe.mjs:'))
        assert.match(result.source, /\.mjs:\d+ · /)
        if (mesh === glass && Math.abs(point.x - 33.2) < .01) {
          pane.copy(point)
          assert.equal(result.site, pinnacle.id)
          hits++
        }
      }
    }
    assert.equal(hits, 1)
    assert.ok(Math.abs(pane.z + 442.2) < .0001)
  }
})

test('a rotated footprint belongs to one tile with bounds covering its walls and basement skirt', () => {
  const block = definePlace({ id: 'corner', origin: [-10, 1], heading: Math.PI / 2, floor: 7 }, {
    skin({ make }) {
      make.block([[-10, 0], [10, 0], [10, 42], [-10, 42]], 7, 25, 6, 0x887766)
    },
  })
  const { tiles, sites } = publish(() => {}, [block])
  assert.equal(tiles.length, 1)
  assert.equal(tiles[0].key, '0,0')
  assert.deepEqual(sites[0].bounds.map(Math.round), [-10, 1, -9, 32, 25, 11])
  assert.equal(tiles[0].bytes, 0)
  assert.equal(tiles[0].blocks[0].owner, 'corner')
})
