import { publish } from '../../scene/engine/world.mjs'

export function scenario(sources) {
  const packets = new Map()
  const result = publish((key, body) => packets.set(key, body), sources)
  return { ...result, packets }
}
