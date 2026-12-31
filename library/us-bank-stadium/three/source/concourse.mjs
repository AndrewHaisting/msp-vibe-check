import * as T from 'three'
import { V, UP, box, chamfer, merge, facing, mix } from './kit.mjs'
import { PLAZA } from './survey.mjs'
import { mount, letters } from './letters.mjs'
import { rod, rodX, rodZ, localFrame, BIN } from './entries.mjs'
import { sectionAt, number, signTint, venueScreen, overheadGuide, PEOPLE, EMBLEMS } from './wayfinding.mjs'

export const panel = (x0, x1, y0, y1, z, tile = 1, dir = 1) => facing(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z), V(0, 0, dir), tile)
const picture = (x0, x1, y0, y1, z, u0 = 0, u1 = 1, v0 = 0, v1 = 1) => {
  const g = panel(x0, x1, y0, y1, z), uv = g.attributes.uv, p = g.attributes.position
  for (let i = 0; i < 4; i++) uv.setXY(i, u0 + (u1 - u0) * (p.getX(i) - x0) / (x1 - x0), v1 - (v1 - v0) * (p.getY(i) - y0) / (y1 - y0))
  return g
}
const W = 9.9, H = 5.3
const menuCell = (x0, x1, y0, y1, z, k) => picture(x0, x1, y0, y1, z, (k % 3) / 3, (k % 3 + 1) / 3, Math.floor(k / 3) / 4, Math.floor(k / 3) / 4 + .25)
const MENU_ORDER = [0, 6, 1, 7, 10, 2, 9, 3, 8, 5]
const paperCup = (x, y, z) => new T.CylinderGeometry(.044, .033, .3, 14).translate(x, y + .15, z)
const lathe = (points, x, y, z, n = 18) => new T.LatheGeometry(points.map(([r, h]) => new T.Vector2(r, h)), n).translate(x, y, z)
const hole = (x0, x1, y0, y1, z, [a, b, c, d]) => [panel(x0, a, y0, y1, z, .6), panel(b, x1, y0, y1, z, .6), panel(a, b, y0, c, z, .6), panel(a, b, d, y1, z, .6)]

const BACK = -2.2, DEPTH = -2.94, DECK = 1.095
const PASSES = [[-2.5, -.4], [.4, 2.5]]

function kitchenPass([a, b], hot) {
  const mid = (a + b) / 2, w = b - a, y0 = 1.02, y1 = 2.12, shelf = y => chamfer(w - .06, .025, .56, .005, mid, y, (BACK + DEPTH) / 2)
  return {
    bright: [facing(V(a, y0, DEPTH), V(b, y0, DEPTH), V(b, y1, DEPTH), V(a, y1, DEPTH), V(0, 0, 1)), ...[[a, 1], [b, -1]].map(([x, k]) => facing(V(x, y0, BACK), V(x, y0, DEPTH), V(x, y1, DEPTH), V(x, y1, BACK), V(k, 0, 0))), facing(V(a, y1, BACK), V(b, y1, BACK), V(b, y1, DEPTH), V(a, y1, DEPTH), V(0, -1, 0)), chamfer(w + .12, .035, .84, .006, mid, y0 - .015, -2.55), ...[a - .03, b + .03].map(x => chamfer(.06, y1 - y0 + .06, .04, .004, x, (y0 + y1) / 2, BACK + .015)), chamfer(w + .12, .06, .04, .004, mid, y1 + .03, BACK + .015), shelf(1.52), ...(hot ? [] : [shelf(1.82)])],
    heat: hot ? [box(w - .3, .03, .07, mid, 1.97, -2.36), box(w - .3, .03, .07, mid, 1.97, -2.66)] : [],
    black: hot ? [chamfer(w - .16, .05, .5, .008, mid, 2.01, -2.5)] : [],
    lamp: hot ? [] : [box(w - .3, .025, .05, mid, y1 - .015, -2.4)],
    boat: hot ? Array.from({ length: 14 }, (_, i) => { const x = a + .19 + (i % 7) * (w - .38) / 6, y = i < 7 ? y0 + .008 : 1.537; return lathe([[.055, 0], [.085, .055], [.08, .055], [.05, .006]], x, y, -2.42, 10).applyMatrix4(new T.Matrix4()) }) : [],
    fries: hot ? Array.from({ length: 14 }, (_, i) => { const x = a + .19 + (i % 7) * (w - .38) / 6, y = i < 7 ? y0 + .05 : 1.58; return new T.SphereGeometry(.075, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, .7, 1).translate(x, y, -2.42) }) : [],
    satin: hot ? [] : Array.from({ length: 9 }, (_, i) => chamfer(.3, .11 + (i % 2) * .05, .4, .012, a + .22 + (i % 5) * .41, (i < 5 ? 1.09 : 1.6), -2.55)),
    cups: hot ? [] : Array.from({ length: 5 }, (_, i) => paperCup(a + .25 + i * .4, 1.835, -2.5).scale(1, 1, 1)),
  }
}

function terminal(x) {
  return {
    black: [chamfer(.36, .25, .025, .006, x, DECK + .32, -.33), chamfer(.24, .17, .018, .005, x, DECK + .27, -.17), rod(.045, .22, x, DECK + .12, -.26), chamfer(.24, .02, .22, .005, x, DECK + .012, -.26), chamfer(.085, .045, .16, .01, x + .27, DECK + .06, -.05), rod(.02, .05, x + .27, DECK + .025, -.06)],
    violet: [chamfer(.21, .14, .004, .001, x, DECK + .27, -.159)],
    stripe: [chamfer(.13, .02, .003, .001, x, DECK + .3, -.156), chamfer(.06, .006, .09, .001, x + .27, DECK + .085, -.06)],
  }
}

