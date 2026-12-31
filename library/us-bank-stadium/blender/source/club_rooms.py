"""Three club rooms after the team's published photographs: the TCL Club at street level on the north side,
Little Six Casino's Club Gold above it, and the Sukup Club above the Medtronic Club on the south side.

The team publishes each side, level and floor area. Room edges, bar positions and furniture plans are inferred."""
import math
import numpy as np
from survey import *
from seatplan import OUTER_COLUMNS
from bowl import axes_at, bearing, ribbon, spot, stations
from mesh import Frame, UP, beam, block, chamfered, face, letter, part, place, slab, tube, unit
from gate import X, Y, Z, disc

TCL, GOLD, SUKUP, SIGNS = 'Clubs north', 'Clubs upper north', 'Clubs upper south', 'Wayfinding'
TCL_SPAN, GOLD_SPAN, SUKUP_SPAN = (382.5, 453.3), (377.0, 463.0), (86.2, 194.0)
STREET, STREET_TOP, STREET_DARK = 11.79, 14.75, 15.95
WINDOW_BAY = (TCL_SPAN[0], 409.4)
CONCOURSE_EDGE = -96.4
UPPER, UPPER_TOP, FRONT, REAR = 22.72, 27.26, 45.95, 55.9
BAFFLE = 3.2


def crowd(kit, seat):
    """Black shell chair on splayed steel legs with short bent arms."""
    for x in (-1, 1):
        beam(kit, 'stainless', V(x * .25, 0, .24), V(x * .22, seat + .02, .17), .022, .028)
        beam(kit, 'stainless', V(x * .25, 0, -.27), V(x * .23, seat + .3, -.2), .022, .028)
        beam(kit, 'stainless', V(x * .22, seat + .02, .17), V(x * .235, seat + .2, -.17), .02, .024)
        if seat > .6:
            beam(kit, 'stainless', V(x * .245, .3, .235), V(x * .245, .3, -.25), .016, .016)
    if seat > .6:
        beam(kit, 'stainless', V(-.245, .3, .235), V(.245, .3, .235), .016, .02)
    chamfered(kit, 'gloss_black', V(0, seat, .01), X * .45, Y * .05, Z * .44, .018)
    chamfered(kit, 'gloss_black', V(0, seat + .32, -.215), X * .44, Y * .3, unit(V(0, .18, 1)) * .035, .012)


def kits():
    crowd('@club shell chair', .46)
    crowd('@club shell stool', .76)
    for kit, wide, high in (('@club gloss table', .9, .74), ('@club gloss high table', .8, 1.06)):
        chamfered(kit, 'gloss_black', V(0, high, 0), X * wide, Y * .035, Z * wide, .008)
        tube(kit, 'stainless', V(0, .02, 0), V(0, high - .02, 0), .04, 12)
        tube(kit, 'chrome', V(0, .006, 0), V(0, .03, 0), .3, 24, .05)
    kit = '@club round table'
    disc(kit, 'gloss_black', V(0, 1.07, 0), Y, .42, .025, 28)
    tube(kit, 'stainless', V(0, .02, 0), V(0, 1.06, 0), .045, 14)
    tube(kit, 'chrome', V(0, .006, 0), V(0, .03, 0), .3, 24, .05)
    for kit, material in (('@club wave baffle', 'baffle'), ('@club wave baffle lit', 'baffle_violet')):
        steps = np.linspace(0, 1, 15)
        phase = steps * 2 * math.pi
        top = [V((t - .5) * BAFFLE, .12, .1 * math.sin(p)) for t, p in zip(steps, phase)]
        low = [V((t - .5) * BAFFLE, -.36 - .15 * math.sin(p + 2), .19 * math.sin(p + 1.5)) for t, p in zip(steps, phase)]
        n = len(steps)
        skin = [[i, i + 1, n + i + 1, n + i] for i in range(n - 1)]
        shift = Z * .022
        part(kit, material).add([*top, *low], [q[::-1] for q in skin])
        part(kit, material).add([p - shift for p in (*top, *low)], skin)
        part(kit, material).add([*low, *[p - shift for p in low]], skin)
    kit = '@club can light'
    tube(kit, 'gasket', V(0, .36, 0), V(0, 1.1, 0), .008, 6)
    tube(kit, 'gasket', V(0, 0, 0), V(0, .36, 0), .1, 18)
    disc(kit, 'lamp', V(0, -.004, 0), Y, .085, .008, 18)
    kit = '@club metal drum'
    for a, b, r, q in ((0, .23, .25, .19), (.23, .46, .19, .25)):
        tube(kit, 'stainless', V(0, a, 0), V(0, b, 0), r, 28, q)
    disc(kit, 'stainless', V(0, .465, 0), Y, .25, .012, 28)
    kit = '@club low chair'
    turns = np.linspace(-.2 * math.pi, 1.2 * math.pi, 13)
    for a, b in zip(turns, turns[1:]):
        ring = [V(r * math.cos(t), h, -r * math.sin(t)) for r, h, t in ((.36, .06, a), (.36, .06, b), (.43, .72, b), (.43, .72, a))]
        inner = [p * V(.78, 1, .78) for p in ring]
        face(kit, 'umber_leather', ring)
        face(kit, 'umber_leather', inner[::-1])
        face(kit, 'umber_leather', [ring[3], ring[2], inner[2], inner[3]])
    disc(kit, 'umber_leather', V(0, .3, .03), Y, .35, .24, 26)
    kit = '@club hung screen'
    chamfered(kit, 'gasket', V(0, 0, 0), X * 1.26, Y * .74, Z * .06, .01)
    face(kit, 'screen', [V(x * .6, y * .34, .034) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 0), (1, 0), (1, 1), (0, 1)])
    tube(kit, 'gasket', V(0, .36, -.02), V(0, 1.0, -.02), .02, 8)


def wall_frame(s, d, y, inward=-1):
    radial, along = axes_at(s)
    n = radial * inward
    p = spot(s, d, y)
    side = np.cross(UP, n)
    return Frame(p, p + side, p + UP, n, p)


