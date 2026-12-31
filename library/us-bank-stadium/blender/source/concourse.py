"""Entrance hall behind Legacy Gate: ticketing line, concession stands, wayfinding and floor inlays."""
import math
import numpy as np
from survey import *
from mesh import (UP, Frame, beam, block, bolt, chamfered, cuboid, face, letter, parts, path_tube, place, slab, surface, tube, unit)
from west import BANKS, POSTS, WALL, railing, slope_top
from gate import DOORS, JAMB, LEVEL_OUT, PAIR, X, Y, Z, disc

HALL, STANDS, SIGNS = 'Entrance hall', 'Concession stands', 'Wayfinding'


def scanner():
    """Ticket reader pedestal."""
    kit = '@ticket reader'
    disc(kit, 'stainless', V(0, .008, 0), Y, .19, .016, 28)
    chamfered(kit, 'slate', V(0, .5, 0), X * .16, Y * .98, Z * .1, .014)
    tilt = unit(Y + Z * .55)
    across = np.cross(X, tilt)
    chamfered(kit, 'slate', V(0, 1.06, .02), X * .24, tilt * .05, across * .3, .012)
    chamfered(kit, 'gasket', V(0, 1.06, .02) + tilt * .027, X * .2, tilt * .006, across * .16, .003)
    block(kit, 'cove', V(0, 1.06, .02) + tilt * .031, X * .12, tilt * .002, across * .05)
    chamfered(kit, 'stainless', V(0, .72, .054), X * .1, Y * .14, Z * .01, .004)


def detector():
    """Walk-through screening portal."""
    kit = '@screening portal'
    for s in (-1, 1):
        chamfered(kit, 'slate', V(s * .47, 1.1, 0), X * .1, Y * 2.2, Z * .58, .03)
        chamfered(kit, 'gasket', V(s * .47, .03, 0), X * .16, Y * .06, Z * .66, .012)
        block(kit, 'cove', V(s * .47, 1.3, .293), X * .022, Y * 1.3, Z * .002)
        chamfered(kit, 'portal', V(s * .416, 1.1, 0), X * .012, Y * 1.9, Z * .44, .004)
    chamfered(kit, 'slate', V(0, 2.18, 0), X * 1.04, Y * .2, Z * .5, .03)
    chamfered(kit, 'gasket', V(0, 2.18, .252), X * .3, Y * .09, Z * .01, .003)
    block(kit, 'lamp', V(0, 2.18, .2585), X * .2, Y * .012, Z * .002)


def stanchion():
    kit = '@stanchion'
    for r0, y0, r1, y1 in ((.17, 0, .17, .012), (.17, .012, .05, .035), (.026, .035, .026, .95), (.034, .95, .034, 1.02), (.034, 1.02, .015, 1.035)):
        tube(kit, 'charcoal', V(0, y0, 0), V(0, y1, 0), r0, 20, r1)
    block(kit, 'banner', V(0, .98, .9), X * .003, Y * .05, Z * 1.72)


def terminal():
    kit = '@point of sale'
    disc(kit, 'slate', V(0, .01, 0), Y, .1, .02, 20)
    tube(kit, 'slate', V(0, .02, 0), V(0, .2, -.02), .016, 10)
    lean = unit(Y + Z * .5)
    normal = np.cross(X, lean)
    chamfered(kit, 'slate', V(0, .27, -.01), X * .32, lean * .22, normal * .022, .006)
    block(kit, 'cove', V(0, .27, -.01) - normal * .012, X * .28, lean * .18, normal * .001)
    chamfered(kit, 'gasket', V(.26, .05, .02), X * .09, Y * .05, Z * .17, .01)


def taps():
    kit = '@tap tower'
    for s in (-.3, .3):
        tube(kit, 'chrome', V(s, 0, 0), V(s, .34, 0), .035, 18)
        disc(kit, 'chrome', V(s, .008, 0), Y, .06, .016, 20)
    tube(kit, 'chrome', V(-.42, .36, 0), V(.42, .36, 0), .045, 18)
    for k in range(6):
        x = -.35 + k * .14
        tube(kit, 'chrome', V(x, .34, .03), V(x, .3, .1), .011, 10)
        tube(kit, 'chrome', V(x, .3, .1), V(x, .24, .105), .009, 10)
        tube(kit, ('gold_paint', 'banner', 'wood')[k % 3], V(x, .33, .075), V(x, .5, .055), .012, 12, .019)
    chamfered(kit, 'stainless', V(0, .012, .12), X * .95, Y * .024, Z * .2, .006)


