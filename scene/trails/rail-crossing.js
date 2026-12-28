import { markStrip } from '../geography/lines.js'
import { seedRandom } from '../model.js'
import { railHeight, islandRail, islandCrossings } from '../geography/rail-bed.js'
import { sides } from '../river/spans.js'
import { drum } from '../library/profiles.js'
import { lettering, signFrame } from './markers.js'

const nickel = 0xaaaead,
  tar = 0x242328,
  plate = 0xdad7cb
const facing = signFrame(...islandRail)
const length = Math.hypot(islandRail[2], islandRail[3])
function world(u, t) {
  return [-246.02 + (u * 0.979 - t * 0.204) / length, 42.2 + (u * 0.204 + t * 0.979) / length]
}

export function shoulders(add) {
  for (const { center, skew, low, high } of islandCrossings) {
    const point = (u, t) => world(u, center + u * skew + t)
    const mid = (u) => {
      const [x, z] = point(u, (high + low) * 0.5)
      return { x, z }
    }
    markStrip(mid(-6.1), mid(6.1), (high - low) * 0.5 + 2.19)
    for (const s of sides) {
      add([
        point(4.34 * s, low - 1.03),
        point(7.64 * s, low - 1.76),
        point(10.9 * s, low + 1.13),
        point(10.52 * s, high - 0.61),
        point(8.18 * s, high + 1.76),
        point(4.34 * s, high + 1.23),
      ])
    }
  }
}

function signs({ stamp }) {
  const blade = (id, words) =>
    stamp(id, 352, 46, (ctx, w, h) => {
      ctx.fillStyle = '#f8f7eb'
      ctx.fillRect(0, 0, w, h)
      for (const word of words) lettering(ctx, ...word, '#16161b', 800)
    })
  const crossing = blade('crossing', [['CROSSING', 176, 23, 307, 34]])
  const railroad = blade('railroad', [
    ['RAIL', 79, 23, 109, 34],
    ['ROAD', 278, 23, 125, 34],
  ])
  const count = stamp('two-tracks', 112, 82, (ctx, w, h) => {
    ctx.fillStyle = '#f0eee3'
    ctx.fillRect(0, 0, w, h)
    lettering(ctx, '2', 56, 26, 29, 38, '#16161b')
    lettering(ctx, 'TRACKS', 56, 62, 95, 23, '#16161b')
  })
  const target = stamp('red-lens', 128, 128, (ctx) => {
    const circle = (r, c) => {
      ctx.fillStyle = c
      ctx.beginPath()
      ctx.arc(64, 64, r, 0, Math.PI * 2)
      ctx.fill()
    }
    circle(64, '#8b8781')
    circle(62, '#191920')
    circle(44, '#0e0d11')
    circle(40, '#555257')
    circle(38, '#14131a')
    const lens = ctx.createRadialGradient(52, 87, 5, 64, 58, 42)
    lens.addColorStop(0, '#bd3022')
    lens.addColorStop(0.63, '#7e0d0f')
    lens.addColorStop(1, '#30080c')
    circle(35, lens)
  })
  return { railroad, crossing, count, target }
}

function meeting({ box, beam }, { center, skew, low, high, half }) {
  const n = Math.round((high - low) / 2.34)
  const span = (high - low) / n
  for (const s of sides) {
    for (const [u, wide] of [
      [0.672, 1.337],
      [2.17, 1.189],
      [3.78, 1.56],
    ]) {
      for (let i = 0; i < n; i++) {
        const t = center + u * s * skew + low + span * (i + 0.5)
        const y = railHeight(t)
        box(0x605247, u * s, y - 0.098, t, wide + 0.061, 0.156, span + 0.012)
        box(
          (i + Math.floor(u)) % 4 ? 0xbdb9ab : 0xaba9a2,
          u * s,
          y - 0.01,
          t,
          wide,
          0.166,
          span - 0.018,
          1,
          0,
          3,
        )
        for (const k of sides)
          for (const j of sides)
            box(
              0x594f48,
              u * s + k * wide * 0.327,
              y + 0.074,
              t + span * j * 0.286,
              0.055,
              0.009,
              0.124,
              0.58,
            )
      }
    }
    const u = s * 8.054
    const t = center + skew * u
    const point = (v) => [u, railHeight(t - s * v) + 0.052, t - s * v]
    beam(0xd6d2bb, point(0.08), point(half - 0.28), 0.327, 0.012)
  }
}

