import * as T from 'three'
import sharp from 'sharp'
import { random } from './kit.mjs'
import { svgText } from './letters.mjs'

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}
globalThis.OffscreenCanvas = class {
  constructor(width, height) { this.width = width; this.height = height }
  getContext() { return { translate() {}, scale() {}, drawImage: image => { this.encoded = image.encoded } } }
  async convertToBlob() { return new Blob([this.encoded]) }
}

function texture(name, encoded, width, height, mime, srgb) {
  const image = new OffscreenCanvas(width, height)
  image.encoded = encoded
  const t = new T.Texture(image)
  t.name = name
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.minFilter = T.LinearMipmapLinearFilter
  t.flipY = false
  t.userData.mimeType = mime
  if (srgb) t.colorSpace = T.SRGBColorSpace
  return t
}

const raw = (data, w, h, channels) => sharp(Buffer.from(data), { raw: { width: w, height: h, channels } })

export async function colorMap(name, size, at, quality = 88) {
  const data = new Uint8ClampedArray(size * size * 3)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) data.set(at(x / size, y / size), (y * size + x) * 3)
  return texture(name, await raw(data, size, size, 3).jpeg({ quality, chromaSubsampling: '4:4:4' }).toBuffer(), size, size, 'image/jpeg', true)
}

export async function reliefMap(name, size, height, strength) {
  const h = new Float32Array(size * size)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) h[y * size + x] = height(x / size, y / size)
  const data = new Uint8ClampedArray(size * size * 3)
  const at = (x, y) => h[((y + size) % size) * size + (x + size) % size]
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength
    const l = Math.hypot(nx, ny, 1)
    data.set([nx / l * 127 + 128, ny / l * 127 + 128, 127 / l + 128], (y * size + x) * 3)
  }
  return texture(name, await raw(data, size, size, 3).png({ compressionLevel: 9 }).toBuffer(), size, size, 'image/png', false)
}

export async function surface(name, size, sample, { relief = 1, color = 90, detail = 88 } = {}) {
  const n = size * size, rgb = new Uint8ClampedArray(n * 3), orm = new Uint8ClampedArray(n * 3), height = new Float32Array(n)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const i = y * size + x, s = sample(x / size, y / size)
    rgb.set(s.rgb, i * 3); orm.set([255 * (s.ao ?? 1), 255 * s.rough, 255 * (s.metal ?? 0)], i * 3); height[i] = s.h ?? 0
  }
  const nor = new Uint8ClampedArray(n * 3), at = (x, y) => height[((y + size) % size) * size + (x + size) % size]
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const nx = (at(x - 1, y) - at(x + 1, y)) * relief, ny = (at(x, y + 1) - at(x, y - 1)) * relief, l = Math.hypot(nx, ny, 1)
    nor.set([nx / l * 127 + 128, ny / l * 127 + 128, 127 / l + 128], (y * size + x) * 3)
  }
  const encode = (data, quality) => raw(data, size, size, 3).jpeg({ quality, chromaSubsampling: '4:4:4', mozjpeg: true }).toBuffer()
  const [a, b, c] = await Promise.all([encode(rgb, color), encode(orm, detail), encode(nor, detail + 4)])
  return {
    map: texture(name + ' color', a, size, size, 'image/jpeg', true),
    orm: texture(name + ' occlusion roughness metalness', b, size, size, 'image/jpeg', false),
    normalMap: texture(name + ' normal', c, size, size, 'image/jpeg', false),
  }
}

export function noise(cells, seed) {
  const rnd = random(seed)
  const g = Float32Array.from({ length: cells * cells }, rnd)
  const s = t => t * t * (3 - 2 * t)
  return (u, v) => {
    const x = u * cells, y = v * cells, i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j)
    const q = (m, n) => g[((n % cells) + cells) % cells * cells + ((m % cells) + cells) % cells]
    return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b
  }
}

export function coursing(rows, minPanels, maxPanels, seed) {
  const rnd = random(seed)
  const table = Array.from({ length: rows }, () => {
    const n = minPanels + Math.floor(rnd() * (maxPanels - minPanels + 1))
    const shift = rnd()
    return Array.from({ length: n }, (_, i) => ({ at: (i + (rnd() - .5) * .5) / n + shift, tone: rnd() }))
      .map(p => ({ ...p, at: ((p.at % 1) + 1) % 1 })).sort((a, b) => a.at - b.at)
  })
  return (u, v) => {
    const y = v * rows, r = Math.min(rows - 1, Math.floor(y)), list = table[r]
    let k = list.length - 1
    for (let i = 0; i < list.length; i++) if (list[i].at <= u) k = i
    const next = list[(k + 1) % list.length].at
    const d0 = Math.min(Math.abs(u - list[k].at), 1 - Math.abs(u - list[k].at))
    const d1 = Math.min(Math.abs(next - u), 1 - Math.abs(next - u))
    return { across: y - r, joint: Math.min(d0, d1), tone: list[k].tone }
  }
}

