"""Faceted zinc walls, recessed glass wedges, clerestory, snow gutter and catchment."""
import numpy as np
from cladding import clad, panels
from survey import *
from mesh import Frame, beam, block, chamfered, crossings, curtain, face, slab, surface, tube, unit, UP

WALL = 'Zinc envelope'
GLASS = 'Side glazing'
WEDGE, EAST_DEPTH = 1.3, 4.0
WEST, NORTHWARD, EASTWARD, SOUTHWARD = V(-1, 0, 0), V(0, 0, -1), V(1, 0, 0), V(0, 0, 1)
NORTHWEST = V(-.6, 0, -.8)

LIP = [TIP, N1, N2, N3, EAST, S3, S2, S1, SW]
WALL_TOP = [P, N1T, N2T, NET, V(126, 69.5, -2.6), S3T, S2T, S1T, SW]
DROP = [10, 4.8, 4.6, 4.6, 3.7, 4.6, 4.6, 4.6, .9]
GUTTER = [.8, 3.2, 3.2, 3.2, 3.2, 3.2, 3.2, 3.2, .8]


def zinc(points, outward, thickness=.5):
    clad(WALL, points, outward, thickness)


def folds(*lines):
    for a, b in lines:
        beam(WALL, 'trim', a, b, .16, .16)


def threshold(plane, outward, x):
    """Centre of a street-level entrance set into a leaning wall."""
    n = Frame(*plane, outward).n
    return solve('z', plane, x=x, y=GRADE + .045) - V(n[0], 0, n[2]) * 1.2


def notched(flat, centers, half, height=3.8):
    """Cut door openings into the lowest edge of a glazed polygon."""
    count = len(flat)
    base = min(range(count), key=lambda i: flat[i][1] + flat[(i + 1) % count][1])
    a, b = flat[base], flat[(base + 1) % count]
    on = lambda u: a[1] + (b[1] - a[1]) * (u - a[0]) / (b[0] - a[0])
    way = 1 if b[0] > a[0] else -1
    cuts = []
    for c in sorted(centers, reverse=way < 0):
        u0, u1 = c - way * half, c + way * half
        cuts += [(u0, on(u0)), (u0, on(u0) + height), (u1, on(u1) + height), (u1, on(u1))]
    return flat[:base + 1] + cuts + flat[base + 1:]


def recessed(points, depth, outward, du=1.5, dv=2.4, material='glass_side', reveals=None, doors=(), half=4.92):
    """Glaze an opening set back in the wall, with sheet-clad jambs and head."""
    n = Frame(*points[:3], outward).n
    inner = [p - n * depth for p in points]
    middle = sum(points) / len(points) - n * depth / 2
    for i, p in enumerate(points):
        j = (i + 1) % len(points)
        ring = [p, inner[i], inner[j], points[j]]
        if max(p[1], points[j][1]) < 18:
            continue
        panels(WALL, ring, middle - sum(ring) / 4, (reveals or {}).get(i, 'zinc'))
        facing = middle - sum(ring) / 4
        backing = Frame(*ring[:3], facing).n * .07
        slab(WALL, 'subwall', [q - backing for q in ring], .3 if depth > .6 else .05, facing)
        beam(GLASS, 'trim', inner[i], inner[j], .22, .16, n)
    frame = Frame(*inner[:3], outward)
    if doors:
        inner = [frame.at(*p) for p in notched([frame.flat(p) for p in inner], [frame.flat(p)[0] for p in doors], half)]
    curtain(GLASS, frame, inner, material, du, dv, (.06, .13), (.045, .04), heavy=3, transom='transom')


def mitres(path):
    flat = [V(p[0], 0, p[2]) for p in path]
    sides = [unit(np.cross(b - a, UP)) for a, b in zip(flat, flat[1:])]
    sides = [s if s @ (a + b) > 0 else -s for s, a, b in zip(sides, flat, flat[1:])]
    result = [sides[0]]
    for a, b in zip(sides, sides[1:]):
        m = unit(a + b)
        result.append(m / (m @ a))
    return result + [sides[-1]]


def lip_sections():
    sections = []
    for p, m, drop, gutter in zip(LIP, mitres(LIP), DROP, GUTTER):
        inner = p - m * gutter
        roof = on_roof(inner[0], inner[2])
        sections.append([roof, V(inner[0], p[1] - 1.1, inner[2]), p - m * .5 - UP * 1.1, p + UP * .45,
                         p + m * .3 + UP * .45, p - m * .2 * drop - UP * drop, p - m * (gutter + 1.1) - UP * drop])
    nose = at_height(FOOT, TIP, TIP[1] - DROP[0])
    sections[0][5], sections[0][6] = nose, nose + V(3, 0, 1.5)
    return sections


