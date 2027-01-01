"""Prow, display, Legacy Gate leaves, pedestrian doors and the glazed north-west lobby."""
import math
import numpy as np
from cladding import clad, panels
from survey import *
from wordmark import LETTERS, REVERSED, SHIELD, rings
from mesh import (Frame, UP, beam, block, curtain, face, girder, lattice, letter, part, path_tube, place, ruled_curtain, slab, surface, tube, unit)

PROW, HALL, SIGNS = 'West prow', 'West glazing', 'Signage'
WEST = V(-1, 0, 0)
WALL = Frame(FOOT, SW_BASE, W1, WEST, FOOT)
FACE = Frame(FOOT, W1, TIP, WEST, FOOT)
POSTS = [14.9, 28.9, 44.1, 59.3, 74.5, 89.7]
END = WALL.flat(SW_BASE)[0]
BANKS = [7.6] + [(a + b) / 2 for a, b in zip(POSTS, POSTS[1:])] + [99.6]
BANK_HALF, BANK_HEIGHT = 4.9, 3.75


def header(u):
    return np.interp(u, (POSTS[0], POSTS[-1]), (28.2, 22.9))


def notch(center):
    return [(center - BANK_HALF, 0), (center - BANK_HALF, BANK_HEIGHT), (center + BANK_HALF, BANK_HEIGHT), (center + BANK_HALF, 0)]


def prow():
    level = lambda edge, y: at_height(FOOT, edge, y)
    tr, br = level(W1, 60.6), level(W1, 45.4)
    tl = lerp(level(TIP, 60.6), tr, .2)
    tip = lerp(level(TIP, 35.6), level(W1, 35.6), .52)
    clad(PROW, [TIP, W1, tr, tl, tip, br, FOOT], FACE.n)
    deep = tl - FACE.n * 3.2
    low = lerp(deep, tip, .62)
    face(PROW, 'gasket', [tl, deep, tip])
    beam(PROW, 'gasket', tl, tip, .25, .12, FACE.n)
    face(PROW, 'soffit', [tl, tr, deep])
    panels(PROW, [low, br, tip], WEST)
    flat = [FACE.flat(p) for p in (deep, tr, br, low)]
    us, vs = [p[0] for p in flat], [p[1] for p in flat]
    uvs = [((u - min(us)) / (max(us) - min(us)), (v - min(vs)) / (max(vs) - min(vs))) for u, v in flat]
    n = Frame(deep, tr, br, WEST).n
    slab(PROW, 'liner', [p - n * .5 for p in (deep, tr, br, low)], .2, -n)
    face(SIGNS, 'screen', [p + n * .12 for p in (deep, tr, br, low)], uvs)
    for a, b in ((deep, tr), (tr, br), (br, low), (low, deep)):
        beam(PROW, 'gasket', a + n * .15, b + n * .15, .35, .3)
    panel = Frame(deep, tr, br, WEST, (deep + tr + br + low) / 4 + n * .2)
    letter(SIGNS, 'white', panel, 'SKOL', 1.4, -1.2, 5, .02, depth=.08)
    letter(SIGNS, 'gold_letters', panel, 'MINNEAPOLIS', 1.7, -3.4, 1, .012, 1.2, .08)
    for a, b in ((TIP, FOOT), (W1, FOOT), (TIP, W1)):
        beam(PROW, 'trim', a, b, .3, .3, FACE.n)
    prow_sign()
    prow_frame()


def prow_sign():
    bank_sign(SIGNS, FACE.at, -14.4, 66.1, .336, stacked=True, lift=.35)


