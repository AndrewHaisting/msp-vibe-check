// Compare the mapped centre lines to the actual scene. A clear centre ray
// is a necessary but insufficient condition for a bicycle to fit. No test
// of lateral clearance, moving traffic, foliage, stairs or legal direction.
import assert from 'node:assert/strict'
import { study, triangles } from './geometry.mjs'
import { MeshBVH } from 'three-mesh-bvh'
import { BufferGeometry, BufferAttribute, Ray, Vector3, DoubleSide, Scene } from 'three'
import network from '../trails/network.json' with { type: 'json' }

const { lib, scene } = await study(false)
const paving = new Scene()
lib.streets(paving, { value: 0 })()
paving.updateMatrixWorld()

function index(scene) {
  let positions = new Float32Array(1 << 20), used = 0
  const names = [], starts = []
  triangles(scene, (a,b,c,name) => {
    if (used + 9 > positions.length) {
      const next = new Float32Array(positions.length * 2)
      next.set(positions)
      positions = next
    }
    if (name !== names.at(-1)) {
      names.push(name)
      starts.push(used / 3)
    }
    a.toArray(positions, used)
    b.toArray(positions, used+3)
    c.toArray(positions, used+6)
    used += 9
  })
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(positions.subarray(0, used), 3))
  const bvh = new MeshBVH(geo, { maxLeafSize: 10, maxDepth: 60 })
  return {
    hit: (ray, distance) => bvh.raycastFirst(ray, DoubleSide, 0, distance),
    object: hit => {
      const i = geo.index.array[hit.faceIndex * 3]
      return names[starts.findLastIndex(start => start <= i)]
    },
  }
}

const hard = index(scene)
const paths = index(paving)
const ray = new Ray(new Vector3(), new Vector3(0, -1, 0))

function report(label, parts, longitudinal) {
  let s = 0, missing = 0, blocked = 0, steep = 0, last
  const faults = []
  function flag(reason, x, y, z, ds) {
    const prev = faults.at(-1)
    if (prev && prev.reason === reason && s <= prev.end + .01) prev.end = s + ds
    else faults.push({reason, s, end:s+ds, at:[x,y,z].map(v=>+v.toFixed(2))})
  }
  for (const { nodes, bridge, profile } of parts) {
    const start = s
    let index = 1
    for (let j = 1; j < nodes.length; j++) {
      const [,a,b,c] = nodes[j-1], [,d,e,f] = nodes[j]
      const distance = Math.hypot(d-a,f-c), steps = Math.ceil(distance)
      const ds = distance / steps
      for (let i = 0; i < steps; i++) {
        const t = (i + .5) / steps
        const x = a + (d-a)*t, z = c + (f-c)*t
        const ground = lib.floorHeight(x,z)
        const walk = lib.inPark(x,z) ? lib.parkFloor(x,z) : -Infinity
        // Bank itineraries use actual rendered ground, plus any walk
        // replacement or independent deck. Compare bridge paths and
        // their approach grades to the stored route estimate.
        let modeled = b + t*(e-b)
        if (profile) {
          const station = s + .5*ds - start
          while (index < profile.length-1 && profile[index][0] < station) index++
          const [u, lo] = profile[index-1], [v, hi] = profile[index]
          modeled = lo + (station-u)/(v-u)*(hi-lo)
        }
        const y = longitudinal ? Math.max(ground, walk, bridge ? modeled : -Infinity) : modeled
        const reach = longitudinal ? .18 : .45
        ray.origin.set(x,y+reach,z)
        const paved = paths.hit(ray, 2*reach)
        const support = paved || Math.abs(y - walk) < reach || hard.hit(ray, 2*reach)
        if (!support) {
          missing += ds
          flag('gap', x,y,z,ds)
        }
        ray.origin.set(x,y+1.9,z)
        const hit = hard.hit(ray, 1.9 - reach)
        if (hit || ground > y + reach) {
          blocked += ds
          flag(hit ? hard.object(hit) || 'building' : 'terrain',x,y,z,ds)
        }
        const where = s + .5*ds
        if (last && Math.abs(y-last.y) > .1*(where-last.s)) steep += where-last.s
        last = { s: where, y }
        s += ds
      }
    }
  }
  const name = label.padEnd(28)
  console.log(name, ...[s,missing,blocked,steep].map(v=>v.toFixed(1).padStart(8)))
  if (longitudinal && process.argv.includes('--check')) {
    assert.equal(missing, 0, label + ' support')
    assert.equal(blocked, 0, label + ' centre ray')
  }
  if (process.env.DETAIL && label.includes(process.env.DETAIL)) {
    for (const p of faults)
      console.log(' ', p.s.toFixed(1), p.end.toFixed(1), p.reason, p.at.join(' '))
  }
}

console.log('Metres                        length      gap obstacle   >10%')
for (const side of ['west','east']) report(side + ' bank', network[side], true)
for (const p of network.crossings) {
  const id = p.name + ' ' + p.deck.way
  report(id, [p.deck], false)
  report('  west ' + p.deck.way, p.west, false)
  report('  east ' + p.deck.way, p.east, false)
}
