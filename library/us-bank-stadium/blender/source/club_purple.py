"""Mystic Lake's Club Purple in the north-west corner, level with the loge terraces that it opens onto.

The team publishes the corner, three bars, couches, loge boxes and an outdoor balcony. The room follows the team's photograph.
Its edges, the furniture plan and the door count are inferred. The outdoor balcony has no published drawing and is not modelled."""
import math
import numpy as np
from survey import *
from seatplan import OUTER_COLUMNS
from bowl import LOGES, axes_at, ribbon, spot, stations
from mesh import Frame, UP, beam, block, chamfered, face, letter, place, slab, tube, unit
from gate import X, Y, Z, disc
from club_rooms import (bar_run, bottle_island, double_door, end_frame, panel, picture, seated, shape, strip, wall_frame)

ROOM, SIGNS = 'Clubs purple', 'Wayfinding'
SPAN, CORNER, DEEP = (312.6, 372.0), LOGES[1] + .1, 346.0
FLOOR, TOP, HEAD = 22.72, 27.26, 25.8
DOORS, SOLID = 44.2, 45.95
REAR_WEST, REAR_NORTH = 52.2, 58.6
TREE = (357.2, 52.6)
CARPET = (320.0, 337.5, 45.4, 50.6)


def rear(s):
    return REAR_WEST + (REAR_NORTH - REAR_WEST) * np.clip((s - 340) / 8, 0, 1)


def edge(run, offset, y):
    return [spot(v, offset(v) if callable(offset) else offset, y) for v in run]


def kits():
    kit = '@club couch'
    chamfered(kit, 'violet_fabric', V(0, .3, .06), X * 2.6, Y * .26, Z * .86, .05)
    chamfered(kit, 'violet_fabric', V(0, .66, -.34), X * 2.6, Y * .56, Z * .2, .06)
    for x in (-1.36, 1.36):
        chamfered(kit, 'violet_fabric', V(x, .4, 0), X * .16, Y * .46, Z * .9, .04)
    for x in (-1.2, 1.2):
        for z in (-.3, .38):
            tube(kit, 'chrome', V(x, 0, z), V(x, .17, z), .022, 8)
    for x in (-.8, .75):
        chamfered(kit, 'club_gold', V(x, .56, -.16), X * .42, unit(V(0, 1, -.3)) * .4, unit(V(0, .3, 1)) * .13, .04)
    kit = '@club coffee table'
    chamfered(kit, 'gloss_black', V(0, .4, 0), X * 1.1, Y * .04, Z * .6, .01)
    for x in (-.45, .45):
        for z in (-.22, .22):
            tube(kit, 'chrome', V(x, 0, z), V(x, .385, z), .018, 8)
    kit = '@club overhead door'
    for y, z in ((0, 0), (.02, .92), (.04, 1.84), (.06, 2.76)):
        for x in (-1, 1):
            block(kit, 'aluminium', V(x * 1.86, y, z + .45), X * .08, Y * .05, Z * .88)
        for dz in (.04, .86):
            block(kit, 'aluminium', V(0, y, z + dz), X * 3.72, Y * .05, Z * .07)
        for x in (-.62, .62):
            block(kit, 'aluminium', V(x, y, z + .45), X * .05, Y * .045, Z * .8)
        face(kit, 'glass_clear', [V(a * 1.82, y, z + b) for a, b in ((-1, .08), (1, .08), (1, .82), (-1, .82))])
    for x in (-1.96, 1.96):
        beam(kit, 'galvanized', V(x, -.02, -.1), V(x, .06, 3.8), .04, .07)
    tube(kit, 'galvanized', V(-1.96, .3, .12), V(1.96, .3, .12), .035, 10)