def cups():
    kit = '@cup stack'
    for k in range(4):
        x, tall = -.18 + k * .12, .22 + .07 * (k * 7 % 4)
        tube(kit, 'white_plain', V(x, 0, 0), V(x, tall, 0), .045, 14, .05)
        for y in np.arange(.03, tall, .024):
            tube(kit, 'white_plain', V(x, y, 0), V(x, y + .005, 0), .053, 14, caps=False)


def cooler():
    kit = '@glass-door cooler'
    chamfered(kit, 'slate', V(0, 1.02, -.02), X * 1.3, Y * 2.04, Z * .7, .012)
    for s in (-1, 1):
        a, b = s * .315 - .285, s * .315 + .285
        face(kit, 'chilled', [V(a, .28, .335), V(b, .28, .335), V(b, 1.76, .335), V(a, 1.76, .335)], [(0, 0), (1, 0), (1, 1), (0, 1)])
        for x in (a - .014, b + .014):
            chamfered(kit, 'gasket', V(x, 1.02, .35), X * .028, Y * 1.54, Z * .04, .006)
        for y in (.265, 1.775):
            chamfered(kit, 'gasket', V((a + b) / 2, y, .35), X * .6, Y * .03, Z * .04, .006)
        tube(kit, 'chrome', V(s * .06, .75, .4), V(s * .06, 1.25, .4), .01, 10)
        for y in (.78, 1.22):
            tube(kit, 'chrome', V(s * .06, y, .36), V(s * .06, y, .4), .007, 8)
    for k in range(7):
        block(kit, 'gasket', V(0, .08 + k * .022, .332), X * 1.2, Y * .009, Z * .006)
    block(kit, 'panel_light', V(0, 1.9, .332), X * 1.2, Y * .17, Z * .006)


def stand(center, width, heading, name, deep=4.6):
    """Concession stand after the 2021 photograph: timber fascia, pale portal bays, stainless counter, tiled back wall and a run of menu screens."""
    if name == 'RED ZONE GRILL':
        return grill_stand(center, width, heading, deep)
    out = unit(heading)
    side = np.cross(UP, out)
    at = lambda x, y, z=0.0: center + side * x + UP * y + out * z
    box = lambda material, x, y, z, w, h, d, bevel=.008: chamfered(STANDS, material, at(x, y, z), side * w, UP * h, out * d, bevel)
    half, top = width / 2, 3.95
    front = deep / 2
    for s in (-1, 1):
        box('taupe', s * (half - .1), top / 2, -.06, .2, top, deep - .12)
        box('tile', s * (half - .22), 1.45, -.15, .04, 2.9, deep - .6)
    box('taupe', 0, top / 2, -front + .07, width - .02, top, .14)
    box('tile', 0, 1.45, -front + .2, width - .44, 2.9, .1)
    box('portal', 0, 2.93, -.1, width - .4, .06, deep - .4)
    box('slate', 0, top - .03, 0, width - .04, .05, deep - .1)
    sheets = max(2, round(width / 2.4))
    for k in range(sheets):
        w = (width + .1) / sheets
        box('timber', (k + .5 - sheets / 2) * w, 3.45, front - .02, w - .01, 1.04, .09, .004)
    box('white_plain', 0, 2.8, front - .06, width, .24, .2)
    bays = max(1, round((width - .4) / 4.4))
    pitch = (width - .36) / bays
    for k in range(bays + 1):
        box('white_plain', -half + .18 + k * pitch, 1.34, front - .06, .36, 2.68, .2)
    for k in range(bays):
        x, w = -half + .18 + (k + .5) * pitch, pitch - .37
        box('toe_blue', x, .22, front - .5, w, .44, .5)
        box('stainless', x, .74, front - .42, w, .58, .56)
        box('stainless', x, 1.045, front - .45, w + .01, .05, .82, .01)
        box('stainless', x, 2.6, front - .32, w, .16, .26, .01)
        shown = max(1, int(w / 1.32))
        for m in range(shown):
            u = x + (m + .5 - shown / 2) * 1.32
            box('gasket', u, 2.36, front - .95, 1.3, .46, .05)
            face(STANDS, 'menu', [at(u + a * .635, 2.36 + b * .212, front - .915) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 0), (1, 0), (1, 1), (0, 1)])
        for u in np.arange(x - w / 2 + .8, x + w / 2 - .4, 1.6):
            place('@point of sale', STANDS, at(u, 1.07, front - .5), -side, UP, -out)
    box('stainless', 0, .9, -front + .75, width - .7, .05, .75, .006)
    box('stainless', 0, .45, -front + .75, width - .9, .84, .68)
    count = max(2, int((width - 1.2) / 1.35))
    for k in range(count):
        cold = k % 3 == 2
        place('@glass-door cooler' if cold else '@cup stack', STANDS, at((k - (count - 1) / 2) * 1.35, 0 if cold else .93, -front + (1.45 if cold else .85)), side, UP, out)
    for x in np.linspace(-half + 1.2, half - 1.2, max(2, int(width / 2.2))):
        for z in (.2 * deep, -.15 * deep):
            box('panel_light', x, 2.893, z, 1.4, .014, .45, .003)
    letters = .44
    frame = Frame(at(0, 0), at(1, 0), at(0, 1), out, at(0, 0, front + .03))
    span = min(width - 1, len(name) * letters * .72)
    box('gasket', 0, 3.2, front + .09, span + .4, .07, .1, .006)
    letter(SIGNS, 'charcoal', frame, name, 0, 3.27, letters, .03, 1.08, .1, .02)
    letter(SIGNS, 'sign_glow', frame, name, 0, 3.27, letters, .012, 1.08, .012, .122)
    place('@tap tower', STANDS, at(half - 1.3, 1.07, front - .5), -side, UP, -out)


