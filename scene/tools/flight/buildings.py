"""Fit simplified extrusions to mapped buildings and 3DEP roof returns."""
from collections import Counter
import json
from math import hypot
from pathlib import Path
import re
import sys

import numpy as np
import shapely as shp
from scipy.spatial import cKDTree

DATUM = 244.53
# A few structures receive custom treatment in the renderer. Ordinary
# footprints carry no name, address, or entity id in the delivered mesh.
KEYS = {
    166748034: "ids", 461224213: "wells", 1558948714: "capella",
    1558948712: "crown", 27346721: "sixth", 460863196: "carlyle",
    23125944: "post", 146806743: "annex", 41763759: "fed",
    1534388971: "fedGlass", 1534388972: "fedWall",
    460860491: "churchill", 1456956222: "gateway",
    300516347: "south", 300516349: "southWest", 300516351: "southEast",
    238692927: "fifthEast", 238692928: "fifthWest",
    27518018: "county", 44164776: "washington",
    45416007: "towerB", 81049100: "carlyleBase",
}


def number(s):
    text = str(s)
    parsed = re.search(r"-?[0-9]+(?:\.[0-9]+)?", text)
    if not parsed:
        return 0
    return float(parsed[0])*(.3048 if "'" in text or "ft" in text else 1)


def polygon(p):
    shape = shp.Polygon(p)
    if not shape.is_valid:
        shape = shape.buffer(0)
    if shape.geom_type == "MultiPolygon":
        shape = max(shape.geoms, key=lambda part: part.area)
    return shape


def plans(folder):
    # Keep the previous hand-built compositions north of the main river.
    original = json.loads((Path(__file__).parents[2]/"plan.json").read_text())
    kept = [p for p in original["buildings"] if min(z for _, z in p["outline"]) <= 80]
    ids = {p["id"] for p in kept}
    existing = shp.STRtree([polygon(p["outline"]) for p in kept])
    parts, footprints = [], []
    for wid, tags, pts in json.loads((folder/"ways.json").read_text()):
        part = "building:part" in tags and tags["building:part"] != "no"
        if (not part and "building" not in tags) or len(pts) < 4 or wid in ids:
            continue
        if tags.get("building") in {"roof", "construction", "ruins", "no", "shed"}:
            continue
        shape = polygon(pts)
        if shape.area < 20:
            continue
        x, z = shape.centroid.coords[0]
        r = hypot(x-13.2, z-141)
        if r > 3640:
            continue
        high = max(number(tags.get("height")), number(tags.get("building:levels"))*3.3)
        if wid not in KEYS and high < 38 and not part and shape.area < max(35, (.011*r)**2):
            continue
        if z < 100 and existing.query(shape.representative_point(), predicate="within").size:
            continue
        (parts if part else footprints).append((wid, tags, shape, r))
    return footprints, parts


def heights(folder):
    cloud = np.load(folder/"city.npy", mmap_mode="r")
    x, y, z, kind = cloud.T
    ground = cloud[kind == 2]
    # Unclassified returns include trees. The high noise class includes
    # real roof surfaces downtown. Only consider clusters within a footprint.
    roofs = cloud[(kind == 1) | (kind == 18)]
    base = cKDTree(ground[:,(0,2)])
    top = cKDTree(roofs[:,(0,2)])

    def fit(shape, covered):
        center = np.array(shape.centroid.coords[0])
        points = np.asarray(shape.exterior.coords)
        proximity = base.query(points, k=6)[1]
        floor = float(np.median(ground[proximity,1])-DATUM)
        radius = np.linalg.norm(points-center,axis=1).max()
        hits = roofs[top.query_ball_point(center, radius+.2)]
        trim = shape.buffer(-1.2)
        keep = shp.contains_xy(trim, hits[:,0], hits[:,2])
        for part in covered:
            keep &= ~shp.contains_xy(part, hits[:,0], hits[:,2])
        heights = hits[keep,1] - DATUM - floor
        heights = heights[(heights > 2.45) & (heights < 265)]
        if len(heights) < 4:
            return floor, None
        counts = np.bincount(np.rint(heights*2).astype(int))
        smooth = np.convolve(counts, [1,2,3,2,1], mode="full")[2:-2]
        peaks = np.flatnonzero((smooth >= smooth.max()*.46)
                               & (smooth >= np.roll(smooth,1)) & (smooth >= np.roll(smooth,-1)))
        peak = float(peaks[0] if len(peaks) else smooth.argmax())/2
        group = heights[abs(heights-peak)<1.7]
        if len(group) < max(3,len(heights)*.10):
            return floor, None
        return floor, float(np.median(group))

    return fit

