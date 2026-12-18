"""Fit the three water levels and a terrain TIN to the river study.

All distances in scene metres. Use the same shore vertices on land and
water. Extend fitted faces under the original, much denser bank profile.
"""
import json
from pathlib import Path
import sys

import numpy as np
from scipy.spatial import cKDTree, Delaunay
import shapely as shp
from shapely.ops import polygonize, unary_union

WATER = 244.53
BOUND = 3840
CREST = np.array([577.6, -208.])
FALL = np.array([.8493, -.5279])


def shorelines(folder):
    parts = {}
    for rid, members in json.loads((folder / "river.json").read_text()):
        def faces(role):
            return unary_union(list(polygonize([p for _, kind, p in members if kind == role])))
        parts[rid] = faces("outer").difference(faces("inner"))
    boundary = shp.box(-BOUND, -BOUND, BOUND, BOUND)
    pool, tail, lower = [parts[rid].intersection(boundary).simplify(.55)
                          for rid in (20617924, 20617788, 21481972)]

    # Fold the upper pool under bank.js, whose fine profile follows the
    # laser returns more closely than the island polygon at the sign.
    pool = pool.union(shp.Polygon([(-345,26),(-310,27),(-220,30),(-144,22),(-83,17),
                                   (-42,7),(-10,-3),(45,-8),(100,-15),(154,-39),
                                   (197,-63),(230,-83),(230,55),(-345,65)]))

    # The dry cartographic gap downstream of the horseshoe weir contains
    # the smaller pool above the chute. Tie its limits to the three ways.
    index = {i: p for i, _, p in json.loads((folder / "ways.json").read_text())
             if i in (39943955, 163772545, 1388389017)}
    dam, chord, lip = (index[k] for k in (39943955, 163772545, 1388389017))
    ledge = shp.Polygon(dam[2:7] + chord[::-1][1:-1])
    apron = shp.Polygon(dam[:3] + chord[1:] + dam[7:] +
                        [(554,-283), (571,-243)] + lip[::-1])
    chute = shp.Polygon(lip + [(605.1,-223.9), (676.6,-116.6)])
    return [pool, tail, lower, ledge, apron.difference(pool), chute]


def samples(shapes):
    # Sample every bend, and add rows inland to catch embankments.
    points = []
    for p in shapes:
        for inset in [0, 7, 21]:
            line = p if not inset else p.buffer(inset, quad_segs=2).simplify(inset/3)
            points.append(shp.get_coordinates(shp.segmentize(line, 9+inset)))
    s = np.linspace(-BOUND, BOUND, 97)
    for sign in (1,-1):
        points.append(np.stack([s, 0*s+BOUND*sign], axis=1))
        points.append(points[-1][:,::-1])
    for z in (257, 261, 272):
        points.append(np.array([[x, z] for x in range(46, 94, 4)]))
    xz = np.vstack(points)
    return np.unique(np.clip(np.round(xz*4), -BOUND*4, BOUND*4), axis=0)/4


def levels(folder, xz):
    cloud = np.load(folder/"city.npy", mmap_mode="r")
    ground = cloud[cloud[:,3] == 2]
    tree = cKDTree(ground[:,(0,2)])
    _, idx = tree.query(xz, k=9)
    y = np.median(ground[idx,1], axis=1) - WATER
    x, z = xz.T
    # The west wall and walkway slab are already modeled with a known grade.
    plan = json.loads((Path(__file__).parents[2]/"plan.json").read_text())
    u, v = np.asarray(plan["west"]).T
    setback = z - np.interp(x, u, v)
    walk = (x > u[0]) & (x < u[-1]) & (setback > -1) & (setback < 10)
    y[walk] = 3.05 + setback[walk] * .017
    # The two sides of the Hennepin abutment are only metres apart.
    # A bare-earth interpolation across them carries through the deck.
    approach = (x >= 46) & (x <= 93)
    y[approach & (z > 237) & (z <= 257)] = 4.3
    y[approach & (z >= 261) & (z <= 275)] = 10.2
    # Join the tangent-plane survey to the sphere at the outer edge.
    r = np.linalg.norm(xz - [13.2,141], axis=1)
    t = np.clip((np.max(abs(xz), axis=1)-2780)/(BOUND-2780), 0., 1.)
    t = t*t*(3-2*t)
    return y*(1-t) - t*r*r/(2*6371008.8)


