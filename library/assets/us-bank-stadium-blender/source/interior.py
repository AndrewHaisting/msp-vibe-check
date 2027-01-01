"""Stairs, structure, public rooms and wayfinding set out from the published concourse level plans."""
import math
import numpy as np
from survey import *
from seatplan import AISLES, CLUB_STAIRS, DECK_STAIRS, INNER_COLUMNS, LENGTH, LOWER, OUTER_COLUMNS, REAR_COLUMNS, UPPER, apart, cap, nearest
from bowl import (BALCONY, DECK_SKIN, CLUB_HEIGHTS, CLUB_NORTH, CLUB_SOUTH, DECK_HEIGHTS, DECK_NORTH, DECK_SOUTH, EAST, LOGES, NARROW, TOP, WEST, WIDE,
                  axes_at, rail_run, ring, spot, stations)
from mesh import Frame, UP, beam, block, chamfered, face, letter, path_tube, place, slab, tube, unit
from concourse import hanging_sign, stand
from west import railing
from gate import X, Y, Z, disc

STAIRS, STRUCTURE, ROOMS, SERVICES, SIGNS = 'Bowl stairs', 'Concourse structure', 'Concourse rooms', 'Building services', 'Wayfinding'
STANDS, HALL = 'Concession stands', 'Entrance hall'
CLUB_SLOPE, DECK_SLOPE = .484 / WIDE, .584 / NARROW
GOING, HALF = .28, .76
CONCOURSE, UPPER_CONCOURSE = PLAZA, 33.3


def within(s, span):
    return span[0] <= s <= span[1] or span[0] <= s + LENGTH <= span[1]


def sloped_rail(kit, a, b, height=1.0):
    count = max(1, round(np.linalg.norm(b - a) / 1.4))
    for i in range(count + 1):
        p = lerp(a, b, i / count)
        beam(kit, 'white_steel', p, p + UP * height, .045, .02)
    for h in (.18, .34, .5, .66, .82):
        tube(kit, 'white_steel', a + UP * h, b + UP * h, .009, 5, caps=False)
    tube(kit, 'white_steel', a + UP * height, b + UP * height, .024, 8)


def steps(kit, start, ahead, side, y, rise, count):
    """Descending treads between white channel stringers; start is the centre of the upper edge."""
    for i in range(1, count):
        p = start + ahead * GOING * (i - .5) + UP * (y - rise * i - start[1])
        chamfered(kit, 'aisle', p - UP * .025, ahead * (GOING + .03), UP * .05, side * 2 * HALF, .006)
        block(kit, 'white_steel', p - ahead * (GOING / 2 + .004) + UP * (rise / 2), ahead * .012, UP * rise, side * 2 * HALF)
        block(kit, 'nosing', p + ahead * (GOING / 2 - .02) + UP * .004, ahead * .04, UP * .012, side * 2 * HALF)
    run = GOING * (count - 1)
    for s in (-1, 1):
        a = start + side * s * (HALF + .025) + UP * (y - start[1] - .08)
        b = a + ahead * run - UP * rise * (count - 1)
        beam(kit, 'white_steel', a, b, .05, .32)
    return run


def stair_kit(kit, turn, top, bottom, rows, tread, first, slope, skin):
    """L-shaped steel stair from a seating opening to the concourse, with the parapet that rings the opening."""
    drop = top - bottom
    risers = round(drop / .167)
    rise = drop / risers
    origin = V(0, 0, 0)
    run = steps(kit, origin, Z, X, 0, rise, first)
    level = -rise * first
    deep = 1.52
    low, high = run, run + deep
    slab(kit, 'aisle', [V(x, level, z) for x, z in ((-HALF, low), (HALF, low), (HALF, high), (-HALF, high))], .06, UP)
    for z in (low, high):
        beam(kit, 'white_steel', V(-HALF, level - .2, z), V(HALF, level - .2, z), .05, .28)
    for x in (-HALF, HALF):
        beam(kit, 'white_steel', V(x, level - .2, low), V(x, level - .2, high), .05, .28)
        for z in (low + .08, high - .08):
            beam(kit, 'white_steel', V(x * .92, -drop, z), V(x * .92, level - .06, z), .1, .1)
            block(kit, 'white_steel', V(x * .92, -drop + .01, z), X * .22, Y * .02, Z * .22)
    ahead = X * turn
    second = steps(kit, V(turn * HALF, level, (low + high) / 2), ahead, Z, level, rise, risers - first)
    foot = level - rise * (risers - first - 1)
    end = V(turn * (HALF + second), foot, 0)
    for z in (low, high):
        sloped_rail(kit, V(turn * HALF, level, z), end + V(0, 0, z))
        tube(kit, 'white_steel', end + V(0, 1, z), end + V(turn * .3, 1, z), .024, 8)
        tube(kit, 'white_steel', end + V(turn * .3, 1, z), V(end[0] + turn * .3, -drop, z), .024, 8)
    sloped_rail(kit, V(-turn * HALF, level, low), V(-turn * HALF, level, high))
    sloped_rail(kit, V(-turn * HALF, level, high), V(turn * HALF, level, high))
    edge, lift = rows * tread, slope * tread
    for x in (-1, 1):
        inner = x * (HALF + .06)
        sloped_rail(kit, V(x * HALF, -.02, 0), V(x * HALF, level, low))
        profile = [(.0, lift - skin - .06), (.0, lift + .16), (edge + .16, lift + .16 + (edge + .16) * slope), (edge + .16, lift - skin - .06 + (edge + .16) * slope)]
        slab(kit, 'concrete', [V(inner, y, z) for z, y in profile], .14, X * -x)
        a, b = V(inner + x * .07, lift + .16, .05), V(inner + x * .07, lift + .16 + (edge + .1) * slope, edge + .1)
        tube(kit, 'white_steel', a + UP * .9, b + UP * .9, .024, 8)
        for k in range(3):
            p = lerp(a, b, k / 2)
            tube(kit, 'white_steel', p, p + UP * .9, .02, 6)
        for h in (.3, .6):
            tube(kit, 'white_steel', a + UP * h, b + UP * h, .01, 5, caps=False)
    back = [V(x * (HALF + .1), y, edge + .02) for x, y in ((-1, edge * slope + lift - skin), (1, edge * slope + lift - skin), (1, edge * slope + lift + 1.0), (-1, edge * slope + lift + 1.0))]
    slab(kit, 'concrete', back, .14, -Z)


