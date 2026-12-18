import * as T from 'three'
import trees from './allee.json'

// The avenue trees are several metres apart. Store the nearest trunk
// per quarter metre so the same irregular soil patch meets the bark
// on a slope and on flat ground. Water-side shrubs root in the wall.
export const basins = trees.filter(([, p]) => p[1] > 18).map(([, origin, data]) => {
  const bytes = atob(data)
  const radius = (bytes.charCodeAt(5) + bytes.charCodeAt(6) * 256) / 1000
  return { x: origin[0] / 100, z: origin[2] / 100, width: .29 + 3.45 * radius }
})

export function rootMap() {
  const row = new Float32Array(4096 * 4)
  for (const { x, z, width } of basins) {
    const index = Math.round(4 * (x + 32))
    for (let j = index - 6; j <= index + 6; j++) row.set([x, z, width, 1], j * 4)
  }
  const map = new T.DataTexture(row, 4096, 1, T.RGBAFormat, T.FloatType)
  map.needsUpdate = true
  return map
}
