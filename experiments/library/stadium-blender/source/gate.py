"""Legacy Gate: five pivoting leaves, their drives, and the pedestrian entrance portals below them."""
import math
import numpy as np
from survey import *
from mesh import (Frame, UP, axes, beam, block, bolt, chamfered, cuboid, curtain, extrude, face, letter, mullion, parts,
                  path_tube, place, tube, unit)
from west import BANKS, BANK_HALF, BANK_HEIGHT, POSTS, WALL, header, notch

GATE, DRIVE, DOORS, SIGNS = 'Legacy Gate', 'Gate drive', 'Pedestrian doors', 'Signage'
X, Y, Z, O = V(1, 0, 0), UP, V(0, 0, 1), V(0, 0, 0)
STATIONS = (4.9, 12.4)
LEVEL_OUT = unit(V(WALL.n[0], 0, WALL.n[2]))
PAIR, JAMB = 1.92, .264
DOOR, HEAD, GLAZED = 2.44, 2.86, 2.86


def bar(group, material, a, b, width, depth, up=UP, bevel=.012):
    d, side, top = axes(a, b, up)
    chamfered(group, material, (a + b) / 2, b - a, side * width, top * depth, bevel)


def plate(group, material, shape, origin, u, v, thickness):
    """Flat plate given by an outline in the u, v directions, centred on its thickness."""
    n = np.cross(u, v)
    extrude(group, material, shape, origin - n * thickness / 2, origin + n * thickness / 2, u, v)


def disc(group, material, center, axis, radius, thickness, sides=24):
    tube(group, material, center - axis * thickness / 2, center + axis * thickness / 2, radius, sides)


def leaf(index):
    left, right = POSTS[index] + .24, POSTS[index + 1] - .1
    center, width = BANKS[index + 1], right - left
    top = lambda u: header(u) - .08
    outline = [(left, .05), *notch(center), (right, .05), (right, top(right)), (left, top(left))]
    curtain(GATE, WALL, [WALL.at(u, v, .02) for u, v in outline], 'glass_west', width / 10, 2.55, (.07, .16), (.045, .025),
            (left, 0), 0, transom='transom', edges=False)
    out = lambda u, v, w=0: WALL.at(u, v, w)
    for u, wide in ((left + .2, .4), (right - .09, .18)):
        for v in np.arange(0, top(u), 2.55):
            end = min(v + 2.55, top(u) - .3)
            if end - v > .3:
                bar(GATE, 'portal', out(u, v + .04, .15), out(u, end - .004, .15), wide, .22, WALL.n)
        bar(GATE, 'steel', out(u, .1, -.16), out(u, top(u) - .1, -.16), .3, .3, WALL.n)
        beam(GATE, 'gasket', out(u, .05, .02), out(u, top(u), .02), wide - .03, .1, WALL.n)
    for u in (left - .02, right + .015):
        beam(GATE, 'gasket', out(u, 0, .06), out(u, header(u), .06), .045, .07, WALL.n)
        for lift in (-.02, .16):
            beam(GATE, 'railing', out(u, 0, lift), out(u, header(u), lift), .02, .03, WALL.n)
    pieces = np.linspace(left, right, 5)
    for a, b in zip(pieces, pieces[1:]):
        bar(GATE, 'portal', out(a + .004, top(a) - .16, .15), out(b - .004, top(b) - .16, .15), .3, .22, WALL.n)
    bar(GATE, 'steel', out(left, top(left) - .16, -.16), out(right, top(right) - .16, -.16), .3, .3, WALL.n)
    for a, b in ((left, center - BANK_HALF), (center + BANK_HALF, right)):
        bar(GATE, 'portal', out(a, .24, .13), out(b, .24, .13), .3, .18, WALL.n)
        bar(GATE, 'steel', out(a, .2, -.16), out(b, .2, -.16), .26, .3, WALL.n)
        beam(GATE, 'gasket', out(a, .07, .1), out(b, .07, .1), .15, .05, WALL.n)
        beam(GATE, 'gasket', out(a, .055, -.1), out(b, .055, -.1), .11, .03, WALL.n)
    bar(GATE, 'steel', out(center - BANK_HALF - .1, BANK_HEIGHT + .16, -.2), out(center + BANK_HALF + .1, BANK_HEIGHT + .16, -.2), .26, .4, WALL.n)
    bar(GATE, 'portal', out(center - BANK_HALF - .1, BANK_HEIGHT + .12, .1), out(center + BANK_HALF + .1, BANK_HEIGHT + .12, .1), .2, .16, WALL.n)
    for s in (-1, 1):
        u = center + s * (BANK_HALF + .07)
        bar(GATE, 'portal', out(u, .05, .1), out(u, BANK_HEIGHT + .1, .1), .14, .16, WALL.n)
        bar(GATE, 'steel', out(u, .05, -.2), out(u, BANK_HEIGHT + .1, -.2), .2, .3, WALL.n)
    axle = left + width * .095
    trusses(left, right, axle, top)
    shaft(axle, top(axle))
    for v in (*STATIONS, header(axle) - 4.4):
        drive(axle, POSTS[index], v)
    latch(right - .32, top(right))


