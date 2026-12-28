import crowns from './crowns.json' with { type: 'json' }
import { ShapeUtils, Vector2 } from 'three'
import { margins } from './margins.js'
import { fieldTurf } from './pitch.js'
import features from './features.json' with { type: 'json' }
import { shoulders, pavement } from './paving.js'
import { inPark } from './parkway-grade.js'

export const trailheads = {
  'plymouth-east-bank': [-1116, 3],
  'boom-docks': [-940, 65],
  'boom-promenade': [-787, 39],
  'boom-island-trail': [-639, -55],
  'west-island-avenue': [-394, -68],
  'grove-street': [-244, -37],
  'east-island-avenue': [-180, -222],
  'delasalle-drive': [-33, -97],
  'nicollet-island-park': [164, -115],
  'merriam-street': [117, -304],
  'plymouth-west-bank': [-1092, 430],
  'rice-parkway-north': [-867, 383],
  'north-loop-trail': [-655, 280],
  'rice-parkway': [-455, 212],
  'railroad-overlook': [-243, 233],
  'rice-riverfront': [-89, 184],
  'first-bridge-park': [98, 195],
  'post-office-plaza': [285, 158],
  'third-avenue-south': [438, 169],
  'first-street-south': [614, 184],
  'mill-ruins-walk': [666, 30],
  'portland-avenue': [818, 111],
  'stone-arch-plaza': [847, -50],
  'chicago-avenue': [1013, 15],
  'guthrie-riverwalk': [1012, -151],
  'main-street-landing': [314, -372],
  'main-street-walk': [495, -457],
  'water-power-park': [624, -291],
  'pillsbury-courtyard': [697, -533],
  'bluff-trails': [880, -619],
  'sixth-avenue-se': [960, -775],
  'sixth-avenue-hill': [832, -969],
  'fifth-street-se': [808, -1165],
  'fifth-street-rise': [1019, -1324],
  'fifth-street-greenway': [1211, -1443],
  'dinkytown': [1437, -1543],
  'fourteenth-avenue-se': [1660, -1503],
  'east-river-road': [1777, -1322],
  'tenth-avenue-east': [1400, -1096],
  'greenway-underpass': [1619, -1154],
  'campus-riverwalk': [1836, -1135],
  'east-bank-campus': [2030, -1189],
  'washington-east-bank': [2231, -1147],
  'weisman-plaza': [2291, -962],
  'gold-medal-trail': [1184, -253],
  'remembrance-walk': [1317, -399],
  'falls-parkway': [1442, -565],
  'tenth-avenue-west': [1573, -721],
  'number-nine-landing': [1728, -773],
  'bohemian-trail': [1918, -848],
  'bohemian-climb': [2067, -737],
  'washington-west-bank': [2224, -714],
  'west-bank-campus': [2188, -554],
  'west-bank-plaza': [1952, -535],
  'boom-island-entrance': [-927, -130],
  'lower-main-street': [1098, -708],
  'falls-east-bank': [1248, -892],
  'dinkytown-greenway': [1218, -1088],
  'dinkytown-approach': [1547, -1344],
  'university-avenue-se': [1873, -1474],
  'campus-mall': [2076, -1335],
  'falls-west-bank': [1575, -460],
  'riverside-avenue': [1743, -553],
  'camden-west-bank': [-5180, -1074],
  'north-washington': [-4534, -898],
  'north-second-street': [-3835, -698],
  'lowry-west-bank': [-3217, -479],
  'great-northern-greenway': [-2702, -148],
  'ole-olson-park': [-2142, 9],
  'broadway-west-bank': [-1770, 177],
  'broadway-to-plymouth': [-1406, 339],
  'camden-east-bank': [-5140, -1510],
  'saint-anthony-parkway': [-4488, -1527],
  'marshall-street-ne': [-3768, -1442],
  'lowry-east-bank': [-3010, -1015],
  'marshall-south': [-2471, -724],
  'east-bank-trail': [-1977, -451],
  'broadway-east-bank': [-1564, -173],
  'broadway-to-graco': [-1297, -66],
  'east-river-parkway': [2608, -1061],
  'east-river-bend': [3210, -1436],
  'franklin-east-bank': [3755, -1616],
  'east-bank-bluffs': [4404, -1775],
  'gorge-east-bank': [5158, -1881],
  'lake-street-east-bank': [6020, -2110],
  'marshall-avenue-trail': [6536, -2110],
  'east-gorge-bend': [7160, -1738],
  'east-parkway-south': [7712, -1316],
  'east-approach-to-ford': [8450, -975],
  'ford-east-bank': [9070, -503],
  'west-river-parkway': [2602, -656],
  'west-river-bend': [3235, -1130],
  'franklin-west-bank': [3782, -1278],
  'west-bank-bluffs': [4394, -1369],
  'gorge-west-bank': [5105, -1566],
  'lake-street-west-bank': [5917, -1693],
  'west-gorge-bend': [6497, -1632],
  'west-parkway-south': [7077, -1178],
  'minnehaha-approach': [7745, -833],
  'west-approach-to-ford': [8367, -352],
  'ford-west-bank': [8844, -47],
}

