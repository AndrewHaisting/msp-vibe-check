import { ground } from '../river/ground.js'
import { backZ } from './grade.js'
import { DataTexture, LinearFilter, MathUtils, RedFormat } from 'three'
import { toSun } from '../sky.js'
import { creatures } from './creatures.js'
import { ironwork } from './iron.js'
import { dig, footings } from './footings.js'
import { paths, cutPaths } from './links.js'
import { verge } from './verge.js'
import { railing } from './railing.js'
import { underpass } from './underpass.js'
import { spillLight } from './lighting.js'
import {
  first, last, edgeZ, bankZ, corners, inlandZ, walkY, wallStart, wallEnd, landY, trailWest,
  trailEast, roadZ, roadHalf, roadY, median, quayEnd, basinZ, shelfY,
} from './profile.js'
import { strips, stations } from './strips.js'
import { paving, sidewalk, seatFinish, asphalt, stone, lawn, revetment, trail } from './pavement.js'

const { lerp } = MathUtils

// Add the two sloping corners independently, for a crisp line of light
// on the top and a shadow in the reveal under it.
function seat(parent, map, lit, aggregate, impressions) {
  const seat = strips(parent, lit(paving(map, seatFinish, 0xffffff, { aggregate, impressions })), true)
  const line = stations(wallStart, wallEnd, 0.18, inlandZ)
  const shape = [
    [-.011, -.046], [-.011, .037], [-.014, .046], [-.014, .442],
    [-.011, .463], [0, .474], [.507, .474], [.52, .461], [.52, -.04],
  ]
  const part = ({ x, z, s }, [d, h]) => [x, walkY(x) + h, z + d, s, h + d, h, d]
  for (let j = 1; j < shape.length; j++) {
    seat.add(line.map(row => [part(row, shape[j - 1]), part(row, shape[j])]))
  }
  for (const end of [line[0], line.at(-1)]) {
    // Map the cap across the width. A constant s on the first cap
    // would put its entire surface in the expansion joint at s = 0.
    const cap = shape.map(([d, h]) => [end.x, walkY(end.x) + h, end.z + d, d + .3, h, h, d])
    seat.patch(end === line[0] ? cap.reverse() : cap)
  }
  seat.finish()
}