def trusses(left, right, axle, top):
    """Horizontal wind trusses that carry the glass back to the pivot shaft."""
    bays = 10
    step = (right - left) / bays
    for v in (5.1, 10.2, 15.3, 20.4):
        if v > min(top(left), top(right)) - 1.5:
            continue
        front = [WALL.at(left + i * step, v, -.38) for i in range(bays + 1)]
        back = [WALL.at(left + (i + .5) * step, v, -1.3) for i in range(bays)]
        bar(GATE, 'steel', front[0], front[-1], .16, .16)
        bar(GATE, 'steel', back[0], back[-1], .14, .14)
        for i in range(bays):
            for q in (front[i], front[i + 1]):
                d = unit(back[i] - q)
                tube(GATE, 'steel', q + d * .1, back[i] - d * .09, .038, 10)
            plate(GATE, 'steel', [(-.2, -.1), (.2, -.1), (.14, .16), (-.14, .16)], back[i], WALL.u, WALL.n, .016)
            hanger = WALL.at(left + (i + .5) * step, min(v + 5.1, top(left + (i + .5) * step) - .4), -.12)
            tube(GATE, 'chrome', back[i], hanger, .012, 6)
        for i in range(1, bays):
            plate(GATE, 'steel', [(-.3, -.07), (0, -.11), (0, .11), (-.3, .07)], WALL.at(left + i * step, v, -.1), WALL.n, WALL.v, .02)
            for s in (-.05, .05):
                bolt(GATE, WALL.at(left + i * step + .01, v + s, -.24), WALL.u, .011)


def shaft(u, top):
    p = lambda v, w=0: WALL.at(u, v, w - .62)
    axis, side, n = WALL.v, WALL.u, WALL.n
    tube(GATE, 'steel', p(.95), p(top - .95), .2, 28)
    for v in np.arange(2.4, top - 1.5, 2.55):
        block(GATE, 'steel', WALL.at(u, v, -.36), side * .03, axis * .34, n * .42)
        disc(GATE, 'steel', p(v), axis, .235, .06, 28)
    for v, s in ((0, 1), (top, -1)):
        chamfered(GATE, 'railing', p(v + s * .03), side * 1.3, axis * .06, n * 1.1, .015)
        for lift, radius, thick, name in ((.12, .44, .12, 'steel'), (.24, .36, .1, 'railing'), (.32, .39, .05, 'chrome'),
                                          (.42, .36, .14, 'railing'), (.62, .29, .24, 'steel'), (.79, .33, .07, 'steel'), (.9, .24, .16, 'chrome')):
            disc(GATE, name, p(v + s * lift), axis, radius, thick, 32)
        for k in range(12):
            a = k * math.pi / 6
            ring = side * math.cos(a) + n * math.sin(a)
            bolt(GATE, p(v + s * .825) + ring * .285, axis * s, .016)
        for k in range(8):
            a = (k + .5) * math.pi / 4
            q = p(v + s * .1) + side * .56 * math.cos(a) + n * .47 * math.sin(a)
            gusset = [(0, 0), (.24, 0), (.02, .5), (0, .5)]
            radial = unit(side * math.cos(a) + n * math.sin(a))
            if k % 2 == 0:
                plate(GATE, 'railing', gusset, p(v + s * .06) + radial * .28, radial, axis * s, .022)
            bolt(GATE, q - axis * s * .04, axis * s, .024)
        tube(GATE, 'gauge', p(v + s * .24) + side * .36, p(v + s * .24) + side * .4, .012, 8)


