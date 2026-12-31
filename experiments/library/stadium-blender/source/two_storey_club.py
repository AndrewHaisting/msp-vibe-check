"""The Medtronic Club on the south side: the only two-storey club, between the drawn levels 7.74 and 11.77 m above the turf.

The team publishes its side, its seats between the 30-yard lines, two stone fireplaces and a chef's action station.
Finishes follow the team's photographs. The furniture plan, the stair position and the room edges are inferred."""
import math
import numpy as np
from survey import *
from seatplan import SOUTH_SIDE_CLUB as SPAN
from bowl import axes_at, ribbon, spot, stations
from mesh import Frame, UP, beam, block, chamfered, face, letter, place, slab, tube, unit
from gate import X, Y, Z, disc

CLUB, SIGNS = 'Clubs south', 'Wayfinding'
LOW, HIGH, SLATS, ROOF = 7.76, 11.79, 14.95, 15.75
NEAR, EDGE, BACK = 31.35, 38.5, 51.0
VOID = (SPAN[0] + 6.5, SPAN[1] - 6.5)
RISERS, GOING = 23, .29


def kits():
    leg = lambda kit, x, z, h, w=.045: beam(kit, 'walnut', V(x, 0, z), V(x * .93, h, z * .93), w, w)
    for kit, seat in (('@club chair', .46), ('@club stool', .76)):
        for x in (-.2, .2):
            leg(kit, x, .2, seat - .03)
            beam(kit, 'walnut', V(x, 0, -.21), V(x, seat + .4, -.24), .045, .045)
            beam(kit, 'walnut', V(x, seat * .45, -.2), V(x, seat * .45, .19), .025, .035)
        beam(kit, 'walnut', V(-.2, seat * .38, .19), V(.2, seat * .38, .19), .025, .035)
        chamfered(kit, 'plum_leather', V(0, seat, 0), X * .46, Y * .075, Z * .45, .02)
        chamfered(kit, 'plum_leather', V(0, seat + .27, -.215), X * .44, Y * .3, Z * .05, .018)
    for kit, wide, high in (('@club table', .86, .74), ('@club high table', .8, 1.05)):
        chamfered(kit, 'granite', V(0, high, 0), X * wide, Y * .04, Z * wide, .006)
        tube(kit, 'stainless', V(0, .02, 0), V(0, high - .02, 0), .04, 12)
        disc(kit, 'stainless', V(0, .012, 0), Y, .27, .024, 24)
    kit = '@club long table'
    chamfered(kit, 'granite', V(0, 1.04, 0), X * .84, Y * .05, Z * 3.4, .006)
    for z in (-1.2, 1.2):
        chamfered(kit, 'walnut', V(0, .51, z), X * .5, Y * 1.0, Z * .09, .008)
    beam(kit, 'walnut', V(0, .3, -1.2), V(0, .3, 1.2), .06, .1)
    kit = '@club sofa'
    chamfered(kit, 'gold_leather', V(0, .24, .05), X * 1.9, Y * .4, Z * .78, .04)
    chamfered(kit, 'gold_leather', V(0, .62, -.3), X * 1.9, Y * .62, Z * .2, .05)
    for x in (-.32, .32):
        beam(kit, 'walnut', V(x * 2.6, 0, .3), V(x * 2.6, .06, .3), .06, .06)
    kit = '@club ottoman'
    for x in (-.62, .62):
        for z in (-.62, .62):
            chamfered(kit, 'gold_leather', V(x, .27, z), X * 1.22, Y * .4, Z * 1.22, .035)
            tube(kit, 'stainless', V(x * 1.7, 0, z * 1.7), V(x * 1.7, .08, z * 1.7), .025, 8)
    disc(kit, 'granite', V(.2, .62, .1), Y, .28, .03, 28)
    tube(kit, 'stainless', V(.2, .46, .1), V(.2, .61, .1), .02, 10)
    kit = '@club tub chair'
    turns = np.linspace(-.25 * math.pi, 1.25 * math.pi, 13)
    for a, b in zip(turns, turns[1:]):
        ring = [V(r * math.cos(t), h, -r * math.sin(t)) for r, h, t in ((.27, .02, a), (.27, .02, b), (.37, .74, b), (.37, .74, a))]
        face(kit, 'gold_leather', ring)
        face(kit, 'gold_leather', [p * V(.86, 1, .86) for p in ring[::-1]])
        face(kit, 'gold_leather', [ring[3], ring[2], ring[2] * V(.86, 1, .86), ring[3] * V(.86, 1, .86)])
    disc(kit, 'gold_leather', V(0, .4, 0), Y, .29, .12, 26)
    kit = '@club drink table'
    chamfered(kit, 'granite', V(0, .64, .08), X * .3, Y * .025, Z * .42, .006)
    tube(kit, 'stainless', V(0, .01, -.1), V(0, .63, -.1), .014, 8)
    disc(kit, 'stainless', V(0, .01, -.02), Y, .14, .02, 20)
    kit = '@club drum shade'
    rim = [V(.78 * math.cos(t), 0, .78 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 37)]
    for a, b in zip(rim, rim[1:]):
        face(kit, 'shade_glow', [a, b, b + UP * .72, a + UP * .72])
    disc(kit, 'shade_glow', V(0, .04, 0), Y, .75, .01, 36)
    tube(kit, 'gasket', V(0, .7, 0), V(0, .95, 0), .012, 6)
    for t in np.linspace(0, 2 * math.pi, 4)[:-1]:
        beam(kit, 'gasket', V(0, .72, 0), V(.77 * math.cos(t), .72, .77 * math.sin(t)), .012, .012)