const stations = Object.entries(trailheads)
export function nearestWalk(x, z) {
  let id, best = Infinity
  for (const [name, [u, v]] of stations) {
    const distance = (x - u) ** 2 + (z - v) ** 2
    if (distance >= best) continue
    id = name
    best = distance
  }
  return id
}

function areas(add) {
  const ballast = []
  shoulders(loop => ballast.push([...loop, loop[0]]), () => {})
  for (const polygon of [...features.parking, ...features.sand, ...ballast, fieldTurf]) {
    const kind = polygon === fieldTurf ? 15 : ballast.includes(polygon) ? 14 : features.sand.includes(polygon) ? 11 : 10
    const points = polygon.slice(0, -1).map(([x, z]) => new Vector2(x, z))
    if (points.length < 3) continue
    let length = 0, origin, dx, dz
    for (let i = 0; i < points.length; i++) {
      const a = points[i], b = points[(i + 1) % points.length]
      const d = a.distanceTo(b)
      if (d <= length) continue
      length = d
      dx = (b.x - a.x) / d
      dz = (b.y - a.y) / d
      origin = { x: a.x, z: a.y, station: 0 }
    }
    if (!length || inPark(origin.x, origin.z, 1)) continue
    const place = kind === 15 ? 'delasalle-stadium' : nearestWalk(origin.x, origin.z)
    for (const [i, j, k] of ShapeUtils.triangulateShape(points, [])) {
      const a = points[i], b = points[j], c = points[k]
      const start = { x: (a.x + c.x) / 2, z: (a.y + c.y) / 2, nx: (c.x - a.x) / 2, nz: (c.y - a.y) / 2, y: null, cap: 0 }
      const end = { x: b.x, z: b.y, nx: 0, nz: 0, y: null, cap: 0 }
      add(place, { start, end, kind, origin, dx, dz, radius: 0, taper: 0, area: true })
    }
  }
}

function network() {
  const reaches = new Map()
  function add(name, row) {
    if (!reaches.has(name)) reaches.set(name, [])
    reaches.get(name).push(row)
  }
  areas(add)
  pavement((start, end, kind, radius, width, x, z, bridge) => {
    const length = end.station - start.station
    const dx = (end.x - start.x) / length, dz = (end.z - start.z) / length
    const place = kind === 12 ? 'boom-island-bridge' : kind === 13 ? 'merriam-street-bridge' : nearestWalk(x, z)
    add(place, { start, end, kind, bridge, origin: start, dx, dz, radius, taper: (width - radius) / length })
  })
  return reaches
}

let infill
export function walkCrowns(name) {
  if (!infill) {
    infill = new Map()
    for (const [index, [x, z, height]] of crowns.entries()) {
      const owner = nearestWalk(x, z)
      if (!infill.has(owner)) infill.set(owner, [])
      infill.get(owner).push([x, z, height, index])
    }
  }
  return infill.get(name) ?? []
}

let borders
export function walkMargins(name) {
  if (!borders) {
    borders = new Map()
    margins((index, a, b, half) => {
      const owner = nearestWalk((a.x + b.x) / 2, (a.z + b.z) / 2)
      if (!borders.has(owner)) borders.set(owner, [])
      borders.get(owner).push([index, a, b, half])
    })
  }
  return borders.get(name) ?? []
}

let routes
export function walkSurvey(name) {
  routes ??= network()
  return routes.get(name) ?? []
}
