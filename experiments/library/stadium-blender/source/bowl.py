"""Seating tiers, suite levels, video boards, field and the instanced seats."""
import math
import numpy as np
import seatplan
from seatplan import AISLES, CLUB_STAIRS, DECK_STAIRS, JOINT, LENGTH, SOUTH_SIDE_CLUB, apart, base, bearing, cap, joint, outward, spoke
from survey import *
from mesh import Frame, UP, beam, block, chamfered, cuboid, face, lattice, letter, part, parts, place, slab, text, tube, unit

SEATING, LEVELS, FIELD, BOARDS = 'Seating bowl', 'Concourses and suites', 'Field', 'Video boards'
WIDE, NARROW = .9144, .8385
TOP = 33.66
EAST, WEST = seatplan.EAST_JOINTS, seatplan.WEST_JOINTS
CLUB_NORTH, CLUB_SOUTH, LOGES = (341.2, LENGTH + 1.9), (41.7, 227.6), (311.3, 341.2)
DECK_NORTH, DECK_SOUTH = (312, 552.3), (3.6, 227.5)
TERRACE_SOUTH = (40, 227.5)
BALCONY = (229, 252)
WEST_BOARD = V(-106.4, 30.35, 1.0)
CLUB_OFFSET_FRONT = 31.0
DECK_SKIN = .74
TUNNEL, TUNNEL_HALF, TUNNEL_ROWS = LENGTH + 16.3, 3.1, 8
TUNNELS = (TUNNEL,)
CLUB_OPENING, DECK_OPENING, OPENING = (1, 3), (1, 3), .82


def ring(s, d, y):
    p = base(s) + spoke(s) * np.asarray(d)[..., None]
    return np.c_[p[:, 0], np.full(len(p), y), p[:, 1]]


def spot(s, d, y):
    return ring(np.array([s]), d, y)[0]


def axes_at(s):
    """Horizontal directions away from the field and along increasing station."""
    n = outward(np.array([s]))[0]
    return V(n[0], 0, n[1]), V(-n[1], 0, n[0])


def stations(span, step=3.2):
    a, b = span
    corners = np.r_[seatplan.measure[:-1], seatplan.measure[:-1] + LENGTH]
    fixed = np.r_[a, corners[(corners > a + .3) & (corners < b - .3)], b]
    parts_ = [np.linspace(p, q, max(1, int(math.ceil((q - p) / step))) + 1)[:-1] for p, q in zip(fixed, fixed[1:])]
    return np.r_[np.concatenate(parts_), b]


def ribbon(group, material, s, lower, upper, tile=0):
    """Strip between two offsets and heights, each given as (offset, height)."""
    a, b = ring(s, *lower), ring(s, *upper)
    n = len(s)
    uvs = None
    if tile:
        uvs = [(v / tile, 0) for v in s] + [(v / tile, 1) for v in s]
    part(group, material).add([*a, *b], [[i, i + 1, n + i + 1, n + i] for i in range(n - 1)], uvs)


def without(s, holes, half):
    """Stations split into runs that skip each opening."""
    runs, low = [], s[0]
    for a in sorted(holes):
        if s[0] + half < a < s[-1] - half:
            runs.append(np.r_[low, s[(s > low + .05) & (s < a - half - .05)], a - half])
            low = a + half
    return [*runs, np.r_[low, s[s > low + .05]]]


def capped(s, far):
    """Runs of stations whose outer wall lies beyond an offset."""
    fits = cap(s) >= far
    runs, run = [], []
    for v, good in zip(s, fits):
        if good:
            run.append(v)
        elif run:
            runs.append(run)
            run = []
    runs.append(run)
    return [np.array(r) for r in runs if len(r) > 1]


def aisle_steps(a, shift, width, d, low, high, tread):
    radial, along = axes_at(a)
    p, h = spot(a, d + .5 * tread, low) + along * shift, high - low
    block(SEATING, 'aisle', p + UP * .02, radial * (tread - .02), UP * .05, along * width)
    block(SEATING, 'aisle', p + radial * tread * .27 + UP * h * .25, radial * tread * .42, UP * h * .5, along * width)
    for reach_in, lift in ((-tread / 2 + .035, .047), (tread * .06 + .03, h * .5 + .002)):
        q = p + radial * reach_in + UP * lift
        u, v = along * width / 2, radial * .025
        face(SEATING, 'nosing', [q - u - v, q + u - v, q + u + v, q - u + v])


def step_light():
    kit = '@step light'
    chamfered(kit, 'charcoal', V(0, 0, .008), V(.2, 0, 0), V(0, .07, 0), V(0, 0, .016), .004)
    chamfered(kit, 'lamp', V(0, -.012, .018), V(.15, 0, 0), V(0, .022, 0), V(0, 0, .008), .002)


def step_lights(a, shift, d, y):
    radial, along = axes_at(a)
    place('@step light', SEATING, spot(a, d, y) + along * shift - radial * .012, np.cross(UP, -radial), UP, -radial)


def aisle_rail(a, d, low, high, tread):
    """Short centre handrail with a level grip, repeated every third row."""
    p, q = spot(a, d + .25 * tread, low), spot(a, d + 1.5 * tread, high)
    for foot in (p, q):
        tube(SEATING, 'railing', foot, foot + UP * .92, .022, 6)
    tube(SEATING, 'railing', p + UP * .92, q + UP * .92, .024, 7)
    tube(SEATING, 'railing', p + UP * .5, q + UP * .5, .016, 6)


def ribbed_soffit(run, d, tread, underside):
    """Pale precast underside with a downstand rib along each row, as seen over the concourse stands."""
    group, near, far, drop = 'Concourse structure', d, d + .3, .3
    ribbon(group, 'soffit_concrete', run, (d + tread, underside(d + tread)), (d, underside(d)))
    ribbon(group, 'soffit_concrete', run, (near, underside(near) - drop), (near, underside(near)))
    ribbon(group, 'soffit_concrete', run, (far, underside(far) - drop), (near, underside(near) - drop))
    ribbon(group, 'soffit_concrete', run, (far, underside(far)), (far, underside(far) - drop))