def shell():
    s, wings = stations((SPAN[0] - .15, SPAN[1] + .15)), (stations((SPAN[0] - .15, VOID[0])), stations((VOID[1], SPAN[1] + .15)))
    ribbon(CLUB, 'swirl', s, (28.9, LOW), (BACK, LOW))
    ribbon(CLUB, 'swirl', s, (NEAR - .25, HIGH), (EDGE, HIGH))
    ribbon(CLUB, 'plaster', s, (EDGE, HIGH - .45), (NEAR - .25, HIGH - .45))
    middle = stations(VOID)
    ribbon(CLUB, 'plaster', middle, (EDGE, HIGH), (EDGE, HIGH - .45))
    for run in wings:
        ribbon(CLUB, 'swirl', run, (EDGE, HIGH), (BACK, HIGH))
        ribbon(CLUB, 'plaster', run, (BACK, HIGH - .45), (EDGE, HIGH - .45))
    ribbon(CLUB, 'plank_floor', middle, (EDGE - .1, LOW + .012), (EDGE + 1.9, LOW + .012))
    ribbon(CLUB, 'tan_plaster', s, (BACK, LOW), (BACK, ROOF))
    ribbon(CLUB, 'tan_plaster', s, (NEAR + .3, ROOF), (NEAR + .3, LOW))
    ribbon(CLUB, 'ceiling', s, (BACK, ROOF), (NEAR - .3, ROOF))
    for v, sign in zip(SPAN, (1, -1)):
        _, along = axes_at(v)
        toward = along if (spot(v + 1, 40, 0) - spot(v, 40, 0)) @ along * sign > 0 else -along
        slab(CLUB, 'tan_plaster', [spot(v, d, y) for d, y in ((NEAR, LOW), (BACK, LOW), (BACK, ROOF), (NEAR, ROOF))], .2, toward)
    for v, facing in ((VOID[0], 1), (VOID[1], -1)):
        _, along = axes_at(v)
        a, b = (spot(v, d, HIGH - .45) for d in (EDGE, BACK))
        slab(CLUB, 'plaster', [a, b, b + UP * .45, a + UP * .45], .1, spot(v + facing, 40, 0) - spot(v, 40, 0))


def slat_ceiling():
    """Cedar slats across the room with a clear lane every seventh slat for the downlights."""
    count = round((SPAN[1] - SPAN[0]) / .24)
    for k in range(count):
        v = SPAN[0] + .25 + k * .24
        if k % 8 == 7:
            for d in np.arange(NEAR + 1.4, BACK - .6, 2.4):
                disc(CLUB, 'lamp', spot(v, d, SLATS + .1), UP, .07, .03, 14)
            continue
        beam(CLUB, 'cedar', spot(v, NEAR + .32, SLATS + .08), spot(v, BACK - .05, SLATS + .08), .055, .17)