def shell():
    s = stations(SPAN, 1.6)
    low = stations((SPAN[0], CORNER), 1.6)
    high = stations((CORNER, SPAN[1]), 1.6)
    strip(ROOM, 'purple_floor', edge(low, 42.45, FLOOR), edge(low, rear, FLOOR))
    strip(ROOM, 'purple_floor', edge(high, SOLID - .1, FLOOR), edge(high, rear, FLOOR))
    strip('Concourse structure', 'soffit_concrete', edge(s, rear, FLOOR - .52), edge(s, 42.45, FLOOR - .52))
    strip(ROOM, 'concrete', edge(low, 42.45, FLOOR - .52), edge(low, 42.45, FLOOR))
    strip(ROOM, 'concrete', edge(s, rear, FLOOR), edge(s, rear, FLOOR - .52))
    strip(ROOM, 'ceiling', edge(s, rear, TOP), edge(s, lambda v: DOORS if v < CORNER else SOLID, TOP))
    strip(ROOM, 'gasket', edge(s, lambda v: DOORS - .3 if v < CORNER else SOLID - .2, TOP + .35), edge(s, rear, TOP + .35))
    strip(ROOM, 'gasket', edge(s, rear, TOP + .35), edge(s, rear, TOP))
    strip(ROOM, 'purple_paint', edge(high, SOLID, TOP), edge(high, SOLID, FLOOR))
    strip(ROOM, 'gasket', edge(high, SOLID + .02, FLOOR + .14), edge(high, SOLID + .02, FLOOR))
    a, b, near, far = CARPET
    rug = stations((a, b), 1.6)
    ribbon(ROOM, 'quilt_carpet', rug, (near, FLOOR + .012), (far, FLOOR + .012))
    for v, toward in ((SPAN[0], 1), (SPAN[1], -1)):
        out = unit(spot(v + toward, 50, 0) - spot(v, 50, 0))
        front = DOORS - .3 if v < CORNER else SOLID
        slab(ROOM, 'purple_paint', [spot(v, front, FLOOR - .5), spot(v, float(rear(v)), FLOOR - .5), spot(v, float(rear(v)), TOP + .35), spot(v, front, TOP + .35)], .2, out)
    out = unit(spot(CORNER - 1, 44, 0) - spot(CORNER, 44, 0))
    slab(ROOM, 'purple_paint', [spot(CORNER, DOORS, FLOOR), spot(CORNER, SOLID + .1, FLOOR), spot(CORNER, SOLID + .1, TOP + .35), spot(CORNER, DOORS, TOP + .35)], .16, out)
    slab(ROOM, 'concrete', [spot(CORNER, 42.4, FLOOR - .5), spot(CORNER, DOORS, FLOOR - .5), spot(CORNER, DOORS, 26.95), spot(CORNER, 42.4, 26.95)], .16, out)
    west = unit(spot(SPAN[0] - 1, 48, 0) - spot(SPAN[0], 48, 0))
    slab(ROOM, 'concrete', [spot(SPAN[0] - .02, DOORS - .3, FLOOR - .5), spot(SPAN[0] - .02, REAR_WEST, FLOOR - .5), spot(SPAN[0] - .02, REAR_WEST, TOP + .35), spot(SPAN[0] - .02, DOORS - .3, TOP + .35)], .12, west)
    solid = stations((341.5, SPAN[1]), 1.6)
    strip(ROOM, 'purple_paint', edge(solid, rear, FLOOR), edge(solid, rear, TOP))
    for c in (c for c in OUTER_COLUMNS if SPAN[0] < c < SPAN[1]):
        radial, along = axes_at(c)
        chamfered(ROOM, 'purple_paint', spot(c, 49.3, (FLOOR + TOP) / 2), along * 1.2, UP * (TOP - FLOOR), radial * 1.4, .02)
        for n in (along, -along):
            side = np.cross(UP, n)
            p = spot(c, 49.3, FLOOR) + n * .604
            place('@club hung screen', ROOM, p + UP * 2.75 + n * .1, side, UP, n)
            title(Frame(p, p + side, p + UP, n, p), 0, 1.72, .15)
    for d in (47.0, 51.0):
        run = [spot(v, d, TOP - .3) for v in s]
        for p, q in zip(run, run[1:]):
            beam(ROOM, 'purple_paint', p, q, .5, .26)
    for v in np.arange(SPAN[0] + 2, SPAN[1] - 1, 3.4):
        for d in (46.2, 50.2):
            if abs(v - TREE[0]) > 7 or d < 47:
                place('@club can light', ROOM, spot(v, d, FLOOR + 3.4), axes_at(v)[1], UP)