def drive(u, post, v):
    """One pair of push-pull cylinders turning the pivot shaft against the lattice column."""
    hub = WALL.at(u, v, -.62)
    side, axis, n = WALL.u, WALL.v, WALL.n
    disc(DRIVE, 'railing', hub, axis, .31, .3, 28)
    for s in (-.17, .17):
        shape = [(-.86, -.09), (-.86, .09), (-.3, .33), (.3, .33), (.86, .09), (.86, -.09), (.3, -.33), (-.3, -.33)]
        plate(DRIVE, 'railing', shape, hub + axis * s, side, n, .05)
        for k in range(8):
            a = k * math.pi / 4
            bolt(DRIVE, hub + axis * (s + math.copysign(.025, s)) + (side * math.cos(a) + n * math.sin(a)) * .255, axis * math.copysign(1, s), .014)
    anchor = -4.7
    beam_at = lambda x, w=anchor, lift=0: WALL.at(x, v + lift, w)
    for lift in (-.2, .2):
        bar(DRIVE, 'steel', beam_at(post, anchor - .25, lift), beam_at(u + 1.15, anchor - .25, lift), .2, .14)
    bar(DRIVE, 'steel', beam_at(post, anchor + 1.9, -.2), beam_at(u + 1, anchor - .1, -.2), .14, .14)
    bar(DRIVE, 'steel', beam_at(u + 1.05, anchor - .25, -.3), beam_at(u + 1.05, anchor - .25, .3), .14, .2, n)
    lines = []
    for s in (-1, 1):
        eye, foot = hub + side * s * .74, WALL.at(u + s * .62, v, anchor)
        cylinder(eye, foot, axis)
        d = unit(eye - foot)
        for t in (.42, 1.95):
            lines.append(foot + d * t + axis * .2)
    trunk = beam_at(post + .28, anchor + .4, 0)
    for k, port in enumerate(lines):
        offset = side * (k * .055)
        valve = trunk + offset + axis * .5
        sag = (port + valve) / 2 + axis * (.42 - .05 * k)
        curve = [(1 - t) ** 2 * port + 2 * t * (1 - t) * (sag + axis * .15) + t * t * valve for t in np.linspace(0, 1, 9)]
        path_tube(DRIVE, 'gasket', [port, *curve[1:]], .016, 8)
        tube(DRIVE, 'chrome', port - axis * .04, port + axis * .05, .024, 6)
        tube(DRIVE, 'chrome', valve, valve - axis * (v + .3), .012, 8)
    chamfered(DRIVE, 'railing', trunk + side * .08 + axis * .48, side * .34, axis * .2, n * .16, .01)
    for k in range(4):
        disc(DRIVE, 'gauge', trunk + side * k * .055 + axis * .48 + n * .1, n, .018, .05, 8)
    for lift in np.arange(-v + .8, 0, 1.4):
        block(DRIVE, 'railing', trunk + side * .08 + axis * lift, side * .26, axis * .04, n * .05)