export async function picture(name, w, h, body, quality = 88) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${body}</svg>`
  return texture(name, await sharp(Buffer.from(svg)).flatten({ background: '#000' }).jpeg({ quality, chromaSubsampling: '4:4:4' }).toBuffer(), w, h, 'image/jpeg', true)
}

const chevrons = (w, h, a, b, n) => Array.from({ length: n }, (_, i) => {
  const x = w * (i / n) * 1.3 - w * .15, s = w / n * .55
  return `<path d="M${x} 0h${s}l${h * .45} ${h / 2}l${-h * .45} ${h / 2}h${-s}l${h * .45} ${-h / 2}z" fill="${i % 2 ? a : b}" opacity="${.25 + .5 * i / n}"/>`
}).join('')

export const welcomeScreen = () => picture('prow display', 1024, 1024, `<defs><linearGradient id="g" x2="1" y2="1"><stop stop-color="#5b2d9e"/><stop offset="1" stop-color="#1c0b3d"/></linearGradient></defs><rect width="1024" height="1024" fill="url(#g)"/>${chevrons(1024, 1024, '#ffc62f', '#7d4bc4', 7)}${svgText('SKOL', 600, 540, 150, '#ffffff', { weight: .3 })}${svgText('GAME DAY', 600, 700, 66, '#ffc62f', { weight: .24 })}`)
const tally = (x, rows) => rows.map(([label, value], i) => `<rect x="${x}" y="${18 + i * 150}" width="190" height="140" fill="#170b30"/><rect x="${x}" y="${18 + i * 150}" width="190" height="42" fill="#4f2683"/>${svgText(label, x + 95, 50 + i * 150, 17, '#ffffff', { weight: .24 })}${svgText(value, x + 95, 134 + i * 150, 38, '#ffc62f', { weight: .24 })}`).join('')
export const boardScreen = () => picture('scoreboard display', 1536, 768, `<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#5b2d9e"/><stop offset="1" stop-color="#1c0b3d"/></linearGradient></defs><rect width="1536" height="768" fill="#0b0716"/>${tally(16, [['DOWN', '1ST'], ['TO GO', '10'], ['BALL ON', '35'], ['QTR', '2']])}${tally(1330, [['PASS', '186'], ['RUSH', '74'], ['TOTAL', '260'], ['PLAYS', '41']])}<svg x="222" y="18" width="1092" height="590" viewBox="0 0 1092 590"><rect width="1092" height="590" fill="url(#g)"/>${chevrons(1092, 590, '#ffc62f', '#8a5bd0', 9)}${svgText('SKOL', 546, 330, 190, '#ffffff', { weight: .3 })}${svgText('MINNESOTA', 546, 480, 72, '#ffc62f', { weight: .26 })}</svg><rect y="626" width="1536" height="142" fill="#120826"/><rect y="620" width="1536" height="6" fill="#ffc62f"/>${svgText('HOME', 150, 716, 34, '#ffffff', { weight: .24 })}${svgText('21', 330, 734, 74, '#ffc62f', { weight: .24 })}${svgText('10:45', 768, 734, 74, '#ffffff', { weight: .22 })}${svgText('14', 1206, 734, 74, '#ffc62f', { weight: .24 })}${svgText('GUEST', 1392, 716, 34, '#ffffff', { weight: .24 })}`)
export const ribbonScreen = () => picture('ribbon display', 1024, 64, `<rect width="1024" height="64" fill="#3a1c6e"/>${chevrons(1024, 64, '#ffc62f', '#6a3db0', 16)}<rect x="330" width="364" height="64" fill="#3a1c6e"/>${svgText('SKOL MINNESOTA', 512, 47, 22, '#ffffff', { weight: .26 })}`)