def bowl_stairs():
    for turn, name in ((-1, 'left'), (1, 'right')):
        stair_kit('@club stair ' + name, turn, CLUB_HEIGHTS[0], CONCOURSE, 2, WIDE, 11, CLUB_SLOPE, .55)
        stair_kit('@deck stair ' + name, turn, DECK_HEIGHTS[0], UPPER_CONCOURSE, 2, NARROW, 10, DECK_SLOPE, DECK_SKIN)
    for table, columns, kit, d, y in ((CLUB_STAIRS, INNER_COLUMNS, '@club stair ', 32.43 + WIDE, CLUB_HEIGHTS[0]),
                                      (DECK_STAIRS, OUTER_COLUMNS, '@deck stair ', 43.95 + NARROW, DECK_HEIGHTS[0])):
        for side in table.values():
            for s in side:
                radial, along = axes_at(s)
                gap = min((apart(c, s) for c in columns), key=abs)
                place(kit + ('right' if gap > 0 else 'left'), STAIRS, spot(s, d, y), np.cross(UP, radial), UP, radial)


def raker(s, near, far, height, depth, width=.62):
    """Sloping frame beam under a deck; height gives the deck soffit at an offset."""
    radial, along = axes_at(s)
    cut = [(near, height(near) + .02), (far, height(far) + .02), (far, height(far) - depth * .75), (near + depth * 1.1, height(near) - depth * .55), (near, height(near) - depth * .35)]
    slab(STRUCTURE, 'concrete', [spot(s, d, y) + along * width / 2 for d, y in cut], width, along)


def club_soffit(d):
    return CLUB_HEIGHTS[0] - .55 + (d - 32.43) * CLUB_SLOPE


def loge_soffit(d):
    return 17.75 + 1.1 * (d - 31.45) / 2.76


def deck_soffit(d):
    return DECK_HEIGHTS[0] - DECK_SKIN + (d - 43.95) * DECK_SLOPE


def numeral(section, s, d, y, facing, height=1.0):
    """Painted section number on one face of a column: gold for the north side, purple for the south."""
    material = 'gold_mark' if section % 100 <= (19 if section < 300 else 26) else 'purple_mark'
    n = unit(facing)
    p = spot(s, d, y)
    frame = Frame(p, p + np.cross(UP, n), p + UP, n, p)
    return frame, material


def column(s, d, low, high, along_size=1.0, radial_size=1.2):
    radial, along = axes_at(s)
    chamfered(STRUCTURE, 'concrete', spot(s, d, (low + high) / 2), radial * radial_size, UP * (high - low), along * along_size, .03)


def columns():
    deck = lambda s: within(s, DECK_NORTH) or within(s, DECK_SOUTH)
    club = lambda s: within(s, CLUB_NORTH) or within(s, CLUB_SOUTH) or within(s, LOGES)
    in_block = lambda s: 383 < s < 458 or 103 < s < 177
    for s in INNER_COLUMNS:
        if not club(s):
            continue
        under = loge_soffit if within(s, LOGES) else club_soffit
        raker(s, 31.5, 42.45, under, 1.25)
        column(s, 37.2, CONCOURSE - .4, under(37.2) - .7)
        if in_block(s):
            continue
        radial, along = axes_at(s)
        for facing, reach_out, shift in ((along, .5, 3.6), (-along, .5, -3.6), (radial, .6, 0)):
            section = nearest(LOWER, s + shift)
            frame, material = numeral(section, s, 37.2, CONCOURSE + 2.55, facing)
            letter(SIGNS, material, frame, str(section), 0, 0, .52 if facing is not radial else .46, .012, 1.0, .02, reach_out)
        place('@column speaker', SERVICES, spot(s, 37.2, CONCOURSE + 3.9) - radial * .62, np.cross(UP, -radial), UP, -radial)
    for s in OUTER_COLUMNS:
        if not deck(s):
            continue
        far = min(float(cap(s)) - .2, 60.5)
        raker(s, 43.1 if not s < 40 else 44.1, far, deck_soffit, 1.6, .7)
        column(s, 49.3, CONCOURSE - .4, deck_soffit(49.3) - 1.0, 1.05, 1.25)
        radial, along = axes_at(s)
        for facing, reach_out, shift in ((along, .525, 3.4), (-along, .525, -3.4)):
            section = nearest(UPPER, s + shift)
            frame, material = numeral(section, s, 49.3, UPPER_CONCOURSE + 2.4, facing)
            letter(SIGNS, material, frame, str(section), 0, 0, .55, .014, 1.0, .02, reach_out)
        place('@column speaker', SERVICES, spot(s, 49.3, UPPER_CONCOURSE + 4.0) + radial * .64, np.cross(UP, radial), UP, radial)
    for s, d in REAR_COLUMNS:
        if deck(s):
            high = deck_soffit(d) - 1.1 if d < cap(s) - .4 else UPPER_CONCOURSE - .5
            column(s, d, CONCOURSE - .4, high, 1.0, 1.1)


