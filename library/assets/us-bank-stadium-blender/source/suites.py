"""Norseman and Loft suite tiers, one fully furnished bay of each, the booth, lounges and the Loft corridor."""
import math
import numpy as np
from survey import *
from seatplan import LENGTH, bearing
from bowl import EAST, WEST, axes_at, joint, rail_run, ribbon, spot, stations
from mesh import Frame, UP, beam, block, chamfered, face, letter, path_tube, place, slab, tube, unit
from gate import X, Y, Z, disc

NORSEMAN, LOFT, SIGNS = 'Norseman suites', 'Loft suites', 'Wayfinding'
NORTH_BAYS = (387.9, 400.8, 413.9, 426.8, 439.7, 452.7)
SOUTH_BAYS = (107.7, 120.7, 133.6), (146.6, 159.6, 172.6)
FEATURE, LOFT_FEATURE = 8, 14
LEVEL = PLAZA + .014


class Room:
    """Metres across a bay, offset from the field wall and height, about the bay centre."""

    def __init__(self, group, s0, s1, y):
        self.group, self.s, self.y = group, (s0 + s1) / 2, y
        self.radial, self.along = axes_at(self.s)
        self.width = float(np.linalg.norm(spot(s1, 40, 0) - spot(s0, 40, 0)))
        self.origin = spot(self.s, 0, y)
        self.sides = s0, s1

    def at(self, u, d, y=0.0):
        return self.origin + self.along * u + self.radial * d + UP * y

    def box(self, material, u, d, y, wide, deep, tall, bevel=.008):
        chamfered(self.group, material, self.at(u, d, y + tall / 2), self.along * wide, UP * tall, self.radial * deep, bevel)

    def set(self, kit, u, d, y=0.0, facing=None):
        facing = -self.radial if facing is None else facing
        place(kit, self.group, self.at(u, d, y), np.cross(UP, facing), UP, facing)

    def party_wall(self, s, near, far, high, material, y=0.0):
        a, b = spot(s, near, self.y + y), spot(s, far, self.y + y)
        _, along = axes_at(s)
        corners = [a, b, b + UP * high, a + UP * high]
        slab(self.group, material, [p + along * .06 for p in corners], .12, along)


def theatre_seat():
    """Wide black leather seat with a rolled, channelled back, folding pan and padded arms."""
    kit = '@suite seat'
    lean = unit(V(0, 1, -.16))
    out = unit(V(0, .16, 1))
    chamfered(kit, 'leather', V(0, .43, .03), X * .5, Y * .13, Z * .5, .035)
    chamfered(kit, 'leather', V(0, .36, .02), X * .46, Y * .04, Z * .44, .01)
    for k in range(4):
        chamfered(kit, 'leather', V(0, .57, -.235) + lean * (k * .148), X * .54, lean * .152, out * (.15 if k < 3 else .18), .026)
    chamfered(kit, 'gasket', V(0, .78, -.34), X * .5, lean * .62, out * .02, .006)
    for x in (-.3, .3):
        chamfered(kit, 'leather', V(x, .64, .0), X * .07, Y * .06, Z * .46, .018)
        chamfered(kit, 'gasket', V(x, .32, -.06), X * .035, Y * .62, Z * .3, .006)
        chamfered(kit, 'gasket', V(x, .012, -.04), X * .07, Y * .024, Z * .42, .006)


def stool():
    kit = '@suite stool'
    chamfered(kit, 'leather', V(0, .74, 0), X * .4, Y * .07, Z * .4, .025)
    chamfered(kit, 'leather', V(0, .95, -.19), X * .4, Y * .3, Z * .05, .02)
    for x in (-1, 1):
        for z in (-1, 1):
            tube(kit, 'stainless', V(x * .21, 0, z * .21), V(x * .16, .71, z * .16), .012, 8)
    for a, b in ((V(-.19, .25, .19), V(.19, .25, .19)), (V(-.19, .25, -.19), V(.19, .25, -.19)), (V(-.19, .25, -.19), V(-.19, .25, .19)), (V(.19, .25, -.19), V(.19, .25, .19))):
        tube(kit, 'stainless', a, b, .009, 6)


def dining_chair():
    kit = '@suite chair'
    chamfered(kit, 'leather', V(0, .45, 0), X * .46, Y * .06, Z * .46, .02)
    chamfered(kit, 'leather', V(0, .72, -.22), X * .44, unit(V(0, 1, -.12)) * .44, Z * .045, .018)
    for x in (-1, 1):
        for z in (-1, 1):
            tube(kit, 'charcoal', V(x * .22, 0, z * .22), V(x * .19, .43, z * .19), .012, 8)