const MENUS = [['GRILL', '#7a1f2b', ['BRAT', 'BURGER', 'CHEESE CURDS']], ['TAPS', '#2b2350', ['LAGER', 'PALE ALE', 'CIDER']], ['SNACKS', '#1e3d3a', ['POPCORN', 'PRETZEL', 'NACHOS']], ['LOCAL', '#5a3a17', ['WALLEYE', 'WILD RICE', 'HOTDISH']], ['SWEETS', '#6b2350', ['DONUTS', 'ICE CREAM', 'COCOA']], ['DRINKS', '#1d3f63', ['WATER', 'LEMONADE', 'COFFEE']]]
const glowField = (id, a, b) => `<defs><radialGradient id="${id}" cx=".5" cy=".45" r=".75"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient></defs><rect width="512" height="220" fill="url(#${id})"/>`
const scatter = (n, draw) => Array.from({ length: n }, (_, i) => draw((i * .618034) % 1, (i * .754878) % 1, i)).join('')
const FOODS = [
  `${glowField('fa', '#7a2f1c', '#2a0d0a')}<ellipse cx="256" cy="178" rx="210" ry="22" fill="#1a0806" opacity=".6"/><rect x="66" y="92" width="380" height="86" rx="43" fill="#c98742"/><rect x="66" y="92" width="380" height="50" rx="25" fill="#e2ab66"/><rect x="44" y="76" width="424" height="58" rx="29" fill="#8f3a1e"/><rect x="60" y="82" width="392" height="16" rx="8" fill="#c2643a"/><path d="M76 108${Array.from({ length: 9 }, (_, i) => `q20 ${i % 2 ? 26 : -26} 40 0`).join('')}" fill="none" stroke="#f7c62f" stroke-width="11" stroke-linecap="round"/>`,
  `${glowField('fb', '#5b2d9e', '#1c0b3d')}<path d="M166 96h180l-26 116h-128z" fill="#f4f0e6"/>${[0, 1, 2].map(i => `<path d="M${184 + i * 58} 96h29l${-3 - i * 4} 116h-22z" fill="#5b2d9e"/>`).join('')}${scatter(46, (u, v, i) => `<circle cx="${160 + u * 192}" cy="${100 - v * 62 * (1 - Math.abs(u - .5) * 1.2)}" r="${13 + i % 4 * 2}" fill="${['#fff6d8', '#f7e3a4', '#fbedc0', '#f3d98e'][i % 4]}"/>`)}`,
  `${glowField('fc', '#c98a2a', '#4a2708')}<g fill="none" stroke-linecap="round"><path d="M176 176C70 120 120 26 206 52c60 18 96 80 128 124M336 176c106-56 56-150-30-124-60 18-96 80-128 124" stroke="#7c3b12" stroke-width="36"/><path d="M176 172C76 118 124 32 206 56c58 18 92 76 124 116M336 172c100-54 52-140-30-116-58 18-92 76-124 116" stroke="#a95b20" stroke-width="22"/><path d="M176 170C80 118 126 34 206 56M336 170c96-52 50-136-30-114" stroke="#cf7f35" stroke-width="16"/></g>${scatter(40, (u, v) => `<rect x="${130 + u * 250}" y="${46 + v * 120}" width="6" height="6" fill="#fff8ea" transform="rotate(${u * 90} ${130 + u * 250} ${46 + v * 120})"/>`)}`,
  `${glowField('fd', '#3d5a34', '#101d12')}<path d="M150 98q106-116 212 0z" fill="#c67a33"/><path d="M172 84q84-74 168 0" fill="none" stroke="#e5a65c" stroke-width="12" stroke-linecap="round"/><rect x="138" y="98" width="236" height="14" rx="7" fill="#6fae3c"/><rect x="146" y="112" width="220" height="12" fill="#d9402c"/><path d="M142 124h228l-30 20-26-14-34 18-34-18-32 16-30-16-26 10z" fill="#ffc62f"/><rect x="144" y="132" width="224" height="30" rx="14" fill="#5b2d19"/><rect x="150" y="162" width="212" height="32" rx="15" fill="#c67a33"/>`,
  `<rect width="512" height="220" fill="#4f2683"/>${chevrons(512, 220, '#ffc62f', '#7d4bc4', 8)}${svgText('SKOL', 256, 142, 84, '#ffffff', { weight: .3 })}`,
  `${glowField('ff', '#2c6b8f', '#0b2233')}${[0, 1, 2].map(i => `<g transform="translate(${120 + i * 106} 34)"><path d="M0 22h72l-9 146h-54z" fill="${['#f2b632', '#e2574a', '#8bc34a'][i]}"/><path d="M0 22h72l-2 30h-68z" fill="#ffffff" opacity=".55"/><rect x="-5" y="10" width="82" height="14" rx="6" fill="#f3f4f4"/><path d="M42 12l12-44" stroke="#f3f4f4" stroke-width="8"/></g>`).join('')}`,
]
export const menuScreen = () => picture('concession menu', 1536, 880, MENUS.map(([title, color, items], i) => `<g transform="translate(${i % 3 * 512} ${i < 3 ? 0 : 220})"><rect width="512" height="220" fill="${color}"/><rect width="512" height="56" fill="#ffc62f"/>${svgText(title, 20, 43, 24, '#1c1430', { weight: .28, align: 0 })}${items.map((t, k) => svgText(t, 22, 98 + k * 46, 18, '#f6f2e8', { weight: .22, align: 0 }) + svgText(String(8 + (i * 3 + k * 2) % 7), 478, 98 + k * 46, 18, '#ffc62f', { weight: .24, align: .5 })).join('')}</g>`).join('') + FOODS.map((body, i) => `<svg x="${i % 3 * 512}" y="${i < 3 ? 440 : 660}" width="512" height="220" viewBox="0 0 512 220">${body}</svg>`).join(''))

const words = (text, x, y, size, color = '#ffffff', weight = .24, align = .5) => svgText(text, x, y, size, color, { weight, align })
const turf = (w, h, n) => `<rect width="${w}" height="${h}" fill="#2c5a26"/>${Array.from({ length: n }, (_, i) => `<rect x="${i * w / n}" width="${w / n}" height="${h}" fill="${i % 2 ? '#33672b' : '#2c5a26'}"/><rect x="${i * w / n - 1}" width="2.5" height="${h}" fill="#dfe8d8" opacity=".8"/>`).join('')}`
const bowlPlan = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${Array.from({ length: 38 }, (_, i) => { const a = i * Math.PI / 19, b = a + .13, p = (r, q, t) => `${(r * Math.cos(t)).toFixed(1)} ${(q * Math.sin(t)).toFixed(1)}`; return `<path d="M${p(66, 46, a)}L${p(100, 78, a)}L${p(100, 78, b)}L${p(66, 46, b)}z" fill="${i % 19 === 4 ? '#ffc62f' : i % 2 ? '#7b55bd' : '#6a45ab'}"/>` }).join('')}<rect x="-46" y="-22" width="92" height="44" fill="#3c7a33"/>${[-30, -15, 0, 15, 30].map(k => `<rect x="${k - .6}" y="-22" width="1.2" height="44" fill="#fff"/>`).join('')}</g>`
const arrow = (x, y, s, turn, color = '#ffc62f') => `<path d="M-14 -5h14v-11l18 16l-18 16v-11h-14z" transform="translate(${x} ${y}) rotate(${turn}) scale(${s})" fill="${color}"/>`
const purple = (w, h, top = '#55299a', low = '#1c0b3d') => `<rect width="${w}" height="${h}" fill="${low}"/><path d="M0 0H${w}V${h * .55}L0 ${h * .8}z" fill="${top}" opacity=".75"/>`
const route = (d, color) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="5"/>`