def speaker():
    kit = '@column speaker'
    chamfered(kit, 'gasket', V(0, 0, .2), X * .26, Y * 1.15, Z * .24, .03)
    for y in (-.4, .4):
        beam(kit, 'galvanized', V(0, y, 0), V(0, y, .1), .05, .05)
    tube(kit, 'galvanized', V(.32, -1.6, .03), V(.32, 1.6, .03), .018, 6)


def light_bar():
    kit = '@light bar'
    chamfered(kit, 'galvanized', V(0, 0, 0), X * 2.44, Y * .09, Z * .08, .008)
    block(kit, 'light_bar', V(0, -.05, 0), X * 2.4, Y * .03, Z * .068)
    for x in (-.9, .9):
        tube(kit, 'gasket', V(x, .045, 0), V(x, .9, 0), .004, 3, caps=False)


def services():
    """Spiral duct, sprinkler main, tray and conduit following each concourse, and light bars set at loose angles."""
    speaker()
    light_bar()
    chance = np.random.default_rng(1)
    for y, d, height, spans in ((CONCOURSE, 47.4, 4.75, ((477, 551), (47, 104), (178, 226), (313, 381))), (UPPER_CONCOURSE, 52.6, 4.3, ((313, 551), (5, 226)))):
        for span in spans:
            line = ring(stations(span, 4), d, y + height)
            for a, b in zip(line, line[1:]):
                tube(SERVICES, 'galvanized', a, b, .42, 18, caps=False)
                tube(SERVICES, 'stainless', b - unit(b - a) * .06, b + unit(b - a) * .06, .445, 18)
            tray = ring(stations(span, 6), d - 2.2, y + height + .25)
            for a, b in zip(tray, tray[1:]):
                side = unit(np.cross(b - a, UP))
                for k in (-.24, .24):
                    beam(SERVICES, 'galvanized', a + side * k, b + side * k, .02, .09)
                for k in np.arange(-.2, .21, .08):
                    tube(SERVICES, 'galvanized', a + side * k + UP * .02, b + side * k + UP * .02, .02, 5, caps=False)
                tube(SERVICES, 'gasket', a + side * .8, b + side * .8, .075, 8, caps=False)
            for s in np.arange(span[0] + 1.5, span[1] - 1, 2.3):
                for d_light in (d - 5.4, d + 2.4):
                    if d_light > cap(s) - 1.5 and y > 30:
                        continue
                    turn = chance.uniform(0, math.pi)
                    place('@light bar', SERVICES, spot(s, d_light + chance.uniform(-1.1, 1.1), y + height - .3 + chance.uniform(0, .4)),
                          V(math.cos(turn), 0, math.sin(turn)))


def drink_rail(a, b, height=1.07):
    """White steel standing rail with a narrow shelf, as behind the last rows."""
    count = max(1, round(np.linalg.norm(b - a) / 1.7))
    side = unit(np.cross(b - a, UP))
    for i in range(count + 1):
        p = lerp(a, b, i / count)
        beam(STAIRS, 'white_steel', p, p + UP * height, .07, .07)
    for h in (.22, .42, .62, .82):
        tube(STAIRS, 'white_steel', a + UP * h, b + UP * h, .012, 5, caps=False)
    beam(STAIRS, 'white_steel', a + UP * height, b + UP * height, .3, .045)


def open_edge_rails():
    """Guards where the concourse floor stops short of the glass above the two street-level lobbies."""
    north = [(26.3, -103.6), (26.3, -96.3), (-44.3, -100.9), (-44.3, -108.4)]
    south = [(53.3, 97.8), (53.3, 92.25), (-8, 99.65), (-16.3, 101.9), (-16.3, 106.8)]
    for line in (north, south):
        for a, b in zip(line, line[1:]):
            drink_rail(V(a[0], CONCOURSE, a[1]), V(b[0], CONCOURSE, b[1]))


def standing_rails():
    for pair, lanes, wanted in ((WEST, AISLES['west'], 'west'), (EAST, AISLES['east'], 'east')):
        low, high = pair[0] + 5, pair[1] - 5
        marks = [low, *lanes[1:-1], high]
        for a, b in zip(marks, marks[1:]):
            line = ring(stations((a + 1.25, b - 1.25), 9), TOP + 1.05, CONCOURSE)
            for p, q in zip(line, line[1:]):
                drink_rail(p, q)
        for s in lanes[1:-1]:
            aisle_sign(s, TOP + 1.05, CONCOURSE, LOWER)
    for name, span in (('north', DECK_NORTH), ('south', DECK_SOUTH)):
        line = ring(stations((max(span[0], 42) + .6, span[1] - .6), 6), 46.55, UPPER_CONCOURSE)
        for p, q in zip(line, line[1:]):
            drink_rail(p, q)
        for s in DECK_STAIRS[name]:
            stair_sign(s, 49.9, UPPER_CONCOURSE + 3.05, UPPER)
    for name in CLUB_STAIRS:
        for s in CLUB_STAIRS[name]:
            stair_sign(s, 38.3, CONCOURSE + 3.2, None)