// The river shadow map has ~13 cm pixels. Instead trace the two
// sunward edges of the seat onto its own strip of paving. The width
// varies as the wall turns. Antialias in metres from the path margin.
function seatShade(material) {
  const data = new Uint8Array(1024)
  const span = wallEnd - wallStart
  const dx = -.474 * toSun.x / toSun.y
  const dz = .474 * toSun.z / toSun.y
  for (let i = 0; i < data.length; i++) {
    const x = wallStart + span * (i + .5) / data.length
    const width = dz + inlandZ(x) - inlandZ(x - dx)
    data[i] = Math.round(width * 170)
  }
  const edge = new DataTexture(data, data.length, 1, RedFormat)
  edge.minFilter = edge.magFilter = LinearFilter
  edge.needsUpdate = true
  const compile = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.onBeforeCompile = function (shader, renderer) {
    compile.call(this, shader, renderer)
    shader.uniforms.penumbra = { value: edge }
    shader.fragmentShader = 'uniform highp sampler2D penumbra;\n' + shader.fragmentShader
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        float seatX=vLocal.x-${wallStart};
        if(vStreet.x>160. && seatX>-.12 && seatX<${span}+.75){
          float t=seatX/${span};
          float shadeWidth=texture2D(penumbra,vec2(t,.5)).r*1.5;
          float spread=.017+.029*vStreet.w+.72*aa.y;
          float drift=min(vStreet.w/shadeWidth,1.)*${dx};
          float side=min(seatX-drift,${span}-seatX+drift+.18);
          float shade=smoothstep(-spread,spread,min(side,shadeWidth-vStreet.w));
          reflectedLight.directDiffuse*=1.-shade;
          reflectedLight.directSpecular*=1.-shade;
        }
      `)
  }
  material.customProgramCacheKey = () => key + '|seat shade'
}

export function parkway(parent, m) {
  const map = m.stone.map
  const { lit, set, night: afterDark } = spillLight()
  const floor = underpass(afterDark)
  const walk = strips(parent, lit(paving(map, sidewalk, 0xffffff, { aggregate: m.aggregate })))
  seatShade(walk.material)
  const grass = strips(parent, lit(lawn(map, m.grass, m.chips, m.gravel)))
  const river = strips(parent, paving(map, revetment), true)
  const coping = strips(parent, paving(map, stone, 0xb6ae9e))
  const bike = strips(parent, lit(paving(map, trail)))
  const street = strips(parent, paving(map, asphalt))
  for (const strip of [grass, bike, street, walk]) strip.material.userData.survey = true
  for (const strip of [walk, grass, bike, street, coping]) floor(strip.material)
  const bank = stations(first, last, 0.51, bankZ, [...corners, quayEnd, 376, 469])

  const { park, street: crossings } = paths()
  function top(target, section, cuts, line = bank) {
    target.add(line.map(({ x, s }) => section(x, edgeZ(x), s, walkY(x))), cuts)
  }
  const quay = bank.filter(row => row.x <= quayEnd)
  top(river, (x, z, s, y) => [
    [x, -1.5, z - 0.249, s, -1.5], [x, y - 0.206, z - 0.249, s, y - 0.206],
  ], null, quay)
  top(coping, (x, z, s, y) => [
    [x, y - 0.22, z - 0.308, s, -0.22], [x, y, z - 0.308, s, 0],
  ], null, quay)
  // The wall returns at the end of the rail. Use identical stations
  // on the two cut faces of the sloping riverbank to close both ends.
  const shelf = bank.filter(row => row.x >= quayEnd).map(({ x, s }) => {
    const edge = edgeZ(x) - .308, rim = basinZ(x)
    return [1.31, 1, .9, .8, .63, .4, .18, .07, .016, 0].map(t => {
      const z = lerp(edge, rim, t)
      return [x, shelfY(x, z), z, s, edge - z, edge - z, 9]
    })
  })
  grass.add(shelf)
  for (const face of [shelf[0], shelf.at(-1).slice().reverse()]) {
    river.add(face.map(([x, y, z]) => [[x, y, z, z, y], [x, -1.6, z, z, -1.6]]))
  }
  top(walk, (x, z, s, y) => {
    const w = inlandZ(x) - z
    const outset = z - bankZ(x)
    return [[x, y, z - 0.308, s, outset - 0.308, 0, w + 0.308],
      [x, y, z + w, s, w + outset, w + 0.308, 0]]
  })
  const surface = (detailed) => ({ x, s }) => {
    const start = inlandZ(x), end = trailWest(x), w = end - start
    const at = (distance, fraction) => Math.min(distance, w * fraction)
    const row = [0, at(0.21, 0.06), at(0.46, 0.13), at(0.86, 0.18), at(2, 0.25), at(4, 0.34), at(6, 0.4),
      at(8, 0.47), at(12, 0.58), at(16, 0.68), at(21, 0.78), at(26, 0.86), w * 0.94, w]
    if (detailed) row.push(w - 2.35, w - 1.18, w - .6, w - 3.15, w - 5.5, w - 7.25, w - 10)
    return row.sort((a, b) => a - b)
      .map(d => [x, landY(x, start + d), start + d, s, d, d, w - d])
  }
  const clip = cutPaths([...dig(), ...park], grass, walk)
  const from = bank.findIndex(p => p.x > 34), to = bank.findIndex(p => p.x > 92)
  grass.add(bank.slice(0, from + 1).map(surface(false)), clip)
  grass.add(bank.slice(from, to + 1).map(surface(true)), clip)
  grass.add(bank.slice(to).map(surface(false)), clip)
  top(bike, (x, z, s) => {
    const left = trailWest(x), right = trailEast(x), w = right - left
    return [
      [x, landY(x, left), left, s, -w * 0.5, 0, w],
      [x, landY(x, right), right, s, w * 0.5, w, 0],
    ]
  })
  top(grass, (x, z, s) => {
    const left = trailEast(x), right = roadZ(x) - roadHalf(x) - 0.14
    return [
      [x, landY(x, left), left, s, 0, 4, right - left],
      [x, roadY(x) + 0.11, right, s, right - left, right - left + 4, 0],
    ]
  }, cutPaths(crossings, grass, walk))
  for (const side of [-1, 1]) {
    top(coping, (x, z, s) => {
      const at = roadZ(x) + side * roadHalf(x)
      const height = roadY(x)
      const row = [
        [x, height, at, s, 0, 0], [x, height + 0.093, at, s, 0.093, 0.09],
        [x, height + 0.11, at + side * 0.02, s, 0.12, 0.12],
        [x, height + 0.11, at + side * 0.14, s, 0.24, 0.24],
      ]
      return side < 0 ? row.reverse() : row
    })
  }
  // Widen the centre of the road around the four columns. Both lanes
  // share their crown at the noses of the raised island.
  for (const side of [-1, 1]) {
    top(street, (x, z, s) => {
      const h = median(x), w = roadHalf(x) - h, y = roadY(x), center = roadZ(x) + side * h
      const lane = [[x, y + .065, center, s, 0, w, w], [x, y, center + side * w, s, w, 0, 2 * w]]
      return side < 0 ? lane.reverse() : lane
    })
  }
  top(coping, (x, z, s) => {
    const h = median(x), y = roadY(x) + .065, center = roadZ(x)
    const curb = Math.min(1, h / .4)
    const at = (d, k) => [x, y + k * curb, center + d, s, d, k]
    return [at(-h, 0), at(-h, .116), at(-h + .06 * curb, .15),
      at(h - .06 * curb, .15), at(h, .116), at(h, 0)]
  }, null, bank.filter(({ x }) => x >= 376 && x <= 469))
  top(coping, (x, z, s) => {
    const curb = roadZ(x) + roadHalf(x) + 0.14, y = roadY(x)
    return [[x, y + 0.11, curb, s, 0], [x, y + 0.22, curb + 5, s, 5]]
  })
  top(grass, (x, z, s) => {
    // Return to the surveyed bank behind the inland sidewalk. Keep the
    // outer edge buried, including along the steep post office frontage.
    const back = backZ(x), y = roadY(x) + 0.22
    return [0, 4, 12, 22, 32, 40].map(d => {
      const z = back + d
      const h = lerp(y, ground(x, z) - 0.4, MathUtils.smoothstep(d, 10, 40))
      return [x, h, z, s, d, 9]
    })
  })
  // Close the two ends where the detailed bank meets the wider mesh.
  for (const x of [first, last]) {
    const line = [edgeZ(x) - .25, inlandZ(x), trailWest(x), trailEast(x),
      roadZ(x) - roadHalf(x), roadZ(x) + roadHalf(x), backZ(x), backZ(x) + 10]
    river.add(line.map(z => {
      const y = z > trailEast(x) ? roadY(x) + .09 : landY(x, z)
      return [[x, -1.6, z, z, -1.6], [x, y, z, z, y]]
    }))
  }
  const tick = verge(parent, lit, park)
  for (const strip of [river, coping, walk, grass, bike, street]) strip.finish()
  seat(parent, map, lit, m.aggregate, creatures(parent, lit, m.rail.map))
  const guards = footings(parent, m, floor)
  ironwork(parent, m, floor)
  const lamps = railing(parent, lit, m.rail.map, guards)
  let phase
  return (night, elapsed) => {
    tick(elapsed)
    if (phase === night) return
    phase = night
    set(night)
    lamps(night)
  }
}