def end_frame(s, d, y, toward):
    """Frame on a cross wall, looking along the club."""
    n = unit(spot(s + toward, d, 0) - spot(s, d, 0))
    p = spot(s, d, y)
    side = np.cross(UP, n)
    return Frame(p, p + side, p + UP, n, p)


def panel(group, material, frame, u, v, wide, tall, thick=.05, lift=0.0, bevel=.006):
    chamfered(group, material, frame.at(u, v, lift + thick / 2), frame.u * wide, UP * tall, frame.n * thick, bevel)


def picture(group, material, frame, u, v, wide, tall, lift):
    box = ((-1, -1), (1, -1), (1, 1), (-1, 1))
    face(group, material, [frame.at(u + x * wide / 2, v + y * tall / 2, lift) for x, y in box], [((x + 1) / 2, (y + 1) / 2) for x, y in box])


def shape(group, material, frame, points, lift, tile=2.0):
    face(group, material, [frame.at(u, v, lift) for u, v in points], [(u / tile, v / tile) for u, v in points])


def seated(group, table, chair, s, d, y, away, sides=4, turn=0.0):
    radial, along = axes_at(s)
    p = spot(s, d, y)
    place(table, group, p, along * math.cos(turn) + radial * math.sin(turn), UP)
    for k in range(sides):
        t = turn + k * 2 * math.pi / sides
        out = along * math.cos(t) + radial * math.sin(t)
        place(chair, group, p + out * away, np.cross(UP, -out), UP, -out)


def double_door(group, frame, metal='door_metal', leaf='gloss_black', glazed=False):
    for x in (-.49, .49):
        if glazed:
            for u, v, w, h in ((x, .1, .96, .2), (x, 2.24, .96, .12), (x - .43, 1.17, .1, 2.3), (x + .43, 1.17, .1, 2.3)):
                panel(group, metal, frame, u, v, w, h, .06, .02)
            picture(group, 'glass_clear', frame, x, 1.2, .78, 1.98, .05)
        else:
            panel(group, leaf, frame, x, 1.16, .955, 2.28, .06, .02)
        panel(group, 'chrome', frame, x * .24, 1.08, .03, .46, .03, .11, .008)
    for x in (-1.04, 1.04):
        panel(group, metal, frame, x, 1.2, .1, 2.42, .14)
    panel(group, metal, frame, 0, 2.4, 2.18, .1, .14)
    panel(SIGNS, 'gasket', frame, 0, 2.68, .42, .2, .06, .01)
    letter(SIGNS, 'exit_green', frame, 'EXIT', 0, 2.62, .12, .006, 1.05, .006, .074)


def bar_run(group, front, points, y, inside, top='gloss_black', high=1.08):
    """Counter following a line of plan points, with a kick, a lit front and a rail."""
    for a, b in zip(points, points[1:]):
        n = unit(np.cross(b - a, UP))
        n = -n if n @ (inside - (a + b) / 2) > 0 else n
        slab(group, front, [a + UP * (y + .1), b + UP * (y + .1), b + n * .1 + UP * (y + high - .05), a + n * .1 + UP * (y + high - .05)], .08, n)
        slab(group, 'gasket', [a - n * .06 + UP * y, b - n * .06 + UP * y, b - n * .06 + UP * (y + .1), a - n * .06 + UP * (y + .1)], .06, n)
        middle = (a + b) / 2 - n * .2 + UP * (y + high)
        chamfered(group, top, middle, b - a, UP * .05, n * .72, .012)
        tube(group, 'chrome', a + n * .22 + UP * (y + .22), b + n * .22 + UP * (y + .22), .02, 8)


def oval(s, d, long, deep, count, square=2.6):
    """Closed plan ring with softened corners, running along the club."""
    radial, along = axes_at(s)
    center = spot(s, d, 0)
    ring = []
    for t in np.linspace(0, 2 * math.pi, count + 1):
        c, q = math.cos(t), math.sin(t)
        ring.append(center + along * long * math.copysign(abs(c) ** (2 / square), c) + radial * deep * math.copysign(abs(q) ** (2 / square), q))
    return ring


def bottle_island(group, s, d, long, y):
    """Back bar standing inside an island, with bottles on both faces."""
    radial, along = axes_at(s)
    center = spot(s, d, y)
    chamfered(group, 'gloss_black', center + UP * .52, along * long, UP * 1.04, radial * .7, .01)
    chamfered(group, 'stainless', center + UP * 1.06, along * long, UP * .04, radial * .74, .008)
    for facing in (radial, -radial):
        side = np.cross(UP, facing)
        for k in range(max(1, round(long / 2.4))):
            u = (k + .5) * long / max(1, round(long / 2.4)) - long / 2
            p = center + UP * 1.4 + facing * .16 + side * u
            face(group, 'chilled', [p + side * x * 1.15 + UP * v * .3 for x, v in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(0, 0), (1, 0), (1, .5), (0, .5)])
    chamfered(group, 'gasket', center + UP * 1.41, along * long, UP * .68, radial * .28, .01)


def between_columns(low, high):
    return [c for c in OUTER_COLUMNS if low < c < high]


def facade(s, y, inset=.42):
    """Point on the inner side of the north street glazing at a station."""
    x = spot(s, 58, 0)[0]
    p = solve('z', NORTH, x=x, y=y)
    return V(p[0], y, p[2] + inset)


def strip(group, material, lower, upper, tile=0):
    n = len(lower)
    part(group, material).add([*lower, *upper], [[i, i + 1, n + i + 1, n + i] for i in range(n - 1)])


def wave_ceiling(low, high, near, far, skip):
    """Rows of felt-white blades whose waves drift from row to row, with violet light caught in passing bands."""
    rows = np.arange(near, far, .44)
    count = int((high - low) / BAFFLE)
    pitch = (high - low - BAFFLE) / count
    for j, d in enumerate(rows):
        drift = (.9 * math.sin(j * .31) + .5 * math.sin(j * .13 + 1)) * .55
        for k in range(count + 1):
            v = low + BAFFLE / 2 + k * pitch
            if skip(v, d):
                continue
            radial, along = axes_at(v)
            glow = math.sin(v * .21 + d * .5) + math.sin(v * .09 - d * .33) > 1.05
            place('@club wave baffle' + (' lit' if glow else ''), TCL, spot(v, d, 15.12 + .1 * math.sin(v * .3 + j * .5)) + along * drift * .3, along, UP)


