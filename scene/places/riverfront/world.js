import * as T from 'three'
import { materials } from '../../model.js'
import { bridge } from '../../bridge.js'
import { landmark } from '../../sign.js'
import { landscape } from '../../landscape.js'
import { riparianForest } from '../../trees.js'
import { woodland } from '../../river/woodland.js'
import { meadow } from '../../trails/meadow.js'
import { deposits } from '../../river/talus.js'
import { pools } from '../../river/pools.js'

const maps = ['cement', 'cementNormal', 'red', 'redNormal', 'iron', 'ironNormal', 'grass', 'chips', 'gravel', 'aggregate']

export function assembleRiverfront(renderer, signs) {
  const root = new T.Group()
  let next = 0
  const m = materials(() => Object.assign(new T.Texture(), { name: maps[next++] }))
  const texture = () => Object.assign(new T.Texture(), { name: 'foliage' })
  const structure = bridge(root, m)
  const sign = landmark(root, m, renderer)
  const empty = new Proxy({}, { get: () => ({ value: null }) })
  const shadows = { uniforms: {}, roofs: { value: null }, cast() {} }
  root.userData.sun = {}
  const land = landscape(root, m, texture, empty, shadows, { value: 0 }, signs)
  const trees = [], tufts = []
  riparianForest(tree => trees.push(tree))
  woodland(land.field, tree => trees.push(tree))
  meadow(land.field, tuft => tufts.push(tuft))
  structure.setNight(true)
  structure.update(0)
  sign(true)
  land.light(true)
  root.updateMatrixWorld(true)
  return { root, trees, tufts, stones: deposits(land.ground), pools: land.field.pools, water: pools() }
}
