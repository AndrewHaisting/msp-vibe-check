import { MathUtils } from 'three'
import { partCount } from '../footprint.js'

function branchCount(ends, size) {
  const t = MathUtils.clamp(37 * size + 1.86, 0, ends.length - 1)
  const k = Math.floor(t)
  return Math.round(MathUtils.lerp(ends[k], ends[Math.ceil(t)], t - k))
}

export function mirrorDetail(scene) {
  const instances = new Set(),
    profiles = new Set(),
    stands = []
  scene.userData.coarseWater = (eye, density) => {
    for (const item of profiles) {
      item.previous = item.obj.geometry
      if (!item.focus || item.sphere.distanceToPoint(eye) > item.focus * density) item.obj.geometry = item.proxy
    }
    for (const item of stands) item.geometry.drawRange.count = item.limit
    for (const item of instances) {
      const { obj, sphere, ends, widths } = item
      item.count = obj.count
      if (!obj.visible || !obj.count) continue
      const size = Math.max(0, sphere.distanceToPoint(eye)) / density
      if (ends) obj.count = Math.min(obj.count, branchCount(ends, size))
      else if (widths) obj.count = Math.min(obj.count, partCount(widths, size * 0.87 + 0.019))
      else obj.count = Math.round(obj.count * (0.91 - 0.44 * MathUtils.smoothstep(size, 0.03, 0.47)))
    }
  }
  scene.userData.restoreDetail = () => {
    for (const item of profiles) item.obj.geometry = item.previous
    for (const item of stands) item.geometry.drawRange.count = item.count
    for (const item of instances) item.obj.count = item.count
  }
  return (obj, sphere, widths) => {
    const { geometry } = obj
    const { mirror, mirrorRange } = geometry.userData
    const profile = mirror && { obj, proxy: mirror, previous: geometry, sphere, focus: geometry.userData.mirrorFocus }
    if (profile) profiles.add(profile)
    if (mirrorRange) stands.push({ geometry, count: geometry.drawRange.count, limit: mirrorRange })
    const { branchEnds: ends, sprays } = obj.userData
    if (ends || sprays || widths) {
      const row = { obj, sphere, ends, widths, count: obj.count }
      instances.add(row)
      return () => {
        instances.delete(row)
        if (profile) profiles.delete(profile)
      }
    }
    if (profile) return () => profiles.delete(profile)
  }
}