def tcl_shell():
    s = stations(TCL_SPAN)
    y = STREET
    ribbon(TCL, 'patch_carpet', s, (34.75, y), (48.05, y))
    bay = stations(WINDOW_BAY, 2.4)
    strip(TCL, 'patch_carpet', [spot(v, 48.0, y) for v in bay], [facade(v, y) for v in bay])
    ribbon(TCL, 'ceiling', s, (50.2, STREET_DARK), (34.72, STREET_DARK))
    ribbon(TCL, 'plaster', s, (34.72, STREET_DARK), (34.72, 15.1))
    edge = lambda v, h: V(spot(v, 58, 0)[0], h, CONCOURSE_EDGE)
    strip(TCL, 'plaster', [edge(v, STREET_TOP) for v in bay], [spot(v, 48.6, STREET_TOP) for v in bay])
    ribbon(TCL, 'plaster', bay, (48.6, STREET_TOP), (48.6, STREET_DARK))
    strip(TCL, 'plaster', [edge(v, 16.0) for v in bay], [edge(v, STREET_TOP) for v in bay])
    rest = stations((WINDOW_BAY[1], TCL_SPAN[1]))
    ribbon(TCL, 'plaster', rest, (48, STREET_DARK), (48, y))
    ribbon(TCL, 'charcoal', rest, (47.985, y + .12), (47.985, y))
    for v in np.arange(WINDOW_BAY[0] + 1.6, WINDOW_BAY[1] - 1, 2.7):
        for d in (51.4, 54.2, 56.8):
            disc(TCL, 'lamp', spot(v, d, STREET_TOP - .004), UP, .08, .012, 16)
    for v, toward, far in ((TCL_SPAN[0], 1, None), (TCL_SPAN[1], -1, 48)):
        out = unit(spot(v + toward, 42, 0) - spot(v, 42, 0))
        slab(TCL, 'plaster', [spot(v, 34.75, y), spot(v, far or 49, y), spot(v, far or 49, STREET_DARK), spot(v, 34.75, STREET_DARK)], .18, out)
        if far is None:
            a = V(spot(v, 58, 0)[0], y, CONCOURSE_EDGE)
            slab(TCL, 'plaster', [spot(v, 49, y), a, a + UP * (16 - y), spot(v, 49, 16)], .18, out)
            foot, head = facade(v, y), facade(v, 16)
            slab(TCL, 'plaster', [a, foot, head, a + UP * (16 - y)], .18, out)
    v = WINDOW_BAY[1]
    out = unit(spot(v - 1, 54, 0) - spot(v, 54, 0))
    slab(TCL, 'plaster', [spot(v, 47.9, y), facade(v, y), facade(v, 16), spot(v, 47.9, 16)], .18, out)


def tcl_pier(s, d, ring=True):
    """Dark graphic pier with a copper wave, the club name and a wrapped leather bench."""
    radial, along = axes_at(s)
    y, half = STREET, 1.08
    high = STREET_DARK - y if d < 49 else STREET_TOP - y
    chamfered(TCL, 'slate', spot(s, d, y + high / 2), along * half * 2, UP * high, radial * half * 2, .02)
    chamfered(TCL, 'gasket', spot(s, d, y + 2.98), along * (half * 2 + .16), UP * .07, radial * (half * 2 + .16), .01)
    for n in (-radial, along, -along, radial):
        side = np.cross(UP, n)
        p = spot(s, d, y) + n * (half + .004)
        frame = Frame(p, p + side, p + UP, n, p)
        wave = [frame.at(u, 1.72 + .2 * math.sin(u * 4.2 + 1) + .08 * math.sin(u * 9), .006) for u in np.linspace(-half + .02, half - .02, 19)]
        strip(TCL, 'copper_glow', [q - UP * .012 for q in wave], [q + UP * .012 for q in wave])
        strip(TCL, 'copper_haze', [q - UP * .3 for q in wave], [q - UP * .014 for q in wave])
        letter(SIGNS, 'white_plain', frame, 'TCL', -.6, 2.48, .27, .02, 1.06, .012, .004)
        letter(SIGNS, 'white_plain', frame, 'CLUB', -.6, 2.2, .19, .002, 1.12, .012, .004)
        if n is not radial:
            place('@club hung screen', TCL, frame.at(.42, 2.42, .09), side, UP, n, .84)
    if not ring:
        return
    turns = np.linspace(0, 2 * math.pi, 17)[:-1]
    for t in turns:
        out = along * math.cos(t) + radial * math.sin(t)
        side = np.cross(UP, out)
        if abs(math.atan2(out @ along, out @ -radial)) > 2.6:
            continue
        at = lambda r, h: spot(s, d, y + h) + out * r
        chamfered(TCL, 'rust_leather', at(2.16, .3), side * .88, UP * .3, out * .56, .04)
        chamfered(TCL, 'rust_leather', at(1.82, .66), side * .72, UP * .74, unit(out - UP * .12) * .16, .05)
        chamfered(TCL, 'gasket', at(2.1, .08), side * .8, UP * .15, out * .5, .01)