function dispenser(x) {
  return {
    bright: [chamfer(.44, .56, .42, .03, x, DECK + .4, -.42), chamfer(.46, .03, .5, .006, x, DECK + .02, -.38)],
    black: [chamfer(.4, .05, .1, .008, x, DECK + .1, -.2), ...[-.12, 0, .12].map(k => rod(.034, .07, x + k, DECK + .2, -.19)), chamfer(.45, .06, .44, .01, x, DECK + .7, -.42)],
    violet: [chamfer(.36, .22, .006, .002, x, DECK + .48, -.208)],
    stripe: [letters('FOUNTAIN', { size: .036, depth: .003, align: .5, weight: .2 }).translate(x, DECK + .46, -.205)],
  }
}

function popcornCart(x, z) {
  const w = .72, d = .5, y = .94
  return {
    red: [chamfer(w, .22, d, .01, x, y + .11, z), chamfer(w + .04, .16, d + .04, .012, x, y + 1.02, z)],
    bright: [-1, 1].flatMap(i => [-1, 1].map(k => chamfer(.03, .74, .03, .004, x + i * (w / 2 - .02), y + .58, z + k * (d / 2 - .02)))).concat(rod(.24, .14, x, y + .78, z)),
    clear: [panel(x - w / 2 + .03, x + w / 2 - .03, y + .22, y + .94, z + d / 2 - .02)],
    fries: Array.from({ length: 96 }, (_, i) => new T.IcosahedronGeometry(.042, 0).rotateY(i).translate(x + (hash(i) - .5) * (w - .16), y + .24 + hash(i + 90) * .13 * (1 - Math.abs(hash(i) - .5)), z + (hash(i + 200) - .5) * (d - .16))),
    stripe: [letters('POPCORN', { size: .08, depth: .006, align: .5, weight: .24 }).translate(x, y + .985, z + d / 2 + .022)],
    lamp: [box(w - .2, .02, .06, x, y + .93, z)],
  }
}

function condiments(x) {
  const bottle = (k, z) => lathe([[0, 0], [.038, 0], [.04, .02], [.04, .15], [.014, .19], [.008, .235], [0, .235]], x + k, DECK + .012, z, 14)
  return { bright: [chamfer(.62, .02, .26, .006, x, DECK + .008, -.12), chamfer(.62, .08, .012, .004, x, DECK + .05, .005)], red: [bottle(-.22, -.1), bottle(-.12, -.1)], gold: [bottle(-.02, -.1), bottle(.08, -.1)], green: [bottle(.18, -.1)] }
}

const hash = n => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v) }
const collect = (...kits) => { const out = {}; for (const kit of kits) for (const [k, list] of Object.entries(kit)) (out[k] ??= []).push(...list); return Object.fromEntries(Object.entries(out).filter(([, list]) => list.length)) }

function standKit() {
  const screens = MENU_ORDER.map((k, i) => [k, (i - 4.5) * .935]), top = 2.95
  return collect({
    wood: [panel(-W / 2, W / 2, 3.04, 5.2, .32, 2.4), ...[-1, 1].map(k => facing(V(k * W / 2, top, .32), V(k * W / 2, top, 0), V(k * W / 2, 5.2, 0), V(k * W / 2, 5.2, .32), V(k, 0, 0), 2.4))],
    black: [box(W, .12, .34, 0, 5.24, .16), box(W, .03, .02, 0, 3.05, .335), box(W - .5, .3, .06, 0, .15, .05), ...screens.map(([, x]) => chamfer(.915, .425, .05, .006, x, 2.6, -1.02)), rodX(.045, W - .3, 0, 2.86, -1.05), ...screens.filter((_, i) => i % 3 === 0).map(([, x]) => rod(.02, .12, x, 2.9, -1.05)), ...[-3.65, 3.65].map(x => chamfer(1.06, 2.05, .75, .02, x, 1.03, -2.2)), chamfer(5.9, .1, .5, .005, 0, .05, -1.95)],
    subway: [panel(-W / 2, -1.45, 0, 1, BACK, .6), panel(-1.45, W / 2, 0, 1, BACK, .6), ...hole(-W / 2, 0, 1, top, BACK, [...PASSES[0], 1.02, 2.12]), ...hole(0, W / 2, 1, top, BACK, [...PASSES[1], 1.02, 2.12])],
    band: [panel(-W / 2, W / 2, 2.72, 3.04, .335), facing(V(-W / 2, 2.72, .335), V(W / 2, 2.72, .335), V(W / 2, 2.72, .2), V(-W / 2, 2.72, .2), V(0, -1, 0)), facing(V(-W / 2, 2.72, .2), V(W / 2, 2.72, .2), V(W / 2, top, .2), V(-W / 2, top, .2), V(0, 0, -1))],
    ink: [...[-3.3, 0].map(x => letters('ORDER', { size: .13, depth: .004, align: .5, weight: .2 }).translate(x, 2.81, .336)), letters('PICK UP', { size: .13, depth: .004, align: .5, weight: .2 }).translate(3.3, 2.81, .336)],
    cups: [-1.98, -1.86, -1.74].map(x => paperCup(x, DECK, -.5)),
    napkin: [-4.05, .95, 4.2].map(x => chamfer(.2, .17, .15, .01, x, DECK + .085, -.02)),
    tile: [box(W, .06, 2.4, 0, 2.98, -1.1), box(.06, 3, 2.4, -W / 2 + .03, 1.5, -1.1), box(.06, 3, 2.4, W / 2 - .03, 1.5, -1.1)],
    plate: [panel(-W / 2 + .3, W / 2 - .3, .3, 1.05, .1, 2)],
    bright: [chamfer(W - .5, .05, .82, .012, 0, 1.07, -.27), chamfer(W - .7, .16, .02, .006, 0, .96, .112), ...Array.from({ length: 7 }, (_, i) => box(.006, .72, .006, (i - 3) * 1.55, .66, .103)), rodX(.04, W - .6, 0, .84, .22), ...[-1, 0, 1].map(k => rodZ(.03, .14, k * 3, .84, .16)), chamfer(5.9, .84, .5, .01, 0, .5, -1.93), chamfer(6.0, .04, .56, .008, 0, .94, -1.93), ...[-2, -1, 0, 1, 2].map(k => rodX(.025, .5, k * 1.16, .82, -1.66))],
    shadow: [-2.5, -1.5, -.5, .5, 1.5, 2.5].map(k => box(.008, .74, .004, k * 1.16, .5, -1.679)),
    band2: [chamfer(.36, 2.74, .5, .015, -W / 2 + .18, 1.37, .05), chamfer(.36, 2.74, .5, .015, W / 2 - .18, 1.37, .05), chamfer(.16, 1.64, .2, .01, -1.42, 1.92, .2), chamfer(.16, 1.64, .2, .01, 1.42, 1.92, .2)],
    menu: screens.map(([k, x]) => menuCell(x - .445, x + .445, 2.402, 2.798, -.993, k)),
    chiller: [-3.65, 3.65].map(x => picture(x - .46, x + .46, .3, 1.92, -1.822)),
    lamp: [box(W - 1, .03, .09, 0, 2.935, -.55), box(W - 1, .03, .05, 0, 2.935, .08), ...[-3.6, -1.8, 0, 1.8, 3.6].map(x => rod(.13, .02, x, 2.94, -1.7, 18))],
  }, kitchenPass(PASSES[0], true), kitchenPass(PASSES[1], false), terminal(-3.35), terminal(.15), dispenser(-2.35), dispenser(2.15), popcornCart(0, -1.92), condiments(3.35))
}