FLAME = ((-.44, -.02), (-.5, .22), (-.38, .12), (-.36, .4), (-.24, .26), (-.2, .74), (.0, .42), (.1, .52), (.13, .34), (.26, .5), (.28, .24), (.42, .36), (.45, -.02))
HEART = ((-.26, -.02), (-.3, .12), (-.17, .06), (-.13, .34), (.02, .12), (.08, .2), (.18, .1), (.2, .26), (.31, .1), (.3, -.02))


def grill_roundel(frame, size):
    """Kettle grill badge: charcoal disc with two handles, a red flame, a white flame and three grate bars."""
    at = lambda u, v, w=0: frame.at(u * size, v * size, w)
    disc(SIGNS, 'charcoal', at(0, 0, .09), frame.n, .62 * size, .18, 48)
    for e in (-1, 1):
        for v in (-.16, .16):
            beam(SIGNS, 'charcoal', at(e * .58, v, .1), at(e * .74, v, .1), .05, .05, frame.n)
        chamfered(SIGNS, 'charcoal', at(e * .77, 0, .1), frame.u * .07, UP * .5 * size, frame.n * .08, .01)
    surface(SIGNS, 'grill_red', [[at(u, v, .2) for u, v in FLAME]], frame.n)
    surface(SIGNS, 'grill_white', [[at(u, v, .222) for u, v in HEART]], frame.n)
    for v, half in ((-.13, .5), (-.29, .45), (-.43, .34)):
        chamfered(SIGNS, 'grill_white', at(0, v, .2), frame.u * half * 2 * size, UP * .1 * size, frame.n * .03, .006)