const WIDE = [
  `${purple(512, 288)}${words('2ND 10:45', 256, 66, 28, '#ffffff')}${words('HOME', 120, 126, 20)}${words('GUEST', 392, 126, 20)}${words('21', 120, 236, 68, '#ffc62f', .22)}${words('14', 392, 236, 68, '#ffc62f', .22)}<rect x="252" y="110" width="4" height="130" fill="#ffc62f"/>`,
  `${turf(512, 288, 8)}<rect y="0" width="512" height="44" fill="#14082c"/>${words('3RD AND 4', 20, 34, 18, '#ffc62f', .24, 0)}${route('M200 90h60l40 -26h120', '#ffc62f')}${route('M200 150h110l50 60', '#ffffff')}${route('M200 210h50l30 40h90', '#ffc62f')}${[80, 110, 140, 170, 200, 230].map(y => `<circle cx="196" cy="${y + 8}" r="9" fill="#5b2d9e" stroke="#fff" stroke-width="2.5"/>`).join('')}${[86, 134, 176, 226].map((y, i) => `<path d="M${240 + i % 2 * 26} ${y}l14 14m0 -14l-14 14" stroke="#fff" stroke-width="4"/>`).join('')}`,
  `${purple(512, 288)}${chevrons(512, 288, '#ffc62f', '#8a5bd0', 7)}${words('SKOL', 256, 190, 88, '#ffffff', .3)}`,
  `<rect width="512" height="288" fill="#120826"/><rect width="512" height="50" fill="#4f2683"/>${words('DRIVE CHART', 22, 37, 20, '#ffffff', .24, 0)}${[[40, 180, 1], [220, 96, 0], [120, 250, 1], [310, 60, 0], [90, 330, 1]].map(([x, w, home], i) => `<rect x="30" y="${74 + i * 41}" width="452" height="24" fill="#2a2138"/><rect x="${x}" y="${74 + i * 41}" width="${w}" height="24" fill="${home ? '#8a5bd0' : '#9a9aa4'}"/><rect x="${x + w - 5}" y="${70 + i * 41}" width="5" height="32" fill="#ffc62f"/>`).join('')}`,
  `<rect width="512" height="288" fill="#ffc62f"/><path d="M0 288L200 0H512V288z" fill="#4f2683"/>${words('KICKOFF', 330, 112, 34)}${words('12:00', 330, 214, 58, '#ffc62f')}`,
  `<rect width="512" height="288" fill="#1b1030"/>${bowlPlan(170, 150, 1.45)}${words('FIND', 410, 92, 26)}${words('YOUR', 410, 142, 26)}${words('SEAT', 410, 192, 26, '#ffc62f')}`,
  `<rect width="512" height="288" fill="#160a30"/>${[['PASS', 186, 142], ['RUSH', 74, 96], ['TOTAL', 260, 238]].map(([t, a, b], i) => `${words(t, 256, 66 + i * 84, 17)}<rect x="${226 - a * .62}" y="${46 + i * 84}" width="${a * .62 - 30}" height="24" fill="#8a5bd0"/><rect x="316" y="${46 + i * 84}" width="${b * .62 - 30}" height="24" fill="#a8a8b0"/>${words(String(a), 190, 104 + i * 84, 17, '#ffc62f')}${words(String(b), 340, 104 + i * 84, 17, '#ffc62f')}`).join('')}`,
  `<rect width="512" height="288" fill="#86a9c4"/><rect y="196" width="512" height="92" fill="#33672b"/>${[0, 1, 2, 3].map(i => `<path d="M${40 + i * 130} 288L${150 + i * 66} 196" stroke="#e6ede0" stroke-width="4"/>`).join('')}<path d="M256 232v-74M176 158h160M176 158V24M336 158V24" stroke="#f0c419" stroke-width="9" fill="none"/><rect x="0" y="244" width="190" height="44" fill="#14082c"/>${words('REPLAY', 20, 277, 20, '#ffc62f', .24, 0)}`,
]
const TALL = [
  `${purple(324, 576)}${chevrons(324, 576, '#ffc62f', '#8a5bd0', 3)}${words('WELCOME', 162, 270, 34)}${words('SKOL', 162, 366, 58, '#ffc62f', .28)}`,
  `<rect width="324" height="576" fill="#ece9e2"/><rect width="324" height="92" fill="#4f2683"/>${words('MAIN LEVEL', 162, 60, 24)}${[['SECTIONS', 0], ['RESTROOMS', 0], ['ELEVATORS', -90], ['FIRST AID', 180], ['GUEST HELP', -90]].map(([t, turn], i) => `${arrow(46, 146 + i * 86, 1.25, turn, '#4f2683')}${words(t, 84, 158 + i * 86, 19, '#1d1a22', .22, 0)}<rect x="24" y="${188 + i * 86}" width="276" height="2" fill="#b9b4aa"/>`).join('')}`,
  `<rect width="324" height="576" fill="#1b1030"/>${words('LOWER BOWL', 162, 76, 25)}${bowlPlan(162, 250, 1.42)}<circle cx="248" cy="336" r="10" fill="#ffffff"/>${words('YOU ARE', 162, 448, 25)}${words('HERE', 162, 508, 34, '#ffc62f')}`,
  `<rect width="324" height="576" fill="#2a1158"/>${words('MAKE', 162, 86, 40)}${words('NOISE', 162, 160, 40, '#ffc62f')}${Array.from({ length: 9 }, (_, i) => { const h = [120, 210, 160, 290, 330, 250, 310, 180, 130][i]; return `<rect x="${26 + i * 31}" y="${548 - h}" width="22" height="${h}" fill="${i % 2 ? '#8a5bd0' : '#ffc62f'}"/>` }).join('')}`,
  `<rect width="324" height="576" fill="#17394d"/><path d="M162 110C200 180 232 220 232 268a70 70 0 0 1 -140 0C92 220 124 180 162 110z" fill="#8fd0ea"/>${words('REFILL', 162, 424, 40)}${words('STATION', 162, 494, 32, '#8fd0ea')}`,
  `<rect width="324" height="576" fill="#120826"/><rect width="324" height="84" fill="#ffc62f"/>${words('TODAY', 162, 60, 32, '#1c1430')}${[['DOORS', '10:00'], ['HORN', '11:55'], ['KICKOFF', '12:00'], ['HALF', '1:30']].map(([t, h], i) => `${words(t, 24, 160 + i * 108, 20, '#cfc3ea', .22, 0)}${words(h, 24, 208 + i * 108, 28, '#ffffff', .24, 0)}`).join('')}`,
]
export const venueScreens = () => picture('venue screens', 2048, 1152, [...WIDE.map((g, i) => `<svg x="${i % 4 * 512}" y="${i < 4 ? 0 : 288}" width="512" height="288">${g}</svg>`), ...TALL.map((g, i) => `<svg x="${i * 324}" y="576" width="324" height="576">${g}</svg>`)].join(''))
export const SCREEN_CELLS = {
  wide: WIDE.map((_, i) => [i % 4 / 4, i < 4 ? 0 : .25, (i % 4 + 1) / 4, i < 4 ? .25 : .5]),
  tall: TALL.map((_, i) => [i * 324 / 2048, .5, (i + 1) * 324 / 2048, 1]),
}
export const chillerScreen = () => picture('beverage cooler', 256, 440, `<rect width="256" height="440" fill="#dfe9ee"/><rect width="256" height="62" fill="#3a1c6e"/>${svgText('COLD', 128, 46, 26, '#ffffff', { weight: .28 })}${Array.from({ length: 5 }, (_, r) => `<rect y="${134 + r * 74}" width="256" height="7" fill="#6e7a80"/>` + Array.from({ length: 9 }, (_, c) => `<path d="M${8 + c * 27} ${134 + r * 74}v-40l6 -10v-9h9v9l6 10v40z" fill="${['#b5302a', '#2d6fb5', '#e08a1e', '#3f8f4d', '#5a3bb0'][(r * 2 + Math.floor(c / 3)) % 5]}"/>`).join('')).join('')}`)

