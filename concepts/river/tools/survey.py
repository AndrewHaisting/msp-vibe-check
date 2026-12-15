"""Rebuild island.json and roofs.json in a review folder. See SURVEY.md."""

import argparse
import json
import math
import re
import subprocess
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import laspy
import numpy as np
from pyproj import Transformer
from scipy.spatial import cKDTree

URL = "https://s3-us-west-2.amazonaws.com/usgs-lidar-public/MN_CentralMissRiver_4_B22/"
PLAN = Path(__file__).resolve().parents[1] / "plan.json"
WATER = 244.53
LAT = 44.9861386
REF = Transformer.from_crs(4326, 3857, always_xy=True).transform(-93.2634441, LAT)
FACTOR = math.cos(math.radians(LAT))
# X and Z ranges and maximum Entwine depth. Take denser samples at the
# face of the sign and the near tower, coarser ones in the skyline.
NEAR = [
    (-420, 455, -940, 216, 8),
    (-215, 200, -170, 190, 9),
    (-30, 103, -72, 182, 10),
    (-14, 14, -16, 12, 12),
    (34, 86, -28, -11, 11),
]
WIDE = [
    (-1450, 1450, -1500, 680, 7),
    (-860, 815, -380, 410, 8),
    (-530, -335, -100, 285, 9),
    (210, 510, -300, 210, 9),
    (-140, 370, -798, -305, 9),
]


def local(e, n):
    east = (e - REF[0]) * FACTOR
    north = (n - REF[1]) * FACTOR
    return .5197 * east - .8543 * north, -.8543 * east - .5197 * north


def samples(cache, offline, regions, extent):
    """Select tiles around the island. Refuse partial data on download failure."""
    def fetch(name, kind=""):
        dest = cache / "ept" / name if kind else cache / name
        if dest.exists():
            return dest
        if offline:
            raise FileNotFoundError(dest)
        dest.parent.mkdir(exist_ok=True, parents=True)
        temp = dest.with_suffix(dest.suffix + ".part")
        subprocess.run(
            ["curl", "-fsS", "--max-time", "45", "--retry", "2", URL + kind + name, "-o", str(temp)],
            check=True,
        )
        temp.replace(dest)
        return dest

    meta = json.loads(fetch("ept.json").read_text())
    if meta["srs"]["horizontal"] != "3857":
        raise ValueError("Unexpected projection")
    bounds = meta["bounds"]
    xmin, xmax, zmin, zmax, ymin, ymax = extent

    def nodes(root="0-0-0-0"):
        block = json.loads(fetch(root + ".json", "ept-hierarchy/").read_text())
        for key, count in block.items():
            if not re.fullmatch(r"\d+-\d+-\d+-\d+", key):
                raise ValueError(key)
            depth, i, j, k = map(int, key.split("-"))
            step = (bounds[3] - bounds[0]) / (1 << depth)
            x, z = local(bounds[0] + step * (i + .5), bounds[1] + step * (j + .5))
            half = .69 * step * FACTOR
            floor = bounds[2] + k * step
            if floor + step < 230 or floor > ymax:
                continue
            if not any(depth <= d and a - half < x < b + half and c - half < z < e + half
                       for a, b, c, e, d in regions):
                continue
            if count == -1:
                yield from nodes(key)
            elif count > 0:
                yield key, count

    def read(tile):
        key, count = tile
        points = laspy.read(fetch(key + ".laz", "ept-data/"))
        if len(points.points) != count:
            raise ValueError("Incomplete tile " + key)
        x, z = local(np.array(points.x), np.array(points.y))
        y = np.array(points.z)
        keep = ((x > xmin) & (x < xmax) & (z > zmin) & (z < zmax) & (y > ymin) & (y < ymax))
        return np.column_stack((x[keep], y[keep], z[keep], np.array(points.classification)[keep])).astype("f4")

    tiles = sorted(nodes(), key=lambda item: item[1], reverse=True)
    with ThreadPoolExecutor(4) as pool:
        data = np.concatenate(list(pool.map(read, tiles)))
    print(len(tiles), "tiles,", len(data), "samples")
    return data


