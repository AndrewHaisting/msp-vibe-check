import * as T from 'three'
import { colorMap, reliefMap, surface, noise, welcomeScreen, boardScreen, ribbonScreen, fieldMap, menuScreen, chillerScreen, venueScreens, flagImage, norseCarpet, linenWall, plankFloor, splitStone, scrollCarpet, artPrints, plankGrain, speckledRubber, patchworkCarpet, amberFloor, amberFacets, silverMosaic, plaidCarpet } from './textures.mjs'

function solid(name, color, roughness, metalness = 0, extra = {}) {
  const m = new T.MeshStandardMaterial({ color, roughness, metalness, ...extra })
  m.name = name
  return m
}
const film = (name, color, opacity, roughness, metalness = 0) => solid(name, color, roughness, metalness, { transparent: true, opacity, depthWrite: false, side: T.DoubleSide })
const glow = (name, color, intensity, base = color) => solid(name, base, .5, 0, { emissive: new T.Color(color), emissiveIntensity: intensity })
const screen = (name, map, intensity) => solid(name, 0xffffff, .35, 0, { map, emissive: new T.Color(0xffffff), emissiveMap: map, emissiveIntensity: intensity })
const layered = (name, set, scale = 1, color = 0xffffff) => solid(name, color, 1, 1, { map: set.map, roughnessMap: set.orm, metalnessMap: set.orm, aoMap: set.orm, normalMap: set.normalMap, normalScale: new T.Vector2(scale, -scale) })

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

function zincSample() {
  const patch = noise(3, 21), cloud = noise(9, 22), run = noise(64, 23), grain = noise(256, 24), stretch = noise(128, 25)
  return (u, v) => {
    const tone = patch(u, v) * .5 + cloud(u, v) * .5
    const streak = run(u, v * .06 + .31)
    const brushed = stretch(u * .18, v)
    const k = 51 + (tone - .5) * 6 + (streak - .5) * 2 + (grain(u, v) - .5) * 4 + (brushed - .5) * 2
    return { rgb: [k * 1.025, k * .985, k * .975], rough: .48 + (cloud(u, v) - .5) * .07 + (streak - .5) * .04 + (grain(u, v) - .5) * .06, metal: .62, h: cloud(u, v * 2 % 1) * 2.1 + brushed * .34 + grain(u, v) * .12 }
  }
}

function pavingSample() {
  const cloud = noise(5, 31), mid = noise(37, 32), sand = noise(512, 33), pores = noise(400, 34), broom = noise(700, 35), stain = noise(13, 36), wet = noise(8, 37)
  const columns = 3, rows = 6
  return (u, v) => {
    const x = u * columns, y = v * rows, i = Math.floor(x), j = Math.floor(y), id = (i * 5 + j * 11) % 7
    const ex = Math.min(x - i, 1 - x + i) * 3, ey = Math.min(y - j, 1 - y + j) * 1.5, edge = Math.min(ex, ey)
    const joint = step(.007, .003, edge), arris = step(.022, .007, edge) * (1 - joint)
    const pore = step(.8, .92, pores(u, v)) * step(.35, .7, mid(u, v))
    const drip = step(.66, .86, stain(u, v)) * .55 + step(.72, .9, wet(u, v)) * .3
    const k = (133 + id * 2.1 + (cloud(u, v) - .5) * 7 + (mid(u, v) - .5) * 9 + (sand(u, v) - .5) * 15 - pore * 22 - drip * 8 + arris * 7) * (1 - joint * .68)
    const lines = (id % 2 ? broom(u, v * .02) : broom(u * .02, v)) - .5
    return { rgb: [k, k * .988, k * .962], rough: .86 - drip * .16 + (sand(u, v) - .5) * .1, ao: 1 - joint * .75, h: (1 - joint) * 3.2 + arris * -.7 - pore * .7 + lines * .5 + sand(u, v) * .3 }
  }
}