def bank_sign(group, place, u, v, scale, stacked, lift=.2, depth=.3, material='white', shield=None):
    """Raised wordmark from the traced roof outlines. The point (u, v) sits under the middle of the first two words."""
    middle = 89.25
    normal = unit(np.cross(place(1, 0) - place(0, 0), place(0, 1) - place(0, 0)))
    upper = [rings(SHIELD) + [rings(path)[0] for path in REVERSED.values()]] + [rings(LETTERS[c]) for c in 'bank']
    lower = [rings(LETTERS[c]) for c in ('S', 't', 'A', 'd', 'i', 'dot', 'U', 'm')]
    if stacked:
        lower = [[[(1.03 * (x - 164) + 118.2, 1.03 * y - 16.5) for x, y in ring] for ring in glyph] for glyph in lower]
    area = lambda ring: sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(ring, [*ring[1:], ring[0]]))
    for index, glyph in enumerate(upper + lower):
        tone = shield if shield and index == 0 else material
        fronts = []
        for k, ring in enumerate(glyph):
            ring = ring if (area(ring) > 0) == (k == 0) else ring[::-1]
            back, front = ([place(u + (x - middle) * scale, v + y * scale, w) for x, y in ring] for w in (lift, lift + depth))
            fronts.append(front)
            count = len(ring)
            part(group, tone).add([*back, *front], [[i, (i + 1) % count, count + (i + 1) % count, count + i] for i in range(count)])
        surface(group, tone, fronts, normal)


def prow_frame():
    for t in (.3, .48, .64):
        y = lerp(FOOT, TIP, t)[1]
        a, b = at_height(FOOT, TIP, y), at_height(FOOT, W1, min(y, 88))
        beam(HALL, 'steel', a - FACE.n * 4.4, b - FACE.n * 4.4, .5, .7)
    for edge in (TIP, W1):
        girder(HALL, 'steel', lerp(FOOT, edge, .06) - FACE.n * 4.4, lerp(FOOT, edge, .68 if edge is TIP else .9) - FACE.n * 4.4, 1.1, 1.1)
    tube(HALL, 'concrete', V(-118, 0, -18), V(-120, PLAZA, -17), 1.3, 14)


def fixed_glazing():
    flat = [WALL.flat(W1), WALL.flat(SW), (END, 0), *notch(BANKS[-1])[::-1],
            (POSTS[-1] + .35, 0), (POSTS[-1] + .35, header(POSTS[-1]) + .9),
            (POSTS[0] - .35, header(POSTS[0]) + .9), (POSTS[0] - .35, 0), *notch(BANKS[0])[::-1], (.05, 0)]
    curtain(HALL, WALL, [WALL.at(*p) for p in flat], 'glass_west', 1.52, 2.55, (.07, .15), (.045, .02), transom='transom', edges=False)
    corner_column()
    stops = [.05, *[c + s * (BANK_HALF + .02) for c in (BANKS[0], BANKS[-1]) for s in (-1, 1)], END]
    for u0, u1 in ((stops[0], stops[1]), (stops[2], POSTS[0] - .5), (POSTS[-1] + .5, stops[3]), (stops[4], stops[5])):
        beam(HALL, 'portal', WALL.at(u0, .16, .08), WALL.at(u1, .16, .08), .26, .16, WALL.n)
        beam(HALL, 'gasket', WALL.at(u0, .02, .06), WALL.at(u1, .02, .06), .08, .1, WALL.n)
    for post in POSTS:
        lattice_column(post)
    for v in np.arange(5.1, 62, 5.1):
        girt(v)


def corner_column():
    """Broad light cover on the south-west corner, in sheets with open joints and a folded return."""
    top = WALL.at(*WALL.flat(SW))
    offset = (top - SW) @ WALL.n
    length = np.linalg.norm(top - SW_BASE)
    d, side = unit(SW_BASE - top), unit(np.cross(SW_BASE - top, WALL.n))
    side = side if side @ WALL.u > 0 else -side
    pieces = np.linspace(0, length, 25)
    for a, b in zip(pieces, pieces[1:]):
        wide = [1.35 + .85 * k / length for k in (a, b)]
        ring = lambda k, w, out: [top + d * k + side * s * w / 2 + WALL.n * out for s in (-1, 1)]
        a, b = a + .006, b - .006
        front = [*ring(a, wide[0], .24), *ring(b, wide[1], .24)[::-1]]
        slab(HALL, 'portal', front, .05, WALL.n)
        for s, p, q in ((-1, 0, 3), (1, 1, 2)):
            slab(HALL, 'portal', [front[p], front[q], front[q] - WALL.n * (.5 + max(0, offset)), front[p] - WALL.n * (.5 + max(0, offset))], .04, side * s)
    beam(HALL, 'gasket', top - WALL.n * .2, SW_BASE - WALL.n * .2, 1.1, .3, WALL.n)
    beam(HALL, 'steel', SW + V(1.2, 0, -.8), SW_BASE + V(1.2, 0, -.8), .6, .9, WALL.n)
    foot = SW_BASE + WALL.n * .1
    block(HALL, 'stainless', V(foot[0], PLAZA + .1, foot[2]), WALL.u * 2.24, UP * .2, WALL.n * .36)


