"""Compile a constrained terrain mesh from the local OSM and 3DEP extracts."""

import json
from pathlib import Path

import numpy as np
import shapely as s
import triangle
from upland import blend, city_survey, envelope, refine
from rivercodec import delta, pack
from shoulders import grade_paths
from scipy.spatial import cKDTree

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
extent = river.buffer(1200, quad_segs=3).simplify(15).union(s.box(-3840, -3840, 3840, 3840))
land = extent.difference(river)
s.prepare(land)
points = []
edges = []
for a in s.get_parts(land):
    for ring in [a.exterior, *a.interiors]:
        p = s.get_coordinates(ring.segmentize(80 if ring == a.exterior and a.area > 1e7 else 23))[:-1]
        ix = np.arange(len(p)) + len(points)
        edges.extend(zip(ix, np.roll(ix, -1)))
        points.extend(p)
border = np.array(points)
boundary = cKDTree(s.get_coordinates(river.segmentize(2)))
onshore = boundary.query(border)[0] < 1.8
# Sample both sides of named beaches and mapped cliff lines. Where the
# terrain is steep, interpolating one broad slope between shore and rim
# would erase the ledge. Keep the original edge as a hard constraint.
cliffs, sand = [], []
zone = river.buffer(121, quad_segs=1)
for _, tag, path, holes in features:
    if holes is not None or len(path) < 2:
        continue
    kind = tag.get("natural")
    if kind not in ("beach", "sand", "cliff") or not zone.intersects(
        s.LineString(path)
    ):
        continue
    if kind == "cliff":
        cliffs.append(s.LineString(path).simplify(1.7))
    elif len(path) > 3 and path[0] == path[-1]:
        sand.append(s.Polygon(path).buffer(0))
# The cut just east of the Ford powerhouse.
cliffs.append(s.LineString([(9257, -304), (9314, -268), (9369, -231), (9449, -208)]))
print("mapped cliff lines", len(cliffs) - 1, "sand polygons", len(sand))
cliff = s.union_all(cliffs)
beach = s.union_all(sand)
for shape, step, clearance in [
    (cliff.buffer(1.55, quad_segs=1, join_style="bevel"), 6.8, 1.55),
    (beach, 7, 1.95),
]:
    p = s.get_coordinates(shape.boundary.segmentize(step))
    p = p[s.contains_xy(land, p[:, 0], p[:, 1])]
    points.extend(p[cKDTree(points).query(p)[0] > clearance])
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
# Keep the two rails in their cut. Longer triangles otherwise bridge
# the trench below the Nicollet Street overpass.
shoulders = np.array(
    [
        (-246.02 + 0.979 * u - 0.204 * t, 42.2 + 0.204 * u + 0.979 * t)
        for u in (-14, -6, 6, 14)
        for a, b in ((-452, -371), (-304, -9), (160, 264))
        for t in np.linspace(a, b, 1 + int((b - a) / 9))
    ]
)
p = shoulders[s.contains_xy(land, shoulders[:, 0], shoulders[:, 1])]
points.extend(p[cKDTree(points).query(p)[0] > 1.3])
levels = city_survey(cache / "flight" / "city.npy")
points = refine(np.asarray(points), land, boundary, levels)
points, bench = grade_paths(points, land, boundary, features)
# Avoid coincident segment endpoints in the PSLG.
points, idx, rev = np.unique(points, axis=0, return_index=True, return_inverse=True)
mesh = triangle.triangulate(
    {"vertices": points, "segments": rev[np.array(edges)]}, "pQ"
)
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
dists, neighbors = ground.query(v, 6)
height = blend(v, np.median(gy[neighbors], axis=1), levels, distance)
height = bench(v, height, distance)
# Avoid pulling distant high ground into the exposed bar below Ford.
# The sampled ground cloud stops at the old waterline in this area.
x, z = v.T
down = 0.915 * (x - 9263) + 0.404 * (z + 126)
across = -0.404 * (x - 9263) + 0.915 * (z + 126)
bar = (down > 79) & (down < 404) & (across > -86) & (across < 79)
height[bar] = (
    -30.53
    + np.minimum(distance[bar] * 0.094, 0.92)
    + 0.14 * np.cos(x[bar] * 0.132 + z[bar] * 0.068)
)
stone = s.contains_xy(cliff.buffer(3.6, quad_segs=1), x, z)
dune = s.contains_xy(beach.buffer(2.6, quad_segs=1), x, z)
print("bar", bar.sum(), "sand", dune.sum(), "ledge", stone.sum())
material = np.select([bar, dune, stone], [3, 1, 2])
# Short deltas in scanline order for the single-page viewer.
order = np.lexsort((v[:, 1], v[:, 0], v[:, 0] // 28))
index = np.argsort(order)
tri = index[tris]
tri = np.array([np.roll(row, -row.argmin()) for row in tri])
tri = tri[np.lexsort((tri[:, 1], tri[:, 0]))]
array = (
    np.column_stack([v * 4, height * 5, np.minimum(distance, 1400), material])
    .round()
    .astype(int)[order]
)
array[index[rev[: len(border)][onshore]], 3] = 0


out = {
    "envelope": envelope(river),
    "vertices": [pack(delta(row)) for row in array.T],
    "faces": [
        pack(delta(tri[:, 0])),
        pack(tri[:, 1] - tri[:, 0]),
        pack(tri[:, 2] - tri[:, 0]),
    ],
}
Path("scene/river/terrain.json").write_text(
    json.dumps(out, separators=(",", ":")) + "\n"
)
print(len(v), "vertices", len(tri), "faces", len(json.dumps(out)), "bytes")