def balustrade(points):
    """Low wall with a wide stone ledge and a glass screen on the void side."""
    for (a, inside_a), (b, inside_b) in zip(points, points[1:]):
        n = unit(inside_a)
        slab(CLUB, 'plaster', [a, b, b + UP * .72, a + UP * .72], .12, n)
        mid = (a + b) / 2 - n * .28
        chamfered(CLUB, 'cream_stone', mid + UP * .75, b - a, UP * .06, n * .62, .012)
        face(CLUB, 'glass_clear', [a + UP * .78 + n * .02, b + UP * .78 + n * .02, b + UP * 1.16 + n * .02, a + UP * 1.16 + n * .02])
        beam(CLUB, 'stainless', a + UP * 1.17 + n * .02, b + UP * 1.17 + n * .02, .02, .03)
        for t in np.arange(.1, .95, .2):
            p = lerp(a, b, t) - n * .4 + UP * .782
            disc(CLUB, 'stainless', p, UP, .035, .008, 12)


def stone_column(s, d, wide, deep, seed, base=LOW):
    """Basket-weave stone pier with violet light slots."""
    radial, along = axes_at(s)
    top = SLATS + .1
    block(CLUB, 'stone_weave', spot(s, d, (base + top) / 2), along * wide, UP * (top - base), radial * deep)
    chance = np.random.default_rng(seed)
    for n, side, reach, across in ((along, radial, wide / 2, deep), (-along, radial, wide / 2, deep), (radial, along, deep / 2, wide), (-radial, along, deep / 2, wide)):
        for y in np.arange(base + 2.5, top - .5, .62):
            long = chance.uniform(.28, .62) * across * .7
            shift = chance.uniform(-1, 1) * (across - long) * .42
            chamfered(CLUB, 'violet_glow', spot(s, d, y + chance.uniform(-.1, .1)) + n * (reach + .012) + side * shift, side * long, UP * .055, n * .03, .004)


def display(center, n, wide, tall):
    side = np.cross(UP, n)
    chamfered(CLUB, 'walnut', center, side * (wide + .16), UP * (tall + .16), n * .09, .012)
    chamfered(CLUB, 'gasket', center + n * .035, side * (wide + .03), UP * (tall + .03), n * .05, .006)
    face(CLUB, 'screen', [center + n * .068 + side * x * wide / 2 + UP * y * tall / 2 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 0), (1, 0), (1, 1), (0, 1)])


def fireplace(s, d, wide, deep):
    """Pier with a steel-lined hearth facing the tables and a projecting stone bench."""
    stone_column(s, d, wide, deep, int(s))
    radial, along = axes_at(s)
    n = -radial
    front = spot(s, d, LOW) + n * deep / 2
    chamfered(CLUB, 'bronze', front + n * .02 + UP * 1.12, along * 1.72, UP * .82, n * .08, .01)
    chamfered(CLUB, 'gasket', front + n * .055 + UP * 1.12, along * 1.54, UP * .64, n * .03, .004)
    chamfered(CLUB, 'cream_stone', front + n * .32 + UP * .62, along * 2.1, UP * .09, n * .76, .012)
    chamfered(CLUB, 'stone_weave', front + n * .25 + UP * .29, along * 1.9, UP * .57, n * .6, .01)
    chance = np.random.default_rng(int(s) + 5)
    for x in np.linspace(-.66, .66, 15):
        high = .16 + .2 * chance.random()
        foot = front + n * .1 + along * x + UP * .83
        tip = foot + UP * high + along * chance.uniform(-.04, .04)
        for turn in (along, n * .6):
            face(CLUB, 'flame', [foot - turn * .055, foot + turn * .055, (foot + tip) / 2 + turn * .045 + UP * .02, tip, (foot + tip) / 2 - turn * .045])
    chamfered(CLUB, 'cove', front + n * .1 + UP * .82, along * 1.4, UP * .012, n * .07, .002)
    display(front + n * .05 + UP * 2.3, n, 1.1, .62)