def tier(name, d0, heights, span, aisles, seat, seats, tread=WIDE, holes=(), hole_rows=(0, 0), half=OPENING, limited=False, ends=(True, True), skin=.55, ribbed=False):
    """Stepped precast rows between two stations, with aisles, stair openings, an underside and instanced seats."""
    rows = len(heights) - 1
    span = span if callable(span) else (lambda d, fixed=span: fixed)
    steps = d0 + np.arange(rows + 1) * tread
    underside = lambda d: float(np.interp(d, steps, np.array(heights) - skin))
    opened = lambda r: hole_rows[0] <= r < hole_rows[1]
    lanes = {}
    for r in range(rows):
        d, y = steps[r], heights[r]
        s = stations(span(d + tread / 2))
        runs = capped(s, d + tread) if limited else [s]
        cut = [piece for run in runs for piece in (without(run, holes, half) if opened(r) else [run])]
        for run in cut:
            ribbon(SEATING, 'tread', run, (d, y), (d + tread, y))
            if ribbed:
                ribbed_soffit(run, d, tread, underside)
            else:
                ribbon(SEATING, 'concrete', run, (d + tread, underside(d + tread)), (d, underside(d)))
        if r < rows - 1:
            for run in [piece for whole in runs for piece in (without(whole, holes, half) if opened(r) or opened(r + 1) and holes else [whole])]:
                ribbon(SEATING, 'tread', run, (d + tread, y), (d + tread, heights[r + 1]))
        lanes[r] = cut
    for end, wanted in zip((0, -1), ends):
        if wanted:
            profile = []
            for r in range(rows):
                profile += [spot(span(steps[r] + tread / 2)[end], steps[r], heights[r]), spot(span(steps[r] + tread / 2)[end], steps[r + 1], heights[r])]
            under = [spot(span(d)[end], d, underside(d)) for d in steps[::-1]]
            face(SEATING, 'concrete', profile + under)
    beside = half + .14 + .5
    for a in aisles:
        split = any(abs(a - h) < 1.2 for h in holes)
        centre = min(holes, key=lambda h: abs(h - a)) if split else a
        for r in range(rows):
            d = steps[r]
            low, high = span(d + tread / 2)
            if not low + .3 < a < high - .3 or limited and cap(a) < d + tread:
                continue
            if half > 2 and split and opened(r):
                continue
            for shift, width in ((-beside, 1.0), (beside, 1.0)) if split and (opened(r) or half < 2 and opened(r + 1)) else ((0, 1.22),):
                aisle_steps(centre, shift, width, d, heights[r], heights[r + 1] if r < rows - 1 else heights[r] + .01, tread)
                if r % 2 == 0 and r < rows - 1:
                    step_lights(centre, shift, d + tread, heights[r] + (heights[r + 1] - heights[r]) * .5 + .08)
            if r % 3 == 1 and r < rows - 2 and not (split and hole_rows[0] - 2 <= r < hole_rows[1]):
                aisle_rail(centre, d, heights[r], heights[r + 1], tread)
    for r in range(rows):
        d = steps[r] + .62 * tread
        for run in lanes[r]:
            arc = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ring(run, d, 0), axis=0), axis=1))]
            inner = [a for a in aisles if run[0] + .8 < a < run[-1] - .8]
            at = np.interp([run[0], *inner, run[-1]], run, arc)
            edge = lambda v: (1.2 if any(abs(abs(v - h) - half) < .02 for h in holes) and opened(r) and half < 2 else .3)
            beside_stair = lambda a: half < 2 and opened(r + 1) and not opened(r) and any(abs(a - h) < 1.2 for h in holes)
            clear = np.array([edge(run[0]), *[2.0 if beside_stair(a) else .68 for a in inner], edge(run[-1])])
            for a, b in zip(at + clear, (at - clear)[1:]):
                count = int((b - a) / .505)
                if count < 1:
                    continue
                spread = np.interp((a + b) / 2 + (np.arange(count) - (count - 1) / 2) * .505, arc, run)
                p, n = ring(spread, d, heights[r] + .02), outward(spread)
                seats.setdefault((name, seat), []).append(np.c_[p, np.arctan2(-n[:, 0], -n[:, 1])])


def rail_run(s, d, y, height=1.05, group=SEATING, glass=False):
    """Guard along a curve: posts and horizontal rails, or framed glass."""
    line = ring(s, d, y)
    for a, b in zip(line, line[1:]):
        count = max(1, round(np.linalg.norm(b - a) / 1.6))
        for i in range(count):
            p = lerp(a, b, i / count)
            tube(group, 'railing', p, p + UP * height, .02, 6)
        tube(group, 'stainless', a + UP * height, b + UP * height, .024, 7, caps=False)
        if glass:
            face(group, 'glass_clear', [a + UP * .08, b + UP * .08, b + UP * (height - .06), a + UP * (height - .06)])
        else:
            for h in (.25, .45, .65, .85):
                tube(group, 'stainless', a + UP * h * height, b + UP * h * height, .009, 4, caps=False)


def heights_from(y0, rises):
    return np.r_[y0, y0 + np.cumsum(rises)]


END_ROWS = 40
END_RISES = np.linspace(.262, .455, END_ROWS)
END_RISES *= (16.6 - 2.2) / END_RISES.sum()
END_HEIGHTS = heights_from(2.2, END_RISES)
END_FRONT = TOP - END_ROWS * NARROW
NORTH_HEIGHTS = heights_from(1.63, .248 + .002 * np.arange(34))
FRONT_HEIGHTS = heights_from(2.39, np.full(16, .236))
SECOND_HEIGHTS = heights_from(10.45, np.full(9, .354))
CLUB_HEIGHTS = heights_from(19.92, np.full(11, .484))
TERRACE_HEIGHTS = np.array([31.64, 32.2, 32.75, 33.3])
DECK_HEIGHTS = heights_from(36.43, np.full(21, .584))


def end_span(pair):
    return lambda d: (joint(d, pair[0]), joint(d, pair[1]))


def side_span(low, high):
    return lambda d: (joint(d, low), joint(d, high))


NORTH_SPAN, SOUTH_SPAN = side_span(WEST[1], EAST[0]), side_span(EAST[1] - LENGTH, WEST[0])