def title(frame, u, v, size):
    letter(SIGNS, 'white_plain', frame, 'MYSTIC LAKE', u, v, size, .004, 1.12, .01, .002)
    beam(SIGNS, 'white_plain', frame.at(u - size * 3.6, v - size * .42, .008), frame.at(u + size * 3.6, v - size * .42, .008), .008, .006, frame.n)
    letter(SIGNS, 'white_plain', frame, 'CLUB PURPLE', u, v - size * 1.5, size * .92, -.002, 1.12, .01, .002)


def overhead_doors():
    """Row of glazed sectional doors, raised, between piers on the loge side."""
    count = 6
    lines = np.linspace(SPAN[0] + .5, CORNER - .5, count + 1)
    low = stations((SPAN[0], CORNER), 1.6)
    strip(ROOM, 'concrete', edge(low, DOORS - .3, HEAD), edge(low, DOORS - .3, TOP + 1.05))
    strip(ROOM, 'purple_paint', edge(low, DOORS, TOP), edge(low, DOORS, HEAD))
    strip(ROOM, 'gasket', edge(low, DOORS, HEAD), edge(low, DOORS - .3, HEAD))
    for k, v in enumerate(lines):
        radial, along = axes_at(v)
        wide = 1.0
        chamfered(ROOM, 'concrete', spot(v, DOORS - .16, (FLOOR + HEAD) / 2), along * wide, UP * (HEAD - FLOOR), radial * .3, .01)
        chamfered(ROOM, 'purple_paint', spot(v, DOORS + .06, (FLOOR + TOP) / 2), along * wide, UP * (TOP - FLOOR), radial * .14, .01)
        frame = wall_frame(v, DOORS + .132, FLOOR, 1)
        for e in (-1, 1):
            panel(ROOM, 'aluminium', frame, e * (wide / 2 + .03), (HEAD - FLOOR) / 2, .08, HEAD - FLOOR, .1, -.05, .006)
        title(frame, 0, 1.75, .09)
        place('@club hung screen', ROOM, frame.at(0, 2.7, .1), frame.u, UP, frame.n, .74)
    for k, (a, b) in enumerate(zip(lines, lines[1:])):
        m = (a + b) / 2
        radial, along = axes_at(m)
        x = np.cross(UP, radial)
        wide = np.linalg.norm(spot(b, DOORS, 0) - spot(a, DOORS, 0)) - 1.08
        turn = np.c_[x * wide / 3.92, UP, radial]
        from mesh import placements
        placements.setdefault(('@club overhead door', ROOM), []).append((turn, spot(m, DOORS + .12, HEAD - .02)))
        p = spot(m, DOORS - .75, HEAD - .2)
        chamfered(SIGNS, 'sign_face', p, along * 1.5, UP * .46, radial * .08, .01)
        for n in (radial, -radial):
            side = np.cross(UP, n)
            body = f'{chr(76 - 2 * k)}    {chr(75 - 2 * k)}'
            letter(SIGNS, 'sign_ink', Frame(p, p + side, p + UP, n, p), body if n @ radial > 0 else body[::-1], 0, -.12, .26, .008, 1.05, .008, .044)


