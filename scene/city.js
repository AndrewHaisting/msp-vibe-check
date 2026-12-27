import { shopsBlock } from './trails/st-anthony.js'
import { cinemaBlock } from './trails/main-street.js'
import { millBlock } from './trails/pillsbury.js'
import { campusBlock } from './trails/delasalle.js'
import { guthrieBlock } from './trails/guthrie.js'
import { westMills } from './trails/mills.js'
import { station, offset } from './trails/raceway.js'
import { islandHouse } from './trails/houses.js'
import * as T from 'three'
import { batch, seedRandom, surface, mesh } from './model.js'
import { postOffice } from './parkway/post-office.js'
import buildings from './assets/flight/city.bin'
import { district } from './district.js'
import { energyBlock } from './trails/energy-site.js'
import { bruininksBlock } from './trails/campus.js'
import { museumBlock } from './trails/museum-site.js'
import { sites } from './engine/catalog.js'
import { parcels, silhouettes } from './engine/coverage.js'
import { cityBlocks } from './blocks.js'
import { school } from './school.js'
import plan from './plan.json'
import heights from './roofs.json'

function highRises(scene, m, block, details) {
  const { box } = details
  const pink = 0xc38e71
  const recess = surface(0x382d2e)
  const rail = surface(0x907464)
  const cladding = surface(0xd2a489)
  function balconies(a, b, bottom, top, floors, sections) {
    const dx = b[0] - a[0],
      dz = b[1] - a[1]
    const length = Math.hypot(dx, dz)
    const heading = Math.atan2(-dz, dx)
    const floor = (top - bottom) / floors
    for (const [start, end] of sections) {
      const mid = (start + end) * 0.5
      const x = a[0] + dx * mid,
        z = a[1] + dz * mid
      const w = (end - start) * length
      const part = (mat, along, y, d, width, h, depth, tint) =>
        box(
          mat,
          x + (along * dx) / length - (d * dz) / length,
          y,
          z + (along * dz) / length + (d * dx) / length,
          width,
          h,
          depth,
          tint,
          heading,
        )
      for (const side of [-1, 1])
        part(cladding, side * w * 0.5, (bottom + top) * 0.5, 0.93, 0.52, top - bottom, 2.1)
      for (let i = 0; i < floors; i++) {
        const y = bottom + floor * i
        part(recess, 0, y + floor - 0.25, 0.93, w + 0.16, 0.47, 1.96)
        part(cladding, 0, y + 0.25, 1.85, w + 0.18, 0.53, 0.28)
        part(rail, 0, y + 1.02, 1.88, w, 0.11, 0.12)
      }
    }
  }

  const pin = [
    [5, -426],
    [12, -416],
    [39.5, -436],
    [39, -450],
    [30, -452],
    [6, -441],
  ]
  block(pin, 18.9, 86.8, 23, pink, 2)
  balconies(pin[1], pin[2], 18.9, 86.8, 23, [
    [0, 0.215],
    [0.48, 0.617],
    [0.702, 0.838],
  ])
  balconies(pin[0], pin[1], 18.9, 86.8, 23, [[0, 0.45]])
  const falls = [
    [-15, -411],
    [8, -415],
    [9, -403],
    [-13, -398],
  ]
  block(falls, 18.9, 63.6, 15, 0xbc886a, 2)
  for (let i = 0; i < 5; i++) {
    const x = -12 + 0.54 * i,
      z = -402 + 5.74 * i
    const path = [
      [x, z - 1],
      [9, z - 3.3],
      [8.1, z + 4.5],
      [x - 0.8, z + 6.8],
    ]
    block(path, 18.9, 61.6 - 5.86 * i, 15 - i * 2, 0xc39476, 2)
    balconies(path[3], path[2], 18.9, 61.6 - 5.86 * i, 15 - i * 2, [[0.3, 0.66]])
  }
  const crownWindow = surface(0x384052, { roughness: 0.31 })
  function crown(x, y, z, w, h, d) {
    const arch = new T.Shape()
    arch.moveTo(-w / 2, 0)
    arch.lineTo(-w / 2, h * 0.66)
    arch.quadraticCurveTo(0, h * 1.31, w / 2, h * 0.66)
    arch.lineTo(w / 2, 0)
    arch.closePath()
    for (let i = -1; i <= 1; i++) {
      const width = w * 0.147,
        height = h * (i === 0 ? 0.49 : 0.38)
      const dx = i * w * 0.204,
        dy = h * 0.476
      const cut = new T.Path()
      cut.moveTo(dx - width / 2, dy - height / 2)
      cut.lineTo(dx + width / 2, dy - height / 2)
      cut.lineTo(dx + width / 2, dy + height / 2)
      cut.lineTo(dx - width / 2, dy + height / 2)
      cut.closePath()
      arch.holes.push(cut)
      box(crownWindow, x + dx, y + dy, z + d / 2 - 0.4, width + 0.04, height + 0.04, 0.25)
    }
    mesh(
      scene,
      new T.ExtrudeGeometry(arch, { depth: d, bevelEnabled: false }),
      cladding,
      x,
      y,
      z - d / 2,
    )
  }
  crown(33.2, 86.4, -447.4, 11.7, 11.27, 11.2)
  crown(6.2, 60.4, -405, 7, 9.9, 9.8)
  box(cladding, -11.5, 65.06, -408.1, 8.8, 3.97, 6.8)

  const rive = [
    [249, -390],
    [247, -373],
    [258, -368],
    [274, -374],
    [294, -387],
    [294, -405],
    [273, -410],
    [267, -393],
  ]
  block(rive, 18.1, 70.6, 17, 0xb5967c, 2)
  const shaft = [
    [259, -391],
    [269, -371],
    [283, -378],
    [294, -388],
    [294, -405],
    [274, -411],
  ]
  block(shaft, 18.2, 91.9, 24, 0xb38b71, 2)
  balconies(shaft[1], shaft[2], 18.2, 91.9, 24, [
    [0.04, 0.51],
    [0.7, 0.92],
  ])
  balconies(shaft[2], shaft[3], 18.2, 91.9, 24, [[0.19, 0.8]])
  crown(271.5, 91.1, -391.5, 11.87, 9.62, 12.8)

  block(
    [
      [43, -678],
      [103, -672],
      [106, -697],
      [46, -703],
    ],
    14.9,
    96.8,
    25,
    0xc6c7be,
    3,
  )
  block(
    [
      [-87, -688],
      [-47, -684],
      [-43, -713],
      [-84, -717],
    ],
    12.2,
    69.8,
    18,
    0xa39583,
    1,
  )
  block(
    [
      [397, -508],
      [411, -488],
      [437, -517],
      [438, -530],
      [425, -529],
    ],
    14,
    54.8,
    12,
    0xbba788,
    1,
  )
  box(m.mortar, 88, 98.3, -692.1, 29.6, 4.08, 13.73, 0x5c5c5b, -0.092)
  box(m.mortar, -58.5, 72.8, -703, 22.3, 6.41, 13.2, 0x7a736a, -0.101)
  box(m.mortar, 418, 57.5, -511, 10, 6.76, 12, 0x938076, -0.14)
  block(
    [
      [417, -670],
      [435, -645],
      [465, -675],
      [453, -695],
    ],
    12.6,
    86.7,
    23,
    0x9b968b,
    3,
  )
  block(
    [
      [543, -582],
      [569, -550],
      [605, -566],
      [582, -603],
    ],
    13.1,
    79.06,
    21,
    0x9b8069,
    1,
  )
  return (n) => crownWindow.emissive.set(n ? 0xffcd75 : 0).multiplyScalar(1.33)
}

