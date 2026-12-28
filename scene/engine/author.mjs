import { patterns } from './patterns.mjs'
import { signWriter } from './signs.mjs'
import { sections } from '../library/sections.mjs'
import { primitive } from './primitives.mjs'
import { plots } from './plots.mjs'
import { walkSurface } from './ownership.mjs'
import { placementSource } from './trace.mjs'
import { ShapeUtils, Vector2 } from 'three'
import { mason } from '../library/mason.js'
import { species } from '../library/species.mjs'

export function author(recipe, { origin = [0, 0], heading = 0 } = {}) {
  const { model, packets } = patterns()
  const print = signWriter(recipe.local)
  const marks = [], primitives = [], decks = []
  const placements = [], fixtures = [], lettering = [], parts = []
  const flora = {}
  const rooms = [], walks = [], claims = []
  const emitters = [], rowLights = [], imprints = [], trees = [], blocks = []
  const shapes = { triangulate: path => ShapeUtils.triangulateShape(path.map(p => new Vector2(...p)), []) }
  function group(surface, ...builders) {
    const file = typeof builders[0] === 'string' ? builders.shift() : ''
    for (const build of builders) {
      const source = file ? file + ' · ' + build.name : build.name
      const trace = () => placementSource(source)
      const make = mason(trace)
      const landscape = plots(marks, trace)
      const light = {
        row(at) {
          if (at.length !== 3 || !at.every(Number.isFinite)) throw Error('Invalid lamp at ' + trace())
          rowLights.push(at)
        },
        lamp(...entry) {
          emitters.push({ entry, source: trace() })
          fixtures.push(entry)
        },
        room: bounds => rooms.push(bounds),
      }
      const letters = { write: (...args) => lettering.push({ source: trace(), args }) }
      function place(model, at, height, seed = 0, width = 1, { yaw } = {}) {
        if (at.length !== 3 || !(height > 0 && width > 0) ||
          ![...at, height, seed, width, yaw ?? 0].every(Number.isFinite)) throw Error('Invalid placement in ' + source)
        const item = { model, at, height, seed, width, yaw, source: trace() }
        placements.push(item)
        return item
      }
      make.model = model
      make.block = (path, base, top, floors, tint, kind = 0, raised = false, { shadowOnly = false, survey = false } = {}) => {
        if (path.length < 3 || !path.every(p => p.length === 2 && p.every(Number.isFinite)) ||
            ![base, top, floors, tint, kind].every(Number.isFinite) || top <= base ||
            !Number.isInteger(kind) || kind < 0 || kind > 13 || !Number.isInteger(tint) || tint < 0 || tint > 0xffffff)
          throw Error('Invalid building at ' + trace())
        blocks.push({ path, base, top, floors, tint, kind, raised, shadowOnly, survey, source: trace() })
      }
      make.tree = (at, tree) => {
        if (at.length !== 3 || !at.every(Number.isFinite) || !Number.isInteger(tree.seed) || !tree.form || !tree.data)
          throw Error('Invalid surveyed tree in ' + trace())
        trees.push({ ...tree, at, source: trace() })
      }
      make.imprint = (at, shape, surface, data) => {
        if (at.length !== 3 || !at.every(Number.isFinite) || !surface)
          throw Error('Invalid surface imprint in ' + trace())
        imprints.push({ at, pattern: model(shape).pattern, surface, data })
      }
      make.geometry = (style, data, index) => primitives.push(primitive(style, data, index, trace()))
      make.sections = options => sections(make.geometry, origin, heading, options, landscape.span)
      make.reserveGround = bounds => claims.push(bounds)
      make.floor = (...args) => walks.push(walkSurface(...args))
      make.deck = (rows, { solid = false, above, walkOnly = false, clip } = {}) => {
        const valid = p => p.length === 3 && p.every(Number.isFinite)
        if (rows.length < 2 || !rows.every(row => row.length === 2 && row.every(valid)))
          throw Error('Invalid deck in ' + trace())
        if (typeof solid !== 'boolean' || above !== undefined && (!Number.isFinite(above) || solid))
          throw Error('Invalid deck threshold in ' + trace())
        if (typeof walkOnly !== 'boolean' || walkOnly && (solid || above !== undefined))
          throw Error('Invalid walking deck in ' + trace())
        if (clip !== undefined && (!Array.isArray(clip) || clip.length !== 4 || !clip.every(Number.isFinite) ||
            clip[0] >= clip[2] || clip[1] >= clip[3])) throw Error('Invalid deck clip in ' + trace())
        if (!clip && !walkOnly && !solid && above === undefined) {
          decks.push(rows)
          return
        }
        const deck = { rows }
        if (walkOnly) deck.walkOnly = true
        if (solid || above !== undefined) Object.assign(deck, { solid, above })
        if (clip) deck.clip = clip
        decks.push(deck)
      }
      make.place = place
      make.plant = (id, at, height, seed, { width, yaw, observation } = {}) => {
        if (!Object.hasOwn(species, id)) throw Error('Unknown species ' + id)
        if (observation && (!observation.credit || !/^https:\/\//.test(observation.url))) throw Error('Missing observation source')
        const account = flora[id] = species[id]
        const item = place(account.model, at, height, seed, width, { yaw })
        item.species = id
        item.observation = observation
        item.disk = account.disk
      }
      const steps = build({ make, light, letters, signs: print.signs(make.geometry), landscape, local: recipe.local }, shapes)
      if (steps?.next) while (!steps.next().done) {}
      parts.push({ surface, source, ...make.finish() })
    }
  }
  recipe(group)
  print.finish()
  return { packets, fixtures, emitters, rowLights, imprints, trees, blocks, lettering, parts, primitives, decks, marks, placements, flora, rooms, walks, claims }
}