def tcl_display_wall():
    """Tiled video wall between two dark panels on the west wall."""
    frame = end_frame(TCL_SPAN[0] + .06, 42.2, STREET, 1)
    panel(TCL, 'gasket', frame, 0, 1.62, 3.72, 2.36, .1, .1, .01)
    for i in range(3):
        for j in range(3):
            box = ((-1, -1), (1, -1), (1, 1), (-1, 1))
            u, v = (i - 1) * 1.21, 1.62 + (j - 1) * .75
            face(TCL, 'screen', [frame.at(u + x * .598, v + q * .368, .215) for x, q in box], [((i + (x + 1) / 2) / 3, (j + (q + 1) / 2) / 3) for x, q in box])
    for e in (-1, 1):
        panel(TCL, 'slate', frame, e * 3.2, 1.62, 2.4, 2.36, .08, .1, .01)
        wave = [frame.at(e * 3.2 + u, .95 + .22 * math.sin(u * 3 + e), .19) for u in np.linspace(-1.18, 1.18, 25)]
        strip(TCL, 'copper_glow', [q - UP * .012 for q in wave], [q + UP * .012 for q in wave])
        letter(SIGNS, 'white_plain', frame, 'TCL CLUB', e * 3.2, 1.75, .26, .014, 1.08, .012, .182)


def tcl_oval_bar(s, d):
    """Island bar under a white oval bulkhead."""
    y = STREET
    ring = oval(s, d, 5.6, 2.3, 28)
    bar_run(TCL, 'slate', ring, y, spot(s, d, 0))
    bottle_island(TCL, s, d, 6.4, y)
    drop = oval(s, d, 6.4, 3.1, 40)
    inner = oval(s, d, 5.2, 2.0, 40)
    up = lambda loop, h: [p + UP * h for p in loop]
    strip(TCL, 'plaster', up(drop, 14.35), up(drop, STREET_DARK))
    strip(TCL, 'plaster', up(drop, 14.35), up(inner, 14.35))
    strip(TCL, 'cove', up(inner, 14.36), up(inner, 14.5))
    part(TCL, 'plaster').add([*up(inner, 14.5), spot(s, d, 14.5)], [[i, i + 1, len(inner)] for i in range(len(inner) - 1)])
    for k in range(0, 28, 7):
        a = drop[int(k / 28 * 40) + 3]
        out = unit(a - spot(s, d, 0))
        place('@club hung screen', TCL, a + UP * 13.88 - out * .3, np.cross(UP, out), UP, out)
    count = 24
    for k in range(count):
        a = np.array(ring[int(k / count * 28)])
        out = unit((a - spot(s, d, 0)) * V(.4, 0, 1))
        place('@club shell stool', TCL, a + out * .72 + UP * y, np.cross(UP, -out), UP, -out)


def tcl_window_bar():
    """Bar, coolers and a food cart along the street windows."""
    y = STREET
    for low, high in ((386.0, 393.6), (398.6, 406.4)):
        line = [spot(v, 55.2, 0) for v in np.linspace(low, high, 4)]
        bar_run(TCL, 'gloss_black', line, y, spot((low + high) / 2, 57, 0))
        for v in np.arange(low + .8, high - .4, 1.5):
            radial, along = axes_at(v)
            place('@point of sale', TCL, spot(v, 55.5, y + 1.11), along if np.cross(along, UP) @ radial > 0 else -along, UP, radial)
        for v in np.arange(low + .6, high - .4, 1.15):
            radial, along = axes_at(v)
            chamfered(TCL, 'stainless', spot(v, 57.4, y + .46), along * 1.12, UP * .92, radial * .7, .01)
            chamfered(TCL, 'gloss_black', spot(v, 57.04, y + .46), along * .5, UP * .74, radial * .03, .006)
    s = 396.1
    radial, along = axes_at(s)
    chamfered(TCL, 'cream_stone', spot(s, 55.4, y + .55), along * 1.9, UP * .9, radial * .9, .03)
    chamfered(TCL, 'stainless', spot(s, 55.4, y + 1.02), along * 2.0, UP * .05, radial * 1.0, .01)
    for u in (-.9, .9):
        for w in (-.4, .4):
            tube(TCL, 'chrome', spot(s, 55.4, y + 1.0) + along * u + radial * w, spot(s, 55.4, y + 2.05) + along * u + radial * w, .018, 8)
    for k in range(8):
        chamfered(TCL, 'bank_red' if k % 2 else 'white_plain', spot(s, 55.4, y + 2.12) + along * (k - 3.5) * .27, along * .27, UP * .1, radial * 1.25, .01)
    for u in (-.6, .6):
        disc(TCL, 'gasket', spot(s, 54.92, y + .22) + along * u, radial, .22, .05, 20)


def tcl_red_zone_lounges():
    """The two smaller lounges that flank the club behind the 20-yard lines."""
    from seatplan import joint
    from bowl import EAST, WEST
    for low, high in ((joint(33, WEST[1]) + .3, TCL_SPAN[0] - .2), (TCL_SPAN[1] + .2, joint(33, EAST[0]) - .3)):
        s = stations((low, high))
        ribbon(TCL, 'aisle', s, (34.7, STREET), (48, STREET))
        ribbon(TCL, 'ceiling', s, (48, 15.1), (34.7, 15.1))
        ribbon(TCL, 'walnut', s, (48, 15.1), (48, STREET), 1.6)
        for v in (low, high):
            _, along = axes_at(v)
            slab(TCL, 'taupe', [spot(v, d, h) for d, h in ((31.3, STREET), (48, STREET), (48, 15.1), (31.3, 15.1))], .2, along)
        line = [spot(v, 44.9, 0) for v in np.linspace(low + 2.4, high - 2.4, 5)]
        bar_run(TCL, 'stainless', line, STREET, spot((low + high) / 2, 47, 0), 'granite')
        ribbon(TCL, 'chilled', stations((low + 2.4, high - 2.4)), (47.9, STREET + .95), (47.9, STREET + 2.1), 2.4)
        frame = wall_frame((low + high) / 2, 47.95, STREET)
        panel(SIGNS, 'sign_red', frame, 0, 2.66, 3.6, .46, .06)
        letter(SIGNS, 'white_plain', frame, 'RED ZONE CLUB', 0, 2.55, .24, .012, 1.12, .012, .062)
        for v in np.arange(low + 2, high - 1.4, 2.5):
            seated(TCL, '@club gloss high table', '@club shell stool', v, 37.2, STREET, .64)
            seated(TCL, '@club gloss high table', '@club shell stool', v + .9, 41.2, STREET, .64, 4, .5)
        for v in np.arange(low + 1.6, high - 1, 3.2):
            for d in (36.6, 40.6, 44.2):
                disc(TCL, 'lamp', spot(v, d, 15.09), UP, .09, .012, 16)