const exitWord = (x, y, z) => letters('EXIT', { size: .125, depth: .004, align: .5, weight: .2 }).translate(x, y - .0875, z)
function entryKit() {
  const o = 2.3
  return {
    wall: [...[-1, 1].map(k => panel(Math.min(k * o, k * W / 2), Math.max(k * o, k * W / 2), .16, H, 0)), panel(-o, o, 3.3, H, 0), ...[-1, 1].map(k => facing(V(k * o, 0, 0), V(k * o, 0, -3), V(k * o, 3.3, -3), V(k * o, 3.3, 0), V(-k, 0, 0))), facing(V(-o, 3.3, 0), V(o, 3.3, 0), V(o, 3.3, -3), V(-o, 3.3, -3), V(0, -1, 0))],
    black: [chamfer(.5, .27, .05, .01, 0, 2.95, -.2), ...[-1, 1].map(k => box(W / 2 - o, .16, .02, k * (W / 2 + o) / 2, .08, .01)), ...[-3.6, 3.6].map(x => box(.012, H, .006, x + .9, H / 2, .003)), box(W, .012, .006, 0, 3.3, .003)],
    bright: [chamfer(o * 2, .012, .2, .003, 0, .006, -.02), ...[-1, 1].map(k => chamfer(.08, 1.2, .08, .006, k * (o + .02), .6, .02)), ...[-1, 1].map(k => rodZ(.05, 2.8, k * (o - .09), .95, -1.5)), rod(.02, .5, 0, 3.05, .2)],
    lamp: [box(4, .03, .12, 0, 3.27, -.6), box(4, .03, .12, 0, 3.27, -2.2)],
    exit: [exitWord(0, 2.95, -.172)],
    red: [chamfer(.3, .7, .06, .012, 4.3, 1.35, .03)],
  }
}

function wallKit() {
  const openings = [-2.9, 2.9], half = .75
  const xs = [-W / 2, -2.9 - half, -2.9 + half, 2.9 - half, 2.9 + half, W / 2]
  return {
    wall: [panel(xs[0], xs[1], .16, H, 0), panel(xs[2], xs[3], .16, H, 0), panel(xs[4], xs[5], .16, H, 0), ...openings.map(x => panel(x - half, x + half, 2.5, H, 0)), ...openings.flatMap(x => [-1, 1].map(k => facing(V(x + k * half, 0, 0), V(x + k * half, 0, -1.6), V(x + k * half, 2.5, -1.6), V(x + k * half, 2.5, 0), V(-k, 0, 0))))],
    tile: openings.map(x => panel(x - half, x + half, 0, 2.5, -1.6)),
    black: [box(xs[1] - xs[0], .16, .02, (xs[0] + xs[1]) / 2, .08, .01), box(xs[3] - xs[2], .16, .02, 0, .08, .01), box(xs[5] - xs[4], .16, .02, (xs[4] + xs[5]) / 2, .08, .01), box(W, .012, .006, 0, 2.5, .003), box(.012, H - 2.5, .006, 0, (H + 2.5) / 2, .003), ...[-1.75, 1.75].map(x => chamfer(.4, .5, .02, .006, x, 1.72, .01))],
    decal: [-1.75, 1.75].map((x, i) => PEOPLE[i].clone().translate(x, 1.74, .0215)),
    bright: [...openings.flatMap(x => [-1, 1].map(k => chamfer(.06, 1.2, .06, .005, x + k * half, .6, .01))), ...[-.42, .42].map((x, i) => merge([chamfer(.46, .3, .42, .03, x, .78 + i * .13, .21), rod(.05, .05, x + .12, .97 + i * .13, .3), chamfer(.3, .5, .06, .01, x, .45, .03)]))],
    lamp: openings.map(x => box(1.1, .03, .12, x, 2.47, -.8)),
    red: [chamfer(.3, .7, .06, .012, 4.3, 1.35, .03)],
  }
}