def cylinder(eye, foot, axis):
    d = unit(eye - foot)
    across = np.cross(d, axis)
    reach = np.linalg.norm(eye - foot)
    tube(DRIVE, 'steel', foot + d * .22, foot + d * 2.2, .118, 24)
    for t, radius, thick in ((.26, .145, .1), (2.16, .145, .12), (1.2, .127, .03)):
        disc(DRIVE, 'railing', foot + d * t, d, radius, thick, 24)
    disc(DRIVE, 'gauge', foot + d * 2.25, d, .085, .06, 20)
    tube(DRIVE, 'chrome', foot + d * 2.2, eye - d * .24, .058, 20)
    disc(DRIVE, 'railing', eye - d * .25, d, .075, .09, 6)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2
        ring = (across * math.cos(a) + axis * math.sin(a)) * .128
        tube(DRIVE, 'chrome', foot + d * .2 + ring, foot + d * 2.26 + ring, .01, 6)
        bolt(DRIVE, foot + d * 2.22 + ring, d, .013)
    for end, s in ((eye, -1), (foot, 1)):
        disc(DRIVE, 'railing', end, axis, .1, .22, 20)
        block(DRIVE, 'railing', end + d * s * .13, d * .22, across * .12, axis * .16)
        tube(DRIVE, 'chrome', end - axis * .25, end + axis * .25, .042, 16)
        for t in (-.24, .24):
            disc(DRIVE, 'railing', end + axis * t, axis, .06, .02, 12)
    for s in (-.16, .16):
        shape = [(-.4, -.14), (.02, -.12), (.11, 0), (.02, .12), (-.4, .14)]
        plate(DRIVE, 'railing', shape, foot + axis * s, d, across, .035)
    assert reach > 3


def latch(u, top):
    """Shoot bolts at the free edge, with floor strike and hand release."""
    for v0, v1 in ((.12, 1.35), (top - 1.5, top - .1)):
        a, b = WALL.at(u, v0, -.36), WALL.at(u, v1, -.36)
        tube(GATE, 'chrome', a, b, .028, 14)
        for t in (.25, .6, .9):
            q = a + (b - a) * t
            chamfered(GATE, 'railing', q, WALL.u * .11, WALL.v * .07, WALL.n * .1, .008)
    grip = WALL.at(u, .95, -.36)
    tube(GATE, 'railing', grip, grip - WALL.n * .17, .012, 10)
    tube(GATE, 'gasket', grip - WALL.n * .13, grip - WALL.n * .24, .02, 12)
    floor = WALL.at(u, 0, -.36)
    chamfered(GATE, 'chrome', V(floor[0], PLAZA + .008, floor[2]), WALL.u * .26, UP * .016, unit(np.cross(WALL.u, UP)) * .2, .004)


def surround():
    """Fixed head receiver over the leaves with light cover panels and a dark bracket at every mullion."""
    a, b = POSTS[0] - .4, POSTS[-1] + .5
    lift = lambda u: header(u) + .42
    edges = np.linspace(a, b, 27)
    for p, q in zip(edges, edges[1:]):
        bar(GATE, 'portal', WALL.at(p + .004, lift(p), .3), WALL.at(q - .004, lift(q), .3), .66, .26, WALL.n, .016)
        bar(GATE, 'portal', WALL.at(p + .004, lift(p) - .06, .47), WALL.at(q - .004, lift(q) - .06, .47), .2, .1, WALL.n, .01)
    beam(GATE, 'steel', WALL.at(a, lift(a), -.2), WALL.at(b, lift(b), -.2), .6, .5, WALL.n)
    beam(GATE, 'gasket', WALL.at(a, lift(a) - .4, .1), WALL.at(b, lift(b) - .4, .1), .12, .3, WALL.n)
    beam(GATE, 'transom', WALL.at(a, lift(a) + .37, .3), WALL.at(b, lift(b) + .37, .3), .06, .34, WALL.n)
    for k in range(math.ceil(a / 1.52), math.floor(b / 1.52) + 1):
        u = k * 1.52
        shape = [(0, 0), (.44, 0), (.44, .1), (.16, .62), (0, .62)]
        plate(GATE, 'transom', shape, WALL.at(u, lift(u) + .4, .06), WALL.n, WALL.v, .09)
        for v in (.12, .42):
            bolt(GATE, WALL.at(u + .045, lift(u) + .4 + v, .16), WALL.u, .012)
    for u in (POSTS[0] - .1, *POSTS[1:-1], POSTS[-1] + .24):
        wide = .4 if u in POSTS else .5
        if u in POSTS:
            beam(GATE, 'gasket', WALL.at(u + .07, 0, -.13), WALL.at(u + .07, header(u) + .1, -.13), .42, .05, WALL.n)
            bar(GATE, 'steel', WALL.at(u + .03, 0, -.5), WALL.at(u + .03, header(u) + .2, -.5), .2, .3, WALL.n)
            continue
        for v in np.arange(0, header(u), 2.55):
            end = min(v + 2.55, header(u) + .1)
            if end - v > .2:
                bar(GATE, 'portal', WALL.at(u, v + .004, .15), WALL.at(u, end - .004, .15), wide, .22, WALL.n)
        bar(GATE, 'steel', WALL.at(u, 0, -.2), WALL.at(u, header(u), -.2), wide * .8, .36, WALL.n)