def grill_stand(center, width, heading, deep=4.6):
    """The Redzone Grill after the team's photograph: rising walnut header, leaning letters, badge and a leaning steel counter."""
    out = unit(heading)
    side = np.cross(UP, out)
    at = lambda x, y, z=0.0: center + side * x + UP * y + out * z
    box = lambda material, x, y, z, w, h, d, bevel=.008: chamfered(STANDS, material, at(x, y, z), side * w, UP * h, out * d, bevel)
    half, front, rear = width / 2, deep / 2, -deep / 2
    rise = lambda x: 3.82 + .5 * (x + half) / width
    for e in (-1, 1):
        slab(STANDS, 'taupe', [at(e * (half - .02), 0, rear), at(e * (half - .02), 0, front - .1), at(e * (half - .02), 3.75, front - .1), at(e * (half - .02), 3.75, rear)], .2, side * e)
        box('stack_tile', e * (half - .24), 1.4, -.1, .03, 2.8, deep - .5)
    box('taupe', 0, 1.9, rear + .06, width - .06, 3.8, .12)
    box('stack_tile', 0, 1.4, rear + .16, width - .5, 2.8, .08)
    box('white_plain', 0, 2.93, -.1, width - .4, .06, deep - .4)
    box('slate', 0, 3.72, -.1, width - .1, .06, deep - .2)
    sheets = max(3, round(width / 1.9))
    for k in range(sheets):
        a, b = (-half - .04 + (width + .08) * j / sheets + g for j, g in ((k, .004), (k + 1, -.004)))
        slab(STANDS, 'timber', [at(a, 2.86, front + .02), at(b, 2.86, front + .02), at(b, rise(b), front + .2), at(a, rise(a), front + .2)], .08, out)
    slab(STANDS, 'gasket', [at(-half, 2.88, front - .08), at(half, 2.88, front - .08), at(half, rise(half) - .03, front + .1), at(-half, rise(-half) - .03, front + .1)], .02, out)
    beam(STANDS, 'charcoal', at(-half - .06, rise(-half) + .02, front + .17), at(half + .06, rise(half) + .02, front + .17), .1, .05)
    box('white_plain', 0, 2.72, front - .08, width + .02, .3, .24)
    bays = max(1, round(width / 5.2))
    pitch = (width - .4) / bays
    for k in range(bays + 1):
        box('white_plain', -half + .2 + k * pitch, 1.3, front - .1, .4, 2.6, .3)
    for k in range(bays):
        x, w = -half + .2 + (k + .5) * pitch, pitch - .41
        a, b = x - w / 2, x + w / 2
        slab(STANDS, 'stainless', [at(a, .34, front - .36), at(b, .34, front - .36), at(b, 1.0, front - .04), at(a, 1.0, front - .04)], .04, out)
        box('stainless', x, .17, front - .5, w, .34, .2, .004)
        box('stainless', x, 1.03, front - .42, w + .01, .05, .84, .01)
        box('stainless', x, 2.52, front - .1, w, .1, .3, .006)
        shown = max(2, int(w / 1.24))
        for m in range(shown):
            u = x + (m + .5 - shown / 2) * 1.22
            box('gasket', u, 2.34, front - 1.1, 1.2, .42, .05)
            face(STANDS, 'screen' if m % 3 == 2 else 'menu', [at(u + p * .585, 2.34 + q * .195, front - 1.065) for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 0), (1, 0), (1, 1), (0, 1)])
        tills = np.arange(a + .7, b - .3, 1.25)
        for j, u in enumerate(tills):
            place('@point of sale', STANDS, at(u, 1.055, front - .5), -side, UP, -out)
            if j % 2:
                box('gasket', u + .6, 1.2, front - .28, .2, .29, .2, .01)
                box('chrome', u + .6, 1.36, front - .28, .16, .04, .16, .01)
            else:
                for h in range(3):
                    box(('sign_red', 'club_gold', 'panel_blue')[h], u + .6, 1.13 + h * .15, front - .34, .34, .11, .2, .006)
                    box('stainless', u + .6, 1.065 + h * .15, front - .34, .38, .012, .26, .003)
    window = -half * .15
    box('stainless', window, 1.5, rear + .2, 1.9, 1.15, .08, .01)
    box('cove', window, 1.5, rear + .235, 1.72, .97, .02)
    for h in (1.2, 1.56):
        box('stainless', window, h, rear + .36, 1.72, .03, .32, .004)
        for m in range(5):
            box('club_gold' if m % 2 else 'white_plain', window + (m - 2) * .3, h + .075, rear + .36, .2, .11, .16, .02)
    box('stainless', window, 1.98, rear + .4, 1.72, .05, .3, .006)
    door = half - 1.25
    box('charcoal', door, 1.12, rear + .21, 1.1, 2.24, .06, .006)
    box('gloss_black', door, 1.1, rear + .235, .94, 2.12, .05, .006)
    box('stainless', door - .36, 1.05, rear + .28, .03, .2, .05, .004)
    left = (-half + .5, window - 1.1)
    for x in np.arange(left[0] + .5, left[1], 1.3):
        place('@glass-door cooler', STANDS, at(x, 0, rear + .62), side, UP, out)
    for x in np.arange(window + 1.4, door - .8, .5):
        box('stainless', x, .46, rear + .55, .48, .9, .66, .006)
        place('@cup stack', STANDS, at(x, .92, rear + .5), side, UP, out)
    for x in np.linspace(-half + 1.2, half - 1.2, max(2, int(width / 2.2))):
        for z in (.2 * deep, -.15 * deep):
            box('panel_light', x, 2.893, z, 1.4, .014, .45, .003)
    lean = math.atan2(.5, width)
    u, v = side * math.cos(lean) + UP * math.sin(lean), UP * math.cos(lean) - side * math.sin(lean)
    size = min(.5, (width - 4.4) / 6.6)
    x = -.85
    p = at(x, 3.18 + .04 * (x + half), front + .17)
    frame = Frame(p, p + u, p + v, out, p)
    long = size * 7.4
    chamfered(SIGNS, 'charcoal', p + out * .1 - v * .07, u * (long + .5), v * .09, out * .22, .01)
    letter(SIGNS, 'grill_red', frame, 'REDZONE GRILL', 0, -.03, size * 1.1, .085, 1.12, .15, .03)
    letter(SIGNS, 'grill_white', frame, 'REDZONE GRILL', 0, 0, size, .035, 1.232, .014, .182)
    p = at(x + long / 2 + 1.0, 3.5, front + .2)
    grill_roundel(Frame(p, p + side, p + UP, out, p), .86)