const star = (x, y, r) => 'M' + Array.from({ length: 10 }, (_, i) => { const q = i % 2 ? r * .382 : r, a = i * Math.PI / 5; return `${(x + q * Math.sin(a)).toFixed(2)} ${(y - q * Math.cos(a)).toFixed(2)}` }).join('L') + 'z'
export const flagImage = () => picture('national flag', 988, 520, `${Array.from({ length: 13 }, (_, i) => `<rect y="${i * 40}" width="988" height="40" fill="${i % 2 ? '#e9e6df' : '#a3182f'}"/>`).join('')}<rect width="395" height="280" fill="#222a55"/><path d="${Array.from({ length: 9 }, (_, r) => Array.from({ length: r % 2 ? 5 : 6 }, (_, c) => star(33 + c * 65.8 + (r % 2) * 32.9, 28 + r * 28, 16)).join('')).join('')}" fill="#e9e6df"/>`)

export async function fieldMap() {
  const S = 34, W = 3808, H = 56 * S, Y = .9144
  const X = m => W / 2 + m * S, Z = m => H / 2 + m * S
  let b = `<rect width="${W}" height="${H}" fill="#24481d"/>`
  for (let i = 0; i < 20; i++) if (i % 2) b += `<rect x="${X((-50 + i * 5) * Y)}" y="0" width="${5 * Y * S}" height="${H}" fill="#294f21"/>`
  const line = (x0, z0, x1, z1, w, c = '#eef0ea') => `<rect x="${X(x0) - w * S / 2}" y="${Z(z0) - w * S / 2}" width="${(x1 - x0 + w) * S}" height="${(z1 - z0 + w) * S}" fill="${c}"/>`
  const half = 24.384
  b += line(-54.864 - .9, -half - .9, 54.864 + .9, half + .9, 1.83)
  b += `<rect x="${X(-54.864)}" y="${Z(-half)}" width="${109.728 * S}" height="${half * 2 * S}" fill="#264b1e"/>`
  for (let i = 0; i < 20; i += 2) b += `<rect x="${X((-50 + i * 5) * Y)}" y="${Z(-half)}" width="${5 * Y * S}" height="${half * 2 * S}" fill="#2c5524"/>`
  for (const s of [-1, 1]) {
    b += `<rect x="${X(s > 0 ? 45.72 : -54.864)}" y="${Z(-half)}" width="${9.144 * S}" height="${half * 2 * S}" fill="#371b66"/>`
    b += svgText('VIKINGS', X(s * 50.3) + (s > 0 ? -98 : 98), Z(0), 140, '#f4f1e6', { weight: .3, gap: .5, sx: 1.08, rotate: s > 0 ? 90 : -90 })
    b += line(s * 43.9 - .05, -.45, s * 43.9 + .05, .45, .1)
  }
  for (let i = -10; i <= 10; i++) b += line(i * 5 * Y, -half, i * 5 * Y, half, i === -10 || i === 10 ? .2 : .1)
  for (let i = -49; i < 50; i++) if (i % 5) for (const z of [-half + .5, -2.82, 2.82, half - .5]) b += line(i * Y, z - .3, i * Y, z + .3, .1)
  for (let i = -4; i <= 4; i++) {
    const n = String(50 - Math.abs(i) * 10)
    for (const s of [-1, 1]) for (const [k, ch] of [...n].entries()) {
      const side = (k ? 1 : -1) * (s > 0 ? 1 : -1)
      b += svgText(ch, X(i * 10 * Y + side * 1.05), Z(s * 14.6) + s * 30, 44, '#eef0ea', { weight: .24, rotate: s > 0 ? 0 : 180 })
    }
    if (i) for (const s of [-1, 1]) { const x = X(i * 10 * Y + Math.sign(i) * 2.5), z = Z(s * 14.6); b += `<path d="M${x} ${z - 9}v18l${Math.sign(i) * 30} -9z" fill="#eef0ea"/>` }
  }
  b += `<g opacity=".95"><circle cx="${X(0)}" cy="${Z(0)}" r="${4.2 * S}" fill="none" stroke="#f4f1e6" stroke-width="16"/><circle cx="${X(0)}" cy="${Z(0)}" r="${3.8 * S}" fill="#371b66"/>${svgText('MN', X(0), Z(0) + 62, 90, '#ffc62f', { weight: .3 })}</g>`
  return picture('field markings', W, H, b, 90)
}