def hinge(x, y, swing):
    for k in range(5):
        tube('@door pair', 'chrome', V(x, y - .057 + k * .0235, .034), V(x, y - .036 + k * .0235, .034), .0085, 12)
    for tip in (-.062, .062):
        tube('@door pair', 'chrome', V(x, y + tip, .034), V(x, y + tip * 1.08, .034), .006, 10)
    for s in (-1, 1):
        cuboid('@door pair', 'chrome', (x + s * .021, y, .0265), (.036, .114, .004))
        for dy in (-.04, 0, .04):
            disc('@door pair', 'railing', V(x + s * (.026 + .006 * (dy == 0)), y + dy, .029), Z, .0035, .003, 8)


def door_leaf(side):
    """One medium-stile entrance leaf hung on its outer edge. Side is -1 for left and 1 for right."""
    kit = '@door pair'
    outer, inner = side * (PAIR / 2 - .006), side * .005
    low, high, deep = .018, DOOR - .012, .046
    middle, width = (outer + inner) / 2, abs(outer - inner)
    stile = .098
    for x in (outer - side * stile / 2, inner + side * stile / 2):
        chamfered(kit, 'door_metal', V(x, (low + high) / 2, 0), X * stile, Y * (high - low), Z * deep, .004)
    clear = width - 2 * stile
    chamfered(kit, 'door_metal', V(middle, high - .06, 0), X * clear, Y * .12, Z * deep, .004)
    chamfered(kit, 'door_metal', V(middle, low + .127, 0), X * clear, Y * .254, Z * deep, .004)
    bottom, top = low + .254, high - .12
    face(kit, 'glass_door', [V(middle + a * clear / 2, b, 0) for a, b in ((-1, bottom), (1, bottom), (1, top), (-1, top))])
    for z in (-.0155, .0155):
        for y in (bottom + .008, top - .008):
            chamfered(kit, 'door_metal', V(middle, y, z), X * clear, Y * .016, Z * .013, .004)
            cuboid(kit, 'gasket', (middle, y + (.0095 if y < 1 else -.0095), z * .7), (clear - .03, .004, .008))
        for s in (-1, 1):
            x = middle + s * (clear / 2 - .008)
            chamfered(kit, 'door_metal', V(x, (bottom + top) / 2, z), X * .016, Y * (top - bottom - .032), Z * .013, .004)
            cuboid(kit, 'gasket', (x - s * .0095, (bottom + top) / 2, z * .7), (.004, top - bottom - .03, .008))
    cuboid(kit, 'railing', (middle, low + .13, .0245), (width - .03, .2, .0025))
    for x in np.linspace(middle - width / 2 + .04, middle + width / 2 - .04, 6):
        for y in (low + .045, low + .215):
            disc(kit, 'chrome', V(x, y, .027), Z, .004, .003, 8)
    cuboid(kit, 'gasket', (middle, .012, 0), (width, .02, .012))
    for y in (.25, 1.2, 2.16):
        hinge(outer + side * .003, y, side)
    pull(inner + side * .049, side)
    panic(outer, inner, side)
    closer(outer, side, high)


