import { focusShadows } from './focus.js'
import { Box3, Matrix4, Vector3 } from 'three'

export function sunlightAreas(tiles, toSun) {
  const rotation = new Matrix4().lookAt(toSun, new Vector3(), new Vector3(0, 1, 0)).transpose()
  const areas = []
  for (const { key, lit } of tiles) {
    if (!lit) continue
    const bounds = new Box3()
    for (const area of lit) {
      if (area.length === 4) {
        const center = new Vector3().fromArray(area).applyMatrix4(rotation)
        const half = area[3] * .5
        const radius = new Vector3(half, half * Math.abs(toSun.y) + 30, half)
        bounds.expandByPoint(center.clone().sub(radius))
        bounds.expandByPoint(center.add(radius))
      } else {
        const box = new Box3(new Vector3().fromArray(area), new Vector3().fromArray(area, 3))
        bounds.union(box.applyMatrix4(rotation).expandByScalar(5))
      }
    }
    const keys = [key]
    for (let i = 0; i < areas.length;) {
      const area = areas[i]
      const { min, max } = area.bounds
      if (max.x < bounds.min.x || min.x > bounds.max.x || max.y < bounds.min.y || min.y > bounds.max.y) {
        i++
        continue
      }
      keys.push(...area.keys)
      bounds.union(area.bounds)
      areas.splice(i, 1)
      i = 0
    }
    areas.push({ keys, bounds })
  }
  const lookup = new Map()
  for (const { keys, bounds } of areas) for (const key of keys) lookup.set(key, bounds)
  return lookup
}

export function broadShadows(tools, tiles) {
  const { renderer, compact, toSun } = tools
  const areas = sunlightAreas(tiles, toSun)
  const limit = Math.min(renderer.capabilities.maxTextureSize, compact ? 1536 : 3072)
  const factor = limit / 3072
  let pixels = 0
  const passes = new Map()
  for (const bounds of new Set(areas.values())) {
    const size = bounds.getSize(new Vector3())
    const width = Math.min(3072, Math.max(512, Math.ceil(size.x * .1) * 64))
    const height = Math.min(1152, Math.max(192, Math.ceil(size.y * .14) * 32))
    passes.set(bounds, { width, height, blocks: [] })
    pixels += width * height
  }
  const scale = factor * Math.min(1, Math.sqrt((16 * 1024 ** 2 / 3) / pixels))
  for (const [bounds, pass] of passes) {
    const width = Math.max(1, Math.floor(pass.width * scale))
    const height = Math.max(1, Math.floor(pass.height * scale))
    pass.shadow = focusShadows(tools, { width, height, bounds })
  }
  function update(position, blocks) {
    for (const pass of passes.values()) pass.blocks.length = 0
    for (const block of blocks) passes.get(areas.get(block.key)).blocks.push(block)
    for (const pass of passes.values()) pass.shadow.update(position, pass.blocks)
  }
  function reset() {
    for (const pass of passes.values()) pass.shadow.reset()
  }
  return {
    update, reset,
    get bytes() {
      let total = 0
      for (const pass of passes.values()) total += pass.shadow.bytes
      return total
    },
  }
}
