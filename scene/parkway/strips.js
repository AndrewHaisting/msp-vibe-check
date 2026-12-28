import { strips as ribbon } from '../library/strips.mjs'
import { mesh } from '../model.js'

export function strips(parent, material) {
  const layout = ribbon()
  function finish() {
    const part = mesh(parent, layout.geometry(), material)
    part.castShadow = false
    part.userData.skipReflection = true
  }
  return { add: layout.add, patch: layout.patch, finish }
}