def pair_text(table, s):
    a, b = nearest(table, s + 3.2), nearest(table, s - 3.2)
    return str(a) if a == b else f'{a}   {b}'


def stair_sign(s, d, y, table):
    """Small white board at a stair, numbered as seen when facing the field."""
    from seatplan import CLUB
    radial, along = axes_at(s)
    shown = pair_text(table or CLUB, s)
    p = spot(s, d, y)
    chamfered(SIGNS, 'sign_face', p, along * 1.5, UP * .42, radial * .06, .01)
    frame = Frame(p, p - along, p + UP, radial, p + radial * .03)
    letter(SIGNS, 'sign_ink', frame, shown, 0, -.13, .26, .008, 1.05, .012, .003)
    for x in (-.6, .6):
        tube(SIGNS, 'galvanized', p + along * x + UP * .2, p + along * x + UP * 1.1, .012, 6)


def aisle_sign(s, d, y, table):
    """Coloured panel on a pale post at the head of a lower-bowl aisle, purple for the south sections and gold for the north."""
    radial, along = axes_at(s)
    foot = spot(s, d, y) + along * 1.35
    shown = pair_text(table, s)
    south = int(shown[:3]) >= 120
    beam(SIGNS, 'white_steel', foot, foot + UP * 3.45, .1, .1)
    chamfered(SIGNS, 'white_steel', foot + UP * .02, along * .26, UP * .04, radial * .26, .008)
    p = foot + UP * 3.05 - along * .8
    chamfered(SIGNS, 'purple_print' if south else 'gold_mark', p, along * 1.5, UP * .62, radial * .07, .01)
    for facing in (radial, -radial):
        frame = Frame(p, p + np.cross(UP, facing), p + UP, facing, p + facing * .035)
        parts_ = shown.split()
        letter(SIGNS, 'white_plain' if south else 'sign_ink', frame, '   '.join(parts_ if facing is radial else parts_[::-1]), 0, -.15, .3, .01, 1.05, .012, .003)


def end_beams():
    """Exposed deck ends with raised section ranges, stepped along the slope."""
    from bowl import CLUB_OFFSET_FRONT
    for s, facing, upper, lower, material in ((CLUB_NORTH[1], 1, '201-224', '101-119', 'gold_mark'), (CLUB_SOUTH[0], -1, '225-242', '120-141', 'purple_mark'),
                                              (LOGES[0], -1, '201-224', '101-119', 'gold_mark'), (CLUB_SOUTH[1], 1, '225-242', '120-141', 'purple_mark')):
        radial, along = axes_at(s)
        n = along * facing
        lift = lambda d: CLUB_HEIGHTS[0] + (d - 32.43) * CLUB_SLOPE
        cut = [(CLUB_OFFSET_FRONT, 18.55), (33.2, 18.55), (42.6, lift(42.6) - 1.45), (42.6, lift(42.6) + 1.0), (33, lift(33) + .85), (CLUB_OFFSET_FRONT, 20.3)]
        slab(STRUCTURE, 'concrete', [spot(s, d, y) + n * .32 for d, y in cut], .3, n)
        u = np.cross(UP, n)
        slope = 1 if u @ radial > 0 else -1
        for body, d, y in ((upper, 38.8, lift(38.8) + .02), (lower, 37.2 if slope > 0 else 37.2, lift(37.2) - .72)):
            p = spot(s, d, y) + n * .32
            letter(SIGNS, material, Frame(p, p + u, p + UP, n, p), body, 0, -.3, .62, .015, 1.0, .13, 0)
        a, b = spot(s, 33, lift(33) + .85) + n * .17, spot(s, 42.6, lift(42.6) + 1.0) + n * .17
        for h in (.45, .9):
            tube(STRUCTURE, 'stainless', a + UP * h * .5, b + UP * h * .5, .02, 7)


def P2(p, y=0.0):
    return V(p[0], CONCOURSE + y, p[1])