def joint_walls():
    """Concrete walls at the four movement joints, closing the step between side and end rows."""
    end_steps = END_FRONT + np.arange(END_ROWS + 1) * NARROW
    end_height = lambda d: float(END_HEIGHTS[min(END_ROWS, max(0, int((d - END_FRONT) / NARROW)))])
    for near, south in ((EAST[0], False), (EAST[1], True), (WEST[0], True), (WEST[1], False)):
        outer = [(d, end_height(d - .01)) for d in end_steps[1:]]
        points = [spot(joint(d, near), d, y) for d, y in outer]
        floor_ = [spot(joint(d, near), d, 0) for d, _ in outer[::-1]]
        middle = spot(near, 17, 0)
        inward = V(-math.copysign(1, middle[0]), 0, 0)
        for shift in (0, .16):
            face(SEATING, 'concrete', [p + inward * shift for p in [*points, *floor_]])
        tops = [spot(joint(d, near), d, end_height(d) + .9) for d in np.linspace(3, TOP, 14)]
        for a, b in zip(tops, tops[1:]):
            tube(SEATING, 'stainless', a + inward * .08, b + inward * .08, .024, 7)
            tube(SEATING, 'railing', a + inward * .08 - UP * .95, a + inward * .08, .02, 6)


def field_tunnel():
    """The vehicle and team route under the east seats: closed to the public, so it carries no section number."""
    radial, along = axes_at(TUNNEL)
    at = lambda u, y, x: spot(TUNNEL, 0, y) + radial * u + along * x
    deep = 19.0
    slab(SEATING, 'concrete', [at(-.05, .02, -TUNNEL_HALF), at(-.05, .02, TUNNEL_HALF), at(deep, .02, TUNNEL_HALF), at(deep, .02, -TUNNEL_HALF)], .3, UP)
    mouth = END_FRONT + TUNNEL_ROWS * NARROW
    crown = lambda u: float(np.interp(u, END_FRONT + np.arange(END_ROWS + 1) * NARROW, END_HEIGHTS)) - .56
    for e in (-1, 1):
        x = e * TUNNEL_HALF
        slab(SEATING, 'concrete', [at(0, -.1, x), at(mouth, -.1, x), at(mouth, END_HEIGHTS[TUNNEL_ROWS] + 1, x), at(0, END_HEIGHTS[0] + 1, x)], .2, along * e)
        slab(SEATING, 'concrete', [at(mouth, -.1, x), at(deep, -.1, x), at(deep, crown(deep), x), at(mouth, crown(mouth) + .5, x)], .2, along * e)
        tube(SEATING, 'stainless', at(.1, END_HEIGHTS[0] + 1.12, x + e * .1), at(mouth, END_HEIGHTS[TUNNEL_ROWS] + 1.12, x + e * .1), .024, 8)
        for u in np.arange(mouth + 1, deep - 1, 3):
            chamfered(SEATING, 'panel_light', at(u, 3.9, x - e * .1), radial * 1.3, UP * .12, along * .06, .008)
    slab(SEATING, 'concrete', [at(mouth, 4.35, -TUNNEL_HALF), at(mouth, 4.35, TUNNEL_HALF), at(mouth, END_HEIGHTS[TUNNEL_ROWS] + 1, TUNNEL_HALF), at(mouth, END_HEIGHTS[TUNNEL_ROWS] + 1, -TUNNEL_HALF)], .2, -radial)
    slab(SEATING, 'concrete', [at(mouth, 4.35, -TUNNEL_HALF), at(mouth, 4.35, TUNNEL_HALF), at(deep, 4.35, TUNNEL_HALF), at(deep, 4.35, -TUNNEL_HALF)], .06, -UP)
    slab(SEATING, 'galvanized', [at(deep, 0, -TUNNEL_HALF), at(deep, 0, TUNNEL_HALF), at(deep, 4.35, TUNNEL_HALF), at(deep, 4.35, -TUNNEL_HALF)], .1, -radial)
    for y in np.arange(.12, 4.3, .12):
        beam(SEATING, 'galvanized', at(deep - .06, y, -TUNNEL_HALF), at(deep - .06, y, TUNNEL_HALF), .03, .03)


