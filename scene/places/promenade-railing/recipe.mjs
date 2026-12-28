import * as T from 'three'
import { definePlace } from '../define.mjs'
import { fixtures } from '../../library/fixtures.mjs'
import { lampGlass } from '../../library/lamp-glass.mjs'
import { guardRails } from '../../library/quay-rail.mjs'
import { first, corners, edgeZ, walkY, bankZ, slopeAt, quayEnd as end } from '../../geography/parkway.js'
import { lights } from './lights.mjs'

const V = (x, y, z) => new T.Vector3(x, y, z)
const finish = {
  shader: 'scene/library/quay-iron.js', texture: 'scene/assets/rusty_metal_02_diff.webp',
}

function contacts(context) {
  const parts = fixtures(context, { ...finish, cast: false, vertexColors: true, texture: 'Post contact' })
  const geometry = new T.PlaneGeometry().rotateX(-Math.PI / 2)
  function at(x, y, z, w, l, yaw = 0, slope = 0) {
    const tilt = Math.atan(slope)
    const rotation = new T.Quaternion().setFromEuler(new T.Euler(0, 0, tilt))
      .multiply(new T.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw))
    parts.transform(geometry, 'railContact', new T.Matrix4().compose(V(x, y + 0.0015, z), rotation, V(w, 1, l)))
  }
  return { at }
}

function fence(context) {
  const shade = contacts(context)
  const breaks = [...new Set([first, ...lights.map(p => p.x).filter(x => x < end), ...corners, end])].sort((a, b) => a - b)
  const runs = []
  const at = x => V(x, walkY(x), edgeZ(x) + 0.028)
  for (let i = 1; i < breaks.length; i++) {
    if (breaks[i] - breaks[i - 1] > .05) runs.push([at(breaks[i - 1]), at(breaks[i])])
  }
  guardRails(context, runs, shade)
}

function lanterns(context) {
  const shade = contacts(context)
  const details = fixtures(context, finish)
  const { flare } = lampGlass(context)
  const metal = 'quayLantern'
  const glass = { surface: 'lanternCase', texture: 'Clear glass', order: -1 }
  const lens = {
    surface: 'lampLens', reflect: true, distant: [252, 225, 167, 160],
    shader: 'scene/library/lamp-light.js', texture: 'Tinted globe',
  }
  const globe = new T.CylinderGeometry(0.076, 0.069, 0.24, 16)
  details.box(metal, end, walkY(end) + 0.53, edgeZ(end) + 0.028, 0.077, 1.076, 0.077)
  for (const { x, y, z, height } of lights) {
    const yaw = -Math.atan(slopeAt(bankZ, x))
    const box = (mat, dy, w, h, d, color) => details.box(mat, x, y + dy, z, w, h, d, color, yaw)
    const center = height - 0.36
    box(metal, 0.038, 0.251, 0.085, 0.251, 0x91867b)
    box(metal, 0.14, 0.213, 0.188, 0.213)
    shade.at(x, y, z, 0.91, 0.91, yaw, slopeAt(walkY, x))
    box(metal, (center - 0.26) / 2, 0.154, center - 0.26, 0.154)
    box(metal, center - 0.145, 0.095, 0.069, 0.095)
    box(metal, center - 0.49, 0.77, 0.031, 0.037)
    box(metal, center - 0.258, 0.546, 0.073, 0.546)
    box(metal, center - 0.193, 0.401, 0.065, 0.401)
    box(metal, center + 0.3, 0.572, 0.121, 0.572)
    box(metal, center + 0.228, 0.543, 0.028, 0.543, 0xa6a4a2)
    box(glass, center, 0.519, 0.503, 0.519)
    for (const a of [-0.255, 0.255]) {
      for (const b of [-0.255, 0.255]) {
        details.box(metal, x + a * Math.cos(yaw) + b * Math.sin(yaw), y + center,
          z + b * Math.cos(yaw) - a * Math.sin(yaw), 0.012, 0.49, 0.012, 0xfff9f2, yaw)
      }
    }
    details.place(globe, lens, V(x, y + center, z), V(1, 1, 1), undefined, 0xffd59d)
    context.light.row(context.local([x, y + center, z]))
    flare(x, y + center, z, 3.8, 0xffb96f, 1.52)
  }
}

export const site = definePlace({
  id: 'promenade-railing', origin: [128, 128], floor: walkY(128),
}, { skin: [fence, lanterns] })
