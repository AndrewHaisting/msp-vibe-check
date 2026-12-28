import * as T from 'three'
import { localShadow } from './shade.js'
import { socketShade } from './contacts.js'
import { sheetTexture } from './sheets.js'
import { spillMap } from './spill.js'
import { globeHeight, lightColors } from './bulbs.js'

const colors = {
  mintNeon: [.016, .58, .275],
  ivoryNeon: [.56, .41, .148],
  redNeon: [.64, .009, .003],
}

export function illumination(pages, profile, frame, sun) {
  const outer = spillMap(), inner = spillMap()
  const { tilt } = profile
  const facing = new T.Quaternion().setFromRotationMatrix(frame)
  facing.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), tilt))
  const toward = sun.clone().applyQuaternion(facing.invert())
  let mask
  for (const { form, surface, circuit } of pages) {
    if (!form) continue
    const light = circuit ? inner : outer
    if (form.lamps) {
      const tint = lightColors()
      for (const [x, y] of form.lamps) light.dot(x, y, tint())
      mask = socketShade(toward, form.lamps, globeHeight)
    }
    if (!colors[surface]) continue
    for (const [path] of form.runs) light.strip(path, colors[surface])
  }
  return { mask, sheet: sheetTexture(tilt), spill: [outer.finish(), inner.finish()] }
}

export function projectedFinish(pages, profile, frame, { renderer, toSun }) {
  const shadow = localShadow(renderer, frame, toSun, profile)
  const cache = new Map()
  let maps
  function bind(page, source) {
    if (!source.userData.enamel) return source
    const key = page.surface + '/' + page.circuit
    if (cache.has(key)) return cache.get(key)
    const mat = source.clone()
    mat.projection = shadow
    mat.onBeforeCompile = source.onBeforeCompile
    mat.onBeforeRender = source.onBeforeRender
    mat.customProgramCacheKey = source.customProgramCacheKey
    if (mat.emissiveMap) {
      maps ??= illumination(pages, profile, frame, toSun)
      mat.emissiveMap = maps.spill[page.circuit]
      if (mat.normalMap) mat.normalMap = maps.sheet
      if (page.form.lamps) mat.map = maps.mask
    }
    cache.set(key, mat)
    return mat
  }
  let projected = false
  function project(group) {
    if (projected) return
    projected = true
    shadow.project(group.children.filter(mesh => mesh.userData.source?.page.selfShadow))
  }
  function dispose() {
    for (const mat of cache.values()) mat.dispose()
    shadow.dispose()
    if (!maps) return
    maps.mask?.dispose()
    maps.sheet.dispose()
    for (const map of maps.spill) map.dispose()
  }
  return { bind, project, dispose, bytes: 3 * profile.resolution ** 2 }
}