def tcl():
    tcl_shell()
    bar = (437.5, 41.4)
    near_bar = lambda v, d, grow=0: abs((v - bar[0]) / (6.6 + BAFFLE / 2 + grow)) ** 2.4 + abs((d - bar[1]) / (3.3 + grow)) ** 2.4 < 1
    wave_ceiling(TCL_SPAN[0] + .3, TCL_SPAN[1] - .3, 35.2, 47.8, near_bar)
    piers = [(c, 49.3 if c < WINDOW_BAY[1] else 46.6) for c in between_columns(TCL_SPAN[0] + 3, TCL_SPAN[1] - 3)]
    for c, d in piers:
        tcl_pier(c, d)
    tcl_display_wall()
    tcl_oval_bar(*bar)
    tcl_window_bar()
    tcl_red_zone_lounges()
    chance = np.random.default_rng(29)
    for j, d in enumerate((36.6, 39.3, 42.0, 44.7, 47.0, 51.6)):
        for v in np.arange(TCL_SPAN[0] + 3.4 + .8 * (j % 2), (WINDOW_BAY[1] if d > 48 else TCL_SPAN[1]) - 2.0, 2.75):
            if any(math.hypot(v - c, d - e) < 3.4 for c, e in piers) or near_bar(v, d, 1.0) and abs(v - bar[0]) < 8.4:
                continue
            tall = d == 36.6 or d > 50
            seated(TCL, '@club gloss high table' if tall else '@club gloss table', '@club shell stool' if tall else '@club shell chair', v, d, STREET, .66 if tall else .7, 4, chance.uniform(-.3, .3))
    for v in np.arange(TCL_SPAN[0] + 4, TCL_SPAN[1] - 3, 4.6):
        for d in (38, 43.2):
            if not near_bar(v, d):
                place('@club can light', TCL, spot(v, d, 14.5), axes_at(v)[1], UP)
    frame = wall_frame(431, 47.96, STREET)
    double_door(TCL, frame)
    for v in (418, 424):
        frame = wall_frame(v, 47.97, STREET)
        for u in (-1.5, 0, 1.5):
            panel(TCL, 'gasket', frame, u, 2.4, 1.42, .82, .06, .01)
            picture(TCL, 'menu', frame, u, 2.4, 1.36, .76, .075)


def upper_shell(group, span, wall, floor_name, dado=None):
    s = stations(span)
    ribbon(group, floor_name, s, (FRONT - .1, UPPER), (REAR + .1, UPPER))
    ribbon(group, 'ceiling', s, (REAR + .1, UPPER_TOP), (FRONT - .1, UPPER_TOP))
    ribbon(group, wall, s, (FRONT, UPPER_TOP), (FRONT, UPPER))
    ribbon(group, wall, s, (REAR, UPPER), (REAR, UPPER_TOP))
    for d, sign in ((FRONT + .02, 1), (REAR - .02, -1)):
        pair = ((d, UPPER + .14), (d, UPPER))
        ribbon(group, 'gasket', s, *(pair if sign > 0 else pair[::-1]))
    for v, toward in zip(span, (1, -1)):
        out = unit(spot(v + toward, 50, 0) - spot(v, 50, 0))
        slab(group, wall, [spot(v, FRONT, UPPER), spot(v, REAR, UPPER), spot(v, REAR, UPPER_TOP), spot(v, FRONT, UPPER_TOP)], .18, out)
    for d in (47.4, 51.0, 54.2):
        pipe = [spot(v, d, UPPER_TOP - .28) for v in s]
        for a, b in zip(pipe, pipe[1:]):
            tube(group, 'galvanized' if d == 51.0 else 'gasket', a, b, .2 if d == 51.0 else .035, 16 if d == 51.0 else 6, caps=False)
    for c in between_columns(*span):
        radial, along = axes_at(c)
        chamfered(group, wall, spot(c, 49.3, (UPPER + UPPER_TOP) / 2), along * 1.2, UP * (UPPER_TOP - UPPER), radial * 1.4, .02)


def canopy(group, s, d, long, deep):
    """Row of white wavy fins over the bar with violet strips above."""
    radial, along = axes_at(s)
    count = int(long / .42)
    for k in range(count + 1):
        u = (k / count - .5) * long
        center = spot(s, d, UPPER + 3.25) + along * u
        reach_out = deep * (1 - .18 * (abs(u) / (long / 2)) ** 3)
        steps = np.linspace(-1, 1, 11)
        top = [center + radial * t * reach_out / 2 + UP * .2 for t in steps]
        low = [center + radial * t * reach_out / 2 - UP * (.2 + .13 * math.sin(t * 5 + k * .45)) for t in steps]
        strip(group, 'baffle' if k % 5 < 3 else 'baffle_violet', low, top)
        strip(group, 'baffle' if k % 5 < 3 else 'baffle_violet', [p + along * .02 for p in top], [p + along * .02 for p in low])
    for w in (-.32, 0, .32):
        a, b = (spot(s, d, UPPER + 3.6) + along * e * long / 2 + radial * w * deep for e in (-1, 1))
        beam(group, 'violet_glow', a, b, .05, .04)
    for w in (-.5, .5):
        a, b = (spot(s, d, UPPER + 3.5) + along * e * long / 2 + radial * w * deep for e in (-1, 1))
        beam(group, 'gasket', a, b, .05, .1)


