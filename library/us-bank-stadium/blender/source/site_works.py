"""Plaza, approaches, landscape, pedestrian hardware, sculpture and wall-mounted names."""
import math
import numpy as np
from survey import *
from mesh import Frame, UP, beam, block, cuboid, face, letter, part, path_tube, slab, surface, tube, unit
from envelope import threshold
from gate import portal
from west import bank_sign, railing

SITE, HARDWARE, ART, SIGNS = 'Site and plaza', 'Plaza hardware', 'Plaza art', 'Signage'
EDGE = [(-206, -112), (-206, 118), (-128, 132), (-46, 132), (-36, 119), (-39.6, 110.4), (-102.2, 90.8), (-126.2, -17.7), (-120, -30),
        (-84, -110), (-96, -124), (-150, -122)]


def ground():
    outer = [(-222, -146), (172, -146), (186, -132), (186, 132), (172, 146), (-222, 146), (-236, 132), (-236, -132)]
    building = [(p[0], p[2]) for p in (B1, NB1, NB2, NEB)] + [(134.6, -13.8), (134.6, 21.4)]
    building += [(p[0], p[2]) for p in (SEB2, SEB1, SB, BS)] + [(-39.6, 109.8), (-101.5, 90.3), (-125, -17.7)]
    level = lambda points, y: [V(x, y, z) for x, z in points]
    surface(SITE, 'asphalt', [level(outer, GRADE - .15), level(building, GRADE - .15)])
    beds(level)
    base = level(outer, -1.2)
    surface(SITE, 'asphalt', [base], -UP)
    for a, b in zip(outer, outer[1:] + outer[:1]):
        face(SITE, 'asphalt', [V(a[0], -1.2, a[1]), V(b[0], -1.2, b[1]), V(b[0], GRADE - .15, b[1]), V(a[0], GRADE - .15, a[1])])
    surface(SITE, 'paving', [level(EDGE, PLAZA)])
    for a, b in zip(EDGE, EDGE[1:] + EDGE[:1]):
        face(SITE, 'concrete', [V(a[0], GRADE - .3, a[1]), V(b[0], GRADE - .3, b[1]), V(b[0], PLAZA, b[1]), V(a[0], PLAZA, a[1])])
    for a, b in zip(EDGE[:5], EDGE[1:6]):
        p, q = V(a[0], PLAZA, a[1]), V(b[0], PLAZA, b[1])
        if a not in (EDGE[0], EDGE[3]):
            beam(SITE, 'concrete', p + UP * .22, q + UP * .22, .5, .45)
            railing(HARDWARE, p + UP * .44, q + UP * .44, .95, 2)
    open_edges = [((-206, -112), (-206, -20.4)), ((-206, 40.4), (-206, 118)), (EDGE[9], EDGE[10]), (EDGE[10], EDGE[11]), (EDGE[11], EDGE[0])]
    for a, b in open_edges:
        p, q = V(a[0], PLAZA, a[1]), V(b[0], PLAZA, b[1])
        beam(SITE, 'concrete', p + UP * .22, q + UP * .22, .5, .45)
        railing(HARDWARE, p + UP * .44, q + UP * .44, .95, 2)
    west_stair()
    walks = [[(-82, -114.5), (30, -111.5), (91, -96), (132, -67), (150, -60), (150, -72), (96, -108), (32, -124), (-90, -126)],
             [(-36, 119), (-33, 113), (69, 103), (100, 100), (124, 53), (150, 40), (150, 60), (112, 115), (70, 119), (-36, 128)],
             [(134, -30), (134, 38), (170, 46), (170, -38)]]
    for i, walk in enumerate(walks):
        surface(SITE, 'paving', [level(walk, GRADE + .03 + i * .015)])
    for walk in walks[:2]:
        for a, b in zip(walk, walk[1:]):
            beam(SITE, 'concrete', V(a[0], GRADE, a[1]), V(b[0], GRADE, b[1]), .35, .3)
    plinth()
    streets()