def pull(x, side):
    kit = '@door pair'
    front = lambda y, z: V(x, y, z)
    path = [front(.87, .024), front(.87, .066), front(.885, .082), front(1.375, .082), front(1.39, .066), front(1.39, .024)]
    path_tube(kit, 'chrome', path, .0127, 14)
    for y in (.87, 1.39):
        disc(kit, 'chrome', front(y, .026), Z, .024, .006, 18)
    disc(kit, 'chrome', front(1.0, .0265), Z, .019, .008, 18)
    disc(kit, 'gauge', front(1.0, .033), Z, .0135, .008, 16)
    cuboid(kit, 'gasket', (x, 1.0, .038), (.0022, .011, .003))
    chamfered(kit, 'white', V(x + side * .16, 1.2, .003), X * .13, Y * .055, Z * .002, .0005)
    letter(kit, 'gasket', Frame(O, X, Y, Z, V(x + side * .16, 1.186, 0)), 'PULL', 0, 0, .026, .01, 1.1, .001, .004)


def panic(outer, inner, side):
    kit, z = '@door pair', -.055
    a, b = outer - side * .03, inner + side * .03
    middle = (a + b) / 2
    chamfered(kit, 'stainless', V(middle, 1.02, z + .008), X * abs(a - b), Y * .062, Z * .034, .006)
    chamfered(kit, 'stainless', V(middle - side * .07, 1.02, z - .022), X * abs(a - b) * .58, Y * .048, Z * .036, .01)
    chamfered(kit, 'railing', V(b + side * .055, 1.02, z - .006), X * .15, Y * .078, Z * .06, .008)
    chamfered(kit, 'railing', V(a - side * .03, 1.02, z - .002), X * .06, Y * .07, Z * .05, .008)
    block(kit, 'chrome', V(b - side * .015, 1.02, z + .004), X * .03, Y * .03, Z * .022)
    tube(kit, 'chrome', V(b + side * .03, 1.05, z + .012), V(b + side * .03, DOOR - .05, z + .012), .006, 8)
    tube(kit, 'chrome', V(b + side * .03, .06, z + .012), V(b + side * .03, .99, z + .012), .006, 8)
    chamfered(kit, 'railing', V(b + side * .03, DOOR - .045, z + .012), X * .05, Y * .07, Z * .04, .006)


def closer(outer, side, high):
    kit = '@door pair'
    x = outer - side * .24
    chamfered(kit, 'stainless', V(x, high - .06, -.052), X * .3, Y * .062, Z * .056, .01)
    knob = V(x + side * .05, high - .02, -.052)
    disc(kit, 'railing', knob, Y, .016, .03, 12)
    elbow = V(outer - side * .46, high + .02, -.2)
    beam(kit, 'stainless', knob + Y * .02, elbow, .022, .008)
    beam(kit, 'stainless', elbow + Y * .008, V(outer - side * .14, high + .05, -.05), .018, .008)
    disc(kit, 'railing', elbow, Y, .013, .024, 12)