def timber_tree(s, d):
    """Bar canopy of pale boards stacked crosswise into a trunk that opens out to a wide flat brim."""
    radial, along = axes_at(s)
    base = spot(s, d, FLOOR)
    chance = np.random.default_rng(8)
    board = lambda c, axis, long, wide=.13, tall=.055, tone='pale_timber': chamfered(ROOM, tone, c, axis * long, UP * tall, np.cross(axis, UP) * wide, .004)
    for k in range(20):
        axis, across = (along, radial) if k % 2 else (radial, along)
        half = .56 + .05 * math.sin(k * 1.7)
        for e in (-1, 0, 1):
            board(base + UP * (1.12 + k * .062) + across * e * half * .8, axis, 1.35 + chance.uniform(-.14, .22))
    rings = 21
    for k in range(rings):
        t = k / (rings - 1)
        a, b, high = .8 + 5.6 * t, .8 + 3.5 * t, 2.38 + 1.3 * t ** .62
        for axis, across, half, away in ((along, radial, a, b), (radial, along, b, a)):
            for e in (-1, 1):
                cuts = np.sort(np.r_[-half, chance.uniform(-half, half, int(1 + t * 4)), half])
                for p, q in zip(cuts, cuts[1:]):
                    if q - p < .3:
                        continue
                    lift = chance.uniform(-.035, .035)
                    c = base + across * e * away + axis * (p + q) / 2 + UP * (high + lift)
                    board(c, axis, q - p - .05, .15)
                    if chance.random() < .13 and q - p > .7:
                        beam(ROOM, 'violet_glow', c - axis * (q - p) * .3 - UP * .04, c + axis * (q - p) * .3 - UP * .04, .035, .02)
    for e in (-1, 1):
        for axis, across, half, away in ((along, radial, 6.5, 4.4), (radial, along, 4.4, 6.5)):
            c = base + across * e * away + UP * 3.78
            chamfered(ROOM, 'pale_timber', c, axis * half * 2, UP * .2, across * .05, .006)
            beam(ROOM, 'gasket', c + UP * .12 - axis * half, c + UP * .12 + axis * half, .06, .05)
    for e in (-1, 1):
        for f in (-1, 1):
            beam(ROOM, 'pale_timber', base + UP * 2.42 + along * e * .8 + radial * f * .8, base + UP * 3.72 + along * e * 6.4 + radial * f * 4.3, .1, .1)
    for u in np.arange(-5, 5.1, 1.7):
        for w in (-3.1, 3.1):
            tube(ROOM, 'aluminium', base + along * u + radial * w + UP * 3.05, base + along * u + radial * w + UP * 3.25, .05, 12)
            disc(ROOM, 'lamp', base + along * u + radial * w + UP * 3.045, UP, .042, .008, 12)


def tree_bar():
    s, d = TREE
    radial, along = axes_at(s)
    corner = lambda u, w: spot(s, d, 0) + along * u + radial * w
    ring = [corner(*p) for p in ((-4.2, -2.4), (4.2, -2.4), (4.2, 2.4), (-4.2, 2.4), (-4.2, -2.4))]
    bar_run(ROOM, 'grain_print', ring, FLOOR, spot(s, d, 0))
    for e in (-1, 1):
        for facing in (radial, -radial):
            side = np.cross(UP, facing)
            c = spot(s, d, FLOOR) + along * e * 2.0
            chamfered(ROOM, 'stainless', c + UP * .45, along * 1.9, UP * .9, radial * .7, .01)
            face(ROOM, 'chilled', [c + facing * .42 + side * x * .9 + UP * (.45 + y * .36) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 0), (1, 0), (1, .5), (0, .5)])
        place('@tap tower', ROOM, spot(s, d, FLOOR + .9) + along * e * 2.0, along, UP)
    timber_tree(s, d)
    for u in np.arange(-3.8, 3.9, .84):
        for w, face_in in ((-3.0, radial), (3.0, -radial)):
            place('@club shell stool', ROOM, corner(u, w) + UP * FLOOR, np.cross(UP, face_in), UP, face_in)


def small_bars():
    """Two shorter bars against the west cross wall and the rear screen."""
    frame = end_frame(SPAN[0] + .12, 48.4, FLOOR, 1)
    back_bar(frame, 5.6)
    back_bar(wall_frame(343.6, float(rear(343.6)) - .7, FLOOR), 5.2)


def back_bar(frame, wide):
    panel(ROOM, 'grain_print', frame, 0, 1.6, wide + .6, 3.2, .06)
    panel(ROOM, 'gloss_black', frame, 0, .47, wide, .94, .55, .06, .01)
    picture(ROOM, 'chilled', frame, 0, 1.6, wide - .3, 1.05, .1)
    beam(ROOM, 'violet_glow', frame.at(-wide / 2, 2.25, .12), frame.at(wide / 2, 2.25, .12), .05, .04)
    chamfered(ROOM, 'grain_print', frame.at(0, .52, 1.62), frame.u * wide, UP * 1.04, frame.n * .1, .008)
    chamfered(ROOM, 'gloss_black', frame.at(0, 1.08, 1.55), frame.u * (wide + .2), UP * .05, frame.n * .72, .012)
    for e in (-1.2, 1.2):
        place('@club hung screen', ROOM, frame.at(e, 2.85, .14), frame.u, UP, frame.n)
    for u in np.arange(-wide / 2 + .5, wide / 2, .9):
        place('@club shell stool', ROOM, frame.at(u, 0, 2.3), np.cross(UP, -frame.n), UP, -frame.n)