function polishedSample() {
  const cloud = noise(4, 41), mid = noise(23, 42), stones = noise(180, 43), sand = noise(420, 44), craze = noise(15, 45), tread = noise(260, 46), path = noise(7, 47)
  return (u, v) => {
    const x = u * 2, y = v * 2, edge = Math.min(Math.min(x % 1, 1 - x % 1), Math.min(y % 1, 1 - y % 1)) * 5
    const joint = step(.009, .004, edge), stone = step(.66, .8, stones(u, v))
    const crack = step(.012, 0, Math.abs(craze(u, v) - .5)) * step(.55, .8, mid(u, v))
    const chip = step(.74, .84, tread(u, v)) * step(.5, .72, path(u, v)), scuff = step(.52, .8, path(u, v))
    const k = (73 + (cloud(u, v) - .5) * 13 + (mid(u, v) - .5) * 6 + stone * 5 + chip * 13 + scuff * 5 + (sand(u, v) - .5) * 5 - crack * 10) * (1 - joint * .6)
    return { rgb: [k * 1.03, k * .975, k * .885], rough: .3 + (mid(u, v) - .5) * .12 + scuff * .16 + chip * .2 + joint * .4, ao: 1 - joint * .6, h: (1 - joint) * 2 }
  }
}

function castSample() {
  const cloud = noise(4, 51), mid = noise(27, 52), sand = noise(256, 53), holes = noise(170, 54)
  return (u, v) => {
    const x = u * 2, y = v * 2, edge = Math.min(Math.min(x % 1, 1 - x % 1), Math.min(y % 1, 1 - y % 1)) * 3
    const seam = step(.02, .006, edge), hole = step(.93, .985, holes(u, v)) * .7
    const tx = Math.min(Math.abs(x % 1 - .25), Math.abs(x % 1 - .75)) * 3, ty = Math.min(Math.abs(y % 1 - .25), Math.abs(y % 1 - .75)) * 3
    const tie = step(.034, .026, Math.hypot(tx, ty))
    const k = 143 + (cloud(u, v) - .5) * 14 + (mid(u, v) - .5) * 12 + (sand(u, v) - .5) * 9 - hole * 20 - seam * 13 - tie * 34
    return { rgb: [k, k * .985, k * .95], rough: .84 + (sand(u, v) - .5) * .08, ao: 1 - tie * .6 - hole * .2, h: seam * 1.1 - tie * 2.4 - hole * .5 + sand(u, v) * .18 }
  }
}

function plateSample() {
  const cloud = noise(6, 61), hair = noise(300, 62), smudge = noise(22, 63)
  return (u, v) => {
    const k = 82 + (cloud(u, v) - .5) * 9 + (hair(u * .02, v) - .5) * 9
    return { rgb: [k * 1.02, k * .99, k * .95], rough: .42 + (smudge(u, v) - .5) * .07 + (hair(u * .02, v) - .5) * .08, metal: .85, h: hair(u * .02, v) * .2 }
  }
}

function leafSample() {
  const hair = noise(512, 81), cloud = noise(5, 82), smudge = noise(24, 83), drag = noise(48, 84), fleck = noise(190, 85), dust = noise(11, 86)
  return (u, v) => {
    const x = u * .94, y = (1 - v) * 2.36, plate = x > .1 && x < .84 && y > .05 && y < .25
    const touch = Math.exp(-(((x - .05) / .06) ** 2) - ((y - 1.16) / .34) ** 2) * (.45 + smudge(u, v) * .9)
    const splash = step(.38, .01, y) * (.1 + dust(u, v) * .7)
    const streak = plate ? step(.68, .82, drag(u * .22, v * 1.6 % 1)) * step(.24, .1, y) : 0, nick = plate ? step(.86, .93, fleck(u * .4, v)) : 0
    const grain = (plate ? hair(u * .02, v) : hair(u, v * .02)) - .5
    const k = (plate ? 196 : 157) + grain * (plate ? 13 : 7) + (cloud(u, v) - .5) * 5 - touch * 9 - splash * (plate ? 5 : 15) - streak * 30 + nick * 12
    return { rgb: [k, k * 1.025 - splash * 2, k * 1.035 - splash * 5], rough: (plate ? .3 : .37) + grain * .12 - touch * .13 + splash * .2 + streak * .22 + (smudge(u, v) - .5) * .07, metal: (plate ? .9 : .75) - splash * .1 - streak * .15, h: grain * .12 - streak * .1 }
  }
}

function woodSample() {
  const tone = noise(20, 71), fibre = noise(256, 72)
  return (u, v) => {
    const x = u * 20, i = Math.floor(x), e = Math.min(x - i, 1 - x + i), gap = step(.16, .08, e)
    const k = (58 + tone(i / 20 + .02, .3) * 26 + (fibre(u, v * .04) - .5) * 16) * (1 - gap * .8)
    return { rgb: [k * 1.16, k * .9, k * .74], rough: .62, ao: 1 - gap * .7, h: (1 - gap) * 4 + fibre(u, v * .04) * .3 }
  }
}