def edges():
    sections = lip_sections()
    names = ['membrane', 'membrane', 'membrane', 'trim', 'zinc', 'soffit']
    for a, b in zip(sections, sections[1:]):
        for k, name in enumerate(names):
            for tri in ((a[k], a[k + 1], b[k + 1]), (a[k], b[k + 1], b[k])):
                face(WALL, name, tri)
        beam(WALL, 'portal', a[4] + UP * .1, b[4] + UP * .1, .34, .2)
    sills = [V(s[6][0], t[1] - 1, s[6][2]) for s, t in zip(sections, WALL_TOP)]
    sills[0] = P + V(2.6, -.4, 1.2)
    for i in range(len(LIP) - 1):
        a, b, c, d = sections[i][6], sections[i + 1][6], sills[i + 1], sills[i]
        outward = mitres(LIP)[i]
        for tri in ((a, b, c), (a, c, d)):
            curtain(GLASS, Frame(*tri, outward), tri, 'glass_side', 1.5, 1.9, (.07, .12), (.05, .06), edges=False)
        for p, q in ((a, b), (d, c)):
            beam(GLASS, 'mullion', p, q, .2, .2)
        catchment(sections[i], sections[i + 1], d, c, WALL_TOP[i], WALL_TOP[i + 1])


def catchment(sa, sb, sill_a, sill_b, top_a, top_b):
    down = UP * 1.0
    for tri in ((sill_a, sill_b, top_b - down), (sill_a, top_b - down, top_a - down)):
        face(WALL, 'membrane', tri)
    face(WALL, 'soffit', [top_a, top_b, top_b - down, top_a - down])
    count = max(2, int(np.linalg.norm(top_b - top_a) / 5.2))
    for i in range(1, count):
        t = i / count
        wall, lip, sill = lerp(top_a, top_b, t), lerp(sa[5], sb[5], t), lerp(sill_a, sill_b, t)
        if lip[1] - wall[1] < 11:
            tube(WALL, 'steel', wall - UP * .5, lip + UP * .3, .1, 8)
            beam(WALL, 'steel', wall - UP * .8, sill + UP * .1, .14, .3)


def louvre(plane, outward, x, y, width, height=4.2, known='x'):
    axis = 'z' if known == 'x' else 'x'
    p = solve(axis, plane, **{known: x, 'y': y})
    frame = Frame(*plane, outward, p)
    block(WALL, 'gasket', frame.at(0, 0, .03), frame.u * width, frame.v * height, frame.n * .06)
    for v in np.arange(-height / 2 + .18, height / 2, .3):
        beam(WALL, 'trim', frame.at(-width / 2, v, .1), frame.at(width / 2, v, .1), .16, .05, frame.n + frame.v)
    for u in np.arange(-width / 2, width / 2 + .1, width / max(1, round(width / 2))):
        beam(WALL, 'trim', frame.at(u, -height / 2, .1), frame.at(u, height / 2, .1), .1, .18, frame.n)


def on_walls(facets, outward, known, value, y):
    index, axis = ('x', 'z') if known == 'x' else ('z', 'x')
    column = 'xyz'.index(index)
    for facet in facets:
        spans = crossings([(p[column], p[1]) for p in facet], 0, value + 1e-6)
        if any(low <= y <= high for low, high in spans):
            return solve(axis, facet[:3], **{known: value, 'y': y}), Frame(*facet[:3], outward).n
    return None


def stripe(facets, outward, known, *path, height=.95, recess=None):
    """Wrap a band across several facets, stepping back to the glass plane where a facet is a recessed wedge."""
    values = np.linspace(path[0][0], path[-1][0], 1601)
    runs, last = [], None
    for value in values:
        found = None
        for index, facet in enumerate(facets):
            hit = on_walls([facet], outward, known, value, np.interp(value, *zip(*path)))
            if hit:
                found = index, hit[0] - hit[1] * (recess or {}).get(index, 0), hit[1]
                break
        if not found or found[0] != last:
            runs.append([])
        last = found[0] if found else None
        if found:
            runs[-1].append(found[1:])
    for run in runs:
        if len(run) < 2:
            continue
        (a, n), (b, _) = run[0], run[-1]
        d = b - a
        length = np.linalg.norm(d)
        a, b = a - d / length * .1, b + d / length * .1
        pieces = max(1, round(length / 3.048))
        across = unit(np.cross(n, d))
        for k in range(pieces):
            p, q = lerp(a, b, k / pieces), lerp(a, b, (k + 1) / pieces)
            chamfered(WALL, 'stripe', (p + q) / 2 + n * .09, (q - p) * (1 - .012 / np.linalg.norm(q - p)), across * height, n * .18, .012)
        beam(WALL, 'gasket', a + n * .06, b + n * .06, height - .04, .1, n)