def hanging_sign(p, along, body, sub, width=3.4, toward=None, hang=3.4):
    """Suspended double-sided directional sign."""
    n = np.cross(along, UP)
    chamfered(SIGNS, 'sign_face', p, along * width, UP * .62, n * .11, .012)
    for s in (-1, 1):
        turn = -1 if toward is not None and toward @ np.cross(UP, n * s) < 0 else 1
        chamfered(SIGNS, 'purple_mark', p - UP * .28 + n * s * .056, along * (width - .02), UP * .03, n * .008, .002)
        frame = Frame(p, p + np.cross(UP, n * s), p + UP, n * s, p + n * s * .056)
        letter(SIGNS, 'sign_ink', frame, body, .16 * turn, -.02, .2, .008, 1.08, .012, .002)
        letter(SIGNS, 'sign_ink', frame, sub, .16 * turn, -.19, .09, .004, 1.1, .01, .002)
        x = turn * (-width / 2 + .26)
        points = [(-.13, -.02), (.02, -.02), (.02, -.09), (.14, .03), (.02, .15), (.02, .08), (-.13, .08)]
        face(SIGNS, 'sign_ink', [frame.at(x + turn * a, b, .012) for a, b in points[::turn]])
        tube(SIGNS, 'charcoal', p + along * s * (width / 2 - .4) + UP * .3, p + along * s * (width / 2 - .4) + UP * hang, .012, 8)


def banner(p, along, body):
    """Vertical fabric banner on a freestanding post with top and bottom outriggers."""
    disc(HALL, 'charcoal', p + UP * .01, UP, .26, .02, 24)
    tube(HALL, 'charcoal', p, p + UP * 5.2, .045, 16)
    disc(HALL, 'charcoal', p + UP * 5.22, UP, .055, .04, 16)
    n = np.cross(along, UP)
    for y in (5.0, 2.65):
        tube(HALL, 'charcoal', p + UP * y, p + UP * y + along * 1.0, .015, 10)
    chamfered(HALL, 'banner', p + UP * 3.825 + along * .54, along * .86, UP * 2.3, n * .012, .003)
    for y in (4.9, 2.75):
        chamfered(HALL, 'gold_paint', p + UP * y + along * .54, along * .862, UP * .05, n * .015, .003)
    for s in (-1, 1):
        frame = Frame(p, p + UP, p + n, n * s, p + UP * 3.82 + along * .54 + n * s * .007)
        turn = lambda u, v, w=0: p + UP * (3.82 + u) + along * (.54 - s * (v - .22)) + n * s * (.007 + w)
        letter(SIGNS, 'white_plain', None, body, 0, 0, .44, .02, 1.05, .004, 0, turn)


def entry_line():
    for kit in (scanner, detector, stanchion):
        kit()
    side = WALL.u
    for center in BANKS:
        foot = WALL.at(center, 0, 0)
        base = V(foot[0], PLAZA, foot[2]) - LEVEL_OUT * 4.6
        for i in range(4):
            u = (i - 1.5) * (PAIR + JAMB)
            place('@screening portal', HALL, base + side * u, side, UP, LEVEL_OUT)
            place('@ticket reader', HALL, base + side * (u + .85) - LEVEL_OUT * 1.6, side, UP, LEVEL_OUT)
        for s in (-1, 1):
            for k in range(2):
                place('@stanchion', HALL, base + side * s * 4.75 - LEVEL_OUT * (2.6 - k * 1.8), side, UP, LEVEL_OUT)