const DEEP = -3.02
const joints = (list, y0 = .16, y1 = H) => list.map(x => box(.012, y1 - y0, .006, x, (y0 + y1) / 2, .003))
const outlet = (x, y) => chamfer(.09, .13, .012, .002, x, y, .006)
const strobe = (x, y) => merge([chamfer(.11, .15, .045, .006, x, y, .022), rodZ(.05, .03, x, y - .02, .05, 14)])
const ledge = (x0, x1, y = 1.08) => {
  const spans = Math.round((x1 - x0) / 2)
  return [chamfer(x1 - x0, .05, .42, .012, (x0 + x1) / 2, y, .22), ...Array.from({ length: spans + 1 }, (_, i) => chamfer(.05, .26, .34, .006, x0 + .3 + (x1 - x0 - .6) * i / spans, y - .15, .18))]
}
export const slant = (x, y0, y1, w, lean, z) => { const g = facing(V(x, y0, z), V(x + w, y0, z), V(x + w + lean, y1, z), V(x + lean, y1, z), V(0, 0, 1)); return g }

const shell = runs => ({
  wall: [...runs.map(([a, b]) => panel(a, b, .16, H, 0)), ...[-1, 1].map(k => facing(V(k * (W / 2 + .025), 0, 0), V(k * (W / 2 + .025), 0, DEEP), V(k * (W / 2 + .025), H, DEEP), V(k * (W / 2 + .025), H, 0), V(k, 0, 0))), facing(V(-W / 2, H, 0), V(W / 2, H, 0), V(W / 2, H, DEEP), V(-W / 2, H, DEEP), UP)],
  black: runs.map(([a, b]) => box(b - a, .16, .02, (a + b) / 2, .08, .01)),
})

function bowlEntry() {
  const o = 2.3, base = shell([[-W / 2, -o], [o, W / 2]])
  return {
    wall: [...base.wall, panel(-o, o, 3.3, H, 0)],
    black: [...base.black, box(W, .012, .006, 0, 3.3, .003), chamfer(.5, .27, .05, .01, 0, 3.12, -.2)],
    bright: [chamfer(o * 2, .012, .2, .003, 0, .006, -.02), ...[-1, 1].map(k => chamfer(.08, 1.2, .08, .006, k * (o + .02), .6, .02)), outlet(-3, .45)],
    lamp: [box(4, .04, .08, 0, H - .3, .05)],
    exit: [exitWord(0, 3.12, -.172)],
    stripe: [strobe(2.75, 2.5)],
  }
}
function bowlService() {
  const base = shell([[-W / 2, W / 2]]), door = .5
  return {
    wall: base.wall,
    black: [...base.black, ...joints([-1.9, 2.1]), box(W, .012, .006, 0, 4.0, .003), chamfer(.46, .27, .05, .006, door, 3.42, .03)],
    trim: [-1, 1].map(k => chamfer(.09, 2.6, .12, .008, door + k * 1.12, 1.3, .04)).concat(chamfer(2.33, .09, .12, .008, door, 2.62, .04)),
    bright: [...ledge(2.4, 4.7), chamfer(.1, .16, .03, .004, door + 1.42, 1.25, .015), outlet(-2.3, .45), outlet(2.9, .45), chamfer(2.1, .012, .2, .003, door, .006, .06)],
    exit: [exitWord(door, 3.42, .057)],
    stripe: [strobe(-1.4, 2.5)],
    lamp: [box(W - 1.4, .04, .08, 0, H - .3, .05)],
  }
}
function bowlTimber() {
  const base = shell([[-W / 2, W / 2]]), a = -4.3, b = 4.3
  return {
    wall: base.wall,
    black: [...base.black, box(W, .012, .006, 0, 4.0, .003), chamfer(b - a + .08, .05, .1, .006, 0, 3.52, .05), chamfer(b - a, .82, .03, .006, 0, .62, .02)],
    wood: [panel(a, b, 1.1, 3.5, .06, 2.4), ...[a, b].map(x => facing(V(x, 1.1, 0), V(x, 1.1, .06), V(x, 3.5, .06), V(x, 3.5, 0), V(Math.sign(x), 0, 0), 2.4))],
    bright: [...ledge(a, b), ...[-2.4, 0, 2.4].map(x => outlet(x, .72).translate(0, 0, .032)), rodX(.045, b - a - .4, 0, .28, .16), ...[-3.6, -1.2, 1.2, 3.6].map(x => rodZ(.03, .15, x, .28, .085))],
    lamp: [box(b - a - .4, .025, .05, 0, 3.47, .1)],
    stripe: [strobe(4.62, 2.5)],
  }
}
function bowlMural() {
  const base = shell([[-W / 2, W / 2]]), x0 = -4.5, x1 = 1.7, y0 = .75, y1 = 4.35
  return {
    wall: base.wall,
    black: [...base.black, ...joints([2.15]), chamfer(.86, 1.1, .06, .01, 3.9, 1.0, .03)],
    pad: [chamfer(x1 - x0, y1 - y0, .04, .006, (x0 + x1) / 2, (y0 + y1) / 2, .02)],
    violet: [slant(-4.0, y0, y1, .9, 1.5, .0405), slant(-1.1, y0, y1, .9, 1.5, .0405)],
    stencil: [slant(-2.75, y0, y1, .28, 1.5, .0405), slant(.05, y0, y1, .28, 1.5, .0405), letters('MINNESOTA', { size: .3, depth: .012, align: .5, weight: .22 }).translate(-1.4, 1.3, .041)],
    decal: [letters('SKOL', { size: 1.12, depth: .02, align: .5, weight: .27 }).translate(-1.4, 2.05, .041)],
    bright: [chamfer(.72, .34, .4, .03, 3.9, .86, .26), chamfer(.64, .62, .1, .012, 3.9, 1.36, .07), rod(.045, .05, 3.9, 1.32, .15), chamfer(.36, .02, .26, .004, 3.9, 1.04, .3), outlet(2.4, .45)],
    lamp: [box(x1 - x0 - .4, .04, .08, (x0 + x1) / 2, H - .3, .05)],
    red: [chamfer(.34, .74, .05, .01, 2.62, 1.35, .025)],
  }
}

