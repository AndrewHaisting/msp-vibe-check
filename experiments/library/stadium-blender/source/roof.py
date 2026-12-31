"""Membrane deck, ETFE cushions, extrusions and the exposed steel frame."""
import numpy as np
from survey import *
from mesh import beam, block, chamfered, crossings, face, girder, lattice, part, place, surface, tube, unit, UP
from envelope import lip_sections
from wordmark import LETTERS, REVERSED, SHIELD, rings

ROOF, FILM, STEEL = 'Roof deck', 'ETFE roof', 'Roof steelwork'
OUTLINE = [(p[0], p[2]) for p in (TIP, N1, N2, N3, EAST, S3, S2, S1, SW, W1)]


def lifted(x, z, lift=0):
    return on_roof(x, z) + UP * lift


def decks():
    rim = [s[0] for s in lip_sections()]
    nose, tail = ridge(-165.4), ridge(118.6)
    north = [nose, *rim[1:4], tail]
    south = [nose, tail, *rim[5:8], on_roof(-97.6, 90), on_roof(-118.8, -5), on_roof(-160, -29)]
    hole = [on_roof(*p) for p in ETFE]
    drop = UP * .55
    lettered_deck(north)
    surface(ROOF, 'membrane', [south, hole])
    surface(ROOF, 'acoustic', [[p - drop for p in north]], -UP)
    surface(ROOF, 'acoustic', [[p - drop for p in south], [p - drop for p in hole]], -UP)
    for p, q in zip(hole, hole[1:] + hole[:1]):
        beam(ROOF, 'portal', p + UP * .12, q + UP * .12, .55, .62)
        face(ROOF, 'soffit', [p, q, q - drop, p - drop])
    beam(ROOF, 'portal', nose + UP * .12, tail + UP * .12, .9, .22)
    for x in np.arange(-160, 118, 3.9):
        base = ridge(x)
        tube(ROOF, 'railing', base, base + UP * 1.05, .05, 6)
    for a, b in ((-160, -20), (-20, 116)):
        tube(ROOF, 'railing', ridge(a) + UP, ridge(b) + UP, .02, 5)
    for x, z in ((-150, -31), (-52, -103), (66, -93), (108, -67), (118, -4), (106, 78), (-9, 99), (-96, 88), (-108, 42), (30, -13)):
        tube(ROOF, 'railing', lifted(x, z), lifted(x, z, 8.5), .11, 8, .03)
    for x in np.linspace(-45, 66, 12):
        z = np.interp(x, (-53, 70.6), (-106, -95.6)) + 5
        place('@roof fan', ROOF, lifted(x, z), V(1, -.11, 0), V(.1115, 1, -.28241))
    roof_fan()
    west_edge()
    walkway()


def lettered_deck(outline):
    """North membrane with the wordmark inlaid flush: each colour fills its own cut-out."""
    along = unit(TIP - EAST)
    normal = unit(np.cross(N1 - EAST, N3 - EAST))
    normal = normal if normal[1] > 0 else -normal
    rise = np.cross(normal, along)
    rise = rise if rise @ (N2 - EAST) < 0 else -rise
    laid = lambda path: [[EAST + along * (x + .39) + rise * (y - 26 + .0073 * (x - 80)) for x, y in ring] for ring in rings(path)]
    shield, reversed_letters = laid(SHIELD), [laid(path)[0] for path in REVERSED.values()]
    letters = [laid(path) for path in LETTERS.values()]
    surface(ROOF, 'membrane', [outline, *shield, *(glyph[0] for glyph in letters)])
    surface(ROOF, 'wordmark', [*shield, *reversed_letters])
    for glyph in letters:
        surface(ROOF, 'wordmark', glyph)
    for ring in [*reversed_letters, *(counter for glyph in letters for counter in glyph[1:])]:
        surface(ROOF, 'membrane', [ring])


def roof_fan():
    kit = '@roof fan'
    X, Y, Z = V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)
    chamfered(kit, 'membrane', Y * .14, X * 1.7, Y * .3, Z * 1.5, .03)
    chamfered(kit, 'portal', Y * .5, X * 1.46, Y * .44, Z * 1.26, .02)
    for k in range(6):
        for s in (-1, 1):
            block(kit, 'gasket', Y * (.33 + k * .065) + Z * s * .632, X * 1.3, Y * .022, Z * .012)
            block(kit, 'gasket', Y * (.33 + k * .065) + X * s * .732, X * .012, Y * .022, Z * 1.1)
    tube(kit, 'stainless', Y * .72, Y * .84, .5, 28)
    tube(kit, 'stainless', Y * .84, Y * .95, .62, 28, .3)


