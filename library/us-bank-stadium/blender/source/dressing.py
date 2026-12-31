"""Interior graphics, signs, lighting and the club entrance, set from the dated interior photographs listed in the report."""
import math
import numpy as np
from survey import *
from seatplan import AISLES, INNER_COLUMNS, LENGTH, LOWER, apart
from bowl import (BOARDS, CLUB_NORTH, CLUB_SOUTH, DECK_NORTH, DECK_SOUTH, EAST, END_HEIGHTS, END_FRONT, END_ROWS, FIELD, LEVELS, NARROW, NORTH_SPAN, SOUTH_SPAN, TOP, WEST_BOARD,
                  TUNNEL, WEST, axes_at, joint, rail_run, ribbon, ring, spot, stations)
from mesh import Frame, UP, beam, block, chamfered, face, lattice, letter, part, path_tube, place, slab, tube, unit
from west import bank_sign
from gate import X, Y, Z, disc

SIGNS, SERVICES, ROOMS = 'Wayfinding', 'Building services', 'Concourse rooms'
STEEL = 'Roof steelwork'


def field_frame(s, d, y):
    """Lettering frame on a wall that faces the field."""
    radial, along = axes_at(s)
    p = spot(s, d, y)
    return Frame(p, p + np.cross(UP, -radial), p + UP, -radial, p)


