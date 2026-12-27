import { Color } from 'three'
import { pretendBrowser } from './browser.js'
import { signPrinter } from './signs.js'
import { assembleRiverfront } from './world.js'
import { harvest } from './harvest.js'
import { floorHeight } from '../../river/ground.js'
import { surfaceLevel } from '../../river/course.js'
import { bend, origin, skew } from '../../alignment.js'
import { onStrip } from '../../trails/lines.js'
import { replaced } from '../../tyler/masses.js'
import { ringed } from '../../tyler/ring.js'
import { walkStreets } from '../../street-plan.js'
import streetData from '../../assets/flight/streets.bin'
import { encodeTone } from '../../compile/soup.js'
import { FOAM, GLOW, PATH, STONE, WATER } from '../../library/finishes.js'

const hash = (x, z) => { const n = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return n - Math.floor(n) }

function plantTrees({ grow }, trees) {
  for (const { x, y, z, height, spread, wet, low, form } of trees) {
    const pick = hash(x, z), tone = hash(z, x), yaw = pick * 6.283
    const kind = low || height < 2.2 ? 'shrub' : form === 'wood' && height > 17 && y < 12 && pick < .4 ? 'cottonwood' : form === 'fan' || form === 'tall' ? 'americanElm' : wet || form === 'wood' ? 'bankTree' : 'tree'
    grow(kind, x, y, z, Math.max(.3, height), { spread: Math.min(2.4, Math.max(.6, spread)), yaw, tone })
  }
}

function layStones({ soup }, cells) {
  for (const { ledges, stones } of cells) for (const rows of [ledges, stones]) for (let i = 0; i < rows.length; i += 12) {
    const [x, y, z, , w, h, d, , c, s, seed, shelf] = rows.subarray(i, i + 12)
    if (!shelf && w < .22) continue
    const mix = (a, b) => a + (b - a) * seed
    const color = encodeTone(...(shelf ? [mix(.137, .397), mix(.114, .321), mix(.091, .239)] : [mix(.09, .30), mix(.08, .25), mix(.07, .18)]))
    const corner = (u, v, t, k) => {
      const j = ((seed * 91.7 + k * .37) % 1 - .5) * .5
      const a = u * w * (1 + j), b = t * d * (1 - j)
      return [x + a * c + b * s, y + v * h * (1 + j), z - a * s + b * c]
    }
    const top = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, t], k) => corner(u * .72, 1, t * .72, k))
    const foot = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, t], k) => corner(u, -.7, t, k + 4))
    const face = points => {
      const [p, q, r] = points
      const a = q.map((v, k) => v - p[k]), b = r.map((v, k) => v - p[k])
      const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n) || 1
      const ids = points.map(v => soup.vertex(v, n.map(m => m / l), color, STONE, seed * 255, 45))
      soup.join(ids[0], ids[1], ids[2])
      soup.join(ids[0], ids[2], ids[3])
    }
    face(top.slice().reverse())
    for (let k = 0; k < 4; k++) face([top[k], top[(k + 1) % 4], foot[(k + 1) % 4], foot[k]])
  }
}

function fillRiver({ soup }, geometry) {
  const { position } = geometry.attributes, index = geometry.index
  const tint = encodeTone(.075, .072, .05)
  const first = soup.vertices
  for (let i = 0; i < position.count; i++) soup.vertex([position.getX(i), position.getY(i), position.getZ(i)], [0, 1, 0], tint, WATER, 1)
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => first + (index ? index.getX(i + k) : i + k))
    const p = soup.position, up = (p[b * 3 + 2] - p[a * 3 + 2]) * (p[c * 3] - p[a * 3]) - (p[b * 3] - p[a * 3]) * (p[c * 3 + 2] - p[a * 3 + 2])
    const steep = Math.max(p[a * 3 + 1], p[b * 3 + 1], p[c * 3 + 1]) - Math.min(p[a * 3 + 1], p[b * 3 + 1], p[c * 3 + 1]) > .5
    if (steep) for (const v of [a, b, c]) soup.traits[v * 12 + 8] = FOAM
    soup.join(a, up > 0 ? b : c, up > 0 ? c : b)
  }
}

const inside = (x, z) => onStrip(x, z) || replaced(x, z) || ringed(x, z)