def walkway():
    """Service path of walk pads beside the ridge and seam-mounted safety anchors."""
    for x in np.arange(-150, 112, 1.6):
        z = ridge_z(x) - 2.4
        block(ROOF, 'deck', lifted(x, z, .03), V(1.45, -.16, 0), UP * .04, V(0, .25, .9))
    for x in np.arange(-40, 70, 9):
        for reach in (7, 38, 52):
            p = lifted(x, ridge_z(x) - reach)
            if inside(x, ridge_z(x) - reach - 6):
                tube(ROOF, 'stainless', p, p + UP * .05, .16, 14)
                tube(ROOF, 'stainless', p, p + UP * .32, .025, 8)
                tube(ROOF, 'gauge', p + UP * .32, p + UP * .37, .05, 10)


def west_edge():
    for a, b in ((TIP, W1), (W1, SW)):
        d = unit(b - a)
        inward = unit(np.cross(d, UP))
        inward = inward if inward[0] > 0 else -inward
        beam(ROOF, 'portal', a + UP * .2, b + UP * .2, .5, .9)
        beam(ROOF, 'portal', a + inward * 3.4 + UP * .25, b + inward * 3.4 + UP * .25, .25, .5)
        for i in range(1, int(np.linalg.norm(b - a) / 4.2)):
            p = a + d * i * 4.2 + UP * .55
            beam(ROOF, 'stainless', p - inward * .1 + UP * .55, p + inward * .9, .16, .3)
            beam(ROOF, 'stainless', p + inward * .9, p + inward * 3.4 + UP * .1, .16, .22)


def cushions():
    upper = lambda a: next(iter(crossings(SHEARED, 0, a)), None)
    starts = np.linspace(SHEARED[0][0], SHEARED[1][0], 59)
    for a0, a1 in zip(starts, starts[1:]):
        values = np.linspace(a0 + .16, a1 - .16, 7)
        spans = [upper(a) for a in values]
        if any(s is None for s in spans):
            continue
        rows, points = 13, []
        for i in range(rows):
            for j, (a, (low, high)) in enumerate(zip(values, spans)):
                z = low + .25 + (high - low - .5) * i / (rows - 1)
                rise = .52 * (1 - (j / 3 - 1) ** 2) * min(1, 2.2 * min(i, rows - 1 - i) / 2) + .1
                points.append(lifted(a + SEAM_LEAN * z, z, rise))
        faces = [[i * 7 + j, (i + 1) * 7 + j, (i + 1) * 7 + j + 1, i * 7 + j + 1] for i in range(rows - 1) for j in range(6)]
        part(FILM, 'etfe').add(points, faces)
    for a in starts[1:-1]:
        low, high = upper(a)
        for z in np.arange(low + 3, high - 2, 6):
            p = lifted(a + SEAM_LEAN * z, z, .29)
            tube(FILM, 'stainless', p, p + UP * .03, .05, 6)
        ends = [lifted(a + SEAM_LEAN * z, z, .1) for z in (low, high)]
        beam(FILM, 'portal', *ends, .24, .34)
        for z in np.arange(low + 8, high - 4, 9.5):
            p = lifted(a + SEAM_LEAN * z, z, -.6)
            beam(FILM, 'steel', p, p + UP * .6, .12, .12)


SHEARED = [(x - SEAM_LEAN * z, z) for x, z in ETFE]


def inside(x, z):
    return any(a < z < b for a, b in crossings(OUTLINE, 0, x))


def spine():
    count = 40
    xs = np.linspace(-156, 116, count + 1)
    depth = np.interp(xs, (-156, -95, 40, 116), (4.5, 13, 13, 8))
    lines = {}
    for side in (-1, 1):
        lines[side] = ([V(x, roof_height(x, ridge_z(x)) - 2.1, ridge_z(x) + side * 3.2) for x in xs],
                       [V(x, roof_height(x, ridge_z(x)) - 2.1 - d, ridge_z(x) + side * 2) for x, d in zip(xs, depth)])
    for side, (tops, lows) in lines.items():
        for i in range(count):
            girder(STEEL, 'steel', tops[i], tops[i + 1], .8, .8)
            girder(STEEL, 'steel', lows[i], lows[i + 1], .8, .9)
            beam(STEEL, 'steel', *((tops[i], lows[i + 1]) if i % 2 else (lows[i], tops[i + 1])), .5, .5)
            if i % 2 == 0:
                beam(STEEL, 'steel', tops[i], lows[i], .36, .36)
    for i in range(count):
        a, b = ((lines[-1][1][j] + lines[1][1][j]) / 2 - UP * .6 for j in (i, i + 1))
        beam(STEEL, 'lamp', a, b, .34, .1)
    for i in range(0, count, 2):
        for k in (0, 1):
            beam(STEEL, 'steel', lines[-1][k][i], lines[1][k][i], .34, .34)
            beam(STEEL, 'steel', lines[-1][k][i], lines[1][k][i + 2], .22, .22)