def roofs(data):
    x, y, z, code = data.T
    y = y - WATER
    land = code == 2
    ground = cKDTree(np.column_stack((x[land], z[land])))
    ground_y = y[land]
    valid = (code == 1) & (y < 140) & (y > 0)
    points = np.column_stack((x[valid], z[valid]))
    tops = y[valid]
    index = cKDTree(points)

    def height(poly):
        if len(poly) < 3:
            return
        center = poly.mean(0)
        radius = np.sqrt(((poly - center)**2).sum(1)).max()
        ids = index.query_ball_point(center, radius)
        px, pz = points[ids].T
        inside = np.zeros(len(px), bool)
        for (a, t), (u, v) in zip(poly, np.roll(poly, 1, axis=0)):
            if v != t:
                inside ^= ((t > pz) != (v > pz)) & (px < a + (u - a) * (pz - t) / (v - t))
        distances, neighbors = ground.query(poly, 4)
        good = distances < 35
        if not good.any():
            return
        base = np.median(ground_y[neighbors[good]])
        heights = tops[ids][inside]
        above = heights[heights > base + 2.3]
        if len(above) < 7:
            return
        bins = np.arange(0, 147, .5)
        hist = np.histogram(above, bins=bins)[0]
        mode = bins[np.argmax(np.convolve(hist, [1, 2, 3, 2, 1], mode="same"))] + .25
        group = above[abs(above - mode) < 1.1]
        if len(group) / len(above) < .27:
            return
        roof = np.median(group)
        if roof >= base + 2:
            return [float("%.1f" % base), float("%.1f" % roof)]

    out = {}
    for building in json.loads(PLAN.read_text())["buildings"]:
        pair = height(np.array(building["outline"]))
        if pair:
            out[building["id"]] = pair
    return out


def excluded(u, v):
    """Approximate masks for school grounds, roofs, streets and open water."""
    return (
        (v < -207 and u > 95)
        or (118 < u < 166 and -211 < v < -167)
        or (v > -127 and -10 < u < 19)
        or (u < -26 and v > -159)
        or (25 < u < 89 and v > -62)
        or (v > -186 and 34 < u < 85 and (v > -161 or u < 55 or u > 66))
        or (v <= -186 and (abs(u - 40 - (v + 195) * .37) < 10 or abs(u - 77 + (v + 195) * .094) < 10))
        or (9 < u < 20 and -207 < v < -191)
    )


def island(data):
    x, y, z, code = data.T
    y = y - WATER
    bank = (code == 2) & (x > -184) & (x < 226) & (z < -27) & (z > -285)
    ground = cKDTree(np.column_stack((x[bank], z[bank])))
    h = y[bank]
    gx, gz = np.meshgrid(-180 + np.arange(79) * 5, -44 - np.arange(45) * 5)
    dist, idx = ground.query(np.stack([gx, gz], axis=2), 9)
    grid = np.median(h[idx], axis=2)
    grid[dist[:, :, 4] > 11] = 1
    # Taper the east shore into the water at the edge of the scan.
    edge = gz < -212
    grid[edge] = np.minimum(grid[edge], np.maximum(-1, 1 + .76 * (gz[edge] + 246 - gx[edge] * .118)))
    grid[:, [0, -1]] = 1
    wood = []
    valid = (code == 1) & (x > -53) & (x < 209) & (z < -46) & (z > -239) & (y < 30)
    high = cKDTree(np.column_stack((x[valid], z[valid])))
    tops = y[valid]
    rng = np.random.default_rng(4401)
    for a in np.arange(-41, 195, 7.85):
        for b in np.arange(-222, -44, 8.18):
            u, v = rng.normal([a, b], 1.26)
            if excluded(u, v):
                continue
            base = np.median(h[ground.query([u, v], 9)[1]])
            nearby = tops[high.query_ball_point([u, v], 4.58)]
            crown = nearby[nearby > base + 2.2]
            if len(crown) < 4 or len(crown) < .12 * len(nearby):
                continue
            tip = np.percentile(crown, 91)
            if np.std(crown) < .64 or tip - base < 3.52:
                continue
            if v < -200 and tip > 20.91:
                tip = 19.2
            wood.append([int(round(n)) for n in (u, v, tip)])
    return dict(datum=[-180, -44, 5], levels=np.round(grid * 10).astype(int).tolist(), wood=wood)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--cache", type=Path)
    parser.add_argument("--offline", action="store_true")
    options = parser.parse_args()
    folder = options.output
    folder.mkdir(parents=True, exist_ok=True)
    if folder.resolve() == PLAN.parent:
        parser.error("Choose a review directory separate from the live datasets")
    cache = options.cache or folder / "cache"
    for build, region, bounds in [
        (island, NEAR, (-455, 495, -960, 235, 225, 355)),
        (roofs, WIDE, (-1450, 1450, -1500, 690, 220, 510)),
    ]:
        data = samples(cache, options.offline, region, bounds)
        result = build(data)
        path = folder / (build.__name__ + ".json")
        path.write_text(json.dumps(result, separators=(",", ":")))
        print(path, "matches" if path.read_bytes() == (PLAN.parent / path.name).read_bytes() else "differs")


if __name__ == "__main__":
    main()
