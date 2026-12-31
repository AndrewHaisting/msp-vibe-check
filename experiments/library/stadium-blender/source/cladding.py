"""Interlocking 1 ft x 10 ft zinc panels laid in stretcher courses over each wall facet."""
import math
import numpy as np
from mathutils.geometry import tessellate_polygon
from mesh import Frame, part, slab, surface
from survey import PLAZA

COURSE, LENGTH = .3048, 3.048
LAP, GAP = .014, .007
random = np.random.default_rng(1016)


def clip(polygon, axis, limit, keep_above):
    """Clip a flat polygon against one axis-aligned line."""
    result = []
    sign = 1 if keep_above else -1
    for p, q in zip(polygon, polygon[1:] + polygon[:1]):
        a, b = sign * (p[axis] - limit), sign * (q[axis] - limit)
        if a >= 0:
            result.append(p)
        if (a > 0 > b) or (a < 0 < b):
            t = a / (a - b)
            result.append((p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t))
    return result


def convex(flat):
    """Return the polygon itself when convex, otherwise triangles that cover it."""
    turns = [(q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0]) for p, q, r in zip(flat, flat[1:] + flat[:1], flat[2:] + flat[:2])]
    if min(turns) > -1e-3 or max(turns) < 1e-3:
        return [flat]
    return [[flat[i] for i in t] for t in tessellate_polygon([[(*p, 0) for p in flat]])]


def panels(group, points, outward, material='zinc'):
    frame = Frame(*points[:3], outward)
    frame.o = frame.o + frame.v * (PLAZA - frame.o[1]) / frame.v[1]
    pieces = convex([frame.flat(p) for p in points])
    corners = [p for piece in pieces for p in piece]
    low, high = min(p[1] for p in corners), max(p[1] for p in corners)
    sheet = part(group, material)
    for row in range(math.floor(low / COURSE), math.ceil(high / COURSE)):
        v = row * COURSE
        bands = [clip(clip(piece, 1, v, True), 1, v + COURSE - .002, False) for piece in pieces]
        bands = [band for band in bands if len(band) > 2]
        if not bands:
            continue
        shift = (row * .382 % 1) * LENGTH
        left, right = min(p[0] for band in bands for p in band), max(p[0] for band in bands for p in band)
        for k in range(math.floor((left - shift) / LENGTH), math.ceil((right - shift) / LENGTH)):
            u = shift + k * LENGTH
            pose = random.normal(0, .0013), random.normal(0, .0011), *random.random(2)
            for band in bands:
                shape = clip(clip(band, 0, u + GAP / 2, True), 0, u + LENGTH - GAP / 2, False)
                if len(shape) > 2 and area(shape) > .0008:
                    press(sheet, frame, shape, u, v, pose)


def area(shape):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(shape, shape[1:] + shape[:1]))) / 2


def press(sheet, frame, shape, u, v, pose):
    """One pressed sheet: tucked at the head, proud at the drip, with slight hand-laid variation."""
    tilt, swing, du, dv = pose
    depth = lambda p: LAP * (1 - (p[1] - v) / COURSE) + swing * (p[0] - u - LENGTH / 2) + tilt + .003
    if sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(shape, shape[1:] + shape[:1])) < 0:
        shape = shape[::-1]
    points = [frame.at(p[0], p[1], depth(p)) for p in shape]
    uvs = [((p[0] - u) / 6.1 + du, (p[1] - v) / 6.1 + dv) for p in shape]
    sheet.add(points, [list(range(len(points)))], uvs)
    drip = [p for p in shape if p[1] < v + .001]
    if len(drip) >= 2:
        a, b = min(drip), max(drip)
        if b[0] - a[0] > .03:
            ring = [frame.at(*b, depth(b)), frame.at(*a, depth(a)), frame.at(*a, -.05), frame.at(*b, -.05)]
            sheet.add(ring, [[0, 1, 2, 3]], [(du, dv)] * 4)


def clad(group, points, outward, thickness=.5):
    """Panels over a sub-wall plate; the plate also gives openings a real reveal."""
    n = Frame(*points[:3], outward).n
    slab(group, 'subwall', [p - n * .06 for p in points], thickness, outward, 'subwall')
    surface(group, 'liner', [[p - n * (thickness + .4) for p in points]], -n)
    panels(group, points, outward)