def tiers(seats):
    step_light()
    front = without(stations((0, LENGTH)), [TUNNEL - LENGTH], TUNNEL_HALF)
    for run in front:
        ribbon(SEATING, 'concrete', run, (0, 0), (0, 1.35))
        ribbon(SEATING, 'purple_print', run, (-.16, 0), (-.16, 1.3))
        rail_run(run, .05, 1.35, .75)
    s = stations((0, LENGTH))
    for a, b in ((84, 88), (192, 196)):
        ribbon(SEATING, 'concrete', stations((a, b)), (0, 1.35), (2, 2.39))
    rail_run(stations((88, 192)), 2.04, 2.4, .95)
    ribbon(SEATING, 'concrete', s[(s > 364) & (s < 477)], (0, 1.35), (.27, 1.63))
    for a, b in ((0, 84), (196, 364), (476, LENGTH)):
        for run in without(s[(s >= a) & (s <= b)], [TUNNEL - LENGTH], TUNNEL_HALF):
            ribbon(SEATING, 'concrete', run, (0, 1.35), (END_FRONT, END_HEIGHTS[0]))
    tier('Lower bowl west', END_FRONT, END_HEIGHTS, end_span(WEST), AISLES['west'], 'seat', seats, NARROW, ends=(False, False))
    tier('Lower bowl east', END_FRONT, END_HEIGHTS, end_span(EAST), AISLES['east'], 'seat', seats, NARROW, [TUNNEL], (0, TUNNEL_ROWS), TUNNEL_HALF, ends=(False, False))
    tier('Lower bowl north', .27, NORTH_HEIGHTS, NORTH_SPAN, AISLES['north'], 'seat', seats, ends=(False, False))
    tier('Lower bowl south', 1.99, FRONT_HEIGHTS, SOUTH_SPAN, AISLES['south'], 'seat', seats, ends=(False, False))
    tier('South club rows', 19.57, SECOND_HEIGHTS, SOUTH_SPAN, AISLES['south'], 'seat', seats, ends=(False, False))
    joint_walls()
    field_tunnel()
    stairs = [(a, 'north') for a in CLUB_STAIRS['north']] + [(a, 'south') for a in CLUB_STAIRS['south']]
    for name, span in (('north', CLUB_NORTH), ('south', CLUB_SOUTH)):
        tier('Club deck ' + name, 32.43, CLUB_HEIGHTS, span, AISLES['club ' + name], 'seat', seats, holes=CLUB_STAIRS[name], hole_rows=CLUB_OPENING, ribbed=True)
        cross_aisle(span, 31.2, 32.43, 19.4, 19.92)
        fascia(span, 31, 18.9, 19.85, 20.45)
        s = stations(span)
        ribbon(SEATING, 'concrete', s, (42.49, 24.2), (42.49, 26.95))
        ribbon(SEATING, 'concrete', s, (42.65, 26), (42.65, 26.95))
        ribbon(SEATING, 'concrete', s, (42.49, 26.95), (42.65, 26.95))
    for name, span, front in (('north', DECK_NORTH, DECK_NORTH), ('south', DECK_SOUTH, TERRACE_SOUTH)):
        tier('Upper terrace ' + name, 43.85, TERRACE_HEIGHTS, front, DECK_STAIRS[name], 'seat', seats, NARROW)
        cross_aisle(front, 42.6, 43.85, 31.1, 31.64)
        fascia(front, 42.4, 30.45, 31.4, 32.1)
        tier('Upper deck ' + name, 43.95, DECK_HEIGHTS, span, DECK_STAIRS[name], 'seat', seats, NARROW, DECK_STAIRS[name], DECK_OPENING, limited=True, skin=DECK_SKIN, ribbed=True)
        cross_aisle(front, 42.6, 43.95, 35.85, 36.43)
        s = stations(front)
        ribbon(LEVELS, 'concrete', s, (42.55, 35.25), (42.55, 36.1))
        ribbon(LEVELS, 'concrete', s, (42.55, 35.25), (43.95, 35.85 - .5))
        rail_run(s, 42.62, 36.1, .85)
    behind = stations((DECK_SOUTH[0], TERRACE_SOUTH[0]))
    ribbon(SEATING, 'concrete', behind, (43.95, 35.6), (43.95, 36.43))
    rail_run(behind, 43.99, 36.43, 1.05)
    loges()
    balcony(seats)
    executive_suites(seats)


def cross_aisle(span, near, far, y, next_y):
    s = stations(span)
    ribbon(SEATING, 'aisle', s, (near, y), (far, y))
    ribbon('Concourse structure', 'soffit_concrete', s, (far, y - .4), (near, y - .4))
    ribbon(SEATING, 'tread', s, (far, y), (far, next_y))


def fascia(span, d, low, high, top):
    """Ribbon display on a concrete upstand with a rail above."""
    s = stations(span, 2.4)
    ribbon(LEVELS, 'concrete', s, (d + .22, low - .1), (d + .22, top))
    ribbon(LEVELS, 'concrete', s, (d + .22, top), (d + .4, top))
    ribbon(LEVELS, 'concrete', s, (d + .4, top), (d + .4, low))
    ribbon(BOARDS, 'ribbon', s, (d, low), (d, high), (high - low) * 16)
    for a, b in (((d, high), (d + .2, high)), ((d, low), (d + .2, low))):
        ribbon(BOARDS, 'slate', s, a, b)
    rail_run(s, d + .31, top, .5)


def loges():
    """Four furnished terraces in the north-west corner, the top one level with the club floor behind it."""
    rise = (22.72 - 19.42) / 3
    s = stations(LOGES)
    for k in range(4):
        near, far, y = 31.45 + 2.76 * k, 31.45 + 2.76 * (k + 1), 19.42 + rise * k
        ribbon(SEATING, 'carpet', s, (near, y), (far, y))
        ribbon('Concourse structure', 'soffit_concrete', s, (far, y - .5), (near, y - .5))
        ribbon(SEATING, 'concrete', s, (far, y - .5), (far, y + (rise if k < 3 else 0)))
        if k:
            ribbon(SEATING, 'concrete', s, (near, y - .5), (near, y + .3))
            rail_run(s, near + .06, y + .25, .8, glass=True)
        for v in np.arange(LOGES[0] + 2.4, LOGES[1] - 2, 3.1):
            if min(abs(v - a) for a in (319.7, 330.6)) > 1.5:
                radial, along = axes_at(v)
                place('@loge set', 'Club furniture', spot(v, near + 1.25, y), np.cross(UP, -radial), UP, -radial)
        for a in (319.7, 330.6):
            radial, along = axes_at(a)
            for i in range(5 if k < 3 else 0):
                high = rise / 6 * (5 - i)
                block(SEATING, 'aisle', spot(a, far - .15 - .3 * i, y + high / 2), radial * .3, UP * high, along * 1.25)
    fascia(LOGES, 31, 18.9, 19.85, 20.45)
    for v in LOGES:
        side = [spot(v, 31.3, 19)] + [spot(v, 31.45 + 2.76 * k + e, 20.4 + rise * k) for k in range(4) for e in (0, 2.75)] + [spot(v, 42.5, 22.2)]
        face(SEATING, 'concrete', side)


def balcony(seats):
    """Sections 350 to 352: a short raised strip looking across the open west hall."""
    tier('West balcony', 45.5, heights_from(33.9, np.full(5, .45)), BALCONY, [235.6, 245.4], 'seat', seats, NARROW)
    cross_aisle(BALCONY, 44.3, 45.5, 33.4, 33.9)
    s = stations(BALCONY)
    ribbon(LEVELS, 'concrete', s, (44.3, 32.9), (44.3, 33.9))
    rail_run(s, 44.36, 33.9, .75)
    ribbon(SEATING, 'concrete', s, (49.69, 35.1), (49.69, 36.6))