function layStreets({ soup, lamp, make }) {
  const dark = encodeTone(.171, .163, .15), pale = encodeTone(.36, .34, .305)
  walkStreets(streetData, (path, kind, width, lanes) => {
    const half = width / 2, code = kind > 7 ? 30 : kind < 3 ? 31 : 32 + Math.min(6, Math.max(1, Math.abs(lanes)))
    let last, travelled = 0
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1], [u, v] = path[i], length = Math.hypot(u - x, v - z)
      const nx = (z - v) / length, nz = (u - x) / length, count = Math.ceil(length / 12)
      for (let j = i === 1 ? 0 : 1; j <= count; j++) {
        const cx = x + (u - x) * j / count, cz = z + (v - z) * j / count
        const row = [-1, 1].map(side => {
          const px = cx + side * half * nx, pz = cz + side * half * nz, y = floorHeight(px, pz)
          return { id: soup.vertex([px, y + .03, pz], [0, 1, 0], kind < 3 ? pale : dark, PATH, code, side < 0 ? 1 : 255, Math.min(255, half * 8)), y, wet: y < surfaceLevel(px, pz) + .2, hidden: inside(px, pz) }
        })
        const blocked = row.some(r => r.wet) || row.every(r => r.hidden)
        if (last && !blocked && Math.abs(row[0].y - last[0].y) < 3) {
          soup.join(last[0].id, row[0].id, last[1].id)
          soup.join(last[1].id, row[0].id, row[1].id)
        }
        last = blocked ? undefined : row
        travelled += length / count
        if (kind > 3 && kind < 8 && travelled > 38 && last) {
          travelled = 0
          const side = j % 2 ? 1 : -1, px = cx + side * (half + .7) * nx, pz = cz + side * (half + .7) * nz, y = floorHeight(px, pz)
          if (inside(px, pz)) continue
          make.beam(4, [px, y - .2, pz], [px, y + 8.2, pz], .13, .13, 0x4c5052, 3)
          make.beam(4, [px, y + 8.1, pz], [px - side * nx * 1.8, y + 8.3, pz - side * nz * 1.8], .08, .08, 0x4c5052, 3)
          make.box(GLOW, px - side * nx * 1.9 - .22, px - side * nx * 1.9 + .22, y + 8.18, y + 8.24, pz - side * nz * 1.9 - .13, pz - side * nz * 1.9 + .13, 0xffd9a6, 1, 40, 140)
          lamp([px - side * nx * 1.9, y + 8.1, pz - side * nz * 1.9], 0xffc78a, 60, 26, [0, -1, 0], .05)
        }
      }
    }
  })
}

function floodTowers({ lamp }) {
  const c = Math.cos(skew), s = Math.sin(skew)
  for (const along of [-20.76, 169.5]) for (const across of [-21.31, -10.9, 0, 10.9, 21.31]) for (const face of [-1, 1]) {
    const z = along + face * 4.2, x = across + bend(z)
    lamp([origin + x * c + z * s, 11.6, z * c - x * s], 0xffc47c, 151, 34, [-face * s * .14, 1, -face * c * .14], .35)
  }
}

export default function riverfront(city, { type }) {
  const signs = signPrinter(type)
  const { root, trees, tufts, stones, pools, water } = assembleRiverfront(pretendBrowser(type), signs)
  const place = city.place('riverfront')
  const skipped = harvest(root, place.soup)
  if (process.env.VERBOSE) console.log(Object.fromEntries(skipped))
  signs.print(place.soup)
  place.radiate()
  floodTowers(place)
  layStones(place, stones)
  fillRiver(place, water)
  layStreets(place)
  plantTrees(place, trees)
  for (const { x, y, z, height, tall } of tufts) if (tall || hash(z, x) < .16) place.grow(tall && hash(x, z) < .06 ? 'blackEyedSusan' : 'grass', x, y, z, height * (tall ? 1.3 : 2), { yaw: hash(z, x) * 6.28, tone: hash(x, z) })
  const warm = new Color(0xffc382).getHex()
  for (const [x, z, size] of pools) place.lamp([x, floorHeight(x, z) + 3.6 * Math.sqrt(size), z], warm, 26 * size, 15 * size, [0, -1, 0], -.1)
}