def west_stair():
    """Broad arrival stair from the west walk, with cheek walls, warning strips and lit rail posts."""
    low, high = -20.0, 40.0
    flight(V(-206, PLAZA, (low + high) / 2), V(-1, 0, 0), V(0, 0, 1), high - low, PLAZA - GRADE)
    for z in (low - .4, high):
        slab(SITE, 'concrete', [V(-205.7, GRADE - .3, z), V(-216.9, GRADE - .3, z), V(-216.9, GRADE + .5, z), V(-205.7, PLAZA + .44, z)], .4, V(0, 0, -1))
    slab(SITE, 'paving', [V(-216.4, GRADE + .02, low - 2), V(-222, GRADE + .02, low - 2), V(-222, GRADE + .02, high + 2), V(-216.4, GRADE + .02, high + 2)], .3, UP, 'concrete')
    for x, y in ((-205.2, PLAZA + .006), (-216.9, GRADE + .026)):
        slab(SITE, 'nosing', [V(x - .3, y, low + .1), V(x + .3, y, low + .1), V(x + .3, y, high - .1), V(x - .3, y, high - .1)], .02, UP)
    steps = round((PLAZA - GRADE) / .16)
    for k in np.linspace(-.5, .5, 11):
        z = (low + high) / 2 + k * (high - low - .3)
        for i in range(3, steps, 6):
            tread = V(-206 - (i + .5) * .36, PLAZA - i * (PLAZA - GRADE) / steps, z)
            tube(HARDWARE, 'charcoal', tread, tread + UP * .5, .045, 14)
            tube(HARDWARE, 'lamp', tread + UP * .5, tread + UP * .56, .046, 14)
            tube(HARDWARE, 'charcoal', tread + UP * .56, tread + UP * .59, .05, 14)


def streets():
    """Lane markings and kerbs on the bounding streets."""
    y = GRADE - .143
    for a, b in ((V(-96, y, 137), V(160, y, 137)), (V(178, y, -112), V(178, y, 112))):
        length = np.linalg.norm(b - a)
        d = (b - a) / length
        side = np.cross(UP, d)
        for t in np.arange(0, length - 3, 9.15):
            face(SITE, 'paint', [a + d * (t + p) + side * q for p, q in ((0, -.06), (3.05, -.06), (3.05, .06), (0, .06))])
        for s in (-1, 1):
            face(SITE, 'paint', [a + d * p + side * (s * 3.9 + q) for p, q in ((0, -.06), (length, -.06), (length, .06), (0, .06))])
    for k in range(9):
        z = 131.6 + k * 1.25
        face(SITE, 'paint', [V(x, y, w) for x, w in ((-8, z), (-8, z + .6), (-4.6, z + .6), (-4.6, z))])


def beds(level):
    for bed in ([(-90, -126), (32, -124), (96, -108), (150, -72), (160, -90), (106, -132), (-90, -138)],
                [(138, -58), (170, -58), (170, -40), (138, -31)], [(138, 39.5), (170, 47.5), (170, 62), (151, 62), (151, 39)],
                [(-222, -104), (-207, -104), (-207, -23), (-222, -23)], [(-222, 43), (-207, 43), (-207, 116), (-222, 116)]):
        surface(SITE, 'lawn', [level(bed, GRADE + .12)])
        for a, b in zip(bed, bed[1:] + bed[:1]):
            beam(SITE, 'concrete', V(a[0], GRADE, a[1]), V(b[0], GRADE, b[1]), .3, .4)


def gaps(a, b, half=5.0):
    """Split a base course where an entrance crosses it."""
    doors = [x for x, z in ((22, 1), (50, 1), (-4, -1), (20, -1)) if z * a[2] > 0 and min(a[0], b[0]) < x < max(a[0], b[0])]
    marks = [a[0]] + [e for x in sorted(doors, reverse=a[0] > b[0]) for e in ((x - half, x + half) if a[0] < b[0] else (x + half, x - half))] + [b[0]]
    at = lambda x: lerp(a, b, (x - a[0]) / (b[0] - a[0])) if doors else None
    return [(at(p), at(q)) for p, q in zip(marks[::2], marks[1::2])] if doors else [(a, b)]


