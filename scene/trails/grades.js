import { plazaGrade } from './columbia.js'
import { islandYards } from './island-yards.js'
import { riceGrades } from './rice.js'
import { plymouthEnds } from './plymouth.js'
import { flatsGrade } from './landing.js'
import { freewayGrade } from './freeway.js'
import { tenthLandings } from './tenth.js'
import { energyGrade } from './energy-site.js'
import { nineGrade } from './nine.js'
import { museumGrade } from './museum-site.js'
import { campusGrades } from './campus.js'
import { stoneLandings } from './stone-landing.js'
import { mainLanding, firstLanding } from './third-grades.js'
import { millService, theaterGrade } from './main-street.js'
import { fieldGrade } from './pitch.js'
import { streetGrade, islandCrossings, railHeight, railOffset, alongRail } from '../river/rail-bed.js'
import { islandGrade } from './island-grade.js'
import { tylerGrade } from '../tyler/ground.js'
import { ringGrade } from '../tyler/ring.js'
import { MathUtils } from 'three'
import { millReach } from './raceway.js'
import { level } from '../river/course.js'

const { lerp, smoothstep } = MathUtils
const dist = (x, z) => Math.hypot(x - 1206.4, z + 201.05)
const summit = {
  bounds: [1153, -254, 1260, -147],
  spacing(x, z) {
    const r = dist(x, z)
    return r < 17 ? 2.22 : r < 46 ? 3.92 : Infinity
  },
  height(x, z, y) {
    const r = dist(x, z)
    const apron = 14.24 - 0.178 * Math.max(0, r - 10) - 0.026 * Math.max(0, r - 22)
    return lerp(apron, y, smoothstep(r, 14, 46))
  },
}
export const gardenX = 1218.7,
  gardenZ = -315
const a = Math.atan2(0.507, 0.862)
export const gu = Math.cos(a),
  gv = Math.sin(a)
export function terrace(x, z) {
  return [(x - gardenX) * gu - (z - gardenZ) * gv, (x - gardenX) * gv + (z - gardenZ) * gu]
}
const memorial = {
  bounds: [1195, -337, 1241, -297],
  spacing(x, z) {
    const [u, v] = terrace(x, z)
    return Math.abs(u) < 17 && v > -14.5 && v < 8.9 ? 1.64 : Infinity
  },
  height(x, z, y) {
    const [u, v] = terrace(x, z)
    const plaza =
      smoothstep(u, -16, -11) *
      (1 - smoothstep(u, 13, 16)) *
      smoothstep(v, -8.2, -3.8) *
      (1 - smoothstep(v, 2.03, 5.15))
    const approach = 1 - smoothstep(Math.abs(u - 2.95), 0.93, 3.53)
    const path = approach * smoothstep(v, -13, -9.6) * (1 - smoothstep(v, -1, 2))
    const lane =
      (1 - smoothstep(Math.abs(u - 11.52), 1.51, 3.8)) * smoothstep(v, -4, 0) * (1 - smoothstep(v, 5, 9))
    return lerp(y, 4.83, Math.max(plaza, path, lane))
  },
}
const aprons = islandCrossings.map(({ center, skew, low, high }, i) => ({
  bounds: i === 0 ? [-270, 6, -215, 34] : [-219, -236, -169, -206],
  spacing(x, z) {
    const u = railOffset(x, z)
    const v = alongRail(x, z) - center - skew * u
    if (v < low - 4 || v > high + 4 || Math.abs(u) > 20) return Infinity
    return Math.abs(u) < 10 ? 1.13 : 2.36
  },
  height(x, z, y) {
    const u = railOffset(x, z)
    const t = alongRail(x, z)
    const v = t - center - skew * u
    const edge = Math.max(low - v, v - high)
    const d = Math.abs(u)
    const blend = (1 - smoothstep(edge, 0.08, 3.28)) * (1 - smoothstep(d, 8, 20))
    const bed = railHeight(t) + 0.031 - 0.157 * (1 - smoothstep(d, 2.96, 4.35))
    return lerp(y, bed, blend)
  },
}))

const streetCut = {
  bounds: [-336, -119, -136, -86],
  spacing(x, z) {
    const t = x + 216
    if (Math.abs(t) < 8) return Infinity
    if (Math.abs(t) < 28 || t > 54) return 1.61
    return Math.abs(z + 102.56) < 10 ? 2.29 : 3.88
  },
  height(x, z, y) {
    const t = x + 216
    if (Math.abs(t) <= 9) return y
    const center = -102.56 + t * (t < 0 ? 0.012 : -0.002)
    const d = Math.abs(z - center)
    const side = t < 0 ? 8.58 : 6.79
    const edge = t > 0 ? smoothstep(t, 12, 18.8) : smoothstep(-t, 10.5, 17.5)
    const blend =
      edge * smoothstep(t, -118, -94) * (1 - smoothstep(t, 70, 79)) * (1 - smoothstep(d, side, 14.42))
    const crown = 0.112 * smoothstep(d, 3.78, 4.76)
    return lerp(y, streetGrade(t) + crown, blend)
  },
}

export function grades(...extra) {
  const layers = [ringGrade, tylerGrade, millReach, plazaGrade, ...plymouthEnds, ...riceGrades, flatsGrade, freewayGrade, ...tenthLandings, nineGrade, energyGrade, campusGrades, museumGrade, ...stoneLandings, millService, theaterGrade, mainLanding, firstLanding, islandGrade, ...islandYards, fieldGrade, streetCut, ...aprons, summit, memorial, ...extra]
  const bounds = millReach.bounds.map((q, i) =>
    (i < 2 ? Math.min : Math.max)(...layers.map((l) => l.bounds[i])),
  )
  const inside = (x, z, [l, a, r, b]) => x >= l && x <= r && z >= a && z <= b
  function spacing(x, z) {
    let d = Infinity
    for (const layer of layers) if (inside(x, z, layer.bounds)) d = Math.min(d, layer.spacing(x, z))
    return d
  }
  function height(x, z, y, soil, i) {
    let h = y
    for (const layer of layers) if (inside(x, z, layer.bounds)) h = layer.height(x, z, h, soil, i)
    if (h !== y) soil[i] = h - level(x, z)
    return h
  }
  return { bounds, spacing, height }
}