function signal(site, field, tiles, { center, skew, half }, s) {
  const { box, beam, panel } = site
  const u = 7.22 * s
  const t = center + u * skew - s * (half + 0.65)
  const y = railHeight(t) + 0.036
  const p = (d, h, v = 0) => [u + s * d, y + h, t - s * v]
  const [x, z] = world(u, t)
  field.dab(x, z, 1.45, 1.1)
  box(0x999180, ...p(0, -0.026), 0.77, 0.186, 0.73)
  box(0x54565a, ...p(0, 0.086), 0.412, 0.048, 0.433)
  drum(site, u, t, 0.094, y + 0.09, y + 5.37, nickel, 1, 10)
  for (const h of [0.21, 1.15, 2.62, 3.21, 3.92, 4.53, 5.22])
    drum(site, u, t, 0.12, y + h - 0.062, y + h + 0.061, 0x888888, 1, 10)
  box(0x66615c, ...p(-0.277, 0.77), 0.48, 0.59, 0.59)
  box(nickel, ...p(-0.277, 1.06), 0.53, 0.21, 0.723)
  box(0x929594, ...p(-0.277, 1.25), 0.446, 0.19, 0.612)
  box(0x8c8c89, ...p(-0.466, 0.69), 0.226, 0.81, 0.37)
  for (const k of sides) {
    const v = 0.393 * k
    beam(nickel, p(-0.18, 2.81, v), p(0.18, 2.81, v), 0.102)
    beam(nickel, p(0.0, 3.14), p(0.0, 3.14, v), 0.1)
    for (const direction of sides) {
      const face = direction * s
      const a = (index, r, d) => {
        const angle = (index * Math.PI) / 8
        return p(direction * d, 2.824 + Math.sin(angle) * r, v + direction * Math.cos(angle) * r)
      }
      facing(tiles.target, p(0.226 * direction, 2.824, v), 0.598, 0.598, face, 0)
      for (let i = 0; i < 16; i++) {
        panel(tar, [a(i, 0.293, 0.212), a(i + 1, 0.293, 0.212), p(0.212 * direction, 2.824, v)])
        panel(0x68635e, [a(i, 0.293, 0.21), p(0.052 * direction, 2.824, v), a(i + 1, 0.293, 0.21)])
        if (i > 7) continue
        const quad = [a(i, 0.19, 0.214), a(i + 1, 0.19, 0.214), a(i + 1, 0.19, 0.464), a(i, 0.19, 0.464)]
        panel(0x201f25, quad)
        panel(0x353439, quad.reverse())
      }
    }
    const h = 4.37,
      d = 0.13 + k * 0.032
    beam(plate, p(d, h - k * 0.476, -0.768), p(d, h + k * 0.476, 0.768), 0.052, 0.239, 1, 0.037)
    facing(k > 0 ? tiles.crossing : tiles.railroad, p(d + 0.029, h), 1.807, 0.235, s, 0, 0.092, k * 0.555)
  }
  box(0xe0ded1, ...p(0.136, 3.521), 0.068, 0.366, 0.5)
  facing(tiles.count, p(0.173, 3.521), 0.49, 0.368, s, 0, 0.08)
  box(0x626364, ...p(-0.512, 1.13, 0.247), 0.362, 0.208, 0.396)
  box(0x888b89, ...p(-0.582, 0.844, 0.394), 0.148, 0.656, 0.341)
  const arm = (h) => p(-0.585, h, 0.38 - 0.084 * (h - 1.156))
  for (let i = 0; i < 12; i++)
    beam(
      i % 2 ? 0xf4f3dc : 0xbd3026,
      arm(1.12 + i * 0.443),
      arm(1.12 + (i + 1) * 0.443),
      0.094,
      0.132,
      1,
      0.07,
    )
  for (const h of [2.844, 4.58, 6.26]) {
    const [u, y, t] = arm(h)
    box(0x581e1b, u, y, t + s * 0.098, 0.139, 0.158, 0.16)
    box(0x9a2014, u + s * 0.083, y, t + s * 0.098, 0.036, 0.091, 0.085)
  }
  box(nickel, ...p(-0.067, 5.462), 0.293, 0.191, 0.319)
}

export function crossings(works, field, markers) {
  const site = works.site('Island Avenue · BNSF crossings', ...islandRail)
  const tiles = signs(markers)
  paintedCut(markers, field)
  for (const lane of islandCrossings) {
    meeting(site, lane)
    for (const s of sides) signal(site, field, tiles, lane, s)
  }
  const { box } = site
  const u = 9.65,
    t = -283.86
  box(0x5b564d, u, 6.43, t, 1.935, 0.82, 2.17)
  box(0xbfbbb0, u, 8.07, t, 1.741, 2.524, 2.012)
  box(0x656660, u, 9.31, t, 1.944, 0.15, 2.16)
  for (const s of sides) {
    box(0x676863, u + s * 0.398, 7.878, t + 1.01, 0.799, 2.013, 0.049)
    box(0xaaaca6, u + s * 0.398, 7.878, t + 1.046, 0.758, 1.966, 0.072)
    for (let j = 0; j < 5; j++) box(0x646565, u + s * 0.398, 8.52 + j * 0.05, t + 1.09, 0.42, 0.019, 0.02)
    box(0x484345, u + s * 0.092, 7.75, t + 1.115, 0.063, 0.17, 0.043)
  }
  field.dab(-178.65, -233.73, 2.18, 0.93)
  site.finish()
}

function paintedCut({ stamp }, field) {
  const random = seedRandom(14729)
  const dark = ['#272125', '#382934', '#212227', '#172524', '#291d24']
  const paint = ['#bac2c1', '#a8a2b1', '#f2ebd9', '#858585', '#936155', '#d0a58e', '#ccc7bc']
  for (let i = 0; i < 6; i++) {
    const t = -230 + i * 11.26
    const tile = stamp('cut' + i, 424, 56, (ctx, w, h) => {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      for (let x = 12; x < w - 26; x += 10 + random() * 27) {
        const tag = new Path2D()
        const k = 0.37 + random() * 0.71
        tag.moveTo(x, 45)
        for (let j = 0; j < 8; j++) tag.lineTo(x + random() * 49, 48 - k * random() * 39)
        for (const [color, weight] of [
          [dark[i % 5], 9.6],
          [paint[Math.floor(random() * 7)], 6],
          [dark[(i + 1) % 5], 1.67],
        ]) {
          ctx.strokeStyle = color
          ctx.lineWidth = weight
          ctx.globalAlpha = 0.78
          ctx.stroke(tag)
        }
      }
    })
    const h = Math.min(0.963, 0.25 + 0.154 * i)
    facing(tile, [6.551, railHeight(t) + h * 0.56, t], 11.226, 1.05 + h, -1, 0)
    for (let j = -1; j <= 1; j++) {
      const [x, z] = world(7.81 + random() * 0.91, t + 3.72 * j)
      field.gardens.push([x, z, 2.34 + random() * 1.57, 2.86])
      field.dab(x, z, 2.78, 0.61)
    }
  }
}