def build():
    north_east, east_north = (N2T, NB2, NEB), (NET, NEB, EGN_B)
    east_south, south_east = (EGS_T, EGS_B, SEB2), (S3T, SEB2, SEB1)
    zinc([P, N1T, B1], NORTHWEST)
    zinc([N1T, N2T, N_APEX, B1], NORTHWARD)
    zinc([N2T, N_APEX, NB1, NB2], V(.1, 0, -1))
    zinc([N2T, NB2, NEB], V(.4, 0, -1))
    zinc([N2T, NEB, NET], V(.4, 0, -1))
    zinc([NET, NEB, EGN_B], EASTWARD)
    zinc([NET, EGN_B, EGN_T], EASTWARD)
    zinc([EGS_T, EGS_B, SEB2], EASTWARD)
    zinc([EGS_T, SEB2, S3T], EASTWARD)
    zinc([S3T, SEB2, SEB1], V(1, 0, .6))
    zinc([S3T, SEB1, SB, S_APEX], SOUTHWARD)
    zinc([S1T, S2T, S3T, S_APEX, BS], SOUTHWARD)
    zinc([SW, S1T, BS], V(-.2, 0, 1))
    folds((N1T, B1), (N2T, NB1), (N2T, NB2), (N2T, NEB), (NET, NEB), (P, B1), (B1, N_APEX), (N_APEX, NB1),
          (EGN_T, EGN_B), (EGS_T, EGS_B), (S3T, SEB2), (S3T, SEB1), (S1T, BS), (BS, S_APEX), (S_APEX, SB), (SW, BS))
    for a, b in zip(WALL_TOP, WALL_TOP[1:]):
        beam(WALL, 'trim', a, b, .7, .22)
    recessed([B1, N_APEX, NB1], WEDGE, NORTHWARD, doors=[threshold(NORTH, NORTHWARD, x) for x in (-4, 20)])
    recessed([BS, S_APEX, SB], WEDGE, SOUTHWARD, reveals={1: 'copper'}, doors=[threshold(SOUTH, SOUTHWARD, x) for x in (22, 50)])
    recessed([EGN_T, EGN_B, EGS_B, EGS_T], EAST_DEPTH, EASTWARD, reveals={2: 'copper'}, doors=[V(131, PLAZA, 4)], half=6.0)
    recessed([SW, SW_BASE, SW_LOW], .35, SOUTHWARD, du=1.52, dv=2.55)
    edges()
    accents(north_east, east_north, east_south, south_east)


def accents(north_east, east_north, east_south, south_east):
    stripe([[N1T, N2T, N_APEX, B1], [B1, N_APEX, NB1], [N2T, N_APEX, NB1, NB2], [N2T, NB2, NEB], [N2T, NEB, NET]],
           NORTHWARD, 'x', (-79, 12.6), (76, 30.2), (122.3, 33.4), recess={1: WEDGE})
    stripe([[NET, NEB, EGN_B], [NET, EGN_B, EGN_T]], EASTWARD, 'z', (-67.2, 33.3), (-8, 27.3))
    stripe([[EGS_T, EGS_B, SEB2], [EGS_T, SEB2, S3T], [S3T, SEB2, SEB1]], EASTWARD, 'z', (12.6, 34), (92.5, 29.9))
    stripe([[S1T, S2T, S3T, S_APEX, BS], [BS, S_APEX, SB], [S3T, SEB1, SB, S_APEX]], SOUTHWARD, 'x', (-28, 12.8), (106.2, 29.9), recess={1: WEDGE})
    beam(WALL, 'stripe', V(130.1, 27.4, -12.4), V(130.1, 22.9, 17.6), .3, .95)
    for x, y, w in ((-24.6, 38.4, 5), (-36.4, 38.4, 4.5), (-52, 25, 5.4), (22, 38.5, 1.6)):
        louvre(NORTH, NORTHWARD, x, y, w)
    for x, y, w in ((-80, 38.9, 4.4), (-85.5, 38.9, 4.2), (-83, 29.8, 5), (-92, 29.8, 4)):
        louvre((P, N1T, B1), NORTHWEST, x, y, w)
    for x, y, w in ((95.6, 37.7, 4), (88.8, 37.7, 4), (107, 22.9, 8), (96.4, 22.9, 8)):
        louvre(north_east, V(.4, 0, -1), x, y, w)
    for z, y, w in ((-35.2, 40, 5), (-44.7, 40, 5)):
        louvre(east_north, EASTWARD, z, y, w, known='z')
    for z, y, w in ((34.7, 39.5, 5), (24, 39.5, 5)):
        louvre(east_south, EASTWARD, z, y, w, known='z')
    for x, y, w in ((-47.2, 40.3, 4.3), (-40.4, 40.1, 4.6), (-58.9, 40.6, 4.5), (-31.4, 25.8, 7.9)):
        louvre((SW, S1T, BS), V(-.2, 0, 1), x, y, w)
    for x, y, w in ((-15.4, 26, 12), (-.3, 25.9, 6.2), (-14.1, 39.8, 3.2), (-2.9, 39.7, 4.6), (4, 39.6, 4.5), (16.1, 39.6, 4.1)):
        louvre(SOUTH, SOUTHWARD, x, y, w)