def wall_run(points, toward, height=5.4, doors=(), thick=.2):
    """Painted taupe wall panels with fine open joints, a dark base and named door recesses."""
    toward = V(toward[0], 0, toward[1])
    for a, b in zip(points, points[1:]):
        p, q = P2(a), P2(b)
        length = np.linalg.norm(q - p)
        if length < .3:
            continue
        along = (q - p) / length
        n = np.cross(along, UP)
        n = n if n @ (toward - (p + q) / 2) > 0 else -n
        corners = [p, q, q + UP * height, p + UP * height]
        slab(ROOMS, 'taupe', corners, thick, n)
        count = max(1, round(length / 2.4))
        for i in range(count + 1):
            m = lerp(p, q, min(max(i / count, .006), .994))
            block(ROOMS, 'gasket', m + UP * height / 2 + n * .004, along * .012, UP * height, n * .012)
        block(ROOMS, 'gasket', (p + q) / 2 + UP * 2.72 + n * .004, q - p, UP * .012, n * .012)
        chamfered(ROOMS, 'charcoal', (p + q) / 2 + UP * .09 + n * .02, q - p, UP * .18, n * .05, .005)
    for point, body in doors:
        q = P2(point)
        best = None
        for a, b in zip(points, points[1:]):
            a, b = P2(a), P2(b)
            t = np.clip((q - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)
            foot = lerp(a, b, t)
            gap = np.linalg.norm(foot - q)
            if best is None or gap < best[0]:
                along = unit(b - a)
                n = np.cross(along, UP)
                best = (gap, foot, along, n if n @ (toward - foot) > 0 else -n)
        room_door(*best[1:], body)


def room_door(foot, along, n, body):
    """Lined entrance with a projecting blade and a wall panel naming the room."""
    side = np.cross(UP, n)
    chamfered(ROOMS, 'gasket', foot + UP * 1.2 + n * .075, side * 1.9, UP * 2.4, n * .02, .004)
    for x in (-1, 1):
        chamfered(ROOMS, 'stainless', foot + side * x + UP * 1.25 + n * .09, side * .12, UP * 2.5, n * .12, .008)
    chamfered(ROOMS, 'stainless', foot + UP * 2.52 + n * .09, side * 2.12, UP * .12, n * .12, .008)
    chamfered(SIGNS, 'sign_face', foot + UP * 3.0 + n * .05, side * 2.1, UP * .5, n * .08, .01)
    frame = Frame(foot, foot + side, foot + UP, n, foot + n * .09)
    letter(SIGNS, 'sign_ink', frame, body, 0, 2.89, .22, .008, 1.08, .012, .003)


def counter(a, b, toward, name, y=0.0, trim=.5, deep=4.6):
    p, q = P2(a, y), P2(b, y)
    out = unit(np.cross(q - p, UP))
    out = out if out @ (V(toward[0], 0, toward[1]) - V(p[0], 0, p[2])) > 0 else -out
    stand((p + q) / 2 - out * (deep / 2 + .15), float(np.linalg.norm(q - p)) - trim, out, name, deep)


def rooms():
    """Perimeter and island rooms on the main concourse, traced from the plan, with the counters it shows."""
    field = (0, 0)
    wall_run([(-115, -62.4), (-105.2, -56.6)], field)
    wall_run([(-103.8, -59.4), (-93.6, -67), (-88.4, -70), (-79.4, -76.6), (-72.8, -86.2)], field, doors=[((-98.5, -63.3), 'WOMEN'), ((-90.5, -68.8), 'MEN'), ((-82, -74.7), 'FAMILY')])
    counter((-72.6, -86.4), (-54.4, -98.8), field, 'RUSTY TACO')
    wall_run([(-54.2, -98.8), (-47, -104)], field)
    counter((27.2, -101.1), (35.0, -98.6), field, 'UNION', deep=2.7)
    wall_run([(35.2, -98.6), (43.5, -98)], field)
    wall_run([(43.5, -98), (60.5, -91), (66.8, -86.2)], field, doors=[((52, -94.5), 'FIRST AID')])
    counter((67.1, -86), (82.4, -75.6), field, 'CURDS N CAKES')
    counter((86, -73.2), (99, -64.2), field, 'POTHOLE PIZZA')
    wall_run([(104.8, -62), (105.4, -55.4), (110.8, -41)], field, doors=[((108, -48.6), 'WOMEN')])
    counter((111, -38), (113.4, -27), field, 'CONCESSIONS')
    counter((122.6, 20.6), (121.6, 34.8), field, 'RUSTY TACO')
    wall_run([(115.8, 37.6), (109.4, 51.4)], field, doors=[((112.6, 44.5), 'ELEVATORS')])
    counter((108, 53.2), (101.2, 64.8), field, 'NORTH STAR GRILL')
    wall_run([(97.6, 66.6), (88.8, 69.6), (76, 77.4), (71, 81.6), (67.2, 85)], field, doors=[((82, 73.6), 'MEN'), ((73.5, 79.4), 'WOMEN')])
    counter((66.8, 85.2), (55.4, 94.8), field, '1ST AND FRY', deep=2.7)
    counter((-54.8, 101), (-37.4, 96), field, 'NORTH STAR GRILL', deep=2.7)
    wall_run([(-74.4, 88.6), (-61.4, 94.2)], field, doors=[((-68, 91.4), 'STAIR 09')])
    for loop, doors in (([(-85.1, 61.4), (-74.6, 68.9), (-78.2, 74.4), (-91, 67.2)], [((-86.4, 69.8), 'WOMEN'), ((-81, 72.8), 'FAMILY')]),
                        ([(-72.9, 69.6), (-56.1, 74.4), (-59, 85.4), (-75.4, 76.4)], [((-71, 78.8), 'MEN'), ((-62.6, 83.4), 'WOMEN')])):
        middle = np.mean(loop, axis=0)
        ringed = [*loop, loop[0]]
        for a, b in zip(ringed, ringed[1:]):
            edge = (np.array(a) + b) / 2
            wall_run([a, b], edge + (edge - middle) * 4, height=4.6, doors=[d for d in doors if abs(np.cross(np.array(b) - a, np.array(d[0]) - a)) / np.hypot(*(np.array(b) - a)) < .6])
        slab(ROOMS, 'plaster', [P2(p, 4.6) for p in loop], .1, UP)
    red_zone = (((-53.6, -80.4), (-42, -83.2), (-40.6, -76), (-52.6, -74)), ((42.6, -83.2), (53, -80.4), (52, -74), (41.6, -77)),
                ((-53, 80.4), (-41.2, 83.2), (-40.6, 75), (-52, 72)), ((43, 83.4), (53, 78.6), (52, 73), (41.6, 77)))
    for a, b, c, d in red_zone:
        outside = (a[0], a[1] * 3)
        counter(a, b, outside, 'RED ZONE GRILL')
        wall_run([d, a], (a[0] * 1.6, a[1]), height=4.1)
        wall_run([b, c], (b[0] * .5, b[1]), height=4.1)
    bev = [(-97.6, 58.2), (-90.2, 57.4), (-90.6, 62.6), (-96.4, 63.4)]
    counter(bev[0], bev[1], (-94, 40), 'BEVERAGES')


def service_blocks():
    """The two suite-support islands behind the Norseman level, with the Gold and Purple Lobby entrances."""
    north = [(-41.5, -79.5), (-40.6, -90.2), (-36.0, -94.9), (-33.2, -97.6), (-22, -98.3), (-14.8, -95.8), (-6, -94.5), (40, -83.8), (40.7, -79.5)]
    south = [(-40, 80), (-39, 83), (-14, 87.2), (7.5, 91.5), (13.6, 92.1), (20.4, 92.0), (34, 90), (39.5, 84), (39.5, 81)]
    for loop, entry, body, out, doors in (
            (north, 1, 'GOLD LOBBY', -1, [((-27, -98), 'MEN'), ((-10.4, -95.2), 'WOMEN'), ((4, -92.2), 'MEN'), ((14, -89.8), 'WOMEN')]),
            (south, 4, 'PURPLE LOBBY', 1, [((-30, 84.5), 'WOMEN'), ((-20, 86.2), 'MEN'), ((-4, 89.2), 'WOMEN')])):
        middle = (0, out * 60)
        for k, (a, b) in enumerate(zip(loop, loop[1:])):
            edge = (np.array(a) + b) / 2
            outside = edge + (edge - middle) * 3
            if k == entry:
                lobby_front(a, b, outside, body)
            else:
                near = lambda d: abs(np.cross(np.array(b) - a, np.array(d[0]) - a)) / np.hypot(*(np.array(b) - a)) < .8 and min(a[0], b[0]) < d[0][0] < max(a[0], b[0])
                wall_run([a, b], outside, height=5.6, doors=[d for d in doors if near(d)])
        slab(ROOMS, 'ceiling', [P2((p[0] * .988, p[1] - out * (.5 if abs(p[1]) > 82 else -.3)), 5.3) for p in loop], .2, UP)


def lobby_front(a, b, outside, body):
    """Aluminium storefront doors under a thin stainless canopy that carries raised letters."""
    p, q = P2(a), P2(b)
    length = np.linalg.norm(q - p)
    n = unit(np.cross(q - p, UP))
    n = n if n @ (V(outside[0], 0, outside[1]) - p) > 0 else -n
    side = np.cross(UP, n)
    m = (p + q) / 2
    slab(ROOMS, 'plaster', [m + side * s * length / 2 + UP * y for s, y in ((-1, 2.9), (1, 2.9), (1, 5.6), (-1, 5.6))], .2, n)
    pairs = int((length - .3) / 2)
    first = -(pairs - 1) / 2
    jamb = length / 2 - pairs
    for x in (*[(first + k) * 2.0 - 1.0 for k in range(pairs + 1)],):
        chamfered(ROOMS, 'door_metal', m + side * x + UP * 1.45, side * .12, UP * 2.9, n * .16, .01)
    for k in range(pairs):
        x = (first + k) * 2.0
        for t in (-1, 1):
            c = m + side * (x + t * .48)
            face(ROOMS, 'glass_clear', [c + side * s * .4 + UP * y for s, y in ((-1, .2), (1, .2), (1, 2.3), (-1, 2.3))])
            for w, h, dx, y in ((.09, 2.36, -.43, 1.2), (.09, 2.36, .43, 1.2), (.86, .2, 0, .12), (.86, .1, 0, 2.34)):
                chamfered(ROOMS, 'door_metal', c + side * dx + UP * y, side * w, UP * h, n * .05, .006)
            path_tube(ROOMS, 'chrome', [c - side * t * .3 + UP * y + n * w for y, w in ((.95, .02), (.95, .09), (1.4, .09), (1.4, .02))], .012, 8)
            chamfered(ROOMS, 'galvanized', c + UP * 2.36 + n * .07, side * .3, UP * .09, n * .07, .01)
        chamfered(ROOMS, 'door_metal', m + side * x + UP * 2.5, side * 1.9, UP * .1, n * .16, .01)
        face(ROOMS, 'glass_clear', [m + side * (x + s * .95) + UP * y for s, y in ((-1, 2.55), (1, 2.55), (1, 2.88), (-1, 2.88))])
    for s in (-1, 1):
        chamfered(ROOMS, 'plaster', m + side * s * (pairs + jamb / 2) + UP * 1.45, side * jamb, UP * 2.9, n * .12, .01)
    chamfered(ROOMS, 'stainless', m + UP * 2.92 + n * .4, side * (length - .1), UP * .08, n * .9, .012)
    frame = Frame(m, m + side, m + UP, n, m + n * .1)
    letter(SIGNS, 'day_dark', frame, body, 0, 3.02, .42, .014, 1.1, .09, .1)
    wide = length - .6
    back = m - n * 4.6
    chamfered(ROOMS, 'walnut', back + UP * 1.75, side * wide, UP * 3.5, n * .1, .01)
    chamfered(ROOMS, 'granite', back + n * 1.4 + UP * 1.08, side * wide * .6, UP * .06, n * .8, .01)
    chamfered(ROOMS, 'walnut', back + n * 1.4 + UP * .53, side * wide * .56, UP * 1.04, n * .6, .01)
    slab(ROOMS, 'plaster', [m + side * x + UP * 3.5 - n * z for x, z in ((-wide / 2, .3), (wide / 2, .3), (wide / 2, 4.6), (-wide / 2, 4.6))], .1, -UP)
    for s in (-1, 1):
        slab(ROOMS, 'plaster', [m + side * s * wide / 2 - n * z + UP * y for z, y in ((.2, 0), (4.6, 0), (4.6, 3.5), (.2, 3.5))], .1, -side * s)
    for x in np.linspace(-wide / 2 + .8, wide / 2 - .8, 4):
        for z in (1.4, 3.1):
            disc(ROOMS, 'lamp', m + side * x - n * z + UP * 3.39, UP, .11, .02, 16)


def incline(group, foot, ahead, y0, y1, flat=2.2, width=1.0):
    """Escalator: ribbed steps, dark skirt and balustrade, moving handrail and a clad truss below."""
    side = np.cross(UP, ahead)
    run = (y1 - y0) * math.sqrt(3)
    at = lambda z, y, x=0.0: V(foot[0], y, foot[2]) + ahead * z + side * x
    level = lambda z: y0 + np.clip(z - flat, 0, run) / math.sqrt(3)
    for z in np.arange(.5, flat * 2 + run - .4, .4):
        y = y0 + math.floor(max(0, min(run, z - flat)) / .4 + .5) * .4 / math.sqrt(3)
        y = min(y, y1)
        block(group, 'charcoal', at(z, y - .06), side * width, UP * .16, ahead * .41)
        block(group, 'cooler', at(z + .185, y + .022), side * width, UP * .006, ahead * .025)
    marks = [0, flat, flat + run, flat * 2 + run]
    for s in (-1, 1):
        x = s * (width / 2 + .13)
        line = [(z, level(z)) for z in marks]
        panel = [(z, y + .05) for z, y in line] + [(z, y + .92) for z, y in line[::-1]]
        for k in range(3):
            quad = [panel[k], panel[k + 1], panel[6 - k], panel[7 - k]]
            slab(group, 'glass_clear', [at(z, y, x) for z, y in quad], .02, side)
        for (z0, h0), (z1, h1) in zip(line, line[1:]):
            beam(group, 'stainless', at(z0, h0 + .06, x), at(z1, h1 + .06, x), .24, .1)
            beam(group, 'gasket', at(z0, h0 + .95, x), at(z1, h1 + .95, x), .085, .06)
        for z, h in (line[0], line[-1]):
            tip = -1 if z == 0 else 1
            arc = [at(z + tip * .45 * math.sin(t), h + .5 + .45 * math.cos(t), x) for t in np.linspace(0, math.pi, 9)]
            for a, b in zip(arc, arc[1:]):
                beam(group, 'gasket', a, b, .085, .06, side)
    under = [(z, level(z) - .15) for z in marks]
    truss = under + [(z, y - (1.0 if 0 < i < 3 else .85)) for i, (z, y) in list(enumerate(under))[::-1]]
    for k in range(3):
        quad = [truss[k], truss[k + 1], truss[6 - k], truss[7 - k]]
        slab(group, 'portal', [at(z, y, width / 2 + .25) for z, y in quad], width + .5, side)
    for z in (.25, flat * 2 + run - .25):
        chamfered(group, 'stainless', at(z, level(z) + .005), side * (width + .1), UP * .03, ahead * .9, .004)


def landing(points, y, thick=.45, rails=(), hole=None):
    from mesh import surface
    flat = lambda loop, h: [V(x, h, z) for x, z in loop]
    loops = [points] + ([hole] if hole else [])
    surface(STRUCTURE, 'polished', [flat(l, y) for l in loops])
    surface(STRUCTURE, 'concrete', [flat(l, y - thick) for l in loops], -UP)
    for loop in loops:
        for a, b in zip(loop, loop[1:] + loop[:1]):
            face(STRUCTURE, 'concrete', [V(a[0], y - thick, a[1]), V(b[0], y - thick, b[1]), V(b[0], y, b[1]), V(a[0], y, a[1])])
    for a, b in rails:
        drink_rail(V(a[0], y, a[1]), V(b[0], y, b[1]))


def west_hall():
    """The hall inside Legacy Gate: the drawn stack of escalators, its landings and columns, and the stand behind section 143."""
    lanes = (-113.25, -111.72, -110.19)
    for y0, y1, z in ((CONCOURSE, 22.7, -4.6), (22.7, 28.3, -5.5), (28.3, 33.3, -6.1)):
        for x in lanes:
            incline(HALL, V(x, y0, z), V(0, 0, -1), y0, y1)
    plate = [(-121.4, -24.6), (-109.0, -24.6), (-109.0, 1.0), (-118.0, 1.0), (-121.0, -12)]
    for y, near in ((22.7, -8.6), (28.3, -9.2)):
        hole = [(-114.1, near), (-114.1, -19.6), (-109.3, -19.6), (-109.3, near)]
        landing(plate, y, hole=hole, rails=((plate[0], plate[1]), (plate[1], plate[2]), (plate[2], plate[3]), (plate[3], plate[4]), (plate[4], plate[0]),
                                            ((-114.25, near), (-114.25, -19.6))))
    top = [(-117.2, -29.6), (-105.6, -29.6), (-105.6, -19.2), (-117.2, -19.2)]
    landing(top, 33.3, rails=((top[0], (-117.2, -19.2)), ((-117.2, -19.2), (-114.2, -19.2)), ((-109.2, -19.2), top[2])))
    for x, z, high in ((-119.8, -24.2, 33), (-120.2, -13.9, 28), (-114.5, -13.9, 28), (-117.4, .6, 28)):
        for w in (-.2, .2):
            block(HALL, 'steel', V(x + w, (CONCOURSE + high) / 2, z), X * .03, Y * (high - CONCOURSE), Z * .4)
        block(HALL, 'steel', V(x, (CONCOURSE + high) / 2, z), X * .4, Y * (high - CONCOURSE), Z * .025)
        chamfered(HALL, 'concrete', V(x, CONCOURSE + .1, z), X * .7, Y * .2, Z * .7, .02)
    counter((-112.9, -24.3), (-112.9, -13.9), (0, -19), '1ST AND FRY', .014, .2)
    back_of_house([(-117.6, -24.2), (-120.4, -24.2), (-120.4, -14), (-117.6, -14)])
    counter((-105.2, -44.8), (-108.1, -35.8), (0, -40), 'CONCESSIONS', .014, .2)
    back_of_house([(-109.6, -46.7), (-112.4, -48.4), (-116.4, -37.6), (-112.6, -36.6)])
    for z, body, sub in ((-9.4, 'SECTIONS 101-119', 'Restrooms   Team store'), (15.2, 'SECTIONS 120-143', 'Restrooms   Elevators')):
        hanging_sign(V(-106.6, CONCOURSE + 4.05, z), unit(V(0, 0, 1)), body, sub, toward=V(0, 0, math.copysign(1, z)), hang=.9)
    for z in (-8.2, 6, 20.8):
        place('@litter bin', HALL, V(-101.2, CONCOURSE, z))


def back_of_house(loop):
    """Closed kitchen behind an island counter, finished on the faces that people pass."""
    middle = np.mean(loop, axis=0)
    for a, b in zip(loop, loop[1:]):
        edge = (np.array(a) + b) / 2
        wall_run([a, b], edge + (edge - middle) * 4, height=3.95)
    slab(ROOMS, 'plaster', [P2(p, 3.9) for p in loop], .1, UP)


def upper_stands():
    for section, name in ((304, 'NORTH STAR GRILL'), (307, 'POTHOLE PIZZA'), (310, '1ST AND FRY'), (313, 'NORTH STAR GRILL'), (317, 'RUSTY TACO'),
                          (334, 'STEAK & CHEESE'), (339, '1ST AND FRY'), (341, 'RUSTY TACO'), (345, 'NORTH STAR GRILL'), (349, 'POTHOLE PIZZA')):
        s = UPPER[section]
        gap = min((apart(s, c) for c, _ in REAR_COLUMNS), key=abs)
        s += math.copysign(max(0, 3.9 - abs(gap)), gap)
        radial, _ = axes_at(s)
        stand(spot(s, float(cap(s)) - 1.7, UPPER_CONCOURSE + .01), 6, -radial, name)


def build():
    from suites import build as suites
    loge_set()
    bowl_stairs()
    columns()
    services()
    standing_rails()
    open_edge_rails()
    end_beams()
    rooms()
    service_blocks()
    west_hall()
    upper_stands()
    suites()


def loge_set():
    """Two club chairs with a drink table between them, facing local +z."""
    kit = '@loge set'
    for s in (-1, 1):
        chamfered(kit, 'leather', V(s * .75, .36, 0), X * .56, Y * .18, Z * .56, .03)
        chamfered(kit, 'leather', V(s * .75, .7, -.26), X * .56, Y * .56, Z * .1, .03)
        for t in (-1, 1):
            chamfered(kit, 'leather', V(s * .75 + t * .3, .44, -.02), X * .08, Y * .38, Z * .56, .02)
        disc(kit, 'stainless', V(s * .75, .012, 0), Y, .2, .024, 20)
        tube(kit, 'stainless', V(s * .75, .02, 0), V(s * .75, .28, 0), .03, 10)
    chamfered(kit, 'granite', V(0, .62, .02), X * .6, Y * .03, Z * .5, .006)
    disc(kit, 'stainless', V(0, .012, 0), Y, .18, .024, 20)
    tube(kit, 'stainless', V(0, .02, 0), V(0, .61, 0), .028, 10)
