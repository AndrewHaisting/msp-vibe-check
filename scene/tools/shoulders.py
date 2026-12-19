"""Cut a shelf under both river itineraries before triangulating the land."""
from pathlib import Path
import json

import numpy as np
import shapely as s
from scipy.spatial import cKDTree


def grade_paths(points, land, boundary):
    data = json.loads(Path("scene/trails/network.json").read_text())
    lines = []
    shelves = []
    for bank in ("west", "east"):
        for section in data[bank]:
            p = np.array(section["nodes"])[:, [1, 3, 2]]
            if "bridge" in section:
                # Pin the landing, leave the crossing open underneath.
                p = p[[0, -1]]
                lines.append(np.c_[p, np.full(2, section["width"] * .5)])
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
            q = sample(12)[:, :2]
            tangent = np.gradient(q, axis=0)
            right = tangent[:, ::-1] * [-1, 1]
            right /= np.maximum(np.linalg.norm(right, axis=1, keepdims=True), 1e-6)
            for sign in [-1, 1]:
                shelves.append(q + sign * right * (width + 1.25))

    def outside_park(x, z):
        # Leave the much finer riverwalk surface and its walls untouched.
        return ~((x > -78) & (x < 619) & (z > 10) & (z < 243))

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
        weight *= np.clip((shore - 1) / 1.4, 0, 1)
        weight *= outside_park(*coords.T)
        return heights + weight * (xz[i, 2] - heights)

    return np.vstack([points, q]), bench