const TABLE = { top: merge([rod(.76, .03, 0, 1.06, 0, 32)]), base: merge([rod(.075, 1.0, 0, .54, 0, 16), ...[0, 1].map(k => (k ? rodX : rodZ)(.06, .72, 0, .05, 0, 12))]) }
const pack = kit => Object.fromEntries(Object.entries(kit).map(([k, list]) => [k, merge(list)]))
const KITS = { stand: pack(standKit()), entry: pack(entryKit()), wall: pack(wallKit()) }
const BACKS = { entry: pack(bowlEntry()), service: pack(bowlService()), timber: pack(bowlTimber()), mural: pack(bowlMural()) }
const LEAF_PAIR = merge([-1, 1].map(k => chamfer(1.05, 2.54, .04, .004, .5 + k * .528, 1.28, .03)))
const LEAF_PULLS = merge([-1, 1].map(k => merge([chamfer(.03, .5, .04, .006, .5 + k * .12, 1.15, .085), chamfer(1.0, .2, .006, .002, .5 + k * .528, .14, .053)])))
const DISC = { rim: merge([rodZ(1.16, .06, 0, 0, .03, 48)]), face: new T.CircleGeometry(.52, 48).translate(0, 0, .0605) }
const TRACK_HEAD = { can: merge([rod(.13, .15, 0, -.09, 0, 20), rod(.03, .06, 0, -.01, 0, 10)]), lens: new T.CircleGeometry(.052, 20).rotateX(Math.PI / 2).translate(0, -.1655, 0) }
const SPEAKER = merge([new T.CylinderGeometry(.13, .19, .16, 24).translate(0, .16, 0), new T.CylinderGeometry(.19, .17, .3, 24).translate(0, -.07, 0), rod(.02, 1.6, 0, 1, 0, 8)])
const SKIN = { wood: 'wood', black: 'black', tile: 'tile', plate: 'counter', bright: 'bright', precast: 'precast', menu: 'menu', chiller: 'chiller', lamp: 'lamp', wall: 'panel', exit: 'exit', red: 'red', subway: 'subway', band: 'stripe', band2: 'stripe', ink: 'ink', cups: 'decal', napkin: 'satin', satin: 'satin', heat: 'heatlamp', boat: 'decal', fries: 'fries', clear: 'clear', gold: 'ochreplastic', green: 'green', shadow: 'shadow', decal: 'decal', trim: 'trim', stripe: 'stripe', pad: 'pad', violet: 'violetPaint', stencil: 'stencil' }
const placeKit = (s, M, key, kit, matrix) => { for (const [part, g] of Object.entries(kit)) s.place(`${key} ${part}`, g, M[SKIN[part]], matrix) }

export function standBay(s, M, f, name, index) {
  placeKit(s, M, 'concourse stand', KITS.stand, f.matrix)
  const sign = letters(name, { size: .46, depth: .07, align: .5, weight: .23 }), wide = sign.userData.width
  s.add(index % 3 === 1 ? M.amberSign : M.standSign, mount(sign, f.at(.62, 3.86, .42), f.right, UP))
  s.add(M.black, chamfer(wide + .3, .06, .1, .008, .62, 3.72, .37).applyMatrix4(f.matrix))
  const badge = f.matrix.clone().multiply(new T.Matrix4().makeTranslation(.62 - wide / 2 - .82, 4.16, .33))
  s.place('stand badge rim', DISC.rim, M.black, badge); s.place('stand badge face', DISC.face, [M.pad, M.red, M.green][index % 3], badge)
  s.add(M.standSign, EMBLEMS[index % EMBLEMS.length].clone().translate(0, 0, .066).applyMatrix4(badge))
}

export function restroomBay(s, M, f) {
  placeKit(s, M, 'concourse wall', KITS.wall, f.matrix)
  for (const [words, x] of [['MEN', -2.9], ['WOMEN', 2.9]]) s.add(M.decal, mount(letters(words, { size: .17, depth: .03, align: .5, weight: .23 }), f.at(x, 2.68, .01), f.right, UP))
}

export function serviceBay(s, M, f, title, leaf, show) {
  placeKit(s, M, 'bowl side service', BACKS.service, f.matrix)
  s.place('service door ' + leaf, LEAF_PAIR, M[leaf], f.matrix); s.place('service door pulls', LEAF_PULLS, M.bright, f.matrix)
  const text = (z, material, depth, weight) => s.add(material, mount(letters(title, { size: .15, depth, align: .5, weight }), f.at(.5, 2.86, z), f.right, UP))
  text(.03, M.halo, .01, .3); text(.045, M.ink, .02, .2)
  venueScreen(s, M, f.matrix, 'tall', show * 5 + 1, -3.4, 1.5); venueScreen(s, M, f.matrix, 'wide', show, -3.4, 3.2); venueScreen(s, M, f.matrix, 'wide', show + 3, 3.55, 2.3)
}

export function timberBay(s, M, f, show) {
  placeKit(s, M, 'bowl side timber', BACKS.timber, f.matrix)
  for (const [k, x] of [[1, -2.3], [4, 2.3]]) venueScreen(s, M, f.matrix, 'wide', show + k, x, 2.35, .06, 1.12)
}