def banner_walls():
    """Printed purple walls behind the seating tiers, with the slanted gold and white breaks and the club wording."""
    south = SOUTH_SPAN(17)
    bands = ((south, 16.48, 6.3, 7.88), (SOUTH_SPAN(28), 27.62, 13.78, 14.9), (CLUB_SOUTH, 42.3, 25.38, 26.9), (CLUB_NORTH, 42.3, 25.38, 26.9))
    for (low, high), d, y0, y1 in bands:
        ribbon(BOARDS, 'purple_print', stations((low + .3, high - .3)), (d, y0), (d, y1))
        tall = (y1 - y0) * .46
        middle = (low + high) / 2
        count = int((high - low) / 38)
        for k in range(-(count // 2), count // 2 + 1):
            s = middle + k * 19
            if not low + 9 < s < high - 9:
                continue
            body = 'MINNESOTA VIKINGS' if k % 2 == 0 else 'SKOL'
            letter(BOARDS, 'white_plain', field_frame(s, d, 0), body, 0, y0 + (y1 - y0) * .42, tall, .012, 1.06, .015, .15)
            for reach, tone in ((-1, 'gold_mark'), (1, 'white_plain')):
                slash(s + 9.5 + reach * .55, d, y0, y1, tone)


def slash(s, d, low, high, material):
    frame = field_frame(s, d, 0)
    lean = (high - low) * .45
    face(BOARDS, material, [frame.at(u, v, .15) for u, v in ((-.4, low + .03), (.4, low + .03), (.4 + lean, high - .03), (-.4 + lean, high - .03))])


def corner_banners():
    """Purple prints on the two western joint walls that step above the sideline rows."""
    steps_ = END_FRONT + np.arange(END_ROWS + 1) * NARROW
    end = lambda d: float(END_HEIGHTS[min(END_ROWS, max(0, int((d - END_FRONT) / NARROW)))])
    for near in WEST:
        use = [d for d in steps_ if 6 < d < 31]
        north = near == WEST[1]
        side = (lambda d: 1.63 + .29 * (d - .27)) if north else (lambda d: 2.39 + .258 * (d - 1.99) if d < 16.7 else 10.45 + .387 * (d - 19.57))
        upper = [spot(joint(d, near), d, end(d) - .12) + X * .2 for d in use]
        lower = [spot(joint(d, near), d, min(end(d) - .2, side(d) + .5)) + X * .2 for d in use]
        for a, b, c, d in zip(lower, lower[1:], upper[1:], upper):
            face(BOARDS, 'purple_print', [a, b, V(b[0], d[1], b[2]), d])


def field_wall_words():
    for s, body in ((280.1, 'SKOL VIKINGS'), (LENGTH - 9, 'SKOL VIKINGS'), (100, 'MINNESOTA VIKINGS'), (180, 'MINNESOTA VIKINGS'), (380, 'MINNESOTA VIKINGS'), (460, 'MINNESOTA VIKINGS')):
        letter(FIELD, 'white_plain', field_frame(s, -.16, 0), body, 0, .42, .56, .012, 1.1, .015, .12)


def led_panels():
    """Black display panels along the Norseman fascia, each closed by angled purple ends."""
    for low, high in ((NORTH_SPAN(31)[0] + 4, NORTH_SPAN(31)[1] - 4), (SOUTH_SPAN(31)[0] + 4, SOUTH_SPAN(31)[1] - 4)):
        count = int((high - low) / 9.6)
        for k in range(count):
            s = low + (k + .5) * (high - low) / count
            frame = field_frame(s, 30.98, 0)
            chamfered(BOARDS, 'gasket', frame.at(0, 16.24, .08), frame.u * 8.2, UP * 1.16, frame.n * .14, .02)
            for e in (-1, 1):
                face(BOARDS, 'panel_purple', [frame.at(e * u, v, .3) for u, v in ((3.55, 15.72), (3.95, 15.72), (3.8, 16.76), (3.4, 16.76))])
            letter(BOARDS, 'white', frame, ('SKOL', 'VIKINGS', 'MINNEAPOLIS')[k % 3], 0, 15.98, .52, .012, 1.12, .012, .3)


def lower_club_signs():
    for s, shown in ((453, '111   112'), (463.5, '112   113')):
        blade(spot(s, 31.9, 14.35), axes_at(s)[1], shown, .5, 2.3, 15.05)


def blade(p, along, shown, tall, wide, hang):
    """Pale suspended blade with dark numerals on both faces."""
    n = np.cross(along, UP)
    chamfered(SIGNS, 'sign_face', p, along * wide, UP * tall, n * .1, .01)
    for facing in (n, -n):
        frame = Frame(p, p + np.cross(UP, facing), p + UP, facing, p)
        words = shown.split()
        ahead = np.cross(UP, facing) @ along < 0
        letter(SIGNS, 'sign_ink', frame, '   '.join(words if ahead else words[::-1]), 0, -tall * .27, tall * .56, .008, 1.05, .008, .054)
    for x in (-wide * .36, wide * .36):
        q = p + along * x
        tube(SIGNS, 'galvanized', q + UP * tall / 2, V(q[0], hang, q[2]), .01, 6)


def rail_plates():
    """Dark plates with gold numerals on the rail behind the last row, one each side of an aisle."""
    for name in ('east', 'west'):
        for s in AISLES[name][1:-1]:
            radial, along = axes_at(s)
            for e in (-1, 1):
                section = min(((abs(apart(s + e * 3.2, v)), k) for k, vs in LOWER.items() for v in vs))[1]
                p = spot(s, TOP + 1.16, PLAZA + .78) + along * e * 1.62
                chamfered(SIGNS, 'bronze', p, along * .56, UP * .32, radial * .02, .004)
                frame = Frame(p, p + np.cross(UP, radial), p + UP, radial, p)
                letter(SIGNS, 'gold_mark', frame, str(section), 0, -.08, .19, .008, 1.02, .006, .0115)


def board_signs():
    """Venue wordmark in a framed mesh above the west board, and the clocks beside each board."""
    at = lambda u, v, w=0.0: WEST_BOARD + V(w, v, -u)
    low, high, half = 11.1, 16.4, 19
    for v in (low, high):
        beam(BOARDS, 'charcoal', at(-half, v), at(half, v), .16, .16)
    for u in np.linspace(-half, half, 11):
        beam(BOARDS, 'charcoal', at(u, 10.5, -.12), at(u, high, -.12), .12, .12)
    for v in np.arange(low + .3, high, .3):
        beam(BOARDS, 'charcoal', at(-half, v, -.06), at(half, v, -.06), .03, .03)
    bank_sign(BOARDS, at, -7.1, 12.75, .2135, stacked=False, lift=.1, depth=.22, shield='bank_red')
    for facing, center, half, clocks in ((V(1, 0, 0), WEST_BOARD - UP * 6.05, 22.55, ((-1, '15:00'), (1, '40'))), (unit(V(-1, 0, -.085)), V(105.2, 29.1, 20), 18, ((-1, '15:00'),))):
        across = np.cross(UP, facing)
        for e, body in clocks:
            p = center + across * e * (half + 1.95)
            chamfered(BOARDS, 'gasket', p, across * 3.0, UP * 1.35, facing * .3, .02)
            beam(BOARDS, 'steel', p - facing * .3 - across * e * 1.2, p - facing * .3 - across * e * 2.4, .16, .16)
            letter(BOARDS, 'white', Frame(p, p + across, p + UP, facing, p), body, 0, -.4, .82, .025, 1.08, .012, .17)


def beside_west_board():
    """The band south of the west board: a long display under the balcony, the round duct below it and the sign beam above, scaled from the 2019 photograph."""
    curve = [spot(v, 45.7, 0) for v in np.linspace(205, 262, 229)]
    ends = [min(curve, key=lambda p: abs(p[2] - z)) for z in (56.6, 27.9)]
    along = unit(ends[1] - ends[0])
    out = np.cross(along, UP)
    out = out if out[0] > 0 else -out
    length, middle = np.linalg.norm(ends[1] - ends[0]), (ends[0] + ends[1]) / 2
    frame = Frame(middle, middle + np.cross(UP, out), middle + UP, out, middle + out * .2)
    chamfered(BOARDS, 'gasket', middle + UP * 29.03, along * length, UP * 2.66, out * .32, .02)
    for u in (-length / 2 + 2.4, length / 2 - 2.4):
        letter(BOARDS, 'white', frame, 'SKOL', u, 28.65, 1.0, .012, 1.1, .04, .16)
    letter(BOARDS, 'gold_letters', frame, 'WELCOME TO MINNEAPOLIS', 0, 28.6, 1.05, .012, 1.12, .04, .16)
    for t in (.02, .34, .66, .98):
        beam(BOARDS, 'white_steel', lerp(ends[0], ends[1], t) - out * .3 + UP * 27.6, lerp(ends[0], ends[1], t) - out * .3 + UP * 33, .22, .22)
    line = [lerp(ends[0], ends[1], t) - out * .9 + UP * y for t, y in ((1.0, 26.9), (.06, 26.9), (.025, 26.6), (.004, 25.9), (0, 25), (0, 23.4))]
    path_tube(SERVICES, 'galvanized', line, .66, 20)
    for t in np.linspace(.12, .94, 7):
        p = lerp(ends[0], ends[1], t) - out * .9 + UP * 26.9
        tube(SERVICES, 'galvanized', p - along * .06, p + along * .06, .71, 20)
        tube(SERVICES, 'galvanized', p, p + UP * 4, .012, 5)
    high = [V(-107.6, 42.9, 22.6), V(-103.4, 39.7, 60)]
    beam(BOARDS, 'white_steel', *high, .5, .7)
    beam(BOARDS, 'white_steel', high[0] - UP * 2.9, high[1] - UP * 1.9, .3, .4)
    for t in (.08, .5, .92):
        top = lerp(*high, t)
        beam(BOARDS, 'white_steel', V(top[0], 33.3, top[2]), top, .42, .42)
    a, b = lerp(*high, .19), lerp(*high, .45)
    side = unit(V(a[0] - b[0], 0, a[2] - b[2]))
    face_out = np.cross(UP, side)
    face_out = face_out if face_out[0] > 0 else -face_out
    center = (a + b) / 2 * V(1, 0, 1) + UP * 39.1 + face_out * .5
    chamfered(BOARDS, 'panel_blue', center, side * 10.6, UP * 1.8, face_out * .3, .02)
    letter(BOARDS, 'white_plain', Frame(center, center + np.cross(UP, face_out), center + UP, face_out, center), 'POLARIS', 0, -.46, 1.28, .03, 1.18, .06, .18)


def east_panels():
    """Printed panels on the inner east wall: the venue name on blue south of the truss, plain grey north of it."""
    blue = [V(112.4, 50.6, 9.5), V(111.8, 50.6, 37.5), V(111.8, 55.0, 37.5), V(112.4, 60.4, 8.2)]
    grey = [V(112.4, 50.6, -11.5), V(112.2, 50.6, -40.5), V(112.2, 54.4, -40.5), V(112.4, 59.4, -10.4)]
    for loop, tone in ((blue, 'panel_blue'), (grey, 'panel_grey')):
        slab(BOARDS, tone, loop, .6, -X)
        for a, b in zip(loop, loop[1:] + loop[:1]):
            beam(BOARDS, 'steel', a - X * .1, b - X * .1, .2, .5)
    bank_sign(BOARDS, lambda u, v, w=0.0: V(112.1 - .02 * u - w, 51.6 + v, 21.5 + u), -1.2, 2.55, .15, stacked=True, lift=.24, depth=.06, material='white_plain', shield='bank_red')


def national_flag():
    """Large flag hung with its stripes vertical and the canton at the viewer's upper left."""
    top, wide, tall = V(69.5, 64.4, -13.4), 8.2, 14.4
    rows, columns = 13, 9
    points, uvs = [], []
    for i in range(rows):
        for j in range(columns):
            a, b = i / (rows - 1), j / (columns - 1)
            points.append(top + V(.16 * math.sin(b * 9 + a * 2) * a, -tall * a, wide * b))
            uvs.append((a, b / 3 + .001))
    faces = [[i * columns + j, i * columns + j + 1, (i + 1) * columns + j + 1, (i + 1) * columns + j] for i in range(rows - 1) for j in range(columns - 1)]
    part(BOARDS, 'flags').add(points, faces, uvs)
    tube(BOARDS, 'charcoal', top - Z * .2 + UP * .05, top + Z * (wide + .2) + UP * .05, .06, 10)
    for z in (0, wide):
        tube(BOARDS, 'charcoal', top + Z * z, on_roof(top[0], top[2] + z) - UP * 3, .012, 5)


def eave_lights():
    """Near-continuous sports lighting on catwalks that follow both eaves above the upper decks."""
    kit = '@sports light'
    aim = unit(V(0, -1, .8))
    rise = np.cross(aim, X)
    chamfered(kit, 'charcoal', V(0, 0, .06), X * .74, rise * .5, aim * .2, .02)
    chamfered(kit, 'light_bar', V(0, 0, .06) + aim * .17, X * .66, rise * .42, aim * .1, .01)
    beam(kit, 'charcoal', V(0, .5, 0), V(0, 0, 0), .06, .06)
    for line in ([(-60, -82), (66, -78), (97, -55)], [(-86, 72), (-10, 79), (62, 74), (98, 58)]):
        side = math.copysign(1, line[0][1])
        points = [on_roof(x, z) - UP * 8.2 for x, z in line]
        for a, b in zip(points, points[1:]):
            along = unit(b - a)
            inward = unit(np.cross(UP, along))
            inward = inward if inward[2] * side < 0 else -inward
            length = np.linalg.norm(b - a)
            count = max(3, int(length / 2.4))
            for w in (0, 1.1):
                lattice(STEEL, 'steel', (a - inward * w + UP * 1.1, b - inward * w + UP * 1.1), (a - inward * w, b - inward * w), count, .1, .06)
            slab(STEEL, 'galvanized', [a, b, b - inward * 1.1, a - inward * 1.1], .05, UP)
            for k in range(int(length / 7) + 1):
                p = lerp(a, b, k / int(length / 7)) - inward * .55
                tube(STEEL, 'steel', p, V(p[0], roof_height(p[0], p[2]) - 2.6, p[2]), .05, 8)
            for t in np.arange(.8, length - .5, .92):
                p = a + along * t + inward * .22
                for y in (.0, .62):
                    place(kit, STEEL, p + UP * (y + .1), np.cross(UP, inward), UP, inward)


def speaker_arrays():
    """Curved loudspeaker hangs below the roof steel."""
    kit = '@speaker array'
    for k in range(12):
        a = .1 + k * .085
        p = V(0, 2.4 * math.cos(a) - 2.4 - k * .36, .3 * k * a)
        out = V(0, -math.sin(a), math.cos(a))
        chamfered(kit, 'white_steel', p, X * 1.3, np.cross(out, X) * .37, out * .7, .02)
        chamfered(kit, 'charcoal', p + out * .352, X * 1.2, np.cross(out, X) * .3, out * .012, .003)
    beam(kit, 'charcoal', V(-.7, .3, 0), V(.7, .3, 0), .1, .1)
    for x in (-.6, .6):
        tube(kit, 'charcoal', V(x, .3, 0), V(x, 5, 0), .02, 6)
    for x in (-58, -20, 18, 56):
        for z in (-42, 26):
            p = on_roof(x, z) - UP * 12.4
            place(kit, STEEL, p, V(math.copysign(1, z) * -1, 0, 0), UP)


def turf_suites():
    """Field-level rooms below the front south rows: concrete posts, glazed lifting doors and a turf terrace behind the pads."""
    span = (88, 192)
    s = stations(span, 3.4)
    ribbon(LEVELS, 'turf', s, (.05, .05), (2.6, .05))
    ribbon(LEVELS, 'concrete', s, (1.99, 2.08), (1.99, 2.42))
    ribbon(LEVELS, 'concrete', s, (1.99, 2.08), (2.6, 2.08))
    ribbon(LEVELS, 'glass_dark', s, (2.6, .05), (2.6, 2.08))
    for v in s:
        radial, along = axes_at(v)
        chamfered(LEVELS, 'concrete', spot(v, 2.22, 1.06), along * .42, UP * 2.06, radial * .46, .02)
    for a, b in zip(s, s[1:]):
        for y in (.09, .72, 1.36, 2.02):
            beam(LEVELS, 'charcoal', spot(a, 2.57, y), spot(b, 2.57, y), .05, .06)
        for t in (.25, .5, .75):
            v = lerp(a, b, t)
            beam(LEVELS, 'charcoal', spot(v, 2.57, .06), spot(v, 2.57, 2.05), .05, .05)
    for v in np.arange(span[0] + 2.6, span[1] - 2, 3.4):
        radial, along = axes_at(v)
        place('@suite stool', LEVELS, spot(v, 1.25, .06), np.cross(UP, -radial), UP, -radial)
        place('@suite stool', LEVELS, spot(v + .9, 1.25, .06), np.cross(UP, -radial), UP, -radial)


def club_front(s, facing, body=None):
    """End wall of the main-level club: taupe panels, dark service doors, a glazed entrance and halo-lit lettering."""
    radial, along = axes_at(s)
    n = along * facing
    side = np.cross(UP, n)
    near, far, high = 34.3, 41.2, 19.3
    wide = far - near
    o = spot(s, (near + far) / 2, PLAZA + .014)
    at = lambda u, y, w=0.0: o + side * u + UP * y + n * w
    field = 1 if side @ -radial > 0 else -1
    tall = high - PLAZA
    box = lambda m, u, y, w, a, b, c, bevel=.008: chamfered(ROOMS, m, at(u * field, y, w), side * a, UP * b, n * c, bevel)
    box('taupe', -wide / 2 + .4, tall / 2, 0, .8, tall, .2)
    box('taupe', .12, tall / 2, 0, .5, tall, .2)
    box('taupe', wide / 2 - .2, tall / 2, 0, .4, tall, .2)
    box('taupe', 0, (2.32 + tall) / 2, 0, wide, tall - 2.32, .2)
    left, right = (-wide / 2 + .8, -.13), (.37, wide / 2 - .4)
    u, w = (left[0] + left[1]) / 2, left[1] - left[0]
    for e in (-1, 1):
        box('charcoal', u + e * w / 4, 1.15, .02, w / 2 - .012, 2.28, .06)
        box('stainless', u + e * .1, 1.05, .07, .04, .3, .03)
    u, w = (right[0] + right[1]) / 2, right[1] - right[0]
    for e in (-1, 0, 1):
        box('door_metal', u + e * (w / 2 - .03), 1.15, .03, .06, 2.3, .12)
    box('door_metal', u, 2.28, .03, w, .08, .12)
    face(ROOMS, 'glass_clear', [at(field * (u + e * (w / 2 - .06)), y, .02) for e, y in ((-1, .06), (-.02, .06), (-.02, 2.24), (-1, 2.24))])
    leaf = u * field + field * (w / 2 - .06)
    face(ROOMS, 'glass_clear', [at(leaf, y, z) for z, y in ((-.1, .06), (-1.15, .06), (-1.15, 2.24), (-.1, 2.24))])
    for z in (-.1, -1.15):
        chamfered(ROOMS, 'door_metal', at(leaf, 1.15, z), side * .04, UP * 2.2, n * .06, .005)
    frame = Frame(o, o + side, o + UP, n, o + n * .1)
    chamfered(SIGNS, 'charcoal', at(-.1, 2.62 if not body else 2.72, .15), side * .42, UP * .22, n * .06, .006)
    letter(SIGNS, 'exit_green', frame, 'EXIT', -.1, 2.55 if not body else 2.65, .15, .008, 1.06, .006, .085)
    if body:
        letter(SIGNS, 'halo', frame, body, -.1, 2.39, .2, .026, 1.1, .004, .004)
        letter(SIGNS, 'charcoal', frame, body, -.1, 2.39, .2, .006, 1.1, .025, .035)


def club_fronts():
    for low, high in ((joint(38, WEST[1]), 387.9), (452.7, joint(38, EAST[0])), (joint(38, EAST[1] - LENGTH), 107.7), (172.6, joint(38, WEST[0]))):
        ribbon(ROOMS, 'taupe', stations((low + .4, high - .1)), (40.78, PLAZA), (40.78, 19.5))
    club_front(joint(38, WEST[1]) + .4, -1, 'POLARIS CLUB')
    club_front(joint(38, EAST[0]) - .4, 1)
    club_front(joint(38, EAST[1] - LENGTH) + .4, -1)
    club_front(joint(38, WEST[0]) - .4, 1)


def cocktail_tables():
    """Round standing tables on splayed bases along the rail side of the public concourse."""
    kit = '@standing table'
    disc(kit, 'gasket', V(0, 1.07, 0), Y, .4, .03, 32)
    tube(kit, 'galvanized', V(0, .06, 0), V(0, 1.055, 0), .05, 16)
    for turn in (0, math.pi / 2):
        d = V(math.cos(turn), 0, math.sin(turn))
        tube(kit, 'galvanized', d * -.42 + UP * .05, d * .42 + UP * .05, .045, 12)
    for s in (483.5, 489, 497, 505, 519.5, 533, 545, 372, 340, 336.5, 210, 217, 74, 62):
        place(kit, ROOMS, spot(s, 39.4, PLAZA))


def tee_soffits():
    """Cast concrete tee stems under the club deck floor and above the concourse, running from the bowl to the outer wall."""
    from bowl import floor_reach
    for span, y in ((CLUB_NORTH, 25.6), (CLUB_SOUTH, 25.6)):
        for s in np.arange(span[0] + 1.2, span[1] - 1, 2.44):
            if min(abs(apart(s, c)) for c in INNER_COLUMNS) < .7:
                continue
            a, b = spot(s, 42.9, y - .28), spot(s, 45.5, y - .28)
            beam(LEVELS, 'concrete', a, b, .22, .56)
    for span in (DECK_NORTH, DECK_SOUTH):
        for s in np.arange(span[0] + 1.2, span[1] - 1, 2.44):
            far = min(floor_reach(s, 33.3) - .3, 60)
            beam(LEVELS, 'concrete', spot(s, 46.6, 32.44), spot(s, far, 32.44), .22, .72)


def sprinklers():
    """Black sprinkler mains with red grooved couplings below the concourse ceiling."""
    for y, d, spans in ((PLAZA + 4.1, 43.2, ((478, 551), (47, 102), (179, 226), (313, 380))), (37.0, 50.6, ((313, 551), (5, 226)))):
        for span in spans:
            line = ring(stations(span, 6), d, y)
            for a, b in zip(line, line[1:]):
                tube(SERVICES, 'gasket', a, b, .055, 10, caps=False)
                ahead = unit(b - a)
                tube(SERVICES, 'coupling', a - ahead * .06, a + ahead * .06, .078, 12)
                tube(SERVICES, 'gasket', a, a + UP * 1.2, .012, 5, caps=False)


def build():
    banner_walls()
    corner_banners()
    field_wall_words()
    led_panels()
    lower_club_signs()
    rail_plates()
    board_signs()
    beside_west_board()
    east_panels()
    national_flag()
    eave_lights()
    speaker_arrays()
    turf_suites()
    club_fronts()
    cocktail_tables()
    tee_soffits()
    sprinklers()