def gold_mural():
    """Faceted gold and purple panels with white seams on the west wall."""
    frame = end_frame(GOLD_SPAN[0] + .1, (FRONT + REAR) / 2, UPPER, 1)
    at = {k: (u - 5, v) for k, (u, v) in dict(a=(.05, 2.7), b=(2.4, 2.5), c=(1.0, 1.25), d=(3.4, 1.5), e=(4.6, .6), f=(7.6, .35), g=(6.3, 3.6), h=(3.3, 3.5),
                                              i=(2.9, 4.6), j=(5.6, 4.6), k=(9.9, 3.2), l=(9.2, 1.2), m=(8.4, 4.6), n=(.05, 4.6), o=(9.9, 4.6)).items()}
    panel(GOLD, 'concrete', frame, 0, 2.35, 9.9, 4.68, .03)
    for keys, material in (('bdefgh', 'club_gold'), ('gflk', 'panel_violet'), ('hgji', 'ember'), ('nihba', 'club_gold'), ('abdc', 'ember'), ('gkmj', 'club_gold'), ('mko', 'ember')):
        loop = [at[k] for k in keys]
        turn = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loop, loop[1:] + loop[:1]))
        loop = loop if turn > 0 else loop[::-1]
        shape(GOLD, material, frame, loop, .05, 3.0)
        for a, b in zip(loop, loop[1:] + loop[:1]):
            beam(GOLD, 'white_plain', frame.at(*a, .055), frame.at(*b, .055), .045, .02, frame.n)
    letter(SIGNS, 'white_plain', frame, 'LITTLE SIX CASINO', 0, 2.72, .24, .008, 1.12, .02, .06)
    beam(SIGNS, 'white_plain', frame.at(-.95, 2.5, .065), frame.at(.95, 2.5, .065), .012, .01, frame.n)
    letter(SIGNS, 'white_plain', frame, 'CLUB GOLD', 0, 2.08, .32, .024, 1.08, .025, .06)


def gold_feature_wall(s):
    """Black wall with leaning art panels, a line of light, a slanting white field and an angular concrete dado."""
    frame = wall_frame(s, FRONT + .03, UPPER, 1)
    shape(GOLD, 'white_gloss', frame, [(-7.0, .75), (-.9, .75), (.6, 4.7), (-7.0, 4.7)], .03)
    shape(GOLD, 'concrete', frame, [(-7.0, .14), (7.0, .14), (7.0, .8), (-7.0, .8)], .045)
    shape(GOLD, 'concrete', frame, [(7.0, .8), (7.0, 2.4), (5.9, 2.2), (5.2, .8)], .045)
    for u in (-5.4, -3.6, -1.8):
        beam(GOLD, 'panel_grey', frame.at(u, .85, .032), frame.at(u, 4.7, .032), .012, .004, frame.n)
    beam(GOLD, 'light_bar', frame.at(.9, 3.9, .06), frame.at(6.9, 3.9, .06), .05, .05, frame.n)
    beam(GOLD, 'stainless', frame.at(.5, 2.72, .06), frame.at(5.6, 2.72, .06), .05, .05, frame.n)
    for u, wide, tall, material in ((1.2, .85, 1.35, 'haze'), (2.45, 1.0, 1.25, 'ember'), (3.6, .62, 1.1, 'haze'), (4.7, .95, 1.05, 'ember')):
        lean = .12
        loop = [(u - wide / 2 - lean, 1.95 - tall / 2), (u + wide / 2 - lean, 1.95 - tall / 2), (u + wide / 2 + lean, 1.95 + tall / 2), (u - wide / 2 + lean, 1.95 + tall / 2)]
        face(GOLD, material, [frame.at(*p, .1) for p in loop], [(0, 0), (1, 0), (1, 1), (0, 1)])
        for a, b in zip(loop, loop[1:] + loop[:1]):
            face(GOLD, 'gloss_black', [frame.at(*a, .03), frame.at(*b, .03), frame.at(*b, .1), frame.at(*a, .1)])
    letter(SIGNS, 'sign_ink', frame, 'LITTLE SIX CASINO', -4.0, 3.45, .3, .012, 1.12, .02, .034)
    beam(SIGNS, 'sign_ink', frame.at(-5.6, 3.24, .036), frame.at(-2.4, 3.24, .036), .012, .008, frame.n)
    letter(SIGNS, 'sign_ink', frame, 'CLUB GOLD', -4.0, 2.72, .36, .03, 1.1, .025, .034)
    letter(SIGNS, 'sign_ink', frame, 'THE BEST GAME PLANS ALWAYS', -4.0, 2.28, .15, .008, 1.2, .012, .034)
    letter(SIGNS, 'sign_ink', frame, 'INCLUDE PURPLE AND GOLD', -4.0, 2.0, .15, .008, 1.2, .012, .034)


def gold_carvery(s):
    """Food station against split-face stone with a lit broken skyline."""
    frame = wall_frame(s, REAR - .03, UPPER)
    crest = [(-6, 1.5), (-4.6, 1.95), (-3.7, 1.85), (-2.2, 2.6), (-1.1, 2.35), (.2, 3.0), (1.4, 2.7), (2.6, 2.75), (3.8, 2.2), (5.0, 2.05), (6, 1.55)]
    for (a, p), (b, q) in zip(crest, crest[1:]):
        shape(GOLD, 'split_stone', frame, [(a, .1), (b, .1), (b, q), (a, p)], .16, 1.6)
        face(GOLD, 'split_stone', [frame.at(a, p, .16), frame.at(b, q, .16), frame.at(b, q, 0), frame.at(a, p, 0)])
        beam(GOLD, 'light_bar', frame.at(a, p + .03, .07), frame.at(b, q + .03, .07), .03, .02)
    for u in (-4.6, 4.6):
        place('@club hung screen', GOLD, frame.at(u, 3.4, .12), frame.u, UP, frame.n, 1.1)
    for u in np.arange(-5, 5.1, 2.0):
        panel(GOLD, 'gloss_black', frame, u, .44, 1.98, .88, .7, 1.0, .01)
        panel(GOLD, 'stainless', frame, u, .91, 2.0, .05, .84, .94, .01)
        for w in (-.5, .5):
            panel(GOLD, 'chrome', frame, u + w, .985, .72, .1, .5, 1.1, .03)
        beam(GOLD, 'stainless', frame.at(u, .93, 1.72), frame.at(u, 1.42, 1.6), .025, .025)
        tube(GOLD, 'gasket', frame.at(u, 1.75, 1.35), frame.at(u, 4.6, 1.35), .008, 6)
        tube(GOLD, 'bronze', frame.at(u, 1.62, 1.35), frame.at(u, 1.8, 1.35), .11, 16, .03)
        disc(GOLD, 'lamp', frame.at(u, 1.615, 1.35), UP, .09, .012, 16)
        picture(GOLD, 'glass_clear', frame, u, 1.24, 1.96, .4, 1.68)