export function muralBay(s, M, f, show) {
  placeKit(s, M, 'bowl side mural', BACKS.mural, f.matrix)
  venueScreen(s, M, f.matrix, 'wide', show + 5, 3.5, 3.0)
}

function pilaster(s, M, matrix, w) {
  const joints = [1.25, 2.5], levels = [.15, ...joints, H + .05]
  s.add(M.precast, merge(levels.slice(1).map((top, i) => chamfer(w, top - levels[i] - .012, .7, .012, 0, (top + levels[i]) / 2, .02))).applyMatrix4(matrix))
  s.add(M.shadow, chamfer(w - .03, H, .67, .004, 0, H / 2, .02).applyMatrix4(matrix))
  s.add(M.bright, merge([chamfer(w + .012, .15, .712, .004, 0, .075, .02), ...[-1, 1].flatMap(k => [chamfer(.06, 1.08, .004, .001, k * (w / 2 - .034), .7, .373), chamfer(.004, 1.08, .06, .001, k * (w / 2 + .003), .7, .336)])]).applyMatrix4(matrix))
}

export function sidelineBlock(s, M, { at, outward, advance, length }, [from, to], base, program, wall = 46.5) {
  const total = length(from, to, wall), step = total / program.length, frameAt = (a, d) => localFrame(at(a, d, base), outward(a))
  program.forEach(([kind, title, leaf], i) => {
    const f = frameAt(advance(from, (i + .5) * step, wall), wall + .02)
    if (kind === 'stand') standBay(s, M, f, title, i)
    if (kind === 'restroom') restroomBay(s, M, f)
    if (kind === 'service') serviceBay(s, M, f, title, leaf, i)
    if (kind === 'timber') timberBay(s, M, f, i * 2)
    if (kind === 'mural') muralBay(s, M, f, i)
    const back = localFrame(f.at(0, 0, DEEP), f.n.clone().negate())
    s.add(M.panelwall, panel(-step / 2 - .6, step / 2 + .6, 0, H + .1, .02, 6).applyMatrix4(back.matrix))
  })
  for (let i = 0; i <= program.length; i++) {
    const p = frameAt(advance(from, i * step, wall), wall)
    pilaster(s, M, p.matrix, Math.max(1.15, step - 9.6))
    if (i % 2) for (const o of [0, .72]) { const m = localFrame(p.at(o - .36, 0, .75), p.n).matrix; for (const [k, mat] of [['shell', M.black], ['slats', M.bright], ['mouth', M.shadow]]) s.place('concourse bin ' + k, BIN[k], mat, m) }
  }
  for (const [a, k] of [[from, -1], [to, 1]]) {
    const end = frameAt(a, wall), out = end.right.clone().multiplyScalar(-k), side = localFrame(end.at(0, 0, DEEP / 2 - .1).addScaledVector(out, .5), out)
    s.add(M.precast, chamfer(-DEEP + .3, H + .1, .2, .02, 0, H / 2, 0).applyMatrix4(side.matrix))
    number(s, signTint(M, sectionAt(a)), sectionAt(a), .62, side.at(0, 2.35, .102), side.right)
    s.add(M.black, chamfer(-DEEP, .16, .24, .01, 0, .08, 0).applyMatrix4(side.matrix))
  }
}

export function streetConcourse(s, M, { at, advance, length }, span, base) {
  const total = length(...span, 46.5), n = Math.round(total / 3.4)
  for (let i = 0; i < n; i++) for (const d of [48.2, 53, 57.5]) { const a = advance(span[0], (i + .5) * total / n, 46.5); s.block(M.lamp, at(a, d, base + 5.72), 1.5, .05, .16, -a * Math.PI / 180) }
}

export function overheadServices(s, M, { at, outward, ring, span, advance, length, soffit }) {
  const total = length(...span, 46.5)
  for (const a of [-60, -35, -15, 14, 32, 58, 84, 106, 128, 152, 200, 222]) {
    const low = soffit(a) < 25, guide = localFrame(at(a, 49.2, PLAZA + (low ? 3.75 : 4.7)), outward(a + 90)), before = [sectionAt(a - 32), sectionAt(a - 6)], after = [sectionAt(a + 6), sectionAt(a + 32)]
    overheadGuide(s, M, guide, low ? soffit(a) : 26.6, [[...after, { text: 'RESTROOMS', turn: Math.PI }], [...before, { text: 'RESTROOMS', turn: 0 }]])
  }
  const tees = Math.round(total / 2.45)
  for (let i = 0; i < tees; i++) { const a = advance(span[0], (i + .5) * total / tees, 46.5); s.beam(M.precast, at(a, 46.8, 26.95), at(a, 51.9, 26.95), .22, .85) }
  const loop = ring(...span, 48, 3)
  loop.forEach((a, i) => {
    if (!i) return
    const b = loop[i - 1]
    s.tube(M.steel, at(b, 48.4, 25.4), at(a, 48.4, 25.4), .82)
    s.tube(M.bright, at(a, 48.4, 25.4).add(outward(a + 90).multiplyScalar(-.03)), at(a, 48.4, 25.4).add(outward(a + 90).multiplyScalar(.03)), .87)
    for (const [d, y, w, m] of [[49.6, 25.9, .11, M.black], [49.9, 25.8, .07, M.black], [47.5, 25.9, .16, M.precast]]) s.tube(m, at(b, d, y), at(a, d, y), w)
    if (i % 2) { const p = at(a, 49.6, 25.9), along = outward(a + 90).multiplyScalar(.07); s.tube(M.red, p.clone().sub(along), p.clone().add(along), .16); s.tube(M.black, p, p.clone().add(V(0, -.5, 0)), .035); s.block(M.bright, p.clone().add(V(0, -.52, 0)), .05, .05, .05) }
    for (const d of [49.02, 49.32]) s.beam(M.galvanised, at(b, d, 25.1), at(a, d, 25.1), .025, .1)
    const rungs = 8
    for (let k = 0; k < rungs; k++) { const c = b + (a - b) * k / rungs; s.beam(M.galvanised, at(c, 49.02, 25.08), at(c, 49.32, 25.08), .04, .02) }
    if (i % 4 === 1) s.place('pendant speaker', SPEAKER, M.black, new T.Matrix4().setPosition(at(a, 50, soffit(a) < 25 ? 20.5 : 23.9)))
  })
  const lights = Math.round(total / 6)
  for (let i = 0; i < lights; i++) {
    const a = advance(span[0], (i + .15) * total / lights, 48), b = advance(span[0], (i + 1.05) * total / lights, 48), y = PLAZA + 6.6
    const p = at(a, i % 2 ? 47.6 : 53, y), q = at(b, i % 2 ? 53 : 47.6, y)
    s.beam(M.leaf, p, q, .1, .12); const heads = Math.round(p.distanceTo(q) / 1.15)
    for (let k = 0; k < heads; k++) { const m = new T.Matrix4().setPosition(mix(p, q, (k + .5) / heads).add(V(0, -.05, 0))); s.place('track head can', TRACK_HEAD.can, M.leaf, m); s.place('track head lens', TRACK_HEAD.lens, M.lamp, m) }
    for (const t of [.12, .8]) { const h = mix(p, q, t); s.tube(M.black, h, h.clone().setY(soffit(a)), .02) }
  }
}