def action_station(a, b):
    """The chef's action station: stone counter, glass guard, warming lamps and a back bar in walnut."""
    s = stations((a, b), 2)
    d = BACK - 2.6
    ribbon(CLUB, 'walnut', s, (d, LOW + .98), (d, LOW), 1.6)
    ribbon(CLUB, 'granite', s, (d + .95, LOW + 1.03), (d - .12, LOW + 1.03), .9)
    ribbon(CLUB, 'granite', s, (d - .12, LOW + 1.03), (d - .12, LOW + .97), .9)
    ribbon(CLUB, 'cove', s, (d - .02, LOW + .955), (d - .02, LOW + .925))
    ribbon(CLUB, 'glass_clear', s, (d + .25, LOW + 1.42), (d + .02, LOW + 1.16))
    ribbon(CLUB, 'walnut', s, (BACK - .55, LOW + 2.6), (BACK - .55, LOW), 1.6)
    ribbon(CLUB, 'walnut', s, (BACK - .55, LOW + 2.6), (BACK - .02, LOW + 2.6), 1.6)
    ribbon(CLUB, 'chilled', stations((a + 1, a + 6), 2), (BACK - .57, LOW + 1.05), (BACK - .57, LOW + 2.2), 2.4)
    for v in np.arange(a + .6, b, 1.5):
        radial, along = axes_at(v)
        beam(CLUB, 'stainless', spot(v, d + .25, LOW + 1.03), spot(v, d + .25, LOW + 1.44), .025, .025)
        tube(CLUB, 'gasket', spot(v, d + .5, LOW + 1.75), spot(v, d + .5, SLATS), .008, 6)
        tube(CLUB, 'bronze', spot(v, d + .5, LOW + 1.62), spot(v, d + .5, LOW + 1.8), .1, 16, .03)
        disc(CLUB, 'lamp', spot(v, d + .5, LOW + 1.615), UP, .085, .012, 16)
        chamfered(CLUB, 'chrome', spot(v + .7, d + .5, LOW + 1.09), along * .56, UP * .12, radial * .4, .02)
    for v in (a, b):
        radial, along = axes_at(v)
        chamfered(CLUB, 'walnut', spot(v, d + .42, LOW + .5), along * .08, UP * 1.0, radial * .92, .008)


def video_wall(s):
    radial, along = axes_at(s)
    n = -radial
    center = spot(s, BACK - .14, LOW + 5.0)
    chamfered(CLUB, 'walnut', center, along * 5.0, UP * 2.95, n * .14, .02)
    for i in range(4):
        for j in range(3):
            c = center + n * .09 + np.cross(UP, n) * (i - 1.5) * 1.2 + UP * (j - 1) * .92
            side = np.cross(UP, n)
            face(CLUB, 'screen', [c + side * x * .59 + UP * y * .45 for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
                 [((i + (x + 1) / 2) / 4, (j + (y + 1) / 2) / 3) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))])


def art_panels():
    """Plain stand-ins where the club hangs commissioned paintings."""
    for s, wide, tall in ((VOID[0] + 3.6, 3.4, 2.2), (VOID[1] - 5.4, 3.0, 2.2)):
        radial, along = axes_at(s)
        center = spot(s, BACK - .1, LOW + 5.2)
        chamfered(CLUB, 'picture', center, along * wide, UP * tall, radial * .08, .01)
        for k, (u, w, tone) in enumerate(((-.3, .22, 'plum_leather'), (.02, .3, 'gold_leather'), (.32, .14, 'bronze'))):
            chamfered(CLUB, tone, center - radial * .045 + along * u * wide + UP * (.12 - .1 * k) * tall, along * w * wide, UP * tall * (.5 + .1 * k), radial * .02, .004)


def banquette(a, b, y, d, tub=True):
    """Channelled leather wall and bench, with drink tables and tub chairs or square tables in front."""
    s = stations((a, b), 2.2)
    for v, w in zip(s, s[1:]):
        m = (v + w) / 2
        radial, along = axes_at(m)
        wide = np.linalg.norm(spot(w, d, 0) - spot(v, d, 0)) - .012
        for level, tall in ((.95, .9), (1.86, .9)):
            chamfered(CLUB, 'plum_leather', spot(m, d + .06, y + level), along * wide, UP * tall, radial * .1, .02)
            for x in np.linspace(-wide / 2 + .12, wide / 2 - .12, 10):
                beam(CLUB, 'plum_seam', spot(m, d + .112, y + level - tall / 2 + .05) + along * x, spot(m, d + .112, y + level + tall / 2 - .05) + along * x, .01, .006, along)
        chamfered(CLUB, 'plum_leather', spot(m, d + .4, y + .37), along * wide, UP * .2, radial * .62, .04)
        chamfered(CLUB, 'walnut', spot(m, d + .36, y + .14), along * wide, UP * .27, radial * .5, .01)
        disc(CLUB, 'lamp', spot(m, d + .7, y + 2.95 if y == LOW else SLATS + .05), UP, .07, .02, 14)
        if tub:
            place('@club drink table', CLUB, spot(m, d + 1.0, y), np.cross(UP, -radial), UP, -radial)
            place('@club tub chair', CLUB, spot(m, d + 1.65, y), np.cross(UP, -radial), UP, -radial)
        else:
            place('@club table', CLUB, spot(m, d + 1.1, y), along, UP)
            place('@club chair', CLUB, spot(m, d + 1.75, y), np.cross(UP, -radial), UP, -radial)