def column_floods():
    """Twin-head floodlights on brackets at the hall side of each lattice column."""
    kit = '@hall flood'
    beam(kit, 'charcoal', V(0, 0, 0), V(0, 0, .5), .08, .08)
    beam(kit, 'charcoal', V(-.55, 0, .5), V(.55, 0, .5), .06, .06)
    aim = unit(V(0, -1, .55))
    up = np.cross(aim, X)
    for x in (-.36, .36):
        middle = V(x, -.16, .58)
        chamfered(kit, 'charcoal', middle, X * .5, up * .4, aim * .1, .015)
        block(kit, 'lamp', middle + aim * .054, X * .44, up * .34, aim * .006)
        for k in range(7):
            block(kit, 'charcoal', middle - aim * .08 + X * (k - 3) * .065, X * .008, up * .34, aim * .07)
    for post in POSTS:
        for v in (6.5, 11.5, 18, 25):
            place(kit, HALL, WALL.at(post, v, -5.7), -WALL.u, WALL.v, -WALL.n)


def inlay():
    """Metal divider strips in the terrazzo, square to the gate wall."""
    strip = [V(q[0], PLAZA + .005, q[2]) for q in (WALL.at(.6, 0, -.12), WALL.at(109, 0, -.12), WALL.at(109, 0, -2.6), WALL.at(.6, 0, -2.6))]
    slab(HALL, 'polished', strip, .1, UP)
    for u in np.arange(3.04, 108, 6.08):
        a, b = (V(q[0], PLAZA + .0055, q[2]) for q in (WALL.at(u, 0, -.6), WALL.at(u, 0, -10.5)))
        beam(HALL, 'gauge', a, b, .012, .004)
    for w in (-7.6, -10.5):
        a, b = (V(q[0], PLAZA + .002, q[2]) for q in (WALL.at(2, 0, w), WALL.at(108, 0, w)))
        beam(HALL, 'gauge', a, b, .02, .004)


def screening(p, n, side, count, step=PAIR + JAMB):
    """Screening portals with a ticket reader behind each, in line with a set of doors."""
    for i in range(count):
        q = p + side * (i - (count - 1) / 2) * step
        place('@screening portal', HALL, q, side, UP, n)
        place('@ticket reader', HALL, q + side * .85 - n * 1.6, side, UP, n)


def troffer():
    kit = '@troffer'
    chamfered(kit, 'charcoal', V(0, 0, 0), X * 1.5, Y * .09, Z * .22, .008)
    block(kit, 'panel_light', V(0, -.047, 0), X * 1.44, Y * .006, Z * .17)


def lower_lobby(plane, outward_hint, low, high, doors):
    """Street-level vestibule behind the north and south doors, under the main concourse floor."""
    n = Frame(*plane, outward_hint).n
    level = unit(V(n[0], 0, n[2]))
    at = lambda x, depth, y=GRADE + .045: solve('z', plane, x=x, y=GRADE + .045) - level * depth + UP * (y - GRADE - .045)
    along = unit(at(high, 0) - at(low, 0))
    slab(HALL, 'polished', [at(low, 1.3), at(high, 1.3), at(high, 11), at(low, 11)], .3, UP)
    width = np.linalg.norm(at(high, 11) - at(low, 11))
    face(HALL, 'slate', [at(low, 11), at(high, 11), at(high, 11, 16.05), at(low, 11, 16.05)])
    side = np.cross(UP, level)
    for k in range(int(width / 1.5)):
        p = at(low, 10.93) + along * (k + .5) * 1.5
        tone = 'banner' if k % 8 == 3 else 'wood'
        chamfered(HALL, tone, p + UP * 1.95, side * 1.47, UP * 3.1, level * .04, .008)
        if k % 8 == 3:
            frame = Frame(p, p + side, p + UP, level, p + UP * 2.5 + level * .03)
            letter(SIGNS, 'white_plain', frame, 'SKOL', 0, 0, .3, .012, 1.05, .006, .001)
    for x in np.arange(low + 3, high - 2, 4.4):
        for depth in (4, 7.5):
            place('@troffer', HALL, at(x, depth, 15.9), along, UP)
    for x in doors:
        screening(at(x, 5.2), level, side, 4)


def build():
    for kit in (terminal, taps, cups, cooler):
        kit()
    troffer()
    entry_line()
    column_floods()
    inlay()
    lower_lobby(SOUTH, V(0, 0, 1), -14, 60, (22, 50))
    lower_lobby(NORTH, V(0, 0, -1), -10.4, 26, (-2, 20))
    level = unit(V(-1, 0, .42))
    screening(V(-133.9, PLAZA + .014, -39.2) - level * 5, level, np.cross(UP, level), 2)
    screening(V(126, PLAZA, 4), V(1, 0, 0), V(0, 0, -1), 5)