export async function createMaterials() {
  const cloud = noise(6, 2), mid = noise(38, 8), weave = noise(256, 9), pile = noise(512, 10)
  const [zinc, paving, polished, cast, plate, leafFinish, wood, roofColor, turfColor, turfRelief, deckRelief, hallCarpet, mosaic, stone, walnutGrain, matting, display, board, ribbon, field, menu, chiller, venue, subway, lining, stripes] = await Promise.all([
    surface('weathered zinc', 1024, zincSample(), { relief: .5 }),
    surface('plaza concrete', 2048, pavingSample(), { relief: .9, color: 88, detail: 82 }),
    surface('polished concrete', 1024, polishedSample(), { relief: .7 }),
    surface('cast concrete', 1024, castSample(), { relief: .7 }),
    surface('brushed steel plate', 512, plateSample(), { relief: .4 }),
    surface('handled door aluminium', 1024, leafSample(), { relief: .35 }),
    surface('ribbed timber', 512, woodSample(), { relief: .5 }),
    colorMap('roof membrane', 1024, (u, v) => {
      const seam = Math.min((u * 4) % 1, 1 - (u * 4) % 1), weld = Math.min((v * 2 + Math.floor(u * 4) * .37) % 1, 1)
      const k = 106 + cloud(u, v) * 9 + mid(u, v) * 6 + (weave(u, v) - .5) * 5 - (seam < .006 ? 22 : seam < .02 ? 7 : 0) - (weld < .003 ? 18 : 0)
      return [k * .985, k, k * 1.02]
    }),
    colorMap('sideline turf', 512, (u, v) => {
      const k = .74 + weave(u, v) * .34 + cloud(u, v) * .1
      return [34 * k, 68 * k, 28 * k]
    }),
    reliefMap('turf pile', 512, (u, v) => pile(u, v) * 2.4 + weave(u * 3 % 1, v) * 1.6 + (Math.abs((v * 32) % 1 - .5)) * .8, 1.1),
    reliefMap('metal deck ribs', 256, u => Math.min(1, Math.max(0, Math.abs((u * 8) % 1 - .5) * 5 - .8)) * 3, .8),
    colorMap('herringbone hall carpet', 512, (u, v) => {
      const x = u * 4, column = Math.floor(x), lean = column % 2 ? x - column : 1 - x + column, y = v * 16 + lean * 2, plank = Math.floor(y), tone = [.62, 1, .78, 1.38, .7, .9, 1.2, .8][((plank + column * 3) % 8 + 8) % 8]
      const k = (66 + (weave(u, v * .3) - .5) * 26) * tone * (.86 + pile(u, v) * .28)
      return [k * .98, k * .98, k]
    }),
    colorMap('bronze glass mosaic', 256, (u, v) => {
      const x = u * 16, y = v * 16, i = Math.floor(x), j = Math.floor(y), grout = Math.min(x - i, 1 - x + i, y - j, 1 - y + j) < .07, t = Math.sin(i * 127.1 + j * 311.7) * 43758.5, h = t - Math.floor(t)
      const [r, g, b] = grout ? [44, 34, 28] : h < .34 ? [92, 58, 34] : h < .6 ? [138, 92, 54] : h < .82 ? [64, 42, 32] : [186, 142, 92]
      const k = grout ? 1 : .9 + (y - j) * .22
      return [r * k, g * k, b * k]
    }),
    colorMap('veined dark stone', 512, (u, v) => {
      const wander = cloud(u, v) * .7 + mid(u, v) * .16, vein = step(.022, 0, Math.abs(wander - .4)), gold = step(.012, 0, Math.abs(wander - .52)), fleck = step(.8, .95, weave(u, v)), k = 34 + mid(u, v) * 24
      return [k * 1.08 + vein * 84 + gold * 112 + fleck * 26, k * .9 + vein * 74 + gold * 78 + fleck * 22, k * 1.06 + vein * 92 + gold * 22 + fleck * 28]
    }),
    colorMap('dark walnut veneer', 512, (u, v) => {
      const band = pile(u * .16, v * .004) * .5 + weave(u * .5, v * .012) * .5, k = .62 + band * .82
      return [74 * k, 43 * k, 28 * k]
    }, 84),
    colorMap('entry matting', 256, (u, v) => { const k = 26 + pile(u, v) * 16 + ((u * 32) % 1 < .5 ? 4 : 0); return [k, k, k * 1.03] }),
    welcomeScreen(), boardScreen(), ribbonScreen(), fieldMap(), menuScreen(), chillerScreen(), venueScreens(),
    colorMap('white wall tile', 256, (u, v) => {
      const y = v * 6, r = Math.floor(y), x = u * 3 + r % 2 * .5, g = Math.min(x % 1, 1 - x % 1) * 3 < .05 || Math.min(y % 1, 1 - y % 1) * 1.5 < .05
      const k = g ? 150 : 205 + (Math.floor(x) * 7 + r * 3) % 5 * 2
      return [k, k * .99, k * .955]
    }),
    colorMap('interior wall panel', 512, (u, v) => {
      const x = u * 4 % 1, y = v * 2 % 1, id = (Math.floor(u * 4) * 3 + Math.floor(v * 2) * 5) % 7, joint = Math.min(x, 1 - x) < .012 || Math.min(y, 1 - y) < .006
      const k = joint ? 26 : 74 + id * .6 + (mid(u, v) - .5) * 6 + (Math.abs((u * 48) % 1 - .5) < .12 ? -7 : 0)
      return [k * .98, k, k * 1.03]
    }), flagImage(),
  ])
  const [norse, linen, oak, split, scroll, prints, grain, rubber, patchwork, amber, facets, ledge, plaid] = await Promise.all([norseCarpet(), linenWall(), plankFloor(), splitStone(), scrollCarpet(), artPrints(), plankGrain(), speckledRubber(), patchworkCarpet(), amberFloor(), amberFacets(), silverMosaic(), plaidCarpet()])
  const textured = (name, map, normalMap, roughness, metalness = 0, scale = 1, color = 0xffffff) => solid(name, color, roughness, metalness, { map, ...(normalMap && { normalMap, normalScale: new T.Vector2(scale, -scale) }) })
  return {
    zinc: layered('weathered zinc shingle', zinc),
    trim: solid('folded zinc trim', 0x2b2928, .44, .6),
    shadow: solid('cladding shadow gap', 0x121111, .9),
    copper: layered('russet soffit panel', zinc, .8, 0xc77c5e),
    lining: textured('envelope inner lining', lining, null, .8, .1),
    glass: film('blue gray curtain glass', 0x244d68, .5, .05, .46),
    clear: film('neutral entrance glass', 0x6f8b94, .22, .04, .1),
    etfe: film('milky inflated film', 0x9db7c5, .74, .3),
    mullion: solid('silver aluminium fin', 0xa7aeb0, .34, .7),
    anodised: solid('dark anodised cap', 0x596167, .42, .6),
    transom: solid('dark silicone joint', 0x1c2226, .5, .1),
    leaf: solid('painted pivot leaf steel', 0x9fa6a3, .44, .15),
    door: solid('clear anodised door frame', 0x9da2a3, .33, .75),
    doorLeaf: layered('handled door aluminium', leafFinish),
    access: solid('accessible blue vinyl', 0x1d4f9e, .5),
    steel: solid('light gray structural steel', 0x949b9a, .55, .15),
    bright: solid('brushed stainless hardware', 0xd0d3d4, .24, .9),
    gasket: solid('black gasket and shadow joint', 0x0b0c0d, .8),
    black: solid('satin black metal', 0x17181a, .42, .35),
    concrete: layered('cast concrete', cast),
    precast: solid('smooth precast concrete', 0x8d8a84, .82),
    floor: layered('polished concourse floor', polished),
    paver: layered('plaza concrete paving', paving),
    paverWarm: layered('plaza concrete paving warm pour', paving, 1, 0xf3eee6),
    paverWorn: layered('plaza concrete paving worn pour', paving, 1, 0xe4e3e1),
    plate: layered('brushed steel plate', plate),
    wood: layered('ribbed timber panel', wood),
    mat: textured('entry matting', matting, null, .97),
    granite: solid('dark granite curb', 0x4a4b4c, .5),
    roof: textured('single ply membrane', roofColor, null, .72, 0),
    deck: solid('ribbed deck underside', 0x85898c, .7, .1, { normalMap: deckRelief, normalScale: new T.Vector2(1, -1) }),
    baffle: solid('acoustic ceiling panel', 0xb3ada0, .95),
    roofInk: solid('roof wordmark', 0x23292f, .95),
    coping: solid('ridge walkway membrane', 0xd4d5d2, .8),
    standSign: glow('concession sign lettering', 0xffffff, .38, 0xf2f3f3),
    white: glow('illuminated white lettering', 0xffffff, .85, 0xf2f3f3),
    ink: solid('sign ink', 0x17181b, .6),
    decal: solid('white vinyl decal', 0xe8ebec, .6),
    gold: glow('gate lettering gold', 0xffb52a, 1.8, 0xe0a52c),
    violet: glow('gate lettering purple', 0x7a45d8, 1.6, 0x4a2590),
    stripe: solid('white band', 0xdfe2e2, .5, .1),
    seat: solid('purple seat shell', 0x40237a, .5),
    panelwall: textured('back of house panel', lining, null, .7, .1, 1, 0xffffff),
    flag: textured('national flag cloth', stripes, null, .85),
    tile: solid('glazed white wall tile', 0xd9d6cd, .3),
    panel: solid('warm gray wall panel', 0x77746f, .6),
    stencil: solid('gold section number', 0xe0a825, .6),
    heatlamp: glow('kitchen heat lamp', 0xff7a22, 2.2, 0xd8793a),
    fries: solid('golden fried food', 0xd99a3c, .7),
    ochreplastic: solid('mustard bottle', 0xe0a81e, .45),
    green: solid('painted sign green', 0x24563f, .5),
    violetPaint: solid('light purple mural paint', 0x5a35a0, .7),
    amberSign: glow('amber sign lettering', 0xffc45a, .9, 0xf3cf7c),
    subway: textured('white wall tile', subway, null, .28),
    red: solid('red extinguisher cabinet', 0xa81d1a, .4),
    menu: screen('concession menu display', menu, 1.2),
    venue: screen('venue screens', venue, 1.05),
    halo: glow('halo lit sign edge', 0xf4f7ff, 2.4, 0xf2f4f5),
    counter: solid('brushed stainless counter front', 0x9da1a2, .36, .7),
    gutter: solid('gutter membrane', 0x24282c, .7, .2),
    galvanised: solid('galvanised tray and conduit', 0x8f9596, .5, .55),
    chiller: screen('beverage cooler door', chiller, .9),
    screenfill: glow('suite television', 0x5a3bd0, 1.2, 0x2a1b55),
    standard: solid('cast seat standard', 0x2b2c31, .55, .3),
    premium: solid('charcoal club seat', 0x2a2830, .6),
    pad: solid('purple wall pad', 0x3f2080, .7),
    nosing: solid('aisle tread nosing', 0xd8c26a, .8),
    turf: textured('sideline turf', turfColor, null, .95),
    field: textured('football field', field, Object.assign(turfRelief, { channel: 1 }), .93, 0, .8),
    yellow: solid('goal post yellow', 0xf0c419, .45),
    jug: solid('orange drink cooler', 0xd9661f, .45),
    ivory: solid('ceremonial horn', 0xc9b68c, .38),
    carved: solid('carved drum shell', 0x6e3812, .36),
    relief: solid('drum carving', 0x3c1c09, .42),
    pine: solid('drum carriage pine', 0xa9702f, .5),
    hide: solid('drum head', 0xd8d4c2, .7),
    stage: solid('purple stage carpet', 0x3d2070, 1),
    pylon: solid('end zone pylon', 0xe8641b, .7),
    sculpture: solid('gold sculpture skin', 0xd7a21f, .3, .75),
    violetSkin: solid('purple sculpture skin', 0x5a4a80, .34, .7),
    mirror: solid('polished sculpture edge', 0xc8c8c6, .12, 1),
    bronze: solid('dark sculpture reverse', 0x35302c, .4, .7),
    timber: solid('oiled timber slat', 0x6b4e36, .72),
    planting: solid('ornamental planting', 0x4a5636, .95),
    bark: solid('locust bark', 0x4b4138, .95),
    leafage: solid('locust foliage', 0x4c6225, .8),
    cement: solid('gray cement bollard', 0x7f8484, .85),
    satin: solid('satin formed steel', 0x2f3236, .45, .75),
    barberry: solid('barberry hedge', 0x4d2221, .9),
    hedge: solid('spirea hedge', 0x466027, .9),
    maple: solid('columnar maple foliage', 0x3f5b25, .85),
    soil: solid('planting soil', 0x2a221b, 1),
    display: screen('prow display', display, 1.1),
    board: screen('scoreboard display', board, 1.6),
    ribbon: screen('ribbon display', ribbon, 1.5),
    lamp: glow('warm luminaire', 0xffd9a0, 5, 0xefe9dc),
    uplight: glow('linear truss light', 0xdfeaff, 3.2, 0xdfe4e6),
    flood: glow('sports lighting', 0xe9f2ff, 2.6, 0xe6eaee),
    suite: solid('suite back wall', 0x4a3c31, .85),
    walnut: solid('suite walnut', 0x33241b, .6),
    partition: solid('suite partition', 0x57524b, .85),
    mosaic: textured('bronze glass mosaic', mosaic, null, .22, .25),
    stone: textured('veined dark stone', stone, null, .16),
    walnutGrain: textured('dark walnut veneer', walnutGrain, null, .38),
    leather: solid('black tufted leather', 0x1b1b1d, .4),
    taupeWall: textured('taupe club wall', linen, null, .92, 0, 1, 0xa59d96),
    norseCarpet: textured('russet loop carpet', norse, null, 1),
    suiteWall: textured('linen wall covering', linen, null, .92),
    oak: textured('pale oak plank floor', oak, null, .55),
    split: layered('split face stone mosaic', split),
    scroll: textured('scroll club carpet', scroll, null, 1),
    prints: textured('framed wall prints', prints, null, .5),
    plankGrain: textured('black and white plank bar front', grain, null, .5),
    rubber: textured('plum speckled rubber floor', rubber, null, .72),
    patchwork: textured('patchwork club carpet', patchwork, null, 1),
    tabletop: textured('striped gray table top', oak, null, .32, 0, 1, 0x8d8780),
    paleSlat: solid('pale canopy slat', 0xc9b48f, .62),
    amberFloor: textured('acid stained amber floor', amber, null, .36),
    amberFacets: textured('faceted amber bar front', facets, null, .5),
    ledge: textured('silver ledge mosaic', ledge, null, .3, .2),
    facetNavy: solid('faceted midnight panel', 0x1d1a3f, .5, .1),
    plumWall: solid('deep plum club paint', 0x2e1b4c, .85),
    ochreWall: solid('ochre club paint', 0x9a6a2f, .85),
    umber: solid('dark brown club leather', 0x2a1b16, .42),
    quartzTop: solid('midnight quartz top', 0x12102a, .14, .1),
    ribbonShade: glow('lit canopy ribbon', 0xc9a2ff, 1.05, 0xdccdf0),
    clubJoist: solid('brown painted deck joist', 0x3b2a20, .85),
    plaid: textured('plaid club carpet', plaid, null, 1),
    creamFloor: solid('polished cream floor', 0xa39274, .38),
    creamWall: solid('cream club plaster', 0xcdbb95, .9),
    umberWall: textured('dark umber club wall', linen, null, .85, 0, 1, 0x40302a),
    seaGlass: solid('back painted sea glass', 0x35594f, .12, .1),
    terrazzo: solid('white terrazzo bar front', 0xb9b4c4, .4),
    lightRibbon: glow('zigzag light ribbon', 0xfff2e2, 2.6, 0xf4efe6),
    clubCeiling: solid('dark club ceiling', 0x1b1622, .95),
    clubDuct: solid('purple painted duct', 0x35264d, .6),
    clubWall: textured('charcoal club wall', linen, null, .9, 0, 1, 0x4b464f),
    banquette: solid('brown ribbed leather', 0x5a4238, .46),
    ochre: solid('gold ottoman leather', 0x6f5426, .45),
    lilac: solid('lilac gray upholstery', 0x54495f, .55),
    cream: solid('cream tufted leather', 0x9c8a62, .5),
    marble: solid('gold brown marble', 0x7a5c38, .28),
    slat: solid('cedar ceiling slat', 0x56331c, .6),
    barglow: glow('amber lit bar front', 0xff6a14, .5, 0x8c421a),
    shade: glow('drum shade fabric', 0xffdfb0, 1.25, 0xe9e2d4),
    slit: glow('purple light slit', 0x8a3cff, 1.7, 0x5b2aa8),
    purpleSign: solid('purple section number', 0x4f2683, .55),
    hallCarpet: textured('suite hall carpet', hallCarpet, null, 1),
    carpet: solid('suite carpet', 0x2f2b38, 1),
    exit: glow('exit sign green', 0x35ff8a, 2.2, 0x2f8f5c),
    beacon: glow('aviation beacon', 0xff1a12, 8, 0x8e1713),
    snow: solid('field boundary white', 0xf1f1ec, .8),
  }
}
