import { ShapeUtils, Vector2 } from 'three'
import { mason } from '../library/mason.js'

export function author(recipe) {
  const placements = [], fixtures = [], lettering = [], parts = []
  const light = { lamp: (...args) => fixtures.push(args) }
  const letters = { write: (...args) => lettering.push(args) }
  const shapes = { triangulate: path => ShapeUtils.triangulateShape(path.map(p => new Vector2(...p)), []) }
  function group(surface, ...builders) {
    for (const build of builders) {
      const make = mason()
      make.place = (model, at, height, seed = 0, width = 1, identity = {}) => {
        if (!(height > 0 && width > 0) || ![...at, height, seed, width].every(Number.isFinite))
          throw Error('Invalid placement in ' + build.name)
        placements.push({ model, at, height, seed, width, source: build.name, ...identity })
      }
      const steps = build({ make, light, letters }, shapes)
      if (steps?.next) while (!steps.next().done) {}
      parts.push({ surface, source: build.name, ...make.finish() })
    }
  }
  recipe(group)
  return { fixtures, lettering, parts, placements }
}