def ridge_masts():
    """The leaning box trusses that carry each end of the ridge, solved from two 2021 and 2017 interior photographs."""
    for foot, head in ((V(-116.9, 18.7, -26.3), V(-68, 75.6, -22.3)), (V(115.1, 18.7, -4), V(75.5, 64.8, -8.6))):
        axis = unit(head - foot)
        side = unit(np.cross(axis, UP))
        rise = np.cross(side, axis)
        panels = 18
        nodes = []
        for i in range(panels + 1):
            t = i / panels
            wide, deep = np.interp(t, (0, .12, .5, 1), (.45, 1.5, 2.1, 2.3)), np.interp(t, (0, .12, .5, 1), (.45, 1.1, 1.9, 2.4))
            nodes.append([lerp(foot, head, t) + side * a * wide + rise * b * deep for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        for i, (here, there) in enumerate(zip(nodes, nodes[1:])):
            for k in range(4):
                n = (k + 1) % 4
                beam(STEEL, 'steel', here[k], there[k], .5, .5)
                beam(STEEL, 'steel', *((here[k], there[n]) if (i + k) % 2 else (here[n], there[k])), .24, .24)
                beam(STEEL, 'steel', there[k], there[n], .24, .24)
        chamfered(STEEL, 'concrete', V(foot[0], 17.55, foot[2]), V(2.6, 0, 0), UP * 1.9, V(0, 0, 2.6), .06)
        chamfered(STEEL, 'steel', V(foot[0], 18.6, foot[2]), V(1.7, 0, 0), UP * .24, V(0, 0, 1.7), .02)


def queen_posts():
    for side, starts in ((1, (-86, -50, -14, 22, 58, 92)), (-1, (-88, -50, -10, 30, 70))):
        for x0 in starts:
            lean = SEAM_LEAN if side > 0 else -.12
            reach = next(r for r in np.arange(130, 10, -.5) if inside(x0 + lean * r, ridge_z(x0) + side * r)) - 3.6
            z0 = ridge_z(x0) + side * 3.4
            along = lambda t, drop: lifted(x0 + lean * reach * t, z0 + side * (reach - 3.4) * t, -drop)
            lattice(STEEL, 'steel', (along(0, 2.2), along(1, 2.2)), (along(0, 6), along(1, 5)), 16, .55, .3)
            ties = [along(0, 6), along(.33, 11.5), along(.67, 11), along(1, 5)]
            for a, b in zip(ties, ties[1:]):
                beam(STEEL, 'uplight', a - UP * .22, b - UP * .22, .16, .06)
                for offset in (-.25, .25):
                    tube(STEEL, 'steel', a + V(offset, 0, 0), b + V(offset, 0, 0), .13, 8)
            for t, foot in ((.33, ties[1]), (.67, ties[2])):
                tube(STEEL, 'steel', along(t, 5.6), foot, .28, 10)
                block(STEEL, 'steel', foot, V(.9, 0, 0), UP * .6, V(0, 0, .9))


def secondaries():
    for side in (-1, 1):
        for offset in np.arange(9.5, 104, 9.5):
            xs = [x for x in np.arange(-164, 121, 1) if inside(x, ridge_z(x) + side * (offset + 3)) and inside(x, ridge_z(x) + side * offset)]
            if len(xs) < 20:
                continue
            a, b = xs[0] + 3, xs[-1] - 3
            ends = lambda drop: tuple(lifted(x, ridge_z(x) + side * offset, -drop) for x in (a, b))
            lattice(STEEL, 'steel', ends(1.25), ends(3.1), max(4, int((b - a) / 3.4)), .3, .16, posts=False)


def rim():
    points = [on_roof(x * .955 - 1, z * .955) for x, z in OUTLINE]
    for a, b in zip(points, points[1:] + points[:1]):
        count = max(3, int(np.linalg.norm(b - a) / 4))
        lattice(STEEL, 'steel', (a - UP * 2, b - UP * 2), (a - UP * 5.4, b - UP * 5.4), count, .5, .28)


def build():
    decks()
    cushions()
    spine()
    ridge_masts()
    queen_posts()
    secondaries()
    rim()