def kitchen_wall():
    """Diagonal-plank food counter with rolling shutters and a purple header on the east cross wall."""
    frame = end_frame(SPAN[1] - .12, 52.6, FLOOR, -1)
    panel(ROOM, 'grain_print', frame, 0, 1.5, 10.6, 3.0, .05)
    panel(ROOM, 'panel_violet', frame, 0, 3.42, 10.6, .8, .12, 0, .01)
    letter(SIGNS, 'rose_glow', frame, "LET'S GO", 0, 3.26, .34, .006, 1.25, .012, .122)
    for u in (-3.1, 0, 3.1):
        panel(ROOM, 'stainless', frame, u, 1.72, 2.5, 1.34, .08, .04, .008)
        panel(ROOM, 'cove', frame, u, 1.7, 2.34, 1.16, .02, .115, .002)
        for h in np.arange(1.24, 2.2, .24):
            beam(ROOM, 'stainless', frame.at(u - 1.16, h, .16), frame.at(u + 1.16, h, .16), .012, .02)
        disc(ROOM, 'lamp', frame.at(u, 2.7, .2), frame.n, .06, .02, 14)
    panel(ROOM, 'stainless', frame, 0, 1.0, 9.6, .05, .75, .05, .01)
    panel(ROOM, 'gloss_black', frame, 0, .49, 9.5, .96, .62, .05, .01)
    for u in (-3.6, -2.2, .4, 2.6, 3.8):
        place('@point of sale', ROOM, frame.at(u, 1.03, .5), frame.u, UP, frame.n)


def skyline_glass():
    """Full-height glazed screen on the city side."""
    s = stations((SPAN[0], 341.5), 1.5)
    strip(ROOM, 'glass_clear', edge(s, rear, FLOOR + .06), edge(s, rear, TOP - .05))
    for v in s:
        d = float(rear(v))
        beam(ROOM, 'aluminium', spot(v, d, FLOOR), spot(v, d, TOP), .06, .12)
    for h in (FLOOR + .05, FLOOR + 2.6, TOP - .05):
        line = edge(s, rear, h)
        for p, q in zip(line, line[1:]):
            beam(ROOM, 'aluminium', p, q, .08, .06)


def furniture():
    chance = np.random.default_rng(44)
    a, b, near, far = CARPET
    for d in (46.7, 49.4):
        for v in np.arange(a + 1.4, b - .6, 2.6):
            if d < 48 or min(abs(v - c) for c in OUTER_COLUMNS) > 1.6:
                seated(ROOM, '@club round table', '@club shell stool', v + (.6 if d > 48 else 0), d, FLOOR, .68, 4, chance.uniform(-.4, .4))
    for v in np.arange(315.4, 339, 4.6):
        radial, along = axes_at(v)
        place('@club couch', ROOM, spot(v, REAR_WEST - .62, FLOOR), np.cross(UP, -radial), UP, -radial)
        place('@club coffee table', ROOM, spot(v, REAR_WEST - 1.62, FLOOR), along, UP)
    for v in (349.6, 353.6, 363.4, 367.2):
        radial, along = axes_at(v)
        place('@club couch', ROOM, spot(v, REAR_NORTH - .62, FLOOR), np.cross(UP, -radial), UP, -radial)
        place('@club coffee table', ROOM, spot(v, REAR_NORTH - 1.62, FLOOR), along, UP)
    for v in np.arange(345.4, 370, 2.9):
        seated(ROOM, '@club round table', '@club shell stool', v, 47.3, FLOOR, .68, 4, chance.uniform(-.4, .4))
    for v in np.arange(SPAN[0] + 2.4, CORNER - 1, 3.1):
        radial, along = axes_at(v)
        place('@standing table', ROOM, spot(v, 43.3, FLOOR), along, UP)


def build():
    kits()
    shell()
    overhead_doors()
    skyline_glass()
    tree_bar()
    small_bars()
    kitchen_wall()
    furniture()
    double_door(ROOM, wall_frame(369.6, SOLID + .02, FLOOR, 1), 'bronze')