export function city(scene, m, maps, shadows) {
  const city = cityBlocks(scene, maps, shadows)
  const occluders = cityBlocks(scene, maps, shadows)
  const locate = parcels(sites)
  const context = new Map()
  function districtGroup(x, z) {
    const owner = locate(x, z)
    if (!owner) return city
    if (owner.replaced) return
    if (!context.has(owner.id)) context.set(owner.id, cityBlocks(scene, maps, shadows))
    return context.get(owner.id)
  }
  const random = seedRandom(9392)
  const details = batch(scene)
  const tints = [0xad907b, 0x9b8776, 0x965f44, 0xa6977f, 0xb29b80, 0x876557, 0x957465, 0xcebc9c]
  const podium = {
    93680819: [9.1, 21.4],
    140885484: [11.4, 25.5],
    718232906: [12, 30],
    120623700: [12.4, 21.8],
    125437526: [8, 28],
    65863411: [7.5, 14.2],
  }
  for (const { id, levels, outline } of plan.buildings) {
    if (outline.length < 3 || id === 65863452) continue
    const [base, top] = podium[id] ?? heights[id] ?? [6.8, 6.8 + (Number(levels) || 2) * 3.36 + 0.31]
    const floors = podium[id]
      ? Math.round((top - base) / 3.54)
      : Number(levels) || Math.max(1, Math.round((top - base) / 3.49))
    const hue = tints[Math.floor(random() * tints.length)]
    const kind = random() > 0.4 ? 0 : 1
    if (id === 1499667524 || id === 324307572) continue
    if (id === 39771719 || id === 80313504 || islandHouse(outline) || campusBlock(id) || cinemaBlock(id)) occluders.block(outline,base,top,floors,hue,kind)
    else if (id !== 23125944 && outline.some(([, z]) => z <= 80)) {
      const mean = axis => outline.reduce((sum, point) => sum + point[axis], 0) / outline.length
      districtGroup(mean(0), mean(1))?.block(outline, base, top, floors, hue, kind)
    }
  }
  function neighborhood(path, ...rest) {
    let x = 0, z = 0
    for (const [u, v] of path) {
      x += u / path.length
      z += v / path.length
    }
    const s = station(x, z), v = -offset(x, z)
    if (x === 606 && z === 71.625) return
    const custom = energyBlock(x,z) || bruininksBlock(x,z) || museumBlock(x, z) || shopsBlock(x, z) || millBlock(x, z) || westMills(s, v) || guthrieBlock(s, v)
    const group = custom ? occluders : districtGroup(x, z)
    group?.block(path, ...rest)
  }
  district(buildings, neighborhood, occluders.block)
  occluders.finish(true)
  const mail = postOffice(scene, m.stone.map)
  const wing = school(scene, m)
  const crowns = highRises(scene, m, city.block, details)
  details.finish()
  const lights = city.finish()
  const distant = silhouettes(scene, shadows, lights.mesh.material, sites, context)
  return (n) => {
    lights(n)
    distant(n)
    crowns(n)
    wing(n)
    mail(n)
  }
}