def seated(table, chair, s, d, y, away, sides=4, turn=0.0):
    radial, along = axes_at(s)
    p = spot(s, d, y)
    place(table, CLUB, p, along * math.cos(turn) + radial * math.sin(turn), UP)
    for k in range(sides):
        t = turn + k * 2 * math.pi / sides
        out = along * math.cos(t) + radial * math.sin(t)
        place(chair, CLUB, p + out * away, np.cross(UP, -out), UP, -out)


def long_table(s, d, y):
    radial, along = axes_at(s)
    place('@club long table', CLUB, spot(s, d, y), along, UP, np.cross(along, UP))
    for z in np.linspace(-1.35, 1.35, 5):
        for e in (-1, 1):
            place('@club stool', CLUB, spot(s, d + z, y) + along * e * .66, np.cross(UP, -along * e), UP, -along * e)


def stair():
    """Open stair along the wing, from the lower floor to the balcony."""
    v = VOID[1] - 1.35
    radial, along = axes_at(v)
    rise = (HIGH - LOW) / RISERS
    top = EDGE
    for k in range(RISERS - 1):
        d, y = top + (k + .5) * GOING, HIGH - (k + 1) * rise
        chamfered(CLUB, 'plank_floor', spot(v, d, y - .03), along * 1.7, UP * .06, radial * (GOING + .03), .006)
        beam(CLUB, 'cove', spot(v, d + GOING / 2, y - .07) - along * .8, spot(v, d + GOING / 2, y - .07) + along * .8, .012, .012)
    run = (RISERS - 1) * GOING
    for e in (-1, 1):
        a, b = spot(v, top, HIGH - .2) + along * e * .9, spot(v, top + run + .1, LOW + .02) + along * e * .9
        beam(CLUB, 'walnut', a, b, .07, .34)
        face(CLUB, 'glass_clear', [a + UP * .2, b + UP * .2, b + UP * 1.1, a + UP * 1.1])
        beam(CLUB, 'bronze', a + UP * 1.12, b + UP * 1.12, .05, .05)


def edges():
    line = stations((VOID[0], VOID[1] - 2.45), 6)
    row = [(spot(v, EDGE - .02, HIGH), axes_at(v)[0]) for v in line]
    balustrade(row)
    for v, sign in ((VOID[0], 1), (VOID[1], -1)):
        n = unit(spot(v + sign, 44, 0) - spot(v, 44, 0))
        balustrade([(spot(v, d, HIGH) - n * .02, n) for d in np.linspace(EDGE + .02, BACK - .1, 4)])


def entrance():
    """Upper doors in the outer wall of each wing, with the club name beside them."""
    for v in (SPAN[0] + 3.2, SPAN[1] - 3.2):
        radial, along = axes_at(v)
        n = -radial
        side = np.cross(UP, n)
        foot = spot(v, BACK, HIGH)
        for x in (-.5, .5):
            chamfered(CLUB, 'walnut', foot + side * x + UP * 1.16 + n * .04, side * .97, UP * 2.32, n * .06, .008)
            chamfered(CLUB, 'chrome', foot + side * x * .28 + UP * 1.1 + n * .11, side * .03, UP * .5, n * .03, .008)
        for x in (-1.06, 1.06):
            chamfered(CLUB, 'bronze', foot + side * x + UP * 1.2 + n * .06, side * .1, UP * 2.4, n * .14, .01)
        chamfered(CLUB, 'bronze', foot + UP * 2.43 + n * .06, side * 2.24, UP * .1, n * .14, .01)
        chamfered(SIGNS, 'gasket', foot + UP * 2.78 + n * .05, side * .42, UP * .22, n * .06, .01)
        letter(SIGNS, 'exit_green', Frame(foot, foot + side, foot + UP, n, foot + n * .085), 'EXIT', 0, 2.72, .13, .006, 1.05, .006, .003)
    v = SPAN[0] + 3.2
    radial, along = axes_at(v)
    p = spot(v, BACK, HIGH) - radial * .02
    letter(SIGNS, 'sign_ink', Frame(p, p + np.cross(UP, -radial), p + UP, -radial, p), 'MEDTRONIC CLUB', 0, 2.98, .17, .006, 1.12, .02, .01)


