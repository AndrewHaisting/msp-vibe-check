// Exercise the actual guide in both directions against the model triangles.
// Default: fixed stations and Fast. RNG=7200 SPEED=92 adds a seeded stress
// set in place of the station grid, including starts below roofs and in fill.
import { study, triangles } from './geometry.mjs'
import { MeshBVH } from 'three-mesh-bvh'
import { BufferGeometry, BufferAttribute, Ray, Vector3, DoubleSide } from 'three'
import assert from 'node:assert/strict'

const { lib, scene } = await study()
const { pilot, voyage, station, flightFloor, constrain } = lib
let count = new Float32Array(9000000)
let n = 0
const total = triangles(scene, (a, b, c) => {
  if (n === count.length) {
    const larger = new Float32Array(n * 2)
    larger.set(count)
    count = larger
  }
  a.toArray(count, n)
  b.toArray(count, n + 3)
  c.toArray(count, n + 6)
  n += 9
})
console.log('triangles', total)
const mesh = new BufferGeometry()
mesh.setAttribute('position', new BufferAttribute(count.subarray(0, n), 3))
console.time('BVH')
const bvh = new MeshBVH(mesh, { maxLeafSize: 10, maxDepth: 60 })
console.timeEnd('BVH')
// Only the guide controls are needed to replay the first few seconds.
const el = {}
globalThis.document = { querySelector: (k) => (el[k] ??= { add: () => {}, setAttribute: () => {} }) }
globalThis.HTMLSelectElement = class {}
globalThis.Option = class {}
globalThis.addEventListener = () => {}
globalThis.location = { hash: '' }
const p = new Vector3(),
  old = p.clone(),
  v = p.clone(),
  up = new Vector3(0.00004, 1, 0.00003).normalize(),
  ray = new Ray()
const camera = { position: p, aspect: 1.77778, fov: 40 }
const aim = { zoom: 1, cancel: () => {} }
const route = voyage({
  camera,
  aim,
  canvas: { addEventListener: () => {}, focus: () => {} },
  frame: () => {},
  release: () => {},
})
const round = (x) => +x.toFixed(3)
const controls = [
  '-5194,-1362',
  '-4852,-1275',
  '-3031,-821',
  '-2171,-343',
  '-1705,40',
  '-1063,267',
  '-253,75',
  '61,83',
  '433,-100',
  '611,-154',
  '886,-289',
  '1297,-663',
  '1448,-855',
  '1493,-908',
  '1703,-1044',
  '2230,-874',
  '3455,-1388',
  '3795,-1445',
  '4931,-1672',
  '6111,-1987',
  '9021,-223',
  '9263,-126',
]
const special = [
  [42, 14.34, 40],
  [80, 14, 112],
  [61, 3, -19],
  [69, 3, 141],
  [43, 3, 167],
  [-241, 0, 21],
  [-215, 0, 27],
  [-241, 0, 31],
  [-210, 0, -102],
  [-210, 0, -74],
  [-272, 14, -102],
  [-16, 0, -43],
  [126, 0, 142],
  [-2, 28, 21],
  [-24, 10, 7],
  [13.2, 1.85, 141],
  [-278, 1.9, 75],
  [1838, 0, -1476],
  [5915, 0, -2422],
  [9242, -11, -66],
]
const jobs = []
function add(start, id) {
  start.y = Math.max(start.y, flightFloor(start.x, start.z) + 0.02)
  const v = start.clone()
  constrain(start, v)
  if (start.distanceTo(v) > 4) return
  ray.set(start, up)
  const sky = bvh.raycastFirst(ray, DoubleSide, 0, 230)
  if (
    id != 'custom' &&
    (sky?.face.normal.y > 0.15 || bvh.closestPointToPoint(start, {}, 0, 0.74)?.distance < 0.74)
  )
    return
  // Artificial starts can lie inside an abutment. Keep them in the
  // results and separately count origins with a clear upward ray or
  // at least one clear 120 m horizontal ray. This is a diagnostic,
  // not a test that the origin is accessible from the river.
  const s = station(start.x, start.z)
  let openRay = !sky
  if (!openRay) {
    for (let k = 0; k < 16; k++) {
      const rot = (k * Math.PI) / 8
      ray.set(start, new Vector3(Math.sin(rot), 0, Math.cos(rot)))
      if (!bvh.raycastFirst(ray, DoubleSide, 0, 120)) {
        openRay = true
        break
      }
    }
  }
  for (const d of [1, -1]) jobs.push({ origin: start.toArray(), s, id, d, openRay })
}
if (process.env.RNG) {
  let seed = 681
  function rnd() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let j = 0; j < +process.env.RNG; j++) {
    const center = controls[j % controls.length]
    const s = station(...center.split(',').map(Number)) + 180 * rnd() - 90
    const side = (rnd() - 0.5) * 675
    const { yaw } = pilot(s, 1, p)
    p.x += Math.cos(yaw) * side
    p.z += Math.sin(yaw) * side
    if (Math.abs(station(p.x, p.z) - s) > 140) continue
    p.y = flightFloor(p.x, p.z) + rnd() ** 2 * 45
    if (j % 4 === 0) {
      const hit = bvh.raycastFirst(ray.set(v.set(p.x, 107, p.z), up.clone().negate()), DoubleSide, 0, 160)
      if (hit && hit.point.y > flightFloor(p.x, p.z) - 1 && hit.point.y < 95) p.y = hit.point.y + 1.68
    }
    add(p, center)
  }
}
for (const coords of special) add(v.fromArray(coords), 'custom')
if (!process.env.RNG)
  for (const center of controls) {
    const pos = station(...center.split(',').map(Number))
    for (const delta of [-49, -21, -8, 0, 11, 23, 52]) {
      const s = pos + delta
      for (const side of [-230, -116, -69, -38, -11, 0, 24, 52, 94, 178, 288]) {
        const { yaw } = pilot(s, 1, p)
        p.x += Math.cos(yaw) * side
        p.z += Math.sin(yaw) * side
        if (Math.abs(station(p.x, p.z) - s) > 100) continue
        p.y = flightFloor(p.x, p.z) + 0.61
        add(p, center)
        const hit = bvh.raycastFirst(ray.set(v.set(p.x, 107, p.z), up.clone().negate()), DoubleSide, 0, 160)
        if (hit && hit.point.y > p.y - 1 && hit.point.y < 91) {
          p.y = hit.point.y + 1.68
          add(p, center)
        }
      }
    }
  }