def terrain(folder, water):
    marks = samples(water)
    steps = np.arange(-124, 125)
    axis = np.round((5.5*steps + .00162*steps**3)*4)/4
    x, z = np.meshgrid(axis, axis)
    grid = np.stack((x.ravel(), z.ravel()), axis=1)
    # The fit criterion grows with distance to the one flight column.
    radius = np.linalg.norm(grid - [13.2,141], axis=1)
    pool = unary_union(water)
    shp.prepare(pool)
    sel = (~shp.contains_xy(pool, *grid.T)) & (cKDTree(marks).query(grid)[0] > 2)
    xz = np.vstack((marks, grid[sel]))
    y = levels(folder, xz)
    tolerance = .26 + radius[sel]*.00048
    selected = np.arange(len(xz)) < len(marks)
    selected[len(marks):] = ((np.indices(x.shape) % 4).sum(axis=0).ravel()[sel] == 0)
    for threshold in (1.55, 1., 1.):
        tri = Delaunay(xz[selected])
        missing = np.flatnonzero(~selected)
        face = tri.find_simplex(xz[missing])
        basis = tri.transform[face]
        uv = np.einsum('nij,nj->ni', basis[:,:2], xz[missing]-basis[:,2])
        weights = np.column_stack((uv, 1-uv.sum(axis=1)))
        interp = (weights*y[selected][tri.simplices[face]]).sum(axis=1)
        error = abs(interp-y[missing])
        selected[missing[error > threshold*tolerance[missing-len(marks)]]] = True
    xz, y = xz[selected], y[selected]
    faces = Delaunay(xz).simplices[:, ::-1]
    centers = xz[faces].mean(axis=1)
    kind = np.zeros(len(faces), dtype='i4')
    for k, shape in enumerate(water):
        kind[shp.contains_xy(shape, *centers.T)] = k+1
    print("Triangle counts", np.bincount(kind), flush=True)
    return xz, y, faces, kind

def assemble(xz, y, faces, kind):
    # Height differences within the main pool are small compared with the
    # uncertainty at its shore. Give the reflecting section a single plane.
    x, z = xz.T
    drop = np.clip((xz-CREST) @ FALL / 32., 0, 1)
    rim = np.clip((np.maximum(abs(x),abs(z))-2780)/(BOUND-2780), 0., 1.)
    rim = rim*rim*(3-2*rim)
    curve = -((x-13.2)**2+(z-141)**2)/(2*6371008.8)
    levels = [0., -15.8, -21., -1.43, -2.48, -2.48-13.32*drop]
    heights = [y]+[np.round(((1-rim)*v + rim*curve)*10)/10 for v in levels]

    # Resolve each shoreline to a pair of edges. River triangles can share
    # a horizontal edge with land or the pool above them. Connect mismatched
    # heights without opening cracks under the retaining wall or the falls.
    edges = {}
    for k, (i, j, l) in zip(kind, faces):
        if not k:
            continue
        for a, b in ((i,j), (j,l), (l,i)):
            if edges.get((b,a)) == k:
                del edges[b,a]
            else:
                edges[a,b] = k
    # Most natural banks roll down to the water. Retain the vertical
    # profile of the riverwalk and steeper lock walls.
    for (a,b), k in edges.items():
        if (b,a) in edges:
            continue
        for idx in (a,b):
            if not ((-410 < x[idx] < 475 and z[idx] > 67) or
                    (x[idx] > 490 and x[idx] < 1440 and z[idx] < 0)):
                y[idx] = heights[k][idx] + .12
    vertices = []
    index = {}
    buffers = [[],[],[]]

    def vertex(i, k):
        key = (int(i), int(k))
        if key not in index:
            index[key] = len(vertices)
            vertices.append((x[i], heights[k][i], z[i]))
        return index[key]

    for k, face in zip(kind, faces):
        buf = 0 if not k else 1 if k == 1 else 2
        buffers[buf].append(tuple(vertex(i,k) for i in face))
    for (i,j), k in edges.items():
        other = edges.get((j,i), 0)
        if other and other < k:
            continue
        a,b,c,d = vertex(i,k),vertex(j,k),vertex(j,other),vertex(i,other)
        buffers[0].extend(((a,c,b), (a,d,c)))
    # Keep neighbours close in the byte stream so the index and coordinate
    # differences are small even after duplicating waterline vertices.
    vertices = np.array(vertices)
    x, y, z = vertices.T
    order = np.lexsort((y, x, z, np.floor(x/72), np.floor(z/72)))
    inverse = np.argsort(order)
    return vertices[order], [inverse[buf] for buf in buffers]


# Byte format shared with terrain.js. Quarter metres horizontally and
# tenths vertically. Store small signed differences as zigzag varints.
def pack(vertices, buffers, output):
    data = bytearray()

    def write(i):
        i = int(i)
        i = i*2 if i >= 0 else -2*i-1
        while i >= 128:
            data.append(128|(i&127))
            i >>= 7
        data.append(i)

    if len(vertices) > 65535:
        raise ValueError("Mesh exceeds 16-bit index range")
    write(len(vertices))
    for axis in np.round(vertices*[4,10,4]).astype('i4').T:
        for diff in np.diff(axis, prepend=0):
            write(diff)
    for buf in buffers:
        write(len(buf))
        last = 0
        faces = np.array(buf)
        start = faces.argmin(axis=1)[:,None]
        ordered = np.take_along_axis(faces, (start+np.arange(3))%3, axis=1)
        for a,b,c in sorted(map(tuple,ordered)):
            write(a-last)
            write(b-a)
            write(c-a)
            last = a
    output.write_bytes(data)
    print(len(vertices), "vertices,", len(data), "bytes")


if __name__ == "__main__":
    folder = Path(sys.argv[1])
    survey = terrain(folder, shorelines(folder))
    pack(*assemble(*survey), Path(sys.argv[2]))
