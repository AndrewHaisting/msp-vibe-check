import { CRAFTED } from '../library/finishes.js'

export function workshop(crafts) {
  return function frame({ origin = [0, 0, 0], turn = [1, 0, 0, 0, 1, 0, 0, 0, 1] } = {}) {
    const number = crafts.length, known = new Map()
    const group = { origin, turn, helpers: [], finishes: [], textures: {} }
    crafts.push(group)
    return function craft({ helpers = [], textures = {}, ...finish }) {
      const key = JSON.stringify(finish)
      if (!known.has(key)) {
        known.set(key, group.finishes.length)
        group.finishes.push(finish)
      }
      for (const helper of helpers) if (!group.helpers.includes(helper)) group.helpers.push(helper)
      Object.assign(group.textures, textures)
      return { finish: CRAFTED + number, seed: known.get(key) }
    }
  }
}

export function renumber(traits, stride, offset) {
  if (offset) for (let i = 8; i < traits.length; i += stride) if (traits[i] >= CRAFTED) traits[i] += offset
}
