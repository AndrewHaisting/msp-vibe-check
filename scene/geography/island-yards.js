import { MathUtils } from 'three'
import { project } from './alignment.js'

export const groveFrame = [-171.35, -11, 1, 0],
  hotelFrame = [143.56, -183.74, -0.0678, 0.99769],
  pavilionFrame = [270, -145.64, -0.04045, 0.99917],
  bellFrame = [173.8, -66.7, -0.734, 0.679]
const { smoothstep, lerp } = MathUtils
const grove = project(groveFrame),
  hotel = project(hotelFrame),
  pavilion = project(pavilionFrame)
const bell = (x, z) => Math.hypot(x - 173.8, z + 66.7)
export const groveGrade = (u) => 7.453 + 0.016 * u
export const islandYards = [
  {
    bounds: [-184, -37, -147, 15],
    spacing: () => 2.632,
    height(x, z, y) {
      const [u, v] = grove.inverse(x, z)
      return lerp(
        y,
        groveGrade(u),
        (1 - smoothstep(Math.abs(u), 21.53, 25.3)) * (1 - smoothstep(Math.abs(v - 3), 14, 20.3)),
      )
    },
  },
  {
    bounds: [116, -210, 167, -152],
    spacing: () => 3.461,
    height(x, z, y) {
      const [u, v] = hotel.inverse(x, z)
      const floor = lerp(2.264, 3.481, smoothstep(v, -13, 5))
      return lerp(
        y,
        floor,
        (1 - smoothstep(Math.abs(u), 16.54, 21.383)) * (1 - smoothstep(Math.abs(v - 3), 16.23, 21.58)),
      )
    },
  },
  {
    bounds: [156, -84, 191, -50],
    spacing: (x, z) => (bell(x, z) < 5 ? 1.217 : 3.17),
    height: (x, z, y) => lerp(4.21, y, smoothstep(bell(x, z), 4.62, 15.682)),
  },
  {
    bounds: [227, -178, 325, -96],
    spacing: (x, z) => 3.496,
    height(x, z, y) {
      const [u, v] = pavilion.inverse(x, z)
      const main =
        (1 - smoothstep(Math.abs(u - 9.873), 32.78, 39.941)) *
        (1 - smoothstep(Math.abs(v + 6.38), 9.2, 17.25))
      const wing = (1 - smoothstep(Math.abs(u), 23, 31.4)) * (1 - smoothstep(Math.abs(v - 5), 9.661, 17.451))
      const tent =
        (1 - smoothstep(Math.abs(u), 10.742, 17.421)) * (1 - smoothstep(Math.abs(v - 16), 18.2, 23.745))
      return lerp(y, 3.136, Math.max(main, wing, tent))
    },
  },
]
export function islandStoops(visit) {
  function add(frame, k, w, points) {
    let station = 0
    const line = points.map(([u, v], i) => {
      if (i) station += Math.hypot(u - points[i - 1][0], v - points[i - 1][1])
      const [x, z] = frame.forward(u, v)
      return { x, z, station, y: null }
    })
    visit(k, w, line, false, true)
  }
  add(grove, 5, 0.917, [
    [-24.247, 16.16],
    [-19, 16.16],
    [21.963, 16.16],
    [27.67, 22.45],
    [27.67, 27.44],
  ])
  for (let i = 0; i < 8; i++) {
    const u = (i - 3.5) * 5.446
    add(grove, 5, 0.761, [
      [u, 12.63],
      [u, 16.831],
    ])
  }
  add(hotel, 18, 3.61, [
    [-17, 12.34],
    [2, 12.34],
  ])
  add(hotel, 5, 1.251, [
    [1.16, 10.93],
    [1.16, 23.543],
  ])
  add(hotel, 5, 1.08, [
    [12.442, 14.276],
    [12.442, 23.401],
  ])
  add(hotel, 5, 1.141, [
    [-18.65, 19.562],
    [18.941, 19.562],
  ])
  add(pavilion, 17, 1.19, [
    [-26, 16.966],
    [-23.128, 16.063],
    [-7.685, 16.063],
  ])
  add(pavilion, 17, 1.243, [
    [-23.524, 15.327],
    [-23.524, -11.091],
    [-22.84, -18.751],
  ])
  add(pavilion, 17, 0.992, [
    [-21.9, -14.37],
    [37.221, -14.37],
  ])
}

export const campusBlock = (id) => [65863336, 65863411, 157652941, 1588948426, 482302013].includes(id)

export function islandHouse([[x, z]]) {
  return x < -275 && x > -470 && z < 60 && z > -200
}