def refrigerator():
    kit = '@suite refrigerator'
    chamfered(kit, 'charcoal', V(0, .9, -.02), X * .82, Y * 1.78, Z * .68, .008)
    chamfered(kit, 'stainless', V(0, 1.22, .345), X * .8, Y * 1.1, Z * .05, .012)
    chamfered(kit, 'stainless', V(0, .37, .345), X * .8, Y * .56, Z * .05, .012)
    path_tube(kit, 'chrome', [V(-.32, .78, .37), V(-.32, .78, .42), V(-.32, 1.6, .42), V(-.32, 1.6, .37)], .012, 8)
    path_tube(kit, 'chrome', [V(-.3, .56, .37), V(-.3, .56, .42), V(.3, .56, .42), V(.3, .56, .37)], .012, 8)


def globe_cluster():
    """Pendant of clear globes gathered on a bundle of dark cords."""
    kit = '@globe pendant'
    disc(kit, 'chrome', V(0, -.012, 0), Y, .16, .024, 24)
    for k in range(9):
        turn, reach_out = k * 2.4, .08 + .2 * math.sqrt(k / 9)
        p = V(reach_out * math.cos(turn), -.95 - .12 * (k * 5 % 4) / 3, reach_out * math.sin(turn))
        tube(kit, 'gasket', V(.03 * math.cos(turn), -.02, .03 * math.sin(turn)), p + UP * .1, .004, 4, caps=False)
        tube(kit, 'chrome', p + UP * .06, p + UP * .12, .022, 10)
        rings = [(.085 * math.sin(t), .085 * math.cos(t)) for t in np.linspace(.2, math.pi, 13)]
        for (r0, h0), (r1, h1) in zip(rings, rings[1:]):
            tube(kit, 'globe', p + UP * h0, p + UP * h1, r0, 20, max(r1, .002), caps=False)


def kits():
    for kit in (theatre_seat, stool, dining_chair, refrigerator, globe_cluster):
        kit()


def seat_rows(room, rows, width):
    count = int((width - .5) / .66)
    for d, y in rows:
        for i in range(count):
            room.set('@suite seat', (i - (count - 1) / 2) * .66, d, y)


def screen(room, u, d, y, facing, wide=1.5):
    """Wall display with a thin dark bezel on a short arm."""
    n = unit(facing)
    side = np.cross(UP, n)
    p = room.at(u, d, y)
    tall = wide * .5625
    chamfered(room.group, 'gasket', p, side * wide, UP * tall, n * .05, .008)
    chamfered(room.group, 'gasket', p - n * .06, side * .3, UP * .3, n * .1, .008)
    a, b = side * (wide / 2 - .02), UP * (tall / 2 - .02)
    face(room.group, 'screen', [p + n * .034 + q for q in (-a - b, a - b, a + b, -a + b)], [(0, 0), (1, 0), (1, 1), (0, 1)])


def downlights(room, rows, columns, high):
    for d in rows:
        for u in columns:
            disc(room.group, 'chrome', room.at(u, d, high - .006), UP, .085, .012, 20)
            disc(room.group, 'lamp', room.at(u, d, high - .016), UP, .06, .012, 20)


def picture(room, u, d, y, facing, wide, tall):
    n = unit(facing)
    side = np.cross(UP, n)
    p = room.at(u, d, y) + n * .03
    chamfered(room.group, 'gasket', p, side * wide, UP * tall, n * .04, .006)
    chamfered(room.group, 'picture', p + n * .02, side * (wide - .09), UP * (tall - .09), n * .012, .002)
    block(room.group, 'slate', p + n * .03, side * wide * .5, UP * tall * .5, n * .006)
    block(room.group, 'gold_mark', p + n * .036 - UP * tall * .1, side * wide * .3, UP * tall * .05, n * .006)


def glazed_front(room, d, high, door, material='glass_clear', sill=1.02):
    """Low counter wall with a stone ledge, frameless panes above it and an open glazed door at one side."""
    half = room.width / 2 - .08
    gap = 1.0
    edge = half - gap
    lo, hi = (-half, edge) if door > 0 else (-edge, half)
    middle, wide = (lo + hi) / 2, hi - lo
    room.box('white_plain', middle, d, 0, wide, .12, sill - .05)
    room.box('granite', middle, d + .12, sill - .05, wide + .04, .5, .045)
    count = max(2, round(wide / 1.1))
    for k in range(count):
        u0, u1 = lo + wide * k / count + .008, lo + wide * (k + 1) / count - .008
        face(room.group, material, [room.at(u, d - .02, y) for u, y in ((u0, sill + .02), (u1, sill + .02), (u1, high - .06), (u0, high - .06))])
    for y in (sill + .006, high - .05):
        room.box('stainless', middle, d - .02, y, wide, .035, .03, .004)
    pivot = lo + wide if door > 0 else lo
    for u in (pivot, door * half):
        room.box('door_metal', u, d, 0, .06, .1, high, .006)
    room.box('door_metal', 0, d, high - .005, room.width - .1, .14, .16, .006)
    hinge = door * (half - .04)
    leaf = [room.at(hinge, d + w, y) for w, y in ((.1, .06), (1.0, .06), (1.0, high - .1), (.1, high - .1))]
    face(room.group, material, leaf)
    for w in (.1, 1.0):
        room.box('door_metal', hinge, d + w, .03, .035, .045, high - .1, .005)
    room.box('door_metal', hinge, d + .55, .03, .035, .9, .1, .005)
    path_tube(room.group, 'chrome', [room.at(hinge - door * w, d + .88, y) for w, y in ((.01, .9), (.08, .9), (.08, 1.3), (.01, 1.3))], .011, 8)