def executive_suites(seats):
    """Executive suite band between the two south tiers: two outdoor rows, glazing, party walls and lit rooms."""
    outer = SOUTH_SPAN(17)
    s = stations(outer)
    ribbon(LEVELS, 'concrete', s, (16.65, 5.9), (16.65, 7.95))
    ribbon(LEVELS, 'concrete', s, (16.65, 7.95), (16.85, 7.95))
    ribbon(LEVELS, 'concrete', s, (16.85, 7.95), (16.85, 7.07))
    rail_run(s, 16.75, 7.95, .5)
    inner = (112.0, 170.0)
    tier('Executive suite rows', 16.85, np.array([7.07, 7.43, 7.74]), inner, [], 'seat_club', seats, 1.12)
    for run in (s[s <= inner[0]], s[s >= inner[1]]):
        ends = np.r_[run, inner[0]] if run[0] < 100 else np.r_[inner[1], run]
        ribbon(LEVELS, 'aisle', ends, (16.85, 7.07), (19.3, 7.07))
        ribbon(LEVELS, 'concrete', ends, (19.3, 7.07), (19.3, 9.7))
    m = stations(inner)
    ribbon(LEVELS, 'carpet', m, (19.09, 7.74), (29, 7.74))
    ribbon(LEVELS, 'wood', m, (28.6, 7.74), (28.6, 11.2))
    ribbon(LEVELS, 'taupe', m, (20.4, 9.95), (28.6, 11.2))
    ribbon(LEVELS, 'glass_clear', m, (20.3, 7.74), (20.3, 9.9))
    for v in np.linspace(inner[0], inner[1], 13):
        radial, along = axes_at(v)
        slab(LEVELS, 'taupe', [spot(v, 20.3, 7.74), spot(v, 28.6, 7.74), spot(v, 28.6, 11.2), spot(v, 20.3, 9.9)], .16, along)
        slab(LEVELS, 'glass_clear', [spot(v, 17.3, 7.4), spot(v, 20.3, 7.8), spot(v, 20.3, 8.95), spot(v, 17.3, 8.5)], .02, along)
    for v in np.linspace(inner[0], inner[1], 25)[1::2]:
        radial, along = axes_at(v)
        for d in (22, 25):
            chamfered(LEVELS, 'panel_light', spot(v, d, float(np.interp(d, (20.4, 28.6), (9.95, 11.2))) - .1), along * 1.6, UP * .04, radial * .25, .006)
        chamfered(LEVELS, 'solid_surface', spot(v, 25.4, 8.68), along * 2.4, UP * .06, radial * .9, .01)
        chamfered(LEVELS, 'wood', spot(v, 25.4, 8.2), along * 2.2, UP * .9, radial * .7, .01)
        chamfered(LEVELS, 'gasket', spot(v, 28.5, 9.7), along * 1.8, UP * 1.05, radial * .06, .008)
    ribbon(LEVELS, 'concrete', s, (18.6, 9.6), (18.6, 11.1))
    ribbon(LEVELS, 'concrete', s, (18.6, 9.6), (20.4, 9.6))
    ribbon(LEVELS, 'aisle', s, (18.6, 10.08), (19.57, 10.08))
    ribbon(LEVELS, 'tread', s, (19.57, 10.08), (19.57, 10.45))
    ribbon(BOARDS, 'ribbon', s, (18.38, 9.54), (18.38, 10.3), 12)
    ribbon(BOARDS, 'slate', s, (18.38, 10.3), (18.6, 10.3))
    ribbon(BOARDS, 'slate', s, (18.38, 9.54), (18.6, 9.54))
    rail_run(s, 18.68, 11.1, .35)
    ribbon(LEVELS, 'concrete', s, (27.8, 13.28), (27.8, 14.95))
    ribbon(LEVELS, 'concrete', s, (27.8, 14.95), (27.98, 14.95))
    ribbon(LEVELS, 'concrete', s, (27.98, 14.95), (27.98, 14.27))
    ribbon(LEVELS, 'aisle', s, (27.98, 14.27), (31.1, 14.27))
    ribbon(LEVELS, 'concrete', s, (31.1, 14.27), (31.1, 16.1))


def reach(s, polygon):
    """Offset along each bowl normal to the inner building outline."""
    p, n = base(s), spoke(s)
    result = np.full(len(p), np.inf)
    for (ax, az), (bx, bz) in zip(polygon, polygon[1:] + polygon[:1]):
        ex, ez = bx - ax, bz - az
        cross = n[:, 0] * ez - n[:, 1] * ex
        cross = np.where(np.abs(cross) < 1e-9, 1e-9, cross)
        t = ((ax - p[:, 0]) * ez - (az - p[:, 1]) * ex) / cross
        k = ((ax - p[:, 0]) * n[:, 1] - (az - p[:, 1]) * n[:, 0]) / cross
        result = np.where((t > 0) & (k >= 0) & (k <= 1) & (t < result), t, result)
    return result


def floor_reach(s, y):
    at = np.atleast_1d(np.asarray(s, float))
    return float((reach(at, FOOTPRINT) if y < 30 else cap(at) + 1.2)[0])


def with_corners(s):
    """Add the stations that face each corner of the outline, so that floor plates turn exactly there."""
    corners = np.array([bearing(x, z) for x, z in FOOTPRINT])
    corners = np.concatenate((corners, corners + LENGTH))
    corners = corners[(corners > s[0]) & (corners < s[-1])]
    return np.unique(np.round(np.concatenate((s, corners - .01, corners + .01)), 3))


def floor(span, y, inner, thickness=.5, limit=None, material='interior', under='soffit_concrete'):
    s = stations(span, 2)
    if y == PLAZA:
        s = with_corners(s)
    far = reach(s, FOOTPRINT) if y < 30 else cap(s) + 1.2
    if limit:
        far = np.minimum(far, limit)
    near = np.array([inner(v) if callable(inner) else inner for v in s])
    count = len(s)
    for level, name in ((y, material), (y - thickness, under)):
        points = [*ring(s, near, level), *ring(s, far, level)] if level == y else [*ring(s, far, level), *ring(s, near, level)]
        part(LEVELS, name).add(points, [[i, i + 1, count + i + 1, count + i] for i in range(count - 1)])
    for edge in (near, far):
        points = [*ring(s, edge, y - thickness), *ring(s, edge, y)]
        part(LEVELS, 'concrete').add(points, [[i, i + 1, count + i + 1, count + i] for i in range(count - 1)])
    for i in (0, -1):
        face(LEVELS, 'concrete', [ring(s, edge, level)[i] for edge, level in ((near, y - thickness), (far, y - thickness), (far, y), (near, y))])