def door_pair():
    """Pair of doors with head transom, frame, threshold, astragal and walk-off mat, centred on its opening."""
    kit = '@door pair'
    for side in (-1, 1):
        door_leaf(side)
        x = side * (PAIR / 2 + .024)
        chamfered(kit, 'portal', V(x, HEAD / 2, -.02), X * .048, Y * HEAD, Z * .12, .005)
        cuboid(kit, 'gasket', (side * (PAIR / 2 - .005), DOOR / 2, -.032), (.012, DOOR, .012))
    cuboid(kit, 'gasket', (0, DOOR / 2, .025), (.012, DOOR - .05, .005))
    chamfered(kit, 'portal', V(0, DOOR + .03, -.02), X * PAIR, Y * .06, Z * .12, .005)
    chamfered(kit, 'portal', V(0, HEAD - .02, -.02), X * PAIR, Y * .04, Z * .12, .005)
    face(kit, 'glass_door', [V(a * PAIR / 2, b, 0) for a, b in ((-1, DOOR + .06), (1, DOOR + .06), (1, HEAD - .04), (-1, HEAD - .04))])
    for y in (DOOR + .067, HEAD - .047):
        cuboid(kit, 'gasket', (0, y, 0), (PAIR, .008, .03))
    ridge = [(-.095, 0), (-.06, .011)]
    for k in range(6):
        x = -.05 + k * .018
        ridge += [(x, .013), (x + .009, .013), (x + .009, .009), (x + .018, .009)]
    ridge += [(.06, .011), (.095, 0)]
    extrude(kit, 'stainless', ridge, V(-PAIR / 2, .001, 0), V(PAIR / 2, .001, 0), Z, Y)
    cuboid(kit, 'mat', (0, .012, -1.35), (PAIR - .04, .032, 2.1))
    for x, z, w, d in ((0, -.28, PAIR, .03), (0, -2.42, PAIR, .03), (-PAIR / 2 + .015, -1.35, .03, 2.14), (PAIR / 2 - .015, -1.35, .03, 2.14)):
        cuboid(kit, 'chrome', (x, .012, z), (w, .036, d))


def portal(group, at, x, n, pairs, front=1.1, back=.35, height=BANK_HEIGHT, side=None, label='', tone='gold_letters', size=.52):
    """Clad entrance frame around a row of door pairs. The door plane is the local origin plane."""
    clear = pairs * PAIR + (pairs - 1) * JAMB
    half = clear / 2 + JAMB / 2 + (side or .52)
    pier = half - clear / 2
    out = lambda a, b, c=0.0: at + x * a + UP * b + n * c
    deep, mid = front + back, (front - back) / 2
    for i in range(pairs):
        place('@door pair', DOORS, out((i - (pairs - 1) / 2) * (PAIR + JAMB), 0), x, UP, n)
    for i in range(1, pairs):
        u = (i - pairs / 2) * (PAIR + JAMB)
        chamfered(group, 'portal', out(u, HEAD / 2, .02), x * (JAMB - .1), UP * HEAD, n * .3, .012)
    for s in (-1, 1):
        u = s * (half - pier / 2)
        for low, high in ((0, .16), (.168, 1.45), (1.458, HEAD)):
            metal = 'stainless' if high < .2 else 'portal'
            chamfered(group, metal, out(u, (low + high) / 2, mid), x * (pier - (.012 if high < .2 else 0)), UP * (high - low), n * (deep - (.012 if high < .2 else 0)), .01)
        block(group, 'gasket', out(u, HEAD / 2, mid), x * (pier - .03), UP * HEAD, n * (deep - .03))
    count = pairs * 2
    edges = np.linspace(-half, half, count + 1)
    for a, b in zip(edges, edges[1:]):
        for low, high in ((HEAD + .012, height - .1),):
            chamfered(group, 'portal', out((a + b) / 2, (low + high) / 2, front - .03), x * (b - a - .008), UP * (high - low), n * .06, .008)
        chamfered(group, 'portal', out((a + b) / 2, HEAD + .02, (front + .1) / 2 - .02), x * (b - a - .006), UP * .03, n * (front - .1), .004)
    block(group, 'gasket', out(0, (HEAD + height) / 2, mid - .01), x * (2 * half - .02), UP * (height - HEAD - .07), n * (deep - .06))
    chamfered(group, 'portal', out(0, (HEAD + height) / 2 - .04, -back + .02), x * (2 * half - .05), UP * (height - HEAD - .1), n * .05, .008)
    chamfered(group, 'portal', out(0, HEAD + .02, -back / 2 - .04), x * (2 * half - .05), UP * .03, n * back, .004)
    for s in (-1, 1):
        chamfered(group, 'portal', out(s * (half - .01), (HEAD + height) / 2 - .04, mid), x * .03, UP * (height - HEAD - .1), n * (deep - .02), .008)
    chamfered(group, 'portal', out(0, height - .045, mid + .04), x * (2 * half + .1), UP * .08, n * (deep + .12), .012)
    chamfered(group, 'trim', out(0, height + .006, mid + .04), x * (2 * half + .04), UP * .03, n * (deep + .06), .008)
    block(group, 'gasket', out(0, height - .092, front + .05), x * (2 * half + .04), UP * .012, n * .012)
    for i in range(count):
        p = out((i + .5 - count / 2) * clear / count, HEAD + .004, front * .55)
        disc(group, 'chrome', p, UP, .075, .012, 20)
        disc(group, 'lamp', p - UP * .003, UP, .056, .014, 20)
    block(group, 'lamp', out(0, HEAD - .008, .12), x * (clear - .1), UP * .012, n * .035)
    block(group, 'lamp', out(0, HEAD - .004, -back + .12), x * (clear - .1), UP * .012, n * .05)
    fittings(group, out, half, pier, front, x, n)
    grille(group, out, clear, x, n, front)
    if label:
        frame = Frame(at, at + x, at + UP, n, out(0, 0, front))
        letter(SIGNS, tone, frame, label, 0, HEAD + (height - .1 - HEAD - size) / 2 + .02, size, .024, 1.06, .055, .035)