def slope_top(u):
    return np.interp(u, (0, 13.6, END), (0, WALL.flat(W1)[1], WALL.flat(SW)[1]))


def girt(v):
    """Horizontal wind truss behind the fixed glass, interrupted where the pivoting leaves stand."""
    marks = [k * 1.52 for k in range(1, int(END / 1.52) + 1)]
    free = [u for u in marks if v < slope_top(u) - 3.5 and (v > header(u) + 1.6 or u < POSTS[0] - .4 or u > POSTS[-1] + .5) and u < END - 1.2]
    runs = [[]]
    for u in free:
        if runs[-1] and u - runs[-1][-1] > 1.6:
            runs.append([])
        runs[-1].append(u)
    for run in runs:
        if len(run) < 2:
            continue
        beam(HALL, 'steel', WALL.at(run[0], v, -.42), WALL.at(run[-1], v, -.42), .15, .15, WALL.n)
        beam(HALL, 'steel', WALL.at(run[0], v, -1.55), WALL.at(run[-1], v, -1.55), .15, .15, WALL.n)
        for i, u in enumerate(run):
            beam(HALL, 'steel', WALL.at(u, v, -.36), WALL.at(u, v, -.1), .02, .16, WALL.v)
            if i:
                ends = (-.42, -1.55) if i % 2 else (-1.55, -.42)
                tube(HALL, 'steel', WALL.at(run[i - 1], v, ends[0]), WALL.at(u, v, ends[1]), .045, 8, caps=False)


def lattice_column(u):
    top = np.interp(u, (13.6, END), (WALL.flat(W1)[1], WALL.flat(SW)[1])) - 3
    front = [WALL.at(u, v, -1.2) for v in (0, top)]
    back = [WALL.at(u, v, -5.4) for v in (0, top)]
    lattice(HALL, 'steel', front, back, 2 * int(top / 8), .42, .3, WALL.u)
    for v in np.arange(6, top, 6):
        beam(HALL, 'steel', WALL.at(u, v, -1.2), WALL.at(u, v, -.1), .2, .2)
    beam(HALL, 'uplight', WALL.at(u, 4, -.93), WALL.at(u, top - 1, -.93), .13, .05, WALL.n)
    beam(HALL, 'lamp', WALL.at(u, 4, -5.68), WALL.at(u, top - 1, -5.68), .16, .05, WALL.n)
    block(HALL, 'concrete', WALL.at(u, .2, -3.3), WALL.u * 1.4, WALL.v * .5, WALL.n * 6)