def levels():
    """Floor plates at the drawn elevations."""
    south, north = SOUTH_SPAN(33), NORTH_SPAN(33)
    floor((north[1], LENGTH + south[0]), PLAZA, TOP, material='polished')
    floor((south[1], north[0]), PLAZA, TOP, material='polished')
    floor(north, PLAZA, 32.5, material='polished')
    floor(south, PLAZA, 32.5, material='polished')
    floor(north, 11.77, 31.4, limit=52, material='carpet')
    for side in ((south[0], SOUTH_SIDE_CLUB[0]), (SOUTH_SIDE_CLUB[1], south[1])):
        floor(side, 11.77, 31.1, limit=52, material='carpet')
    ribbon(LEVELS, 'taupe', stations(south), (31.12, 11.2), (31.12, 14.27))
    for span in (NORTH_SPAN(36), SOUTH_SPAN(36)):
        floor(span, 22.7, 37, limit=56, material='interior')
    for span in (CLUB_NORTH, CLUB_SOUTH):
        s = stations(span)
        ribbon(LEVELS, 'aisle', s, (42.65, 26), (45.5, 26))
        ribbon(LEVELS, 'concrete', s, (42.49, 25.6), (45.5, 25.6))
        ribbon(LEVELS, 'concrete', s, (45.75, 22.7), (45.75, 27.6))
    floor(DECK_NORTH, 33.3, 46.36, material='polished')
    floor(DECK_SOUTH, 33.3, 46.36, material='polished')
    floor((DECK_NORTH[1], LENGTH + DECK_SOUTH[0]), 33.3, 47.6, material='polished')
    floor((DECK_SOUTH[1], BALCONY[1]), 33.3, 49.8, limit=51.4, material='polished')
    floor((307, DECK_NORTH[0]), 33.3, 46.36, material='polished')
    rail_run(stations((DECK_NORTH[1], LENGTH + DECK_SOUTH[0])), 47.7, 33.3, group=LEVELS)


def slab_edge_rails():
    for a, b in ((DECK_SOUTH[1], BALCONY[1]),):
        rail_run(stations((a, b)), 51.2, 33.3, group=LEVELS)


def boards():
    """The two end boards at their published picture sizes, 120 by 68 feet in the west and 88 by 50 feet in the east, with the score wings seen in photographs."""
    for center, width, picture, height, facing in ((WEST_BOARD, 45.1, 36.57, 20.73, V(1, 0, 0)), (V(105.2, 27.85, 20), 36.0, 26.82, 15.24, unit(V(-1, 0, -.085)))):
        across = np.cross(UP, facing)
        frame = Frame(center, center + across, center + UP, facing, center)
        chamfered(BOARDS, 'gasket', center - facing * .34, across * (width + .5), UP * (height + .5), facing * .36, .03)
        chamfered(BOARDS, 'white_steel', center - facing * .86, across * (width + .3), UP * (height + .3), facing * .66, .03)
        corners = [(-picture / 2, -height / 2), (picture / 2, -height / 2), (picture / 2, height / 2), (-picture / 2, height / 2)]
        face(BOARDS, 'screen', [frame.at(*c, .03) for c in corners], [(0, 0), (1, 0), (1, 1), (0, 1)])
        letter(BOARDS, 'white', frame, 'SKOL', 0, -height * .08, height * .32, .02, depth=.1, lift=.22)
        letter(BOARDS, 'gold_letters', frame, 'MINNEAPOLIS', 0, -height * .28, height * .085, .012, 1.2, .1, .22)
        for side, rows in ((-1, (('HOME', '0'), ('GUEST', '0'), ('QTR', '1'))), (1, (('DOWN', '1'), ('TO GO', '10'), ('BALL ON', '25')))):
            score_wing(frame, side * (picture + width) / 4, (width - picture) / 2, height, rows)
        back = center - facing * 1.55
        for level in np.arange(-height / 2, height / 2 + 1, 2.59):
            slab(BOARDS, 'galvanized', [back + across * x * width / 2 + UP * level + facing * w for x, w in ((-1, .85), (1, .85), (1, -.2), (-1, -.2))], .06, UP)
            for h in (.55, 1.05):
                tube(BOARDS, 'railing', back - across * width / 2 + UP * (level + h) - facing * .15, back + across * width / 2 + UP * (level + h) - facing * .15, .02, 5)
        if facing[0] > .5:
            hall_columns(center[0] - 2.3, center[1] - height / 2, center[1] + height / 2)
            continue
        for x in np.linspace(-width / 2 + 1, width / 2 - 1, 5):
            foot = V(*(back + across * x)) - facing * .5
            low, high = V(foot[0], center[1] - height / 2 - .3, foot[2]), V(foot[0], 35.3, foot[2])
            hollow_post(low, high, facing, across)


