"""Find probable crowns in the survey. Run after river-map, river-scan and terrain."""

import json
from pathlib import Path

import numpy as np
import shapely as s
from rivercodec import delta, pack
from scipy.spatial import cKDTree

cache = Path(".overnight-viewer")
river = s.from_wkb((cache / "pools.wkb").read_bytes())
margin = river.buffer(315, quad_segs=2).intersection(s.box(-6110, -3000, 10090, 1220))
s.prepare(margin)
features = json.loads((cache / "features.json").read_text())
edge = cKDTree(s.get_coordinates(river.segmentize(2)))
water = river.buffer(0.85, quad_segs=2)
s.prepare(water)


def obstructions():
    # Keep the crowns clear of the lock chambers, parks' trails,
    # building footprints, road centre lines and elevated decks.
    for _, t, p, holes in features:
        if len(p) < 2 or holes is not None:
            continue
        h = t.get("highway")
        road = h and h not in ("steps", "corridor", "proposed", "construction")
        outline = t.get("building") or t.get("man_made") == "bridge"
        if not (
            road
            or outline
            or t.get("railway") in ("rail", "light_rail")
            or t.get("waterway") in ("dam", "weir", "lock_gate")
        ):
            continue
        if not -6800 < p[0][0] < 10700 or not -3600 < p[0][1] < 1800:
            continue
        if outline and len(p) > 3:
            area = s.Polygon(p)
            if s.intersects(margin, area):
                yield area.buffer(4.2 if t.get("building") else 7.3, quad_segs=1)
            continue
        line = s.LineString(p)
        if not s.intersects(margin, line):
            continue
        w = 2.9
        if h in ("motorway", "trunk", "primary"):
            w = 7.4
        elif h in ("footway", "cycleway", "path", "track"):
            w = 1.29
        elif h and h not in ("service", "living_street"):
            w = 4.41
        if t.get("bridge") or t.get("waterway"):
            w += 4.8
        yield line.buffer(w, quad_segs=1)


def rounded(values):
    return np.floor(values + 0.5).astype(np.int32)


# Grid the highest few returns and compare against class 2 ground.
# The survey's class 1 is unclassified. A tall flat roof isn't a tree.
scan = np.load(cache / "survey.npy")
x, y, z, c = scan.T
k = (c == 1) & s.contains_xy(margin, x, z)
M = scan[k, :3]
X, Y, Z = M.T
step = 4
key = rounded(X / step) * 4096 + rounded(Z / step)
order = np.lexsort((-Y, key))
keys, first, sizes = np.unique(key[order], return_index=True, return_counts=True)
P = M[order[first]]
G = scan[c == 2, :3]
d, idx = cKDTree(G[:, [0, 2]]).query(P[:, [0, 2]], 6)
soil = np.median(G[idx, 1], axis=1)
rough = cKDTree(np.c_[X, Z])
ds, ix = rough.query(P[:, [0, 2]], 11)
peak = P[:, 1]
relief = peak - soil
shore = edge.query(P[:, [0, 2]])[0]
valid = (
    (relief > 2.39) & (relief < 32) & (d[:, 3] < 16) & (ds[:, 6] < 6.51) & (sizes >= 1)
)
valid &= (ds[:, 2] < 4.6) & ((peak - np.min(Y[ix], axis=1)) > 1.27)
valid &= np.max(Y[ix[:, 1:]], axis=1) > peak - 4
valid &= ~s.contains_xy(water, P[:, 0], P[:, 2])
valid &= (shore < 215) | ((shore < 305) & (relief > 10))
valid &= (shore < 95) | (relief > 4)
at = np.where(valid)[0]
# Keep the existing branch model in the opening and reject bridge and dam returns.
print("unclassified cells", len(P), "rough", len(at), flush=True)
blockers = s.STRtree(
    list(obstructions())
    + [
        s.box(-347, -87, 242, 306),
        s.Polygon(
            [(280, 65), (489, 4), (703, -98), (832, -228), (639, -392), (320, -117)]
        ),
        s.box(1247, -752, 1328, -582),
        s.Polygon([(9300, -394), (9442, -328), (9281, 71), (9114, 45)]),
    ]
)
hit = blockers.query(s.points(P[at, 0], P[at, 2]), predicate="intersects")[0]
valid[at[hit]] = False
at = np.where(valid)[0]
print("outside clearances", len(at), flush=True)

# Keep prominent crowns first with variable-radius nonmaximum suppression.
# Sample more sparsely behind the first 100 m of forest.
place = P[at][:, [0, 2]]
rng = np.random.default_rng(97017)
H = relief[at]
width = (
    (2.7 + 0.194 * H)
    * rng.uniform(0.90, 1.26, len(at))
    * (1 + np.clip(shore[at] / 167 - 0.41, 0, 1.31))
)
taken = np.zeros(len(at), dtype=bool)
tree = cKDTree(place)
chosen = []
for i in np.argsort(-H, kind="stable"):
    if taken[i]:
        continue
    chosen.append(i)
    taken[tree.query_ball_point(place[i], width[i])] = True
keep = at[chosen]
x, y, z = P[keep].T
h = relief[keep]
bank = shore[keep]
print(
    "crowns",
    len(keep),
    "within 20m",
    int((bank < 20).sum()),
    "below 5m",
    int((h < 5).sum()),
    "median",
    np.round(np.median(h), 2),
)

# Open sunlight at the top and core of each crown. Test the canopy
# along a rising southern ray in the scene's afternoon light.
tops = np.full((4280, 1450), -1e3, dtype=np.float32)
I = rounded(P[:, 0] / 4) + 1600
J = rounded(P[:, 2] / 4) + 880
okay = (I > 0) & (I < 4275) & (J > 0) & (J < 1448)
tops[I[okay], J[okay]] = peak[okay]
light = np.zeros(len(x))
for d in [4, 8, 12, 16, 21, 26, 32, 40, 51, 65]:
    i = rounded((x - 0.494 * d) / 4) + 1600
    j = rounded((z + 0.87 * d) / 4) + 880
    shade = (
        np.maximum.reduce([tops[i, j], tops[i + 1, j], tops[i, j - 1]]) - y - 0.477 * d
    )
    light = np.maximum(light, np.clip(0.46 + shade / np.maximum(h * 0.75, 4), 0, 1))
# Metre heights, three bits of solar exposure and a flag near the bank.
attributes = np.column_stack(
    [
        rounded(x * 2),
        rounded(z * 2),
        rounded(h),
        rounded(7 * (1 - light)) + (bank < 29) * 8,
    ]
)
order = np.lexsort((x, z, rounded(x / 64)))
np.save(cache / "wood.npy", np.c_[x, z, h, bank, light])
out = [pack(delta(row)) for row in attributes[order].T]
Path("scene/river/wood.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