def north_west():
    edge = at_height(FOOT, P, 27.5)
    far = at_height(B1, P, 27.5)
    curtain(HALL, Frame(P, FOOT, B1, V(-.6, 0, -.8)), [P, edge, far], 'glass_west', 1.52, 2.8, (.06, .12), (.045, .03), transom='transom')
    base = [V(-126.6, PLAZA, -18.6), V(-130, PLAZA, -31), V(-137, PLAZA, -47), V(-137.5, PLAZA, -58), V(-129, PLAZA, -66),
            V(-93, PLAZA, -106), V(-85, PLAZA, -110)]
    lean = [V(-4.8, 10.9, -1), V(-1.2, 10.9, 0), V(.8, 10.9, 1.5), V(1.5, 10.9, 0), V(.5, 10.9, 1.5), V(1, 10.9, 1.5), V(-2, 10.9, 4)]
    top = [p + d for p, d in zip(base, lean)]
    for i in range(len(base) - 1):
        a, b, c, d = base[i], base[i + 1], top[i + 1], top[i]
        outward = unit(np.cross(UP, b - a))
        outward = outward if outward @ V(-1, 0, -.7) > 0 else -outward
        columns = lambda p, q: max(1, round(np.linalg.norm(q - p) / 1.5))
        if i == 1:
            middle = (V(-133.9, PLAZA, -39.2) - a) @ unit(b - a) / np.linalg.norm(b - a)
            t0, t1 = (middle + s * 2.72 / np.linalg.norm(b - a) for s in (-1, 1))
            low, high = (lambda t: lerp(a, b, t)), (lambda t: lerp(d, c, t))
            ruled_curtain(HALL, a, low(t0), high(t0), d, 'glass_west', columns(a, low(t0)), 6, (.065, .14), outward=outward)
            ruled_curtain(HALL, low(t1), b, c, high(t1), 'glass_west', columns(low(t1), b), 6, (.065, .14), outward=outward)
            sill = [lerp(low(t), high(t), 3.72 / 10.9) for t in (t0, t1)]
            ruled_curtain(HALL, *sill, high(t1), high(t0), 'glass_west', columns(*sill), 4, (.065, .14), outward=outward)
            bases = [(a, low(t0)), (low(t1), b)]
        else:
            ruled_curtain(HALL, a, b, c, d, 'glass_west', columns(a, b), 6, (.065, .14), outward=outward)
            bases = [(a, b)]
        beam(HALL, 'trim', d, c, .7, .55)
        beam(HALL, 'portal', d + outward * .3 + UP * .3, c + outward * .3 + UP * .3, .12, .16)
        for p, q in bases:
            beam(HALL, 'portal', p + UP * .14, q + UP * .14, .3, .26)
            beam(HALL, 'gasket', p + UP * .02, q + UP * .02, .24, .1)
        beam(HALL, 'trim', b - UP * .1, c, .5, .5, outward)
        for k in (.36, .7):
            beam(HALL, 'steel', lerp(a, d, k) - outward * .5, lerp(b, c, k) - outward * .5, .14, .22)
        railing(HALL, d + UP * .3, c + UP * .3)
    inner = [V(-79.5, PLAZA, -109), V(-77.5, PLAZA, -106), V(-122.5, PLAZA, -17.5)]
    slab(HALL, 'polished', [p + UP * .014 for p in (V(-126, PLAZA, -17.8), *[q + V(.3, 0, .1) for q in base], *inner)], .5, UP)
    for tri in ((FOOT, base[0], top[0]), (FOOT, top[0], edge)):
        slab(HALL, 'trim', [q + UP * .01 for q in tri], .12, V(-1, 0, .4))
    surface(HALL, 'paving', [[*top, far, edge]])
    surface(HALL, 'interior', [[p - UP * .5 for p in (*top, far, edge)]], -UP)
    hall_lights(top, edge, far)
    for i in range(1, 8):
        p = lerp(lerp(top[1], top[4], i / 8), lerp(edge, far, i / 8), .4)
        place('@terrace set', HALL, p, V(math.cos(i), 0, math.sin(i)))


def hall_lights(top, edge, far):
    for i in range(1, 12):
        for k in (.2, .5, .8):
            p = lerp(lerp(top[1], top[5], i / 12), lerp(edge, far, i / 12), k) - UP * .56
            block(HALL, 'lamp', p, V(.35, 0, -.55) * 4, UP * .05, V(.14, 0, .09))
            block(HALL, 'cove', p + UP * .03, V(.35, 0, -.55) * 4.4, UP * .02, V(.5, 0, .32))


def railing(group, a, b, height=1.07, spacing=1.6, rails=(.2, .4, .6, .8)):
    count = max(1, round(np.linalg.norm(b - a) / spacing))
    for i in range(count + 1):
        p = lerp(a, b, i / count)
        beam(group, 'railing', p, p + UP * height, .05, .05)
    for h in rails:
        tube(group, 'stainless', a + UP * h * height, b + UP * h * height, .011, 5, caps=False)
    tube(group, 'stainless', a + UP * height, b + UP * height, .028, 8)


def build():
    prow()
    fixed_glazing()
    north_west()