export function columnMarks(s, M, frame, label, half, high = 7.4) {
  for (const k of [1, -1]) {
    const f = localFrame(frame.at(0, 0, 0), frame.right.clone().multiplyScalar(k))
    number(s, signTint(M, label), label, .4, f.at(0, 2.5, half + .001), f.right)
  }
  s.place('column outlet', COLUMN_FITTINGS.outlet, M.bright, frame.matrix.clone().multiply(new T.Matrix4().makeTranslation(.12, .45, half)))
  s.place('column strobe', COLUMN_FITTINGS.strobe, M.stripe, frame.matrix.clone().multiply(new T.Matrix4().makeTranslation(-.24, 2.35, half)))
  s.add(M.black, chamfer(.4, .55, .34, .03, 0, high, half + .2).applyMatrix4(frame.matrix), box(.06, .06, .3, 0, high, half - .06).applyMatrix4(frame.matrix))
}
const COLUMN_FITTINGS = { outlet: outlet(0, 0), strobe: strobe(0, 0) }

export const guard = (s, M, at, outward, angles, d, y) => guardLine(s, M, angles.map(a => at(a, d, y)))

export function guardLine(s, M, points) {
  for (let i = 1; i < points.length; i++) {
    const p = points[i - 1], q = points[i], yaw = Math.atan2(q.x - p.x, q.z - p.z), across = V(q.z - p.z, 0, p.x - q.x), along = q.clone().sub(p).normalize(), up = h => V(0, h, 0)
    s.add(M.clear, facing(p.clone().addScaledVector(along, .02).add(up(.1)), q.clone().addScaledVector(along, -.02).add(up(.1)), q.clone().addScaledVector(along, -.02).add(up(1.0)), p.clone().addScaledVector(along, .02).add(up(1.0)), across))
    s.tube(M.bright, p.clone().add(up(1.08)), q.clone().add(up(1.08)), .052)
    s.beam(M.bright, p.clone().add(up(.07)), q.clone().add(up(.07)), .05, .1)
    for (const e of i === 1 ? [p, q] : [q]) { s.beam(M.bright, e, e.clone().add(up(1.06)), .05, .07); s.block(M.bright, e.clone().add(up(.012)), .16, .02, .16, yaw) }
  }
}

export function tables(s, M, points) {
  for (const p of points) { const m = new T.Matrix4().setPosition(p); s.place('drink table top', TABLE.top, M.black, m); s.place('drink table base', TABLE.base, M.leaf, m) }
}

const backBar = (() => {
  const taps = Array.from({ length: 10 }, (_, i) => (i - 4.5) * .15), cups = Array.from({ length: 7 }, (_, i) => 1.22 + i * .13)
  const cup = (x, y, n) => new T.CylinderGeometry(.045, .034, .1 + n * .035, 12).translate(x, y + (.1 + n * .035) / 2, 0)
  const bothSides = g => [0, 1].map(k => g.clone().rotateY(k * Math.PI))
  return {
    bright: [chamfer(4.8, .045, .74, .01, 0, .94, 0), rodX(.1, 1.7, 0, 1.34, 0), ...[-.6, .6].map(x => rod(.08, .4, x, 1.15, 0)), ...taps.flatMap(x => [-1, 1].map(k => rodZ(.024, .1, x, 1.33, k * .08, 8))), ...[1.17, 2.31].map(x => rod(.03, .9, x, 1.4, 0, 8)), chamfer(1.24, .02, .4, .004, 1.74, 1.62, 0), chamfer(1.24, .02, .4, .004, 1.74, 1.3, 0), chamfer(.8, .36, .5, .02, -1.75, 1.15, 0), ...[-.2, .2].map(x => rod(.16, .22, -1.75 + x, 1.44, 0))],
    black: [chamfer(4.6, .82, .6, .01, 0, .5, 0), ...taps.flatMap(x => [-1, 1].map(k => chamfer(.03, .15, .03, .004, x, 1.44, k * .1))), ...bothSides(chamfer(.5, .06, .02, .004, 1.75, 1.18, .256)), chamfer(1.6, .02, .5, .004, 0, .975, 0)],
    plate: bothSides(merge([-.02, 1.2].map(x => panel(x - .58, x + .58, .14, .88, .304)))),
    tile: cups.map((x, i) => cup(x, 1.31, i % 3)).concat(cups.map((x, i) => cup(x, 1.63, (i + 1) % 3))),
    chiller: bothSides(merge([-1.72].map(x => picture(x - .5, x + .5, .16, .86, .306, 0, 1)))),
    yellow: [0, 1, 2].map(i => rod(.06, .19, -.98 + i * .09, 1.06, .16, 12)).filter((_, i) => i !== 1),
    red: [rod(.06, .19, -.89, 1.06, .16, 12)],
  }
})()