def leather_bench(group, low, high, d, facing, y=UPPER):
    s = stations((low, high), 2.2)
    for v, w in zip(s, s[1:]):
        m = (v + w) / 2
        radial, along = axes_at(m)
        out = radial * facing
        wide = np.linalg.norm(spot(w, d, 0) - spot(v, d, 0)) - .015
        p = spot(m, d, y)
        chamfered(group, 'umber_leather', p + out * .5 + UP * .37, along * wide, UP * .16, out * .62, .04)
        chamfered(group, 'umber_leather', p + out * .14 + UP * .78, along * wide, UP * .72, out * .16, .05)
        chamfered(group, 'gasket', p + out * .45 + UP * .15, along * wide, UP * .28, out * .5, .01)


def club_gold():
    upper_shell(GOLD, GOLD_SPAN, 'ink_wall', 'pale_floor')
    gold_mural()
    gold_feature_wall(440)
    gold_carvery(446)
    bar = 415.0
    radial, along = axes_at(bar)
    ring = oval(bar, 52.6, 6.2, 1.75, 28, 6)
    bar_run(GOLD, 'bar_glow', ring, UPPER, spot(bar, 52.6, 0))
    bottle_island(GOLD, bar, 52.6, 8.4, UPPER)
    canopy(GOLD, bar, 52.6, 15.5, 5.0)
    for u in (-5.2, -2, 2, 5.2):
        for facing in (-radial, radial):
            place('@club hung screen', GOLD, spot(bar, 52.6, UPPER + 2.5) + along * u + facing * .55, np.cross(UP, facing), UP, facing)
    for u in np.arange(-5.4, 5.5, .9):
        p = spot(bar, 52.6 - 2.55, UPPER) + along * u
        place('@club shell stool', GOLD, p, np.cross(UP, radial), UP, radial)
    for v in (*np.arange(GOLD_SPAN[0] + 4, 404, 2.9), *np.arange(426, GOLD_SPAN[1] - 3, 2.9)):
        if min(abs(v - c) for c in OUTER_COLUMNS) > 1.7:
            seated(GOLD, '@club gloss high table', '@club shell stool', v, 49.4, UPPER, .64, 4, .35)
        if not 438 < v < 454:
            seated(GOLD, '@club gloss high table', '@club shell stool', v + .6, 52.3, UPPER, .64, 4, -.2)
    leather_bench(GOLD, GOLD_SPAN[0] + 3, 403, REAR - .08, -1)
    for v in np.arange(GOLD_SPAN[0] + 4.4, 402, 2.4):
        r, a = axes_at(v)
        place('@club metal drum', GOLD, spot(v, REAR - 1.25, UPPER), a, UP)
        place('@club low chair', GOLD, spot(v + .5, REAR - 2.1, UPPER), np.cross(UP, r), UP, r)
    for v in np.arange(GOLD_SPAN[0] + 2.4, GOLD_SPAN[1] - 1, 3.1):
        for d in (47.4, 50.6, 54.6):
            if not (abs(v - bar) < 8.4 and d > 48):
                place('@club can light', GOLD, spot(v, d, UPPER + 3.35), axes_at(v)[1], UP)
    frame = end_frame(GOLD_SPAN[1] - .1, 49.2, UPPER, -1)
    double_door(GOLD, frame, 'bronze')
    lift_doors(GOLD, end_frame(GOLD_SPAN[1] - .1, 53.0, UPPER, -1))
    r, a = axes_at(432)
    chamfered(GOLD, 'panel_violet', spot(432, FRONT + 1.0, UPPER + .55), a * .85, UP * 1.1, r * .5, .01)
    chamfered(GOLD, 'slate', spot(432, FRONT + 1.0, UPPER + 1.12), a * .92, UP * .04, r * .57, .008)


def lift_doors(group, frame):
    for u in (-1.35, 1.35):
        panel(group, 'stainless', frame, u, 1.2, 1.5, 2.4, .1, 0, .01)
        for e in (-.27, .27):
            panel(group, 'brushed_door', frame, u + e, 1.1, .53, 2.18, .03, .09, .004)
        panel(group, 'gasket', frame, u, 2.55, .34, .16, .04, .02)
        letter(SIGNS, 'sign_glow', frame, '4', u, 2.5, .1, .006, 1, .004, .062)
    panel(group, 'stainless', frame, 0, 1.1, .12, .34, .03)


def corrugated(group, frame, u, v, wide, tall, lift=.03, pitch=.076, bend=0.0):
    """Real corrugations, so highlights run along each ridge."""
    count = int(tall / pitch) * 6
    rows = []
    for k in range(count + 1):
        h = v - tall / 2 + k / count * tall
        out = lift + .014 * (1 + math.cos(k / 6 * 2 * math.pi))
        rows.append((frame.at(u - wide / 2, h, out), frame.at(u + wide / 2, h, out)))
    points = [p for row in rows for p in row]
    part(group, 'corrugated').add(points, [[2 * k, 2 * k + 1, 2 * k + 3, 2 * k + 2] for k in range(count)])
    for e in (-1, 1):
        panel(group, 'stainless', frame, u + e * wide / 2, v, .035, tall + .03, .07)