def wet_bar(room, wall, d0, d1, back, high):
    """Stone counter against a side wall with a mosaic splash, wall display, sink and glass shelves, then a refrigerator in full-height millwork."""
    u = wall * (room.width / 2 - .1)
    inner = -wall
    middle, deep = (d0 + d1) / 2, d1 - d0
    chamfered(room.group, 'walnut', room.at(u + inner * .32, middle, .46), room.along * .56, UP * .78, room.radial * deep, .008)
    chamfered(room.group, 'gasket', room.at(u + inner * .28, middle, .05), room.along * .5, UP * .1, room.radial * deep, .006)
    chamfered(room.group, 'granite', room.at(u + inner * .33, middle, .89), room.along * .66, UP * .045, room.radial * (deep + .04), .008)
    a, b = room.at(u + inner * .03, d0, .915), room.at(u + inner * .03, d1, .915)
    tall = high - 1.0
    face(room.group, 'mosaic', [a, b, b + UP * tall, a + UP * tall], [(0, 0), (deep / .6, 0), (deep / .6, tall / .6), (0, tall / .6)])
    for k in range(int(deep / .5)):
        d = d0 + (k + .5) * deep / int(deep / .5)
        chamfered(room.group, 'walnut', room.at(u + inner * .605, d, .47), room.along * .02, UP * .7, room.radial * (deep / int(deep / .5) - .012), .004)
        path_tube(room.group, 'chrome', [room.at(u + inner * (.61 + w), d - .1 + e, .76) for w, e in ((0, 0), (.03, 0), (.03, .2), (0, .2))], .006, 6)
    sink = d0 + deep * .72
    chamfered(room.group, 'stainless', room.at(u + inner * .34, sink, .908), room.along * .38, UP * .012, room.radial * .46, .004)
    chamfered(room.group, 'gasket', room.at(u + inner * .34, sink, .914), room.along * .33, UP * .006, room.radial * .4, .002)
    tap = [room.at(u + inner * w, sink, y) for w, y in ((.12, .91), (.12, 1.2), (.16, 1.27), (.24, 1.28), (.29, 1.22))]
    path_tube(room.group, 'chrome', tap, .012, 10)
    screen(room, u + inner * .1, d0 + deep * .34, 1.75, room.along * inner, 1.25)
    for y in (1.35, 1.68, 2.0):
        chamfered(room.group, 'glass_clear', room.at(u + inner * .17, sink, y), room.along * .26, UP * .012, room.radial * .85, .002)
        for k in range(6):
            foot = room.at(u + inner * .17, sink - .33 + k * .13, y + .008)
            tube(room.group, 'glass_clear', foot, foot + UP * .13, .026, 10, .034, caps=False)
    for dx, y, wide, tone in ((.32, .06, .3, 'stainless'), (.32, .11, .22, 'charcoal')):
        chamfered(room.group, tone, room.at(u + inner * dx, d0 + .35, .91 + y), room.along * .34, UP * wide * .4, room.radial * .42, .012)
    chamfered(room.group, 'walnut', room.at(u + inner * .45, back - .42, high / 2), room.along * .9, UP * high, room.radial * .04, .004)
    room.set('@suite refrigerator', wall * (room.width / 2 - .56), back - .42)
    chamfered(room.group, 'walnut', room.at(wall * (room.width / 2 - .56), back - .4, (1.82 + high) / 2), room.along * .9, UP * (high - 1.84), room.radial * .7, .006)