def furniture():
    middle = (SPAN[0] + SPAN[1]) / 2
    for v in np.arange(VOID[0] + 3, VOID[1] - 4, 4.1):
        seated('@club high table', '@club stool', v, 36.6, HIGH, .64, 4, .5)
    for v in (middle - 4.6, middle, middle + 4.6):
        long_table(v, 42.2, LOW)
    chance = np.random.default_rng(30)
    for v in np.arange(VOID[0] + 1.8, VOID[1] - 4, 2.5):
        for d in (41.4, 44.2, 46.3):
            busy = abs(v - middle) < 6.4 and d < 45 or min(abs(v - f) for f in FIRES) < 2.7 and 42 < d
            if not busy:
                seated('@club table', '@club chair', v + chance.uniform(-.15, .15), d, LOW, .6, 4, chance.uniform(-.2, .2))
    for v in (middle - 1.6, middle + 1.6):
        radial, along = axes_at(v)
        for e in (-1, 1):
            place('@club sofa', CLUB, spot(v, 45.9 + e * .42, LOW), np.cross(UP, radial * e), UP, radial * e)
    for v in np.arange(SPAN[0] + 9, SPAN[1] - 8, 2.9):
        seated('@club table', '@club chair', v, 35.9, LOW, .6, 4, chance.uniform(-.15, .15))
    for v in (SPAN[0] + 3.2, SPAN[1] - 3.2):
        radial, along = axes_at(v)
        for d in (41.2, 45.6):
            place('@club ottoman', CLUB, spot(v, d, HIGH), along, UP)
        for d in (36, 39.6, 43.4, 47.2):
            place('@club drum shade', CLUB, spot(v, d, SLATS - .85), along, UP)


def under_wings():
    """Lounge seating and displays below the raised wings."""
    for v, turn in ((SPAN[0] + 3.0, 1), (SPAN[1] - 3.0, -1)):
        radial, along = axes_at(v)
        inward = unit(spot(v + turn, 44, 0) - spot(v, 44, 0))
        for d in (39.6, 43.2, 46.8):
            place('@club sofa', CLUB, spot(v, d, LOW) - inward * 1.7, np.cross(UP, inward), UP, inward)
            seated('@club table', '@club chair', v + turn * .1, d, LOW, .62, 2, 0 if inward @ along > 0 else math.pi)
            wall = spot(v, d, LOW + 2.0) - inward * 2.86
            display(wall, inward, 1.7, .96)


FIRES = (SPAN[0] + 14.5, SPAN[1] - 14.5)


def build():
    kits()
    shell()
    slat_ceiling()
    edges()
    stair()
    for v in FIRES:
        fireplace(v, 45.4, 2.6, 1.7)
    for k, v in enumerate((VOID[0] + .9, (SPAN[0] + SPAN[1]) / 2 - 9.6, (SPAN[0] + SPAN[1]) / 2 + 9.6)):
        stone_column(v, EDGE - 1.2, 1.4, 1.4, 60 + k)
    action_station((SPAN[0] + SPAN[1]) / 2 - 9, (SPAN[0] + SPAN[1]) / 2 + 9)
    video_wall((SPAN[0] + SPAN[1]) / 2)
    art_panels()
    banquette(VOID[0] + .5, VOID[1] - .5, HIGH, NEAR + .32)
    banquette(SPAN[0] + 1.2, SPAN[0] + 20, LOW, NEAR + .32, tub=False)
    banquette(SPAN[1] - 20, SPAN[1] - 1.2, LOW, NEAR + .32, tub=False)
    entrance()
    furniture()
    under_wings()