def fittings(group, out, half, pier, front, x, n):
    u, z = half - pier / 2, front
    chamfered(group, 'stainless', out(u, 1.02, z + .008), x * .125, UP * .125, n * .016, .004)
    chamfered(group, 'chrome', out(u, 1.02, z + .02), x * .1, UP * .1, n * .012, .004)
    frame = Frame(out(0, 0), out(1, 0), out(0, 1), n, out(u, 1.02, z + .026))
    for line, lift in (('PUSH', .018), ('TO OPEN', -.004)):
        letter(group, 'gasket', frame, line, 0, lift, .013, .008, 1.05, .001)
    chamfered(group, 'gasket', out(-u, 1.16, z + .012), x * .075, UP * .13, n * .024, .006)
    block(group, 'cove', out(-u, 1.205, z + .025), x * .03, UP * .004, n * .002)
    for s in (-1, 1):
        p = out(s * (half - pier - .6), HEAD - .004, front * .82)
        disc(group, 'portal', p, UP, .07, .03, 20)
        for k in range(4):
            a, b = k * math.pi / 8, (k + 1) * math.pi / 8
            tube(group, 'gasket', p - UP * (.012 + .052 * math.sin(a)), p - UP * (.012 + .052 * math.sin(b)), .055 * math.cos(a), 16, max(.002, .055 * math.cos(b)), caps=False)


def grille(group, out, clear, x, n, front):
    """Recessed entrance grille outside the threshold."""
    depth = 1.2
    block(group, 'gasket', out(0, .004, .14 + depth / 2), x * clear, UP * .006, n * depth)
    for z in (.14, .14 + depth):
        block(group, 'chrome', out(0, .007, z), x * (clear + .04), UP * .014, n * .025)
    for a in (-1, 1):
        block(group, 'chrome', out(a * clear / 2, .007, .14 + depth / 2), x * .025, UP * .014, n * depth)
    for z in np.arange(.19, .14 + depth - .02, .05):
        block(group, 'stainless', out(0, .009, z), x * (clear - .03), UP * .008, n * .02)


def build():
    door_pair()
    surround()
    for index in range(5):
        leaf(index)
    labels = [('LEGACY GATE', 'gold_letters'), ('', ''), ('LEGACY GATE', 'gold_letters'), ('', ''), ('LEGACY GATE', 'gold_letters'), ('', ''),
              ('U.S. BANK', 'purple_letters')]
    for center, (label, tone) in zip(BANKS, labels):
        foot = WALL.at(center, 0, .04)
        portal('Entrance portals', V(foot[0], PLAZA, foot[2]), WALL.u, LEVEL_OUT, 4, label=label, tone=tone)