const ripple = noise(9, 411), fleck = noise(128, 412), drift = noise(5, 413)
export const norseCarpet = () => colorMap('norseman loop carpet', 512, (u, v) => {
  const wave = Math.sin((v * 26 + Math.sin(u * Math.PI * 4) * .55 + ripple(u, v) * 1.4) * Math.PI * 2), loop = fleck(u, v) - .5, k = .92 + wave * .07 + loop * .26 + (drift(u, v) - .5) * .12
  return [128 * k, 91 * k, 66 * k]
})
const thread = noise(170, 421), shade = noise(4, 422)
export const linenWall = () => colorMap('linen wall covering', 512, (u, v) => {
  const k = 1 + (thread(u * .999, v * .12) - .5) * .09 + (thread(u * .12, v * .999) - .5) * .07 + (shade(u, v) - .5) * .05
  return [198 * k, 177 * k, 147 * k]
})
const oakGrain = noise(64, 431), oakTone = coursing(8, 1, 2, 432)
export const plankFloor = () => colorMap('pale oak plank', 512, (u, v) => {
  const { across, joint, tone } = oakTone(u, v), seam = Math.min(across, 1 - across) < .03 || joint < .002 ? .62 : 1
  const k = seam * (.84 + tone * .2 + (oakGrain(u * .16 + tone, v) - .5) * .2)
  return [186 * k, 163 * k, 132 * k]
})
const blockTone = (i, j, n) => { const q = Math.sin((i % n) * 127.1 + (j % n) * 311.7) * 43758.5453; return q - Math.floor(q) }, chipped = noise(96, 441), veined = noise(22, 442)
const STONES = [[206, 186, 150], [168, 132, 88], [112, 82, 54], [190, 164, 124], [138, 108, 74], [86, 64, 44]]
export const splitStone = () => surface('split face stone mosaic', 768, (u, v) => {
  const n = 8, row = Math.floor(v * 12), x = u * n + (row % 2) * .5, i = ((Math.floor(x) % n) + n) % n, fu = x - Math.floor(x), fv = v * 12 - row, tone = blockTone(i, row, 97), high = blockTone(i + 11, row + 5, 89), edge = Math.min(Math.min(fu, 1 - fu) * 1.5, fv, 1 - fv)
  const c = STONES[Math.floor(tone * 6)], k = (.74 + (chipped(u, v) - .5) * .42 + (veined(u, v) - .5) * .5) * (edge < .035 ? .5 : 1)
  return { rgb: c.map(q => q * k), rough: .82 - tone * .2, ao: edge < .035 ? .6 : 1, h: (edge < .035 ? 0 : .3 + high) * 9 + chipped(u, v) * 2.4 + veined(u, v) * 2 }
}, { relief: .5 })
const ringed = noise(6, 461), plankHash = n => { const t = Math.sin(n * 57.3 + 4.7) * 43758.5; return t - Math.floor(t) }
export const plankGrain = () => colorMap('black and white grain planks', 1024, (u, v) => {
  const across = (u + v) * 6, i = Math.floor(across), f = across - i, id = i % 6, length = (u - v + 2) * 2 + plankHash(id) * 2, j = Math.floor(length) % 2, end = length % 1
  if (f < .02 || end < .004) return [9, 9, 10]
  const field = ringed((length / 2 + plankHash(id + 9)) % 1, (f * .3 + plankHash(id * 3 + j)) % 1), band = (field * 5.5 + f * (3 + plankHash(id + j * 5) * 2)) % 1, light = (band < .7) !== (plankHash(id * 5 + j * 11) > .5)
  const k = light ? 206 + (field - .5) * 34 : 22 + (field - .5) * 14
  return [k, k * .985, k * .955]
}, 90)
const speck = noise(420, 462), tide = noise(6, 463), chip = noise(300, 464)
export const speckledRubber = () => colorMap('plum speckled rubber', 1024, (u, v) => {
  const k = .9 + tide(u, v) * .2, s = speck(u, v), c = chip(u, v)
  return c > .88 ? [92 * k, 72 * k, 112 * k] : s > .84 ? [76 * k, 44 * k, 56 * k] : s < .14 ? [26 * k, 15 * k, 28 * k] : [49 * k, 22 * k, 38 * k]
}, 84)
const pool = noise(5, 471), swirl = noise(17, 472), marble = noise(48, 473)
export const amberFloor = () => colorMap('acid stained amber floor', 1024, (u, v) => {
  const warp = (swirl(u, v) - .5) * .16, t = clampUnit((pool((u + warp + 1) % 1, (v + warp + 1) % 1) - .5) * 1.7 + .5 + (marble(u, v) - .5) * .42), blend = (p, q) => p + (q - p) * t
  return [blend(92, 176), blend(40, 104), blend(12, 30)]
}, 84)
const clampUnit = t => Math.min(1, Math.max(0, t))
export const amberFacets = () => {
  const S = 1024, n = 5, c = S / n, tones = ['#c8863a', '#d99a4a', '#b56f2c', '#e0a95e', '#a65f2a', '#cf8f55'], node = (x, y) => { const i = x % n, j = y % n; return `${x * c + (j === 0 ? (plankHash(i * 7) - .5) * c * .6 : (plankHash(i * 7 + j * 3) - .5) * c * .8) * (i ? 1 : 0)},${y * c + (i === 0 ? 0 : (plankHash(i * 5 + j * 11) - .5) * c * .8) * (j ? 1 : 0)}` }
  const shapes = Array.from({ length: n * n }, (_, q) => { const x = q % n, y = Math.floor(q / n), p = [node(x, y), node(x + 1, y), node(x + 1, y + 1), node(x, y + 1)], tone = k => tones[Math.floor(plankHash(q * 2 + k + 60) * tones.length)], turn = plankHash(q + 90) > .5; return [turn ? [p[0], p[1], p[2]] : [p[0], p[1], p[3]], turn ? [p[0], p[2], p[3]] : [p[1], p[2], p[3]]].map((t, k) => `<polygon points="${t.join(' ')}" fill="${tone(k)}" stroke="${tone(k)}" stroke-width="1"/>`).join('') })
  return picture('faceted amber bar front', S, S, shapes.join(''), 88)
}
export const silverMosaic = () => colorMap('silver ledge mosaic', 512, (u, v) => {
  const row = Math.floor(v * 32), x = u * 12 + (row % 2) * .5 + plankHash(row) * .3, i = ((Math.floor(x) % 12) + 12) % 12, f = x - Math.floor(x), g = v * 32 - row, k = Math.min(f * 2.6, (1 - f) * 2.6, g, 1 - g) < .09 ? 46 : 118 + plankHash(i * 13 + row * 7) * 96
  return [k * .96, k * .95, k * 1.06]
})
export const plaidCarpet = () => {
  const S = 1024, rows = 32, tones = ['#8c5a22', '#a67c34', '#54306a', '#9c907c', '#6f3b1f', '#2a2130', '#75507f', '#b3a78f'], bars = []
  for (let r = 0; r < rows; r++) { let x = -40 - plankHash(r * 3) * 60; for (let k = 0; x < S; k++) { const w = 34 + plankHash(r * 17 + k * 5) * 96, tone = tones[Math.floor(plankHash(r * 29 + k * 11) * tones.length)]; bars.push(`<rect x="${x}" y="${r * S / rows}" width="${w + 1}" height="${S / rows + 1}" fill="${tone}"/>`); if (plankHash(r + k * 23) > .62) bars.push(`<rect x="${x + 3}" y="${r * S / rows + 8 + plankHash(k) * 12}" width="${w - 6}" height="4" fill="#1b1620"/>`); x += w } }
  return picture('plaid club carpet', S, S, bars.join(''), 88)
}
export const patchworkCarpet = () => {
  const S = 1024, n = 8, c = S / n, tones = ['#301b50', '#46296e', '#80581c', '#8c8270', '#1e1824', '#5c301b', '#5b5765'], pick = q => tones[Math.floor(plankHash(q) * tones.length)]
  const cells = Array.from({ length: n * n }, (_, q) => { const x = q % n * c, y = Math.floor(q / n) * c, a = pick(q * 3 + 1), b = pick(q * 5 + 2), d = pick(q * 7 + 5), r = plankHash(q * 11), inset = c * (.14 + r * .1), round = c * (.08 + plankHash(q + 40) * .3), tall = r > .5; return `<rect x="${x}" y="${y}" width="${c + 1}" height="${c + 1}" fill="${a}"/><rect x="${x + inset}" y="${y + inset * .7}" width="${c - inset * 2}" height="${c - inset * 1.4}" rx="${round}" fill="${b}"/><rect x="${x + c * .36}" y="${y + c * (tall ? .28 : .38)}" width="${c * .28}" height="${c * (tall ? .44 : .24)}" rx="${round * .5}" fill="${d}"/>` })
  return picture('patchwork club carpet', S, S, cells.join(''), 88)
}
const strokes = (() => {
  const rnd = random(454)
  return Array.from({ length: 190 }, () => ({ x: rnd(), y: rnd(), r: .025 + rnd() * .075, from: rnd() * 6.28, sweep: 1.6 + rnd() * 2.6, wide: .0022 + rnd() * .0045, squash: .55 + rnd() * .45, turn: rnd() * 3.14, tone: rnd() }))
})()
export async function scrollCarpet() {
  const S = 1024, marks = strokes.flatMap(q => [-1, 0, 1].flatMap(i => [-1, 0, 1].map(j => ({ ...q, x: q.x + i, y: q.y + j })))).filter(q => q.x > -.12 && q.x < 1.12 && q.y > -.12 && q.y < 1.12)
  const arc = q => { const p = t => { const a = q.from + q.sweep * t, r = q.r * (1 - t * .35), x = r * Math.cos(a), y = r * Math.sin(a) * q.squash, c = Math.cos(q.turn), s = Math.sin(q.turn); return `${((q.x + x * c - y * s) * S).toFixed(1)} ${((q.y + x * s + y * c) * S).toFixed(1)}` }; return `<path d="M${Array.from({ length: 13 }, (_, i) => p(i / 12)).join('L')}" fill="none" stroke="${q.tone < .5 ? '#b9a78f' : q.tone < .72 ? '#6b2f4c' : '#8c7a86'}" stroke-width="${(q.wide * S * 1.4).toFixed(1)}" stroke-linecap="round"/>` }
  const tiles = Array.from({ length: 36 }, (_, i) => `<rect x="${(i % 6) * S / 6}" y="${Math.floor(i / 6) * S / 6}" width="${S / 6 + 1}" height="${S / 6 + 1}" fill="${['#2a1a29', '#3b1c30', '#241a2c', '#33203a'][(i * 7 + (i / 6 | 0) * 3) % 4]}"/>`).join('')
  return picture('scroll club carpet', S, S, tiles + marks.map(arc).join(''), 88)
}

