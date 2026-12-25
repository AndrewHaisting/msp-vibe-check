"""Cut a shelf under both river itineraries before triangulating the land."""
from pathlib import Path
import json

import numpy as np
import shapely as s
from scipy.spatial import cKDTree


def grade_paths(points, land, boundary, features):
    data = json.loads(Path("scene/trails/network.json").read_text())
    lines = []
    shelves = []
    cuts = []
    for bank in ("west", "east"):
        for section in data[bank]:
            p = np.array(section["nodes"])[:, [1, 3, 2]]
            if "bridge" in section:
                # Pin the landing, leave the crossing open underneath.
                p = p[[0, -1]]
                lines.append(np.c_[p, np.full(2, section["width"] * .5)])
                # Leave room for the short span north of Franklin.
                if section["way"] == 183938402:
                    u = np.linspace(0, 1, 15)[:, None]
                    deck = (1-u) * p[0] + u * p[-1]
                    cuts.append(np.c_[deck, np.minimum(u, 1-u).ravel() * 4])
                    shelves.append(deck[:, :2])
                    shelves.append(deck[:, :2] + [1, 2])
                    shelves.append(deck[:, :2] - [1, 2])
                continue
            t = np.r_[0, np.cumsum(np.hypot(*np.diff(p[:, :2], axis=0).T))]
            if t[-1] < .1:
                continue

            def sample(step):
                v = np.linspace(0, t[-1], int(np.ceil(t[-1] / step)) + 1)
                return np.column_stack([np.interp(v, t, q) for q in p.T])

            width = section["width"] * .5
            guide = sample(1.3)
            lines.append(np.c_[guide, np.full(len(guide), width)])
            # At the inside of a steep bend a long Delaunay edge can
            # cut back into the shelf. Use shorter chords in the gorge.
            q = sample(5 if bank == "west" and 2100 < p[0,0] < 5700 else 12)[:, :2]
            tangent = np.gradient(q, axis=0)
            right = tangent[:, ::-1] * [-1, 1]
            right /= np.maximum(np.linalg.norm(right, axis=1, keepdims=True), 1e-6)
            for sign in [-1, 1]:
                shelves.append(q + sign * right * (width + 1.25))

    # At Ole Olson the walk and cycleway share a short underpass
    # and separate just past the abutment. Bench both into the slope.
    centre = np.vstack(lines)
    trail = cKDTree(centre[:, :2])
    for k, _, path, holes in features:
        if k not in (1380329989, 1420613698) or holes is not None:
            continue
        q = s.get_coordinates(s.segmentize(s.LineString(path), 1.2))
        d, i = trail.query(q)
        y = centre[i, 2] - np.clip((d - 4) * .031, 0, .43)
        lines.append(np.c_[q, y, np.full(len(q), 1.225)])
        tangent = np.gradient(q, axis=0)
        right = tangent[:, ::-1] * [-1, 1]
        right /= np.maximum(np.linalg.norm(right, axis=1, keepdims=True), 1e-6)
        for sign in [-1, 1]:
            shelves.append((q + sign * 2.18 * right)[::4])

    # Cross sections where the modelled walk ends, to keep the buried
    # mesh under the stonework without pulling the trail down beside it.
    for x, z0, z1 in [(-76, 188, 218), (618, 35, 55)]:
        shelves.append(np.array([[x, z] for z in range(z0, z1, 2)]))

    def outside_park(x, z):
        # Leave the much finer riverwalk surface and its walls untouched.
        return ~((x > -76) & (x < 618) & (z > 10) & (z < 243))

    q = np.unique(np.round(np.vstack(shelves) * 4) / 4, axis=0)
    clear = s.contains_xy(land, *q.T) & outside_park(*q.T)
    clear &= (boundary.query(q)[0] > 1.8) & (cKDTree(points).query(q)[0] > 1.15)
    q = q[clear]
    # Omit pairs closer than a metre where sections meet.
    q = np.delete(q, [a for a, b in cKDTree(q).query_pairs(1)], axis=0)
    print(len(q), "path shoulder vertices")
    xz = np.vstack(lines)
    guide = cKDTree(xz[:, :2])

    def bench(coords, heights, shore):
        d, i = guide.query(coords)
        offset = d - xz[i, 3]
        weight = np.clip((5.6 - offset) / 3, 0, 1)
        steep = (coords[:, 0] > 3100) & (coords[:, 0] < 3900)
        weight[steep] = np.clip((8 - offset[steep]) / 3, 0, 1)
        weight *= np.clip((shore - 1) / 1.4, 0, 1)
        weight *= outside_park(*coords.T)
        fitted = heights + weight * (xz[i, 2] - heights)
        x, z = coords.T
        tie = (x >= -93) & (x < -75) & (z > 190) & (z < 217)
        fitted[tie] = np.interp(x[tie], [-93, -76], [4.42, 3.68])
        tie = (x >= 618) & (x < 644) & (z > 35) & (z < 52)
        fitted[tie] = np.interp(x[tie], [618, 644], [2.14, 2.91])
        for cut in cuts:
            distance, nearest = cKDTree(cut[:, :2]).query(coords)
            below = distance < 3.2
            h = cut[nearest, 2] - cut[nearest, 3]
            fitted[below] = np.minimum(fitted[below], h[below])
        return fitted

    return np.vstack([points, q]), bench