def island(room, u, d, wide, deep, stools):
    room.box('walnut', u, d, .1, wide - .3, deep - .28, .92)
    room.box('gasket', u, d, 0, wide - .4, deep - .38, .1)
    room.box('granite', u, d, 1.02, wide, deep, .05, .01)
    for k in range(stools):
        room.set('@suite stool', u + (k - (stools - 1) / 2) * .62, d - deep / 2 - .22, 0, room.radial)
    chamfered(room.group, 'stainless', room.at(u - .3 * wide, d, 1.08), room.along * .42, UP * .03, room.radial * .3, .01)
    for k in range(6):
        disc(room.group, 'white_plain', room.at(u + .32 * wide, d + .1, 1.078 + k * .008), UP, .115, .006, 24)
    for k in range(4):
        foot = room.at(u + .1 * wide + .09 * (k % 2), d - .1 + .1 * (k // 2), 1.071)
        tube(room.group, 'glass_clear', foot, foot + UP * .15, .028, 12, .036, caps=False)


def back_wall(room, d, high, material, number, door):
    half = room.width / 2
    room.box(material, 0, d + .05, 0, room.width - .1, .1, high)
    room.box('walnut', door, d - .02, 0, 1.12, .06, 2.24)
    room.box('wood', door, d - .055, .01, .92, .05, 2.12)
    path_tube(room.group, 'chrome', [room.at(door + .36, d - w, y) for w, y in ((.08, 1.0), (.14, 1.0))], .012, 8)
    beam(room.group, 'chrome', room.at(door + .36, d - .14, 1.0), room.at(door + .22, d - .14, 1.0), .02, .02)
    n = room.radial
    p = room.at(door - .85, d + .1, 1.6)
    chamfered(SIGNS, 'stainless', p + n * .012, room.along * .3, UP * .3, n * .02, .004)
    letter(SIGNS, 'day_dark', Frame(p, p + np.cross(UP, n), p + UP, n, p + n * .022), number, 0, -.06, .13, .004, 1.05, .008, .002)


def norseman_front(low, high):
    """The continuous two-row suite terrace and its fascia on one side of the bowl."""
    s = stations((joint(32, low), joint(32, high)))
    ribbon(NORSEMAN, 'concrete', s, (31.0, 15.55), (31.0, 17.0))
    ribbon(NORSEMAN, 'concrete', s, (31.0, 17.0), (31.18, 17.0))
    ribbon(NORSEMAN, 'concrete', s, (31.18, 17.0), (31.18, 16.2))
    ribbon(NORSEMAN, 'aisle', s, (31.18, 16.2), (32.5, 16.2))
    ribbon(NORSEMAN, 'concrete', s, (31.0, 15.55), (32.5, 15.55))
    rail_run(s, 31.09, 17.0, .26, NORSEMAN)
    ribbon(NORSEMAN, 'plaster', s, (34.2, 19.35), (34.2, 20.25))
    ribbon(NORSEMAN, 'plaster', s, (34.2, 19.35), (34.34, 19.35))


def terrace(room):
    """Outdoor rows with the white drink ledge between them and a glazed divider at the bay edge."""
    seat_rows(room, ((31.95, -.4), (33.3, 0)), room.width - .7)
    for u in np.linspace(-room.width / 2 + .3, room.width / 2 - .75, 3):
        beam(room.group, 'white_steel', room.at(u, 32.56, -.02), room.at(u, 32.56, .82), .05, .05)
    a, b = room.at(-room.width / 2 + .16, 32.52, .84), room.at(room.width / 2 - .62, 32.52, .84)
    beam(room.group, 'white_steel', a, b, .22, .05)
    room.box('aisle', room.width / 2 - .38, 32.35, -.4, .55, .28, .2)
    s = room.sides[1]
    foot = [spot(s, d, room.y + y) for d, y in ((31.35, -.4), (34.1, 0), (34.1, 1.15), (31.35, .75))]
    face(room.group, 'glass_clear', foot)
    for p, q in ((foot[0], foot[3]), (foot[1], foot[2]), (foot[3], foot[2])):
        beam(room.group, 'white_steel', p, q, .05, .05)


def norseman(s0, s1, number, door, featured):
    room = Room(NORSEMAN, s0, s1, LEVEL)
    high = 2.75
    terrace(room)
    glazed_front(room, 34.2, 2.42, door)
    room.party_wall(s1, 34.1, 43.5, 3.05, 'tan')
    corners = [room.at(u, d) for u, d in ((-room.width / 2 + .04, 34.3), (room.width / 2 - .04, 34.3), (room.width / 2 - .04, 43.45), (-room.width / 2 + .04, 43.45))]
    face(room.group, 'weave', [p + UP * .02 for p in corners], [(0, 0), (room.width / 1.2, 0), (room.width / 1.2, 7.7), (0, 7.7)])
    slab(room.group, 'plaster', [p + UP * high for p in corners], .05, -UP)
    back_wall(room, 43.45, high, 'tan', f'{number:02d}', -door * .6)
    downlights(room, (35.6, 37.4, 39.2, 41.0), (-1.3, 0, 1.3), high)
    screen(room, -door * (room.width / 2 - .12), 36.3, 1.85, room.along * door, 1.3)
    if not featured:
        room.box('walnut', -door * (room.width / 2 - .42), 41.0, 0, .62, 3.2, .87)
        room.box('granite', -door * (room.width / 2 - .42), 41.0, .87, .68, 3.26, .045)
        room.box('granite', door * .3, 38.4, .98, 1.5, .8, .05)
        room.box('walnut', door * .3, 38.4, 0, 1.2, .5, .98)
        return
    wet_bar(room, -door, 38.9, 42.35, 43.4, high)
    island(room, door * .35, 39.7, 1.7, .9, 2)
    place('@globe pendant', room.group, room.at(door * .35, 39.7, high), X, Y)
    wall = door * (room.width / 2 - .08)
    for d in (37.0, 39.0, 41.0):
        picture(room, wall, d, 1.6, -room.along * door, 1.0, .72)
    room.box('leather', door * (room.width / 2 - .5), 36.6, 0, .82, 1.9, .42, .05)
    room.box('leather', door * (room.width / 2 - .2), 36.6, .3, .22, 1.9, .5, .05)
    room.box('granite', door * (room.width / 2 - 1.35), 36.6, .4, .5, .8, .04)
    room.box('stainless', door * (room.width / 2 - 1.35), 36.6, 0, .08, .08, .4)
    for d in (34.36, 43.4):
        room.box('walnut', 0, d, high - .12, room.width - .14, .05, .12, .004)
    chamfered(room.group, 'cove', room.at(-door * (room.width / 2 - .2), 40.6, high - .04), room.along * .06, UP * .03, room.radial * 3.4, .004)


def norseman_level():
    norseman_front(WEST[1], EAST[0])
    norseman_front(EAST[1] - LENGTH, WEST[0])
    number = 1
    for bays, first in ((NORTH_BAYS, 1), (SOUTH_BAYS[0], 21), (SOUTH_BAYS[1], 27)):
        cuts = [a + (b - a) * k / 3 for a, b in zip(bays, bays[1:]) for k in range(3)] + [bays[-1]]
        Room(NORSEMAN, cuts[0], cuts[1], LEVEL).party_wall(cuts[0], 34.1, 43.5, 3.05, 'tan')
        for k, (a, b) in enumerate(zip(cuts, cuts[1:])):
            number = first + k if first == 1 else first - k
            norseman(a, b, number, 1 if k % 2 == 0 else -1, number == FEATURE)
    booth(133.6, 146.6)
    for low, high in ((joint(38, WEST[1]), 387.9), (452.7, joint(38, EAST[0])), (joint(38, EAST[1] - LENGTH), 107.7), (172.6, joint(38, WEST[0]))):
        lounge(low + .2, high - .1)


def booth(s0, s1):
    """Broadcast booth at the 50-yard line: a long raked window over a continuous desk."""
    room = Room(NORSEMAN, s0, s1, LEVEL)
    half = room.width / 2 - .1
    room.party_wall(s0, 32.5, 43.5, 3.05, 'plaster')
    room.party_wall(s1, 32.5, 43.5, 3.05, 'plaster')
    room.box('slate', 0, 32.55, 0, half * 2, .14, .8)
    for k in range(8):
        a, b = -half + half * k / 4 + .02, -half + half * (k + 1) / 4 - .02
        face(room.group, 'glass_clear', [room.at(u, d, y) for u, d, y in ((a, 32.55, .84), (b, 32.55, .84), (b, 32.2, 2.6), (a, 32.2, 2.6))])
    room.box('granite', 0, 33.1, .72, half * 2, .8, .05)
    for u in np.linspace(-half + .8, half - .8, 8):
        room.set('@suite stool', u, 33.9, 0)
        screen(room, u + .35, 33.05, 1.05, room.radial, .55)
    corners = [room.at(u, d) for u, d in ((-half, 32.6), (half, 32.6), (half, 43.4), (-half, 43.4))]
    slab(room.group, 'ceiling', [p + UP * 2.75 for p in corners], .05, -UP)
    room.box('slate', 0, 43.45, 0, half * 2, .1, 2.8)
    downlights(room, (35, 38, 41), np.linspace(-half + 1, half - 1, 6), 2.75)


def lounge(s0, s1):
    """Corner Norseman lounge: glazed to the seats with a long bar on the inner wall."""
    s = stations((s0, s1))
    ribbon(NORSEMAN, 'carpet', s, (34.3, LEVEL + .02), (40.6, LEVEL + .02))
    ribbon(NORSEMAN, 'ceiling', s, (34.2, 19.4), (40.6, 19.4))
    ribbon(NORSEMAN, 'walnut', s, (40.6, LEVEL), (40.6, 19.4), 1.6)
    ribbon(NORSEMAN, 'glass_clear', s, (34.2, LEVEL + .1), (34.2, 19.35))
    for v in np.linspace(s0, s1, max(3, round((s1 - s0) / 2.2)) + 1):
        radial, along = axes_at(v)
        beam(NORSEMAN, 'door_metal', spot(v, 34.2, LEVEL), spot(v, 34.2, 19.4), .07, .12)
    for v in np.arange(s0 + 1.4, s1 - 1, 2.6):
        radial, along = axes_at(v)
        chamfered(NORSEMAN, 'lamp', spot(v, 37, 19.33), along * 1.3, UP * .05, radial * .08, .006)
        chamfered(NORSEMAN, 'granite', spot(v, 36.6, LEVEL + 1.06), along * .8, UP * .04, radial * .8, .01)
        tube(NORSEMAN, 'stainless', spot(v, 36.6, LEVEL + .02), spot(v, 36.6, LEVEL + 1.05), .04, 10)
        for t in (-.7, .7):
            place('@suite stool', NORSEMAN, spot(v, 36.6, LEVEL + .02) + along * t, np.cross(UP, -along * np.sign(t)), UP, -along * np.sign(t))
        for d in (31.95, 33.3):
            for t in (-1, 0, 1):
                place('@suite seat', NORSEMAN, spot(v + t * .8, d, 16.2 if d < 32.5 else LEVEL), np.cross(UP, -radial), UP, -radial)
    a, b = s0 + 1.5, s1 - 1.5
    bar = stations((a, b))
    ribbon(NORSEMAN, 'walnut', bar, (39.0, LEVEL), (39.0, LEVEL + 1.05), 1.6)
    ribbon(NORSEMAN, 'granite', bar, (38.85, LEVEL + 1.08), (39.6, LEVEL + 1.08), .9)
    ribbon(NORSEMAN, 'granite', bar, (38.85, LEVEL + 1.02), (38.85, LEVEL + 1.08), .9)
    ribbon(NORSEMAN, 'mosaic', bar, (40.5, LEVEL + 1.0), (40.5, LEVEL + 2.2), .6 * 2)


def field_terrace():
    """Glazed front of the north street-level clubs behind the top row, with the walkway that its seats use."""
    group, y, top = 'Clubs', 11.79, 15.1
    s = stations((joint(33, WEST[1]) + .3, joint(33, EAST[0]) - .3))
    ribbon(group, 'concrete', s, (31.36, 11.18), (31.36, y))
    ribbon(group, 'aisle', s, (31.36, y), (34.7, y))
    ribbon(group, 'glass_clear', s, (34.7, y + .05), (34.7, top))
    ribbon(group, 'plaster', s, (34.7, top), (31.2, top))
    ribbon(group, 'plaster', s, (31.2, top), (31.2, 15.55))
    rail_run(s, 31.42, y, 1.0, group, glass=True)
    for v in np.linspace(s[0], s[-1], round((s[-1] - s[0]) / 1.8) + 1):
        beam(group, 'door_metal', spot(v, 34.7, y), spot(v, 34.7, top), .06, .14)
    for h in (y + .06, y + 2.5, top - .06):
        line = [spot(v, 34.7, h) for v in s]
        for a, b in zip(line, line[1:]):
            beam(group, 'door_metal', a, b, .1, .07)


def loft(s0, s1, number, door, featured):
    room = Room(LOFT, s0, s1, 28.3)
    high = 3.0
    seat_rows(room, ((46.15, -.6), (47.25, 0)), room.width - .5)
    beam(room.group, 'white_steel', room.at(-room.width / 2 + .1, 46.72, .8), room.at(room.width / 2 - .55, 46.72, .8), .2, .05)
    for u in (-room.width / 2 + .3, 0, room.width / 2 - .75):
        beam(room.group, 'white_steel', room.at(u, 46.76, 0), room.at(u, 46.76, .78), .05, .05)
    room.box('aisle', room.width / 2 - .32, 46.55, -.6, .5, .28, .3)
    glazed_front(room, 47.95, 2.5, door)
    room.party_wall(s1, 46.75, 57.5, 3.2, 'white_plain')
    corners = [room.at(u, d) for u, d in ((-room.width / 2 + .04, 46.7), (room.width / 2 - .04, 46.7), (room.width / 2 - .04, 57.45), (-room.width / 2 + .04, 57.45))]
    face(room.group, 'aisle' if not featured else 'carpet', [p + UP * .02 for p in corners], [(0, 0), (room.width / 2.4, 0), (room.width / 2.4, 4.5), (0, 4.5)])
    back_wall(room, 57.45, high, 'white_plain', f'{number:02d}', door * .9)
    for u in (-1.1, 1.1):
        beam(room.group, 'gasket', room.at(u, 48.6, high - .42), room.at(u, 56.8, high - .42), .07, .09)
        beam(room.group, 'light_bar', room.at(u, 48.7, high - .475), room.at(u, 56.7, high - .475), .05, .025)
    screen(room, -door * (room.width / 2 - .12), 50.4, 1.85, room.along * door, 1.5)
    if not featured:
        room.box('slate', -door * (room.width / 2 - .42), 55, 0, .62, 3.4, .87)
        room.box('solid_surface', -door * (room.width / 2 - .42), 55, .87, .68, 3.46, .045)
        room.box('solid_surface', 0, 53.6, .98, 1.1, 2.2, .05)
        room.box('slate', 0, 53.6, 0, .8, 1.9, .98)
        return
    loft_fit_out(room, door, high)


def loft_fit_out(room, door, high):
    """Dining table by the window, long island behind it, bar along the party wall, exposed duct and conduit overhead."""
    bar = -door
    u = bar * (room.width / 2 - .1)
    for k in range(5):
        d = 53.4 + k * .74
        chamfered(room.group, 'slate', room.at(u - bar * .3, d, .47), room.along * .58, UP * .74, room.radial * .73, .006)
        path_tube(room.group, 'chrome', [room.at(u - bar * (.6 + w), d + e, .74) for w, e in ((0, -.2), (.03, -.2), (.03, .2), (0, .2))], .007, 6)
        chamfered(room.group, 'white_plain', room.at(u - bar * .19, d, 1.98), room.along * .36, UP * .72, room.radial * .73, .006)
    chamfered(room.group, 'solid_surface', room.at(u - bar * .32, 54.88, .89), room.along * .66, UP * .045, room.radial * 3.74, .008)
    face(room.group, 'mosaic', [room.at(u - bar * .02, d, y) for d, y in ((53.03, .92), (56.73, .92), (56.73, 1.62), (53.03, 1.62))], [(0, 0), (6.2, 0), (6.2, 1.17), (0, 1.17)])
    beam(room.group, 'light_bar', room.at(u - bar * .3, 53.1, 1.6), room.at(u - bar * .3, 56.7, 1.6), .03, .02)
    path_tube(room.group, 'chrome', [room.at(u - bar * w, 55.6, y) for w, y in ((.12, .91), (.12, 1.2), (.17, 1.27), (.26, 1.24))], .012, 10)
    chamfered(room.group, 'stainless', room.at(u - bar * .34, 55.6, .912), room.along * .38, UP * .012, room.radial * .5, .004)
    room.set('@suite refrigerator', bar * (room.width / 2 - 1.3), 57.02)
    room.box('slate', .1 * door, 54.0, .1, .72, 2.1, .9)
    room.box('solid_surface', .1 * door, 54.0, 1.0, 1.0, 2.5, .06, .012)
    for t in (-.75, 0, .75):
        room.set('@suite stool', door * .85, 54.0 + t, 0, -room.along * door)
    room.box('walnut', .15 * door, 50.6, .71, 1.0, 1.9, .05, .012)
    for t in (-.7, .7):
        room.box('charcoal', .15 * door, 50.6 + t, 0, .7, .06, .71)
    for t in (-.6, 0, .6):
        for w in (-1, 1):
            room.set('@suite chair', .15 * door + w * .78, 50.6 + t, 0, -room.along * w)
    for d in (50.0, 51.2, 53.4, 54.6):
        p = room.at(.12 * door, d, 0)
        tube(room.group, 'gasket', p + UP * 1.98, p + UP * high, .005, 4, caps=False)
        tube(room.group, 'charcoal', p + UP * 1.72, p + UP * 1.98, .13, 20, .04)
        disc(room.group, 'lamp', p + UP * 1.735, UP, .1, .012, 20)
    wall = door * (room.width / 2 - .08)
    for d, wide in ((50.2, 1.1), (52.2, 1.5), (54.4, 1.1)):
        picture(room, wall, d, 1.65, -room.along * door, wide, .95)
    tube(room.group, 'galvanized', room.at(-door * .1, 48.2, high - .02), room.at(-door * .1, 57.3, high - .02), .17, 18)
    for w in (.35, .43, .51):
        tube(room.group, 'galvanized', room.at(door * w * 3, 48.2, high + .05), room.at(door * w * 3, 57.3, high + .05), .016, 6)


def loft_level():
    edges = [bearing(-39.1 + 4.6 * k, -87.0) for k in range(18)]
    low, high = edges[0], edges[-1]
    s = stations((low, high))
    ribbon(LOFT, 'concrete', s, (45.52, 26.3), (45.52, 28.45))
    ribbon(LOFT, 'concrete', s, (45.52, 28.45), (45.66, 28.45))
    ribbon(LOFT, 'concrete', s, (45.66, 28.45), (45.66, 27.7))
    ribbon(LOFT, 'aisle', s, (45.66, 27.7), (46.7, 27.7))
    ribbon(LOFT, 'concrete', s, (46.7, 27.7), (46.7, 28.3))
    ribbon(LOFT, 'interior', s, (46.7, 28.3), (57.5, 28.3))
    ribbon(LOFT, 'soffit', s, (45.52, 27.5), (62.6, 27.5))
    ribbon(LOFT, 'ceiling', s, (47.9, 31.5), (62.6, 31.5))
    ribbon(LOFT, 'white_plain', s, (47.95, 30.8), (47.95, 31.5))
    rail_run(s, 45.6, 28.45, .26, LOFT)
    Room(LOFT, edges[0], edges[1], 28.3).party_wall(edges[0], 46.75, 57.5, 3.2, 'white_plain')
    for k, (a, b) in enumerate(zip(edges, edges[1:])):
        loft(a, b, 6 + k, 1 if k % 2 == 0 else -1, 6 + k == LOFT_FEATURE)
    corridor(low, high)
    for a, b in ((316, low), (high, 551), (44, 226)):
        plain_glazing(a + .2, b - .2)


def plain_glazing(s0, s1):
    """Upper level fronts whose rooms are not documented here: continuous glass, a dark room line and even lighting."""
    s = stations((s0, s1))
    ribbon(LOFT, 'concrete', s, (45.52, 26.3), (45.52, 28.45))
    ribbon(LOFT, 'concrete', s, (45.52, 28.45), (45.66, 28.45))
    ribbon(LOFT, 'aisle', s, (45.66, 28.3), (47.9, 28.3))
    ribbon(LOFT, 'carpet', s, (47.9, 28.32), (54, 28.32))
    ribbon(LOFT, 'glass_clear', s, (47.9, 28.35), (47.9, 31.0))
    ribbon(LOFT, 'ceiling', s, (45.8, 31.02), (54, 31.02))
    ribbon(LOFT, 'slate', s, (54, 28.3), (54, 31.05))
    rail_run(s, 45.6, 28.45, .6, LOFT)
    for v in np.linspace(s0, s1, round((s1 - s0) / 2.3) + 1):
        beam(LOFT, 'door_metal', spot(v, 47.9, 28.3), spot(v, 47.9, 31.0), .06, .12)
    for v in np.arange(s0 + 1.5, s1 - 1, 3.4):
        radial, along = axes_at(v)
        chamfered(LOFT, 'light_bar', spot(v, 50.5, 30.94), along * 1.9, UP * .05, radial * .07, .006)


def corridor(low, high):
    """Loft suite corridor: patterned grey carpet, white gallery wall, dark open ceiling and staggered light lines."""
    s = stations((low, high))
    ribbon(LOFT, 'interior', s, (57.5, 28.3), (62.6, 28.3))
    near, far = 57.75, 61.6
    for a, b in zip(s, s[1:]):
        p, q = spot(a, near, 28.33), spot(b, near, 28.33)
        r, t = spot(b, far, 28.33), spot(a, far, 28.33)
        wide = np.linalg.norm(q - p) / 2.4
        face(LOFT, 'carpet', [p, q, r, t], [(a / 2.4, 0), (a / 2.4 + wide, 0), (a / 2.4 + wide, 1.6), (a / 2.4, 1.6)])
    ribbon(LOFT, 'white_plain', s, (far, 28.3), (far, 31.45))
    ribbon(LOFT, 'gasket', s, (far - .03, 28.3), (far - .03, 28.45))
    for v in np.arange(low + 2, high - 1, 2.3):
        radial, along = axes_at(v)
        k = round((v - low) / 2.3)
        chamfered(LOFT, 'light_bar', spot(v, 59.0 + .9 * (k % 3), 31.05), along * 2.0, UP * .06, radial * .07, .006)
    for v in np.arange(low + 4, high - 3, 3.1):
        radial, along = axes_at(v)
        room = Room(LOFT, v - 1, v + 1, 28.3)
        if abs(v - 420) > 4.5:
            picture(room, 0, far - .02, 1.65, -radial, 1.15 if round(v) % 2 else 1.7, 1.55)
    radial, along = axes_at(420)
    p = spot(420, far, 30.0)
    letter(SIGNS, 'day_dark', Frame(p, p + along, p + UP, -radial, p), 'LOFT SUITE LEVEL', 0, 0, .34, .014, 1.05, .03, .004)


def build():
    kits()
    norseman_level()
    field_terrace()
    loft_level()
