import { edgeZ, shelfY, walkY, corners } from '../../geography/parkway.js'

const poles = [-27.8, -1.55, 24.6, 100.93, 127.57, corners[0], corners[3],
  197.19, 213.31, 229.58, 245.52, corners[4], corners[7],
  302.11, 317.3, 332.52, 347.58, 362.83, 378.1, 393.25, 408.35, 441.5, 456.1]
export const lights = poles.map(x => ({
  x, y: walkY(x), z: edgeZ(x) + 0.032, height: x < 155 ? 4.04 : 3.71,
}))
for (const x of [474.6, 494.9, 513.65, 534.48, 556.57, 579.08, 601.35]) {
  const z = edgeZ(x) - .91
  lights.push({ x, y: shelfY(x, z), z, height: 4.04 })
}
