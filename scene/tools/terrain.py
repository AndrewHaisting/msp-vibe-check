"""Compile a constrained terrain mesh from the local OSM and 3DEP extracts."""

from pathlib import Path
import json
import numpy as np
from scipy.spatial import cKDTree
import shapely as s
import triangle

cache = Path(".overnight-viewer")
features = json.loads((cache / "features.json").read_text())
river = s.union_all(
    [
        s.Polygon(p, h).buffer(0)
        for i, t, p, h in features
        if h is not None and i in (20617924, 20617788, 21481972, 104592)
    ]
)
# The water relations leave out the apron between the horseshoe and main falls.
apron = s.Polygon(
    [
        (300, -15),
        (410, -170),
        (495, -239),
        (521, -242),
        (604, -228),
        (696, -116),
        (661, -92),
        (524, -39),
        (359, 4),
        (302, 0),
    ]
)
river = river.union(apron).intersection(s.box(-6900, -3800, 11000, 1300))


# Lock walls are separate structures. The water polygons stop at the miter
# gates at Ford and at the lower dam, leaving land across the chamber floors.
def channel(x, z, a, b, start, end, left, right):
    return s.Polygon(
        [
            (x + a * u - b * t, z + b * u + a * t)
            for u, t in [(start, left), (end, left), (end, right), (start, right)]
        ]
    )


river = river.union(channel(611.4, -153.7, 0.849, -0.529, -50, 180, 92, 113))
river = river.union(channel(1300, -666.6, 0.625, -0.781, -60, 46, -32, 51))
river = river.union(channel(1300, -666.6, 0.625, -0.781, -120, 175, 49, 72))
river = river.union(channel(9263, -126, 0.915, 0.404, -51, 199, 98, 147))
river = river.buffer(1.6, quad_segs=2).buffer(-1.6, quad_segs=2).simplify(1.15)
# Small holes under rail bridges are pier footprints, handled by the bridge.
river = s.union_all(
    [
        s.Polygon(
            a.exterior,
            [
                b
                for b in a.interiors
                if s.Polygon(b).area > 180
                and not s.Polygon(b).contains(s.Point(1714, -1016))
            ],
        )
        for a in s.get_parts(river)
        if a.area > 500
    ]
)
(cache / "pools.wkb").write_bytes(river.wkb)
land = river.buffer(1200, quad_segs=3).simplify(15).difference(river)
s.prepare(land)
points = []
edges = []
for a in s.get_parts(land):
    for ring in [a.exterior, *a.interiors]:
        p = s.get_coordinates(ring.segmentize(23))[:-1]
        ix = np.arange(len(p)) + len(points)
        edges.extend(zip(ix, np.roll(ix, -1)))
        points.extend(p)
border = np.array(points)
boundary = cKDTree(s.get_coordinates(river.segmentize(2)))
onshore = boundary.query(border)[0] < 1.8
# Sample breaking slopes more densely than the plateau.
for margin, step in [
    (4, 11),
    (14, 15),
    (31, 18),
    (52, 21),
    (78, 25),
    (110, 30),
    (152, 42),
    (205, 51),
    (285, 66),
    (395, 85),
    (542, 108),
    (730, 130),
    (945, 165),
]:
    band = river.buffer(margin, quad_segs=3).simplify(step * 0.27)
    p = s.get_coordinates(band.segmentize(step))
    p = p[s.contains_xy(land, p[:, 0], p[:, 1])]
    points.extend(p[cKDTree(points).query(p)[0] > min(margin * 0.48, step * 0.42)])
points = np.array(points)
# Avoid coincident segment endpoints in the PSLG.
points, idx, rev = np.unique(points, axis=0, return_index=True, return_inverse=True)
mesh = triangle.triangulate(dict(vertices=points, segments=rev[np.array(edges)]), "pQ")
v = mesh["vertices"]
tris = mesh["triangles"]
centers = v[tris].mean(axis=1)
tris = tris[s.contains_xy(land, centers[:, 0], centers[:, 1])]
distance = boundary.query(v)[0]
data = np.load(cache / "survey.npy")


def samples(cls):
    x, y, z, _ = data[data[:, 3] == cls].T
    return cKDTree(np.c_[x, z]), y - 244.53


ground, gy = samples(2)
canopy, cy = samples(1)
dists, neighbors = ground.query(v, 6)
height = np.median(gy[neighbors], axis=1)
# Retain a coarse measure of the canopy envelope, excluding very tall roofs.
d, ix = canopy.query(v, 16)
tops = np.percentile(np.where(d < 12, cy[ix], -50), 83, axis=1) - height
tops = np.where((tops > 2) & (tops < 30), tops, 0)
# Short deltas in scanline order for the single-page viewer.
order = np.lexsort((v[:, 1], v[:, 0], v[:, 0] // 28))
index = np.argsort(order)
tri = index[tris]
tri = np.array([np.roll(row, -row.argmin()) for row in tri])
tri = tri[np.lexsort((tri[:, 1], tri[:, 0]))]
array = (
    np.column_stack([v * 4, height * 5, np.minimum(distance, 255), tops])
    .round()
    .astype(int)[order]
)
array[index[rev[: len(border)][onshore]], 3] = 0


def pack(numbers):
    chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"
    buf = []
    for n in numbers:
        a = int(n) * 2 if n >= 0 else -int(n) * 2 - 1
        while a >= 32:
            buf.append(chars[32 + (a & 31)])
            a >>= 5
        buf.append(chars[a])
    return "".join(buf)


def delta(a):
    return np.diff(a, prepend=0)


out = dict(
    vertices=[pack(delta(row)) for row in array.T],
    faces=[
        pack(delta(tri[:, 0])),
        pack(tri[:, 1] - tri[:, 0]),
        pack(tri[:, 2] - tri[:, 0]),
    ],
)
Path("scene/river/terrain.json").write_text(
    json.dumps(out, separators=(",", ":")) + "\n"
)
print(len(v), "vertices", len(tri), "faces", len(json.dumps(out)), "bytes")