def sukup_screen(s):
    """One of the three wide projection walls, between two corrugated bins and under the club name."""
    frame = wall_frame(s, REAR - .03, UPPER)
    panel(SUKUP, 'gasket', frame, 0, 1.95, 7.6, 2.9, .3, 0, .02)
    picture(SUKUP, 'arena_screen', frame, 0, 1.95, 7.36, 2.66, .32)
    letter(SIGNS, 'white_plain', frame, 'WELCOME TO THE SUKUP CLUB', -1.75, 2.98, .15, .01, 1.08, .008, .325)
    letter(SIGNS, 'rose_glow', frame, 'SUKUP CLUB', 0, 3.72, .78, .05, 1.06, .05, .01)
    for e in (-1, 1):
        panel(SUKUP, 'stainless', frame, e * 4.75, 1.2, 1.12, 2.4, .7, 0, .02)
        corrugated(SUKUP, frame, e * 4.75, 1.2, 1.06, 2.36, .71)
    for u in (-3, -1, 1, 3):
        p = frame.at(u, 0, 2.7)
        place('@club round table', SUKUP, p, frame.u, UP)
    for u in (-2, 0, 2):
        place('@club can light', SUKUP, frame.at(u, 4.0, 1.4), frame.u, UP)


def sukup_entry(s, toward):
    """Ochre lobby wall: corrugated panels either side of an aubergine bay, with violet light behind the ledge."""
    frame = end_frame(s + toward * .1, 51.2, UPPER, toward)
    panel(SUKUP, 'ochre', frame, 0, 2.38, 9.3, 4.74, .02)
    panel(SUKUP, 'aubergine', frame, 0, 1.6, 2.5, 2.9, .05, .02)
    for e in (-1, 1):
        corrugated(SUKUP, frame, e * 2.55, 1.6, 2.5, 2.9, .05)
        letter(SIGNS, 'purple_print', frame, 'SUKUP', e * 2.55, 2.02, .42, .03, 1.06, .05, .11)
        letter(SIGNS, 'purple_print', frame, 'CLUB', e * 2.55, 1.58, .28, .02, 1.08, .05, .11)
    panel(SUKUP, 'gasket', frame, 0, .08, 7.7, .16, .05, .06)
    panel(SUKUP, 'ochre', frame, 0, 3.2, 7.9, .24, .3, .02, .01)
    beam(SUKUP, 'magenta_glow', frame.at(-3.8, 3.34, .16), frame.at(3.8, 3.34, .16), .06, .03)
    shape(SUKUP, 'magenta_wash', frame, [(-3.9, 3.33), (3.9, 3.33), (3.9, 3.95), (-3.9, 3.95)], .035)
    place('@club hung screen', SUKUP, frame.at(0, 2.35, .12), frame.u, UP, frame.n, 1.2)
    for u, w in ((-3.6, 1.0), (-2.4, .85), (2.9, .95)):
        place('@club low chair', SUKUP, frame.at(u, 0, w), frame.u, UP, frame.n)
    for u, w in ((-3.0, 1.9), (-2.4, 1.75), (2.3, 1.8)):
        place('@club metal drum', SUKUP, frame.at(u, 0, w), frame.u, UP)
    for u in (-1.4, 0, 1.4):
        place('@club can light', SUKUP, frame.at(u, 3.9, 1.5), frame.u, UP)


def sukup_bar(s):
    """Wall bar with a corrugated front and an amber back bar, on the bowl side."""
    frame = wall_frame(s, FRONT + .03, UPPER, 1)
    panel(SUKUP, 'aubergine', frame, 0, 2.3, 10.6, 4.4, .03)
    panel(SUKUP, 'gloss_black', frame, 0, .47, 10, .94, .6, .03, .01)
    for u in np.arange(-3.75, 3.8, 2.5):
        picture(SUKUP, 'chilled', frame, u, 1.62, 2.4, 1.1, .1)
        panel(SUKUP, 'stainless', frame, u, 2.24, 2.44, .04, .26, .04, .006)
    beam(SUKUP, 'cove', frame.at(-5, 2.3, .16), frame.at(5, 2.3, .16), .05, .04)
    for u in np.arange(-3.8, 3.9, 1.9):
        place('@club hung screen', SUKUP, frame.at(u, 3.05, .12), frame.u, UP, frame.n)
    for u in (-3.35, 0, 3.35):
        corrugated(SUKUP, frame, u, .55, 3.3, .9, 1.62)
    chamfered(SUKUP, 'granite', frame.at(0, 1.08, 1.5), frame.u * 10.3, UP * .06, frame.n * .85, .012)
    for u in np.arange(-4.6, 4.7, .92):
        place('@club shell stool', SUKUP, frame.at(u, 0, 2.35), np.cross(UP, -frame.n), UP, -frame.n)
    for u in np.arange(-4.2, 4.3, 1.4):
        place('@club can light', SUKUP, frame.at(u, 2.9, 1.6), frame.u, UP)


def sukup():
    upper_shell(SUKUP, SUKUP_SPAN, 'ink_wall', 'amber_floor')
    screens, bars = (106, 140, 174), (123, 157)
    for s in screens:
        sukup_screen(s)
    for s in bars:
        sukup_bar(s)
    for s, toward in zip(SUKUP_SPAN, (1, -1)):
        sukup_entry(s, toward)
    chance = np.random.default_rng(12)
    for v in np.arange(SUKUP_SPAN[0] + 7, SUKUP_SPAN[1] - 6, 2.8):
        clear_column = min(abs(v - c) for c in OUTER_COLUMNS) > 1.8
        if clear_column and min(abs(v - b) for b in bars) > 6:
            seated(SUKUP, '@club gloss table', '@club shell chair', v, 48.4, UPPER, .7, 4, chance.uniform(-.3, .3))
        if min(abs(v - c) for c in screens) > 5.8:
            for d in (51.6, 54.2):
                seated(SUKUP, '@club gloss table', '@club shell chair', v, d, UPPER, .7, 4, chance.uniform(-.3, .3))
    for v in np.arange(SUKUP_SPAN[0] + 3, SUKUP_SPAN[1] - 1, 3.4):
        if min(abs(v - b) for b in bars) > 6:
            place('@club can light', SUKUP, spot(v, 48.0, UPPER + 3.3), axes_at(v)[1], UP)
    for v in (SUKUP_SPAN[0] + 4.2, SUKUP_SPAN[1] - 4.2):
        double_door(SUKUP, wall_frame(v, REAR - .02, UPPER), glazed=True)


def build():
    kits()
    tcl()
    club_gold()
    sukup()