def buildings(folder):
    fit = heights(folder)
    footprints, parts = plans(folder)
    index = shp.STRtree([part[2] for part in parts])
    rows, report = [], []
    counts = Counter()
    for k, (wid, tags, shape, distance) in enumerate(footprints + parts):
        nested = []
        if k < len(footprints):
            for j in index.query(shape, predicate="intersects"):
                child = parts[j][2]
                if child.intersection(shape).area > child.area*.66:
                    nested.append(child)
        floor, fitted = fit(shape, nested)
        tag = number(tags.get("height"))
        levels = number(tags.get("building:levels"))
        start = max(number(tags.get("min_height")), 0.)
        if nested:
            remainder = shape.difference(shp.union_all(nested))
            if remainder.area < .045*shape.area and wid not in KEYS:
                continue
            if not fitted and levels > 10:
                levels = 3
            tag = 0
        # Prefer a documented height for the tower, measured lower
        # structures for podiums. Never extrude an entire plaza to its spire.
        if 3 <= tag < 270:
            height, method = tag, 'mapped'
        elif fitted is not None and (not levels or
                .56 * levels*3.2 < fitted < 1.55 * levels*4.0):
            height, method = fitted, 'lidar'
        elif levels:
            height, method = levels*3.27+.74, 'levels'
        else:
            if distance > 1500 and shape.area < 425:
                continue
            height, method = (6.9 if shape.area < 350 else 11.8), 'estimated'
        if nested and height > 42:
            height, method = 14., 'podium'
        if height < start+1.2:
            continue
        if height > 75 and method == 'lidar' and not levels and distance > 1800:
            if shape.area < 560:
                continue
        kind = tags.get("building")
        material = tags.get("building:material", "")
        glass = material in {"glass", "metal", "mirror"} or kind in {"office", "commercial"} and height>64
        floors = levels if start == 0 and 2.55*levels < height < 4.95*levels else round((height-start)/(3.92 if glass else 3.35))
        style = (3 if glass else 2 if height>41 else 1 if kind in
                 {"office","industrial","commercial","parking","warehouse"} else 0)
        if kind in {"parking","garage","garages"}:
            style = 4
        # Keep the finer outlines of the recognizable landmarks.
        tol = .18 if wid in KEYS else min(5.5, .55 + distance*.00134)
        simple = shape.simplify(tol)
        scale = 4 if wid in KEYS else 2
        coords = np.round(np.array(simple.exterior.coords[:-1])*scale).astype('i4')
        if len(coords) < 3:
            continue
        name = KEYS.get(wid)
        base = floor+start
        counts[method] += 1
        report.append((wid, name, tags.get('name'), method, round(base,1), round(floor+height,1),
                       round(distance), coords.shape[0], style))
        rows.append((name, base, floor+height, int(max(1, floors)), style, coords,
                     int(wid*317 % 251), start > 0))
    print(len(rows), "footprints and parts,", sum(len(row[5]) for row in rows), "vertices", counts)
    (folder/"height-report.json").write_text(json.dumps(report))
    return rows


def encode(rows, path):
    # Points relative to the preceding vertex, using half metres (quarter
    # metres on key buildings). Name index 0 means an ordinary building.
    data = bytearray()

    def varint(n):
        n = int(n)
        n = 2*n if n >= 0 else -2*n-1
        while n >= 128:
            data.append(128|(n&127))
            n >>= 7
        data.append(n)

    names = [""]+list(KEYS.values())
    data.extend((" ".join(names)+"\n").encode("ascii"))
    for name, base, roof, floors, style, points, seed, raised in rows:
        data.extend([names.index(name or ""), style+8*raised, seed, floors])
        varint(round(4*base))
        varint(round(4*roof))
        varint(len(points))
        for x,z in np.diff(points, axis=0, prepend=[[0,0]]):
            varint(x)
            varint(z)
    path.write_bytes(data)
    print(len(data), 'bytes')


if __name__ == "__main__":
    root = Path(sys.argv[1])
    encode(buildings(root), Path(sys.argv[2]))