def score_wing(frame, u, width, height, rows):
    """Narrow display beside the picture: three score rows between blank panels where the real board carries sponsors."""
    half, tall = width / 2, height * .16
    face(BOARDS, 'slate', [frame.at(u + a * half, b * height / 2, .03) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
    for v in (-height / 2 + tall, height / 2 - tall):
        beam(BOARDS, 'galvanized', frame.at(u - half, v, .06), frame.at(u + half, v, .06), .08, .06)
    pitch = (height - 2 * tall) / len(rows)
    for k, (label, value) in enumerate(rows):
        base = height / 2 - tall - (k + 1) * pitch
        letter(BOARDS, 'gold_letters', frame, label, u, base + pitch * .72, pitch * .15, .012, 1.08, .06, .22)
        letter(BOARDS, 'white', frame, value, u, base + pitch * .16, pitch * .52, .02, 1, .06, .22)


def hollow_post(low, high, facing, across):
    middle, rise = (low + high) / 2, UP * (high[1] - low[1])
    block(BOARDS, 'steel', middle, facing * .5, rise, across * .06)
    for w in (-.25, .25):
        block(BOARDS, 'steel', middle + facing * w, facing * .05, rise, across * .42)


def hall_columns(x, low, high):
    """Drawn hall columns that carry the west display on outriggers."""
    for z in (-13.7, -4.2, 4.0, 12.1, 18.4):
        foot = V(x, PLAZA, z)
        hollow_post(foot, V(x, high + .6, z), V(1, 0, 0), V(0, 0, 1))
        chamfered(BOARDS, 'concrete', V(x, PLAZA + .1, z), V(.8, 0, 0), UP * .2, V(0, 0, .7), .02)
        for y in np.linspace(low + .8, high - .8, 4):
            beam(BOARDS, 'steel', V(x, y, z), V(x + 1.5, y, z), .2, .3)


def mark(name, x, z, w, d, lift=.03):
    face(FIELD, name, [(x - w / 2, lift, z - d / 2), (x - w / 2, lift, z + d / 2), (x + w / 2, lift, z + d / 2), (x + w / 2, lift, z - d / 2)])


YARD = .9144


def field():
    s = stations((0, LENGTH))
    points = ring(s[:-1], -.02, 0)
    face(FIELD, 'turf', points[::-1] - UP * .03)
    mark('turf', 0, 0, 120.1, 58.2, 0)
    half, side = 60 * YARD, 160 * .3048 / 2
    for z in (-1, 1):
        mark('paint', 0, z * (side + .91), 2 * half + 3.66, 1.83, .055)
        mark('paint', z * (half + .91), 0, 1.83, 2 * side, .055)
        mark('border', z * 55 * YARD, 0, 10 * YARD - .2, 2 * side - .1, .02)
    for yard in range(-50, 51, 5):
        mark('paint', yard * YARD, 0, .2 if abs(yard) == 50 else .11, 2 * side, .035)
    for yard in range(-49, 50):
        if yard % 5:
            for z in (-side + .4, -2.82, 2.82, side - .4):
                mark('paint', yard * YARD, z, .11, .62)
    for number in range(-4, 5):
        label = str(50 - abs(number) * 10)
        for z, turn in ((side - 9 * YARD, 1), (-side + 9 * YARD, -1)):
            flat_text('paint', label, number * 10 * YARD, z, 1.83, turn, 1.18)
            if number:
                tip = V(number * 10 * YARD - math.copysign(1.75, number), .035, z - turn * .85)
                d = -math.copysign(.55, number)
                face(FIELD, 'paint', [tip + V(d, 0, 0), tip + V(0, 0, .28), tip - V(0, 0, .28)])
    for end, turn in ((-1, 'left'), (1, 'right')):
        end_zone(end)
        goal(end * half)
        for z in (-side, side):
            for x in (50 * YARD, half):
                cuboid(FIELD, 'paint_gold', (end * x, .23, z), (.1, .46, .1))
    star()
    sideline(side)
    sideline_kit(side)
    play_clocks()


def sideline(side):
    """Team benches, wall pads, end-zone markers and kicking nets."""
    kit = '@team bench'
    box = lambda name, x, y, z, w, h, l: chamfered(kit, name, V(x, y, z), V(w, 0, 0), V(0, h, 0), V(0, 0, l), .012)
    box('white_plain', 0, .46, 0, 3.6, .06, .36)
    box('white_plain', 0, .84, .24, 3.6, .34, .05)
    box('slate', 0, .2, .02, 3.5, .3, .4)
    box('slate', 0, .03, -.08, 3.6, .06, .8)
    for x in (-1.2, 0, 1.2):
        box('charcoal', x, .62, .27, .05, .8, .04)
    for z, turn in ((-side - 4.6, -1), (side + 4.6, 1)):
        for x in np.arange(-22, 23, 4):
            place(kit, FIELD, V(x, 0, z), V(turn, 0, 0), UP)
    s = stations((0, LENGTH), 2.44)
    for v in s[:-1]:
        if abs(apart(v, TUNNEL)) < TUNNEL_HALF + 1:
            continue
        n = outward(np.array([v]))[0]
        block(FIELD, 'gasket', spot(v, -.18, .65), V(n[0], 0, n[1]) * .02, UP * 1.26, V(-n[1], 0, n[0]) * .02)
    for run in without(s, [TUNNEL - LENGTH], TUNNEL_HALF):
        top = ring(run, -.08, 1.33)
        for a, b in zip(top, top[1:]):
            beam(FIELD, 'charcoal', a, b, .26, .05)


def sideline_kit(side):
    """Limit lines, drink tables, equipment trunks, a kicking net and down markers along each bench."""
    for z in (-1, 1):
        for x in np.arange(-54, 54.5, 1.83):
            mark('paint_gold', x, z * (side + 3.2), .9, .1, .035)
    table, trunk, net = '@drink table', '@trunk', '@kick net'
    chamfered(table, 'white_plain', V(0, .74, 0), V(1.8, 0, 0), V(0, .04, 0), V(0, 0, .72), .01)
    for x in (-.78, .78):
        for z in (-.28, .28):
            tube(table, 'charcoal', V(x, 0, z), V(x, .72, z), .014, 6)
        tube(table, 'charcoal', V(x, .2, -.28), V(x, .2, .28), .01, 6)
    for x in (-.5, .05):
        tube(table, 'cooler', V(x, .76, .05), V(x, 1.2, .05), .17, 18, .185)
        tube(table, 'white_plain', V(x, 1.2, .05), V(x, 1.27, .05), .19, 18)
        tube(table, 'white_plain', V(x, .83, -.1), V(x, .83, -.19), .018, 8)
    for i in range(4):
        for j in range(3):
            tube(table, 'white_plain', V(.42 + i * .1, .76, -.15 + j * .11), V(.42 + i * .1, .92, -.15 + j * .11), .032, 10, .04)
    chamfered(trunk, 'charcoal', V(0, .5, 0), V(1.2, 0, 0), V(0, .78, 0), V(0, 0, .6), .015)
    for x in (-.59, 0, .59):
        chamfered(trunk, 'stainless', V(x, .5, 0), V(.035, 0, 0), V(0, .8, 0), V(0, 0, .62), .004)
    for y in (.11, .66, .89):
        chamfered(trunk, 'stainless', V(0, y, 0), V(1.22, 0, 0), V(0, .025, 0), V(0, 0, .62), .004)
    for x in (-.45, .45):
        for z in (-.2, .2):
            tube(trunk, 'gasket', V(x - .02, .055, z), V(x + .02, .055, z), .055, 12)
    corners = [V(-.9, 0, 0), V(-.9, 2.3, 0), V(.9, 2.3, 0), V(.9, 0, 0)]
    for a, b in zip(corners, corners[1:]):
        tube(net, 'white_plain', a, b, .03, 10)
    for x in (-.9, .9):
        tube(net, 'white_plain', V(x, .03, 0), V(x, .03, 1.2), .03, 10)
        tube(net, 'white_plain', V(x, .03, 1.2), V(x, 2.3, 0), .018, 8)
    tube(net, 'white_plain', V(-.9, .03, 1.2), V(.9, .03, 1.2), .03, 10)
    sag = lambda u, v: V(-.88 + 1.76 * u, .1 + 2.15 * v, .1 + .55 * math.sin(math.pi * u) * math.sin(math.pi * v) + .25 * (1 - v))
    for k in range(17):
        for m in range(8):
            tube(net, 'railing', sag(k / 16, m / 8), sag(k / 16, (m + 1) / 8), .004, 3, caps=False)
            tube(net, 'railing', sag(m / 8, k / 16), sag((m + 1) / 8, k / 16), .004, 3, caps=False)
    for z, turn in ((-side - 5.9, -1), (side + 5.9, 1)):
        for x in (-17, -6, 5, 16):
            place(table, FIELD, V(x, 0, z), V(turn, 0, 0), UP)
        for x in (-12, -10.6, 10.5, 11.9):
            place(trunk, FIELD, V(x, 0, z + turn * .2), V(turn, 0, 0), UP)
        place(net, FIELD, V(turn * 29, 0, z), V(0, 0, turn), UP)
    for x, body in ((-9.144, '1'), (0, None), (9.144, None)):
        foot = V(x + 13.7, 0, side + 2.2)
        tube(FIELD, 'gasket', foot, foot + UP * 1.0, .028, 10)
        tube(FIELD, 'cooler', foot + UP * 1.0, foot + UP * 2.1, .035, 10)
        tube(FIELD, 'cooler', foot + UP * 2.1 - V(0, 0, .03), foot + UP * 2.1 + V(0, 0, .03), .2, 24)
        if body:
            letter(FIELD, 'white_plain', Frame(foot, foot + V(-1, 0, 0), foot + UP, V(0, 0, -1), foot + UP * 2.1), body, 0, -.11, .22, .01, depth=.01, lift=.032)


def play_clocks():
    for end in (-1, 1):
        for z in (-9.5, 9.5):
            p = V(end * 63.3, 1.62, z)
            chamfered(FIELD, 'gasket', p, V(.18, 0, 0), UP * 1.15, V(0, 0, 1.9), .02)
            across = V(0, 0, end)
            frame = Frame(p, p + across, p + UP, V(-end, 0, 0), p)
            letter(FIELD, 'gold_letters', frame, '40', 0, -.36, .74, .03, 1.1, .02, .092)


def flat_text(material, body, x, z, height, turn, gap=1.0):
    points, faces = text(body, height, .012, gap, .015)
    part(FIELD, material).add([V(x + turn * p[0], .06 + p[2], z - turn * p[1]) for p in points], faces)


def end_zone(end):
    points, faces = text('VIKINGS', 6.0, .05, 1.5, .015)
    place = lambda p: V(end * (55 * YARD - 2.8 + p[1]), .07 + p[2], end * p[0])
    part(FIELD, 'paint').add([place(p) for p in points], faces)


def star():
    for radius, name, lift in ((5.2, 'paint', .045), (4.9, 'border', .08), (4.3, 'paint_gold', .115)):
        count = 48 if radius > 4.5 else 16
        ringed = []
        for i in range(count):
            r = radius if count == 48 or i % 2 == 0 else radius * .42
            a = 2 * math.pi * i / count
            ringed.append(V(r * math.cos(a), lift, r * math.sin(a)))
        face(FIELD, name, ringed[::-1])


def goal(x):
    out = math.copysign(1, x)
    tube(FIELD, 'gold', V(x + out * 2, 0, 0), V(x + out * 2, 2.4, 0), .1, 16)
    tube(FIELD, 'border', V(x + out * 2, 0, 0), V(x + out * 2, 1.9, 0), .24, 16)
    tube(FIELD, 'gold', V(x + out * 2, 2.35, 0), V(x, 3.05, 0), .08, 14)
    tube(FIELD, 'gold', V(x, 3.05, -2.82), V(x, 3.05, 2.82), .07, 14)
    for z in (-2.82, 2.82):
        tube(FIELD, 'gold', V(x, 3.05, z), V(x, 13.7, z), .05, 12)


def chair(kit, material):
    """A folding stadium chair: contoured back, raised pan, arm, pedestal and seat number."""
    def bar(name, x0, x1, lower, upper):
        (ay, az, by, bz), (cy, cz, dy, dz) = lower, upper
        corners = [(x0, az, -ay), (x1, az, -ay), (x1, bz, -by), (x0, bz, -by), (x0, cz, -cy), (x1, cz, -cy), (x1, dz, -dy), (x0, dz, -dy)]
        part(kit, name).add([V(*c) for c in corners], [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]])

    bar(material, -.225, .225, (.02, .4, .07, .4), (.1, .68, .15, .68))
    bar(material, -.215, .215, (.1, .68, .15, .68), (.17, .86, .205, .86))
    bar(material, -.215, .215, (-.12, .42, .03, .38), (-.17, .72, -.1, .74))
    bar('seat_metal', -.262, -.232, (-.2, .56, .08, .56), (-.2, .6, .1, .6))
    bar('seat_metal', -.262, -.232, (-.03, 0, .05, 0), (-.03, .56, .05, .56))


def place_seats(seats):
    for (name, material), groups in seats.items():
        kit = '@chair ' + material
        if (kit, material) not in parts:
            chair(kit, material)
        rows = np.concatenate(groups)
        for x, y, z, yaw in rows.tolist():
            place(kit, name + ' seats', V(x, y, z), V(math.cos(yaw), 0, -math.sin(yaw)), UP)
        print(name, len(rows), flush=True)


def build(seated=True):
    seats = {}
    tiers(seats)
    levels()
    slab_edge_rails()
    boards()
    field()
    if seated:
        place_seats(seats)