def plinth():
    for a, b in ((NEB, EGN_B), (SEB2, EGS_B), (BS, SW_LOW)):
        outward = V(1, 0, 0) if a is not BS else V(0, 0, 1)
        slab(SITE, 'concrete', [a - UP * .6, b, V(b[0], GRADE - .6, b[2])], .6, outward)
    line = [B1, NB1, NB2, NEB, V(135, GRADE, -13.8)]
    line2 = [V(135, GRADE, 21.4), SEB2, SEB1, SB, BS, SW_LOW]
    for path in (line, line2):
        for a, b in zip(path, path[1:]):
            for p, q in gaps(V(a[0], GRADE + .12, a[2]), V(b[0], GRADE + .12, b[2])):
                beam(SITE, 'concrete', p, q, .8, .55)


def flight(origin, run, width_axis, width, drop, group=SITE):
    """Broad stair descending along run, with nosings and rails."""
    steps = round(drop / .16)
    d, side = unit(run), unit(width_axis)
    for i in range(steps):
        height = drop - i * drop / steps
        block(group, 'concrete', origin + d * (i + .5) * .36 + UP * (height / 2 - drop), d * .36, UP * height, side * width)
        block(group, 'gasket', origin + d * ((i + 1) * .36 - .03) + UP * (height - drop + .003), d * .05, UP * .01, side * (width - .1))
    end = origin + d * steps * .36 - UP * drop
    for k in np.linspace(-.5, .5, max(2, int(width / 6) + 1)):
        offset = side * k * (width - .3)
        railing(HARDWARE, origin + offset, end + offset, .95, 1.4)


def gates():
    slab(SITE, 'paving', [V(129.6, PLAZA, -13.8), V(129.6, PLAZA, 21.4), V(143, PLAZA, 21.4), V(143, PLAZA, -13.8)], 4.8, UP, 'concrete')
    flight(V(143, PLAZA, 3.8), V(1, 0, 0), V(0, 0, 1), 24, PLAZA - GRADE)
    for z0, z1 in ((-32, -13.8), (21.4, 38)):
        for k in range(4):
            x, y = 137.5 + k * 5, GRADE + 3.4 - k * .95
            cuboid(SITE, 'concrete', (x, (y + GRADE) / 2, (z0 + z1) / 2), (.4, y - GRADE + .3, z1 - z0))
            cuboid(SITE, 'lawn', (x + 2.4, y / 2 + GRADE / 2 - .5, (z0 + z1) / 2), (4.5, y - GRADE - .3, z1 - z0 - .4))
    entrance(V(131.3, PLAZA, 4), V(1, 0, 0), 5, 'TICKETMASTER GATE', back=1.2)
    for plane, outward, spots in ((SOUTH, V(0, 0, 1), ((22, '3M GATE'), (50, ''))), (NORTH, V(0, 0, -1), ((-4, 'ECOLAB GATE'), (20, '')))):
        n = Frame(*plane, outward).n
        level = V(n[0], 0, n[2])
        for x, name in spots:
            p = threshold(plane, outward, x)
            entrance(p, level, 4, name)
            slab(SITE, 'paving', [p + UP * -.002 + unit(np.cross(UP, level)) * s * 5.2 + unit(level) * w for s, w in ((-1, -1), (1, -1), (1, 2.4), (-1, 2.4))], .2, UP, 'concrete')
    entrance(V(-133.9, PLAZA, -39.2), V(-1, 0, .42), 2, 'CFMOTO GATE')
    flight(V(-41, PLAZA, 125.5), V(.793, 0, .61), V(-.61, 0, .793), 15, PLAZA - GRADE)


def entrance(p, outward, pairs, label, depth=1.1, back=.7):
    n = unit(V(outward[0], 0, outward[2]))
    portal('Entrance portals', p, np.cross(UP, n), n, pairs, depth, back, label=label, tone='day_dark', size=.46)


def names():
    bank_sign(SIGNS, Frame(*SOUTH, V(0, 0, 1), S1T).at, 12.65, -7.4, .2545, stacked=False)
    bank_sign(SIGNS, Frame(EGS_T, SEB2, S3T, V(1, 0, 0), EGS_T).at, -23.5, -14.9, .185, stacked=True, lift=.3)
    bank_sign(SIGNS, Frame(*NORTH, V(0, 0, -1), N1T).at, -24.6, -9.8, .21, stacked=False)


def build():
    ground()
    gates()
    names()
