import { walkingStrip } from './floors.mjs'
import * as T from 'three'
import { V, cast, hardware } from '../../library/suspension/deck.mjs'
import { end, grade, directions, origin, skew } from '../../geography/hennepin.js'

const up = V(0, 1, 0)
const half = 2.1
const cut = 0.88
const rail = 1.164

function along(a, axis, length, y = a.y) {
  return a.clone().addScaledVector(axis, length).setY(y)
}

export function westStairs(context, stone, trim, bulbs) {
  const { place, box, beam } = hardware(context)
  const slab = new T.BoxGeometry()
  const spindle = { instance: 'box', range: 69 }
  const deck = cast([
    [-.83, 2.32, 2.32, .53],
    [-.51, 4.03, 4.03, .87],
    [-.44, 4.22, 4.22, cut],
    [-.19, 4.22, 4.22, cut],
    [-.14, 4.16, 4.16, cut],
    [-.09, 4.2, 4.2, cut],
    [0, 4.2, 4.2, cut],
  ])
  const pier = cast([
    [0, 1.94, 1.94, .28], [.92, 1.71, 1.71, .24],
    [.93, 1.84, 1.84, .25], [1, 1.84, 1.84, .25],
  ])
  const unit = V(1, 1, 1)

  function guard(a, b) {
    const length = Math.hypot(b.x - a.x, b.z - a.z)
    const yaw = Math.atan2(b.x - a.x, b.z - a.z)
    const q = new T.Quaternion().setFromAxisAngle(up, yaw)
    const bays = Math.ceil(length / 1.84)
    const count = Math.ceil(length / (bays * .127)) * bays
    for (const [y, size] of [[1.1, .069], [.91, .046], [.23, .041]]) {
      beam(trim, [a.x, a.y + y, a.z], [b.x, b.y + y, b.z], size, y > 1)
    }
    const start = a.clone().lerp(b, .03).addScaledVector(up, .884)
    const stop = a.clone().lerp(b, .97).addScaledVector(up, .884)
    const direction = stop.clone().sub(start)
    bulbs.details.place(slab, bulbs.plate, start.clone().lerp(stop, .5),
      V(.028, direction.length(), .027), new T.Quaternion().setFromUnitVectors(up, direction.normalize()), 0x80bdb0)
    for (let i = 0; i <= count; ++i) {
      const p = a.clone().lerp(b, i / count)
      if (i % (count / bays) === 0) {
        box(trim, p.x, p.y + .541, p.z, .079, 1.15, .079, 0xddecee, yaw)
        box(trim, p.x, p.y + .078, p.z, .131, .212, .131, 0xabc2c4, yaw)
      } else {
        place(spindle, trim, p.addScaledVector(up, .66), V(.027, .88, .025), q)
      }
    }
  }

  function run(a, b, steps, base = false) {
    const axis = b.clone().sub(a).setY(0)
    const length = axis.length()
    axis.normalize()
    const normal = V(axis.z, 0, -axis.x)
    const edge = p => directions.map(side => along(p, normal, side * 1.135))
    if (!steps) walkingStrip(context.make, [edge(a), edge(b)])
    const yaw = Math.atan2(axis.x, axis.z)
    const pitch = Math.atan2(a.y - b.y, length)
    const q = new T.Quaternion().setFromEuler(new T.Euler(pitch, yaw, 0, 'YXZ'))
    const center = a.clone().lerp(b, .5)
    const span = a.distanceTo(b)
    place(slab, stone, center.clone().addScaledVector(up, -.246),
      V(2.5, .38, span + .084), q, 0xe6ddcc)
    if (!steps) box(stone, center.x, center.y - .084, center.z, 2.47, .168, length, 0xf8f6ed, yaw)
    for (let i = 0; i < steps; ++i) {
      const p = a.clone().lerp(b, i / steps)
      const rise = (a.y - b.y) / steps + .125
      const tread = length / steps
      walkingStrip(context.make, [edge(p), edge(along(p, axis, tread))])
      const c = along(p, axis, tread * .5)
      box(stone, c.x, c.y - rise * .5, c.z, 2.27, rise, tread, 0xf7f5ec, yaw)
      const nose = along(p, axis, tread - .018)
      box(stone, nose.x, nose.y - .016, nose.z, 2.23, .035, .059, 0xdcd5bd, yaw)
    }
    for (const sign of directions) {
      const c = along(center, normal, sign * rail)
      place(slab, stone, c.addScaledVector(up, -.114), V(.18, .537, span + .102), q)
      const end = along(b, normal, sign * rail)
      guard(along(a, normal, sign * rail), end)
      if (base) {
        const stop = along(end, axis, .32)
        const t = along(end, axis, .044)
        box(stone, t.x, b.y - .084, t.z, .184, .372, .319, 0xf0e6da, yaw)
        for (const h of [.91, 1.1]) beam(trim, [end.x, b.y + h, end.z],
          [stop.x, b.y + h, stop.z], h > 1 ? .069 : .046, true)
        box(trim, stop.x, b.y + .465, stop.z, .063, 1.31, .063, 0xe7efee, yaw)
      }
    }
  }

  function platform(p, incoming, outgoing) {
    const turn = new T.Quaternion().setFromAxisAngle(up, Math.PI / 4)
    place(deck, stone, p, unit, turn)
    const rows = [[-half, half - cut], [cut - half, half], [half - cut, half], [half, half - cut]]
    walkingStrip(context.make, rows.map(([z, w]) => directions.map(side =>
      V(side * w, 0, z).applyQuaternion(turn).add(p))))
    place(pier, stone, V(p.x, 1.68, p.z), V(1, p.y - 2.43, 1), turn)
    const s = half - .06
    const perimeter = [[-rail, -s], [rail, -s], [s, -rail], [s, rail],
      [rail, s], [-rail, s], [-s, rail], [-s, -rail]]
      .map(([u, v]) => V(u, 0, v).applyQuaternion(turn).add(p))
    for (let i = 0; i < 8; i++) {
      const a = perimeter[i], b = perimeter[(i + 1) % 8]
      const normal = a.clone().lerp(b, .5).sub(p).normalize()
      if (normal.dot(incoming) < -.98 || normal.dot(outgoing) > .98) continue
      guard(a, b)
    }
  }

  for (const side of directions) {
    const away = V(side, 0, 1).normalize()
    const back = V(side, 0, -1).normalize()
    const toe = side > 0 ? back : away
    const head = V(side * 26.54, grade(end), end + 5.01)
    const a = along(head, away, 1.76, 10.4)
    const b = along(head, away, 3.44, 10.4)
    const first = along(head, away, 7.05, 9.46)
    const second = along(first, back, 8.63, 6.66)
    for (const sign of directions) {
      const post = along(along(head, back, sign * 1.19), away, -.107)
      box(trim, post.x, head.y + .722, post.z, .139, 1.484, .235, 0xecf5f5, side * Math.PI / 4)
      box(trim, post.x, head.y + 1.468, post.z, .172, .062, .261, 0xffffff, side * Math.PI / 4)
    }
    run(head, a, 6)
    run(a, b, 0)
    run(b, along(first, away, -half), 5)
    platform(first, away, back)
    run(along(first, back, half), along(second, back, -half), 15)
    platform(second, back, toe)
    run(along(second, toe, half), along(second, toe, 6.74, side > 0 ? 3.63 : 3.71), 16, true)
  }
  const local = (x, y, z) => V(x - origin, y, z).applyAxisAngle(up, -skew)
  run(local(12.39, 3.725, 176.22), local(9.75, 2.47, 173.08), 7, true)
}