console.log('positions', jobs.length)
el['#speed'].value = +(process.env.SPEED || 170)
const records = []
console.time('go')
for (const { origin, s, id, d, openRay } of jobs) {
  p.fromArray(origin)
  aim.yaw = d > 0 ? 1.47 : -1.65
  aim.pitch = 0.047
  const t0 = performance.now()
  el[d === 1 ? '#downstream' : '#upstream'].onclick()
  const dt = performance.now() - t0
  let hit,
    peak = 0,
    degs = 0,
    low = 99
  for (let k = 1; k < 1300; k++) {
    old.copy(p)
    const prev = aim.yaw
    route.move(1 / 60)
    const len = v.subVectors(p, old).length()
    peak = Math.max(peak, len * 60)
    const dy = aim.yaw - prev
    degs = Math.max(degs, Math.abs((Math.atan2(Math.sin(dy), Math.cos(dy)) * 180) / Math.PI))
    if (len > 0.00001 && !hit) {
      const h = bvh.raycastFirst(ray.set(old, v.normalize()), DoubleSide, 0, len)
      if (h) hit = [k, ...h.point.toArray().map(round), round(aim.yaw), round(aim.pitch)]
    }

    if (k % 3 === 0) low = Math.min(low, p.y - flightFloor(p.x, p.z))
    if (k > 96 && (len >= (el['#speed'].value / 60) * 0.99999 || el['#stop'].hidden)) break
  }
  records.push({
    id,
    openRay,
    s: round(s),
    o: origin.map(round),
    d,
    hit,
    low: round(low),
    peak: round(peak),
    degs: round(degs),
    dt: round(dt),
  })
}
console.timeEnd('go')
const hits = records.filter((r) => r.hit)
const dist = records.sort((a, b) => a.dt - b.dt)
console.log(
  'hits',
  hits.length,
  'low',
  records.filter((r) => r.low < -0.01).length,
  'speed',
  Math.max(...records.map((r) => r.peak)),
  'degs',
  Math.max(...records.map((r) => r.degs)),
  'cpu',
  [0.5, 0.95, 0.99, 1].map((k) => dist[Math.ceil(dist.length * k) - 1].dt),
)
console.log('openRay', records.filter((r) => r.openRay).length, 'hits', hits.filter((r) => r.openRay).length)
console.log('first intersections', JSON.stringify(hits.slice(0, 3)))
assert.ok(records.length > 0 && records.every((r) => r.low >= -0.01), 'ground clearance')
if (!process.env.RNG) assert.deepEqual(hits.filter((r) => r.openRay).slice(0, 4), [], 'structure clearance')