const KIOSK = (() => {
  const L = 8.4, D = 3.6, parts = new Map()
  const add = (m, ...g) => parts.set(m, [...parts.get(m) ?? [], ...g])
  const four = g => [0, 1].map(k => g.clone().rotateY(k * Math.PI))
  add('black', chamfer(L - .3, .1, D - .3, .01, 0, .05, 0), ...four(chamfer(L + .3, .1, .4, .02, 0, 3.42, D / 2 - .05)), chamfer(L + .2, .12, D + .2, .02, 0, 2.62, 0))
  add('black', box(L + .19, .74, D + .22, 0, 3.05, 0))
  add('wood', ...four(panel(-L / 2 - .1, L / 2 + .1, 2.68, 3.4, D / 2 + .12, 2.4)), facing(V(-L / 2 - .1, 2.68, -D / 2 - .12), V(-L / 2 - .1, 2.68, D / 2 + .12), V(-L / 2 - .1, 3.4, D / 2 + .12), V(-L / 2 - .1, 3.4, -D / 2 - .12), V(-1, 0, 0), 2.4), facing(V(L / 2 + .1, 2.68, -D / 2 - .12), V(L / 2 + .1, 2.68, D / 2 + .12), V(L / 2 + .1, 3.4, D / 2 + .12), V(L / 2 + .1, 3.4, -D / 2 - .12), V(1, 0, 0), 2.4))
  add('plate', ...four(panel(-L / 2 + .2, L / 2 - .2, .1, 1.0, D / 2 - .16, 2)), ...[-1, 1].map(k => facing(V(k * (L / 2 - .2), .1, -D / 2 + .16), V(k * (L / 2 - .2), .1, D / 2 - .16), V(k * (L / 2 - .2), 1, D / 2 - .16), V(k * (L / 2 - .2), 1, -D / 2 + .16), V(k, 0, 0), 2)))
  add('plate', ...four(panel(-L / 2 + .22, L / 2 - .22, .1, 1.03, D / 2 - .2, 2, -1)), ...[-1, 1].map(k => facing(V(k * (L / 2 - .24), .1, -D / 2 + .2), V(k * (L / 2 - .24), .1, D / 2 - .2), V(k * (L / 2 - .24), 1.03, D / 2 - .2), V(k * (L / 2 - .24), 1.03, -D / 2 + .2), V(-k, 0, 0), 2)))
  add('black', ...four(merge(Array.from({ length: 6 }, (_, i) => box(.012, .9, .006, (i - 2.5) * 1.34, .55, D / 2 - .158)))), ...[-1, 1].flatMap(k => [-.6, .6].map(z => box(.006, .9, .012, k * (L / 2 - .198), .55, z))))
  add('pad', ...four(box(L - .4, .1, .008, 0, .955, D / 2 - .156)), ...[-1, 1].map(k => box(.008, .1, D - .32, k * (L / 2 - .196), .955, 0)))
  add('pad', ...[-1, 1].map(k => new T.CircleGeometry(.27, 40).rotateY(k * Math.PI / 2).translate(k * (L / 2 + .13), 3.04, 0)))
  add('decal', ...[-1, 1].map(k => EMBLEMS[k < 0 ? 0 : 1].clone().scale(.62, .62, 1).rotateY(k * Math.PI / 2).translate(k * (L / 2 + .136), 3.04, 0)))
  add('bright', ...four(chamfer(L, .05, .75, .012, 0, 1.05, D / 2 - .4)), ...[-1, 1].map(k => chamfer(.75, .05, D - 1.6, .012, k * (L / 2 - .38), 1.05, 0)), ...[-1, 1].flatMap(k => [-1, 1].map(j => rod(.09, 1.6, k * (L / 2 - .3), 1.85, j * (D / 2 - .35)))), ...backBar.bright)
  for (const key of ['black', 'plate', 'tile', 'chiller', 'yellow', 'red']) add(key, ...backBar[key])
  add('menu', ...four(merge(Array.from({ length: 4 }, (_, i) => menuCell((i - 2) * 1.5 + .05, (i - 1) * 1.5 - .05, 2.0, 2.54, D / 2 - .3, i + 2)))))
  add('black', ...four(chamfer(6.1, .62, .05, .01, 0, 2.27, D / 2 - .335)), ...four(merge([-2.6, 0, 2.6].map(x => merge([chamfer(.3, .24, .03, .006, x, 1.34, D / 2 - .45), rod(.05, .2, x, 1.17, D / 2 - .47)])))))
  add('lamp', ...four(box(L - .4, .025, .06, 0, 2.55, D / 2 - .12)))
  return { D, parts: [...parts].map(([key, list]) => [key, merge(list)]) }
})()

export function kiosk(s, M, origin, n, text) {
  const f = localFrame(origin, n), { D, parts } = KIOSK
  for (const [key, g] of parts) s.place('kiosk ' + key, g, key === 'plate' ? M.counter : M[key], f.matrix)
  for (const k of [1, -1]) s.add(M.white, mount(letters(text, { size: .34, depth: .05, align: .5, weight: .24 }), f.at(0, 2.8, k * (D / 2 + .13)), f.right.clone().multiplyScalar(k), UP))
}
