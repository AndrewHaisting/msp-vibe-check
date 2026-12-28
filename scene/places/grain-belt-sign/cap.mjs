import * as T from 'three'
import { foldedProfile } from '../../library/porcelain/fold.js'

export const centerY = 1.66
export const tilt = .111
const folds = 11
const form = { centerY, tilt, folds }
const { plate, cap, flutedEdge } = foldedProfile(form)
const tau = Math.PI * 2
export function rim(band = 1) {
  return Array.from({ length: 161 }, (_, i) => plate(...cap((i * tau) / 160, band)))
}

function contourTubes(light, ink) {
  const hem = Array.from({ length: folds * 32 + 1 }, (_, i) => i / (folds * 32))
  light.path(
    hem.map((a) => flutedEdge(a, 1)),
    ink,
    0.04,
  )
  function forward(a, v, depth = 0.093) {
    const [x, y, z] = flutedEdge(a, v)
    return [x, y, z + depth]
  }
  light.path(
    hem.map((a) => forward(a, 0.898)),
    light.cream,
    0.025,
  )
  const leg = new T.Path()
  leg.moveTo(0.154, 0.895)
  leg.bezierCurveTo(0.162, 0.62, 0.201, 0.336, 0.295, 0.214)
  leg.quadraticCurveTo(0.317, 0.18, 0.309, 0.245)
  leg.quadraticCurveTo(0.275, 0.475, 0.391, 0.554)
  const arc = new T.Path()
  arc.moveTo(0.154, 0.891)
  arc.quadraticCurveTo(0.206, 0.699, 0.391, 0.554)
  arc.quadraticCurveTo(0.5, 0.544, 0.609, 0.554)
  arc.quadraticCurveTo(0.794, 0.699, 0.846, 0.891)
  const prong = leg.getPoints(8)
  const bar = arc.getPoints(9)
  for (let i = 0; i < folds; i++) {
    const home = (u, v) => forward((i + u) / folds, v)
    for (const right of [false, true])
      light.path(
        prong.map(({ x, y }) => home(right ? 1 - x : x, y)),
        light.cream,
        0.023,
      )
    light.path(
      bar.map(({ x, y }) => home(x, y)),
      light.cream,
      0.023,
    )
  }
}

export function skirt(works, light, ink) {
  works.stamp('flutedSilver', { kind: 'fluted', ...form, circuit: [0, 0], sheet: works.sheet })
  contourTubes(light, ink)
}

export function panel(works, points, z, depth, surface, coated = false) {
  works.punch(surface, [[points]], {
    depth, bevelEnabled: true, bevelSegments: 1, bevelSize: .012, bevelThickness: .012,
  }, z - depth, coated ? { sheet: works.sheet, circuit: [0, 0] } : {})
}