const frameArt = (color, body) => `<rect width="512" height="384" fill="${color}"/>${body}`
const towers = (fill, y, list) => list.map(([x, w, h]) => `<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${fill}"/>`).join('')
const ART = [
  frameArt('#d9d0bd', `<path d="M40 270L150 110L214 232L300 150L470 250V270z" fill="#4f2683"/><path d="M150 110L214 232L300 150" fill="none" stroke="#efe8d8" stroke-width="5"/><path d="M40 270H470V282H40z" fill="#2a2430"/><circle cx="404" cy="92" r="30" fill="#e0a825"/>`),
  frameArt('#20303c', `${towers('#3d5868', 260, [[30, 50, 90], [92, 34, 130], [138, 56, 176], [206, 40, 118], [258, 48, 214], [318, 60, 150], [390, 38, 106], [438, 50, 78]])}${towers('#e0a825', 260, [[158, 4, 160], [280, 4, 196], [344, 4, 130]])}<rect y="260" width="512" height="124" fill="#14222c"/><path d="M0 292H512M60 318H452M130 344H382" stroke="#5f8194" stroke-width="4"/>`),
  frameArt('#ece6d8', `<rect y="150" width="512" height="22" fill="#6e6256"/>${Array.from({ length: 7 }, (_, i) => `<path d="M${10 + i * 72} 172v96h14c0-70 44-70 44 0h14v-96z" fill="#857868"/>`).join('')}<rect y="268" width="512" height="116" fill="#7f9aa6"/><path d="M0 300H200M170 326H420M60 352H300" stroke="#c9d6da" stroke-width="5"/>`),
  frameArt('#31592a', `${Array.from({ length: 9 }, (_, i) => `<path d="M${32 + i * 56} 26V358" stroke="#dfe8d8" stroke-width="3"/>`).join('')}<path d="M120 250C190 250 180 120 280 120H410" fill="none" stroke="#ffc62f" stroke-width="7"/><path d="M400 104l28 16l-28 16z" fill="#ffc62f"/>${[90, 130, 170, 210, 250, 290].map(y => `<circle cx="100" cy="${y}" r="12" fill="none" stroke="#fff" stroke-width="4"/>`).join('')}`),
  frameArt('#4f2683', `${chevrons(512, 384, '#ffc62f', '#7a4bc4', 5)}${svgText('SKOL', 256, 232, 104, '#ffffff', { weight: .28 })}`),
  frameArt('#e9e2d2', `<path d="M70 216Q256 330 442 216L418 262Q256 340 94 262z" fill="#6e3812"/><path d="M256 60V236" stroke="#3c1c09" stroke-width="8"/><path d="M150 78H362L340 186H172z" fill="#4f2683"/><path d="M203 78L212 186M256 78V186M309 78L300 186" stroke="#e0a825" stroke-width="10"/><path d="M442 216q24-34 10-66q34 22 18 74z" fill="#6e3812"/><path d="M40 306Q90 290 140 306T240 306T340 306T440 306" fill="none" stroke="#5f8194" stroke-width="7"/>`),
  frameArt('#c9bda4', `${bowlPlan(256, 192, 2.05)}`),
  frameArt('#1b1b20', `<path d="M96 290C120 170 220 96 410 84C330 130 268 200 246 296z" fill="#c9b68c"/><path d="M118 240L250 262M158 176L284 214M230 122L336 150" stroke="#2a1b12" stroke-width="13"/><path d="M92 296H250" stroke="#8a7446" stroke-width="16"/>`),
]
export const artPrints = () => picture('suite wall prints', 2048, 768, ART.map((g, i) => `<svg x="${i % 4 * 512}" y="${i < 4 ? 0 : 384}" width="512" height="384" viewBox="0 0 512 384">${g}</svg>`).join(''))
export const ART_CELLS = ART.map((_, i) => [i % 4 / 4, i < 4 ? 0 : .5, (i % 4 + 1) / 4, i < 4 ? .5 : 1])
