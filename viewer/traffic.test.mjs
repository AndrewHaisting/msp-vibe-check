import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { roadway, island, downtown, offsets, avenueFloor } from '../scene/avenue/road.js'
import { fleet, follow, trafficPlan } from '../scene/avenue/flow.js'
import { vehicleGeometry } from '../scene/avenue/coachwork.js'
import { grade, origin, skew, bend } from '../scene/alignment.js'

test('each carriageway reaches the crown and both approaches on the paved profile', () => {
  for (const side of [-1, 1]) {
    for (const [z, x, y, otherX, otherY] of [...island, ...downtown]) {
      const p = roadway(side, z)
      assert.ok(Math.abs(p.x - (side < 0 ? x : otherX)) < .04)
      assert.ok(Math.abs(p.y - (side < 0 ? y : otherY)) < .01)
    }
    for (const offset of offsets)
      for (let z = -51; z <= 260; z += .5) {
        const p = roadway(side, z, undefined, offset)
        const along = (p.x - origin) * Math.sin(skew) + z * Math.cos(skew)
        const across = (p.x - origin) * Math.cos(skew) - z * Math.sin(skew) - bend(along)
        assert.ok(Math.abs(across - side * (8.98 + offset)) < .001)
        assert.ok(Math.abs(p.y - grade(along) + .2355) < .001)
      }
  }
})

test('the abutments catch low flight while the two river channels stay open', () => {
  for (const side of [-1, 1]) {
    for (const z of [-350, -145, -85, 263, 310]) {
      const p = roadway(side, z)
      assert.equal(avenueFloor(p.x, z), p.y)
    }
    for (const z of [-250, -5, 95, 207]) {
      const p = roadway(side, z)
      assert.equal(avenueFloor(p.x, z), -Infinity)
    }
  }
})

test('over two loops, the fleet follows the bends in its own lanes without overtaking or jumping', () => {
  const cars = trafficPlan()
  const p = new Vector3(), direction = new Vector3(), tire = new Vector3(), surface = new Vector3()
  const streams = new Map()
  for (const car of cars) {
    if (!streams.has(car.path)) streams.set(car.path, [])
    streams.get(car.path).push(car)
    car.last = p.clone()
  }
  assert.equal(streams.size, 6)
  assert.equal(cars.find(c=>c.style==='bus').side, -1)
  for (let t = 0; t < 165; t += .25) {
    for (const car of cars) {
      follow(car, t, p, direction)
      if (t) {
        const movement = p.distanceTo(car.last)
        if (movement > 4) assert.equal(car.opacity + car.lastOpacity, 0)
        else assert.ok(movement >= 2.55 && movement < 3.54)
        const rotation = (car.turn - car.lastTurn) * car.shape.radius
        assert.ok(Math.abs(rotation - car.speed * .25) < .18)
      }
      car.last.copy(p)
      car.lastTurn = car.turn
      car.lastOpacity = car.opacity
      assert.ok(direction.z * car.side < -.9)
      if (!car.opacity) continue
      for (const axle of [car.shape.front, car.shape.back]) {
        tire.copy(p).addScaledVector(direction,axle)
        roadway(car.side,tire.z,surface,offsets[car.lane])
        assert.ok(Math.abs(tire.y - surface.y) < .014)
        assert.ok(Math.abs(tire.x - surface.x) < .04)
      }
    }
    for (const stream of streams.values()) {
      for (let i = 1; i < stream.length; i++) {
        const a = stream[i-1], b = stream[i]
        assert.ok(a.last.distanceTo(b.last) > (a.shape.length+b.shape.length)/2 + 14)
      }
    }
  }
})

test('both traffic models rest on the roadway and keep their shared body dimensions', () => {
  for (const [style, shape] of Object.entries(fleet)) {
    const near = vehicleGeometry(style)
    const far = vehicleGeometry(style,true)
    assert.ok(far.index.count < near.index.count)
    for (const g of [near, far]) {
      g.computeBoundingBox()
      const { min, max } = g.boundingBox
      assert.equal(min.y,0)
      assert.ok(Math.abs(max.y - shape.height) < .09)
      assert.ok(Math.abs(max.z - min.z - shape.length) < .4)
      assert.ok(max.x - min.x >= shape.width)
      for (const attribute of Object.values(g.attributes))
        assert.ok(attribute.array.every(Number.isFinite))
      assert.ok(g.index.array.every(i=>i<g.attributes.position.count))
      g.dispose()
    }
  }
})
